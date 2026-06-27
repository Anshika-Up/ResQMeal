const NGOProfile = require('../models/NGOProfile');
const VolunteerProfile = require('../models/VolunteerProfile');
const Donation = require('../models/Donation');
const User = require('../models/User');

/**
 * @desc    Get all NGOs (useful for volunteer registration dropdown)
 * @route   GET /api/ngos
 * @access  Public
 */
const getNGOs = async (req, res, next) => {
  try {
    const ngos = await NGOProfile.find()
      .populate('user', 'name email phoneNumber')
      .select('ngoName address location');
    res.json(ngos);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get NGO Profile for current user
 * @route   GET /api/ngos/profile
 * @access  Private (NGO Admin only)
 */
const getNGOProfile = async (req, res, next) => {
  try {
    const profile = await NGOProfile.findOne({ user: req.user._id }).populate('user', 'name email phoneNumber');
    if (!profile) {
      return res.status(404).json({ message: 'NGO Profile not found' });
    }
    res.json(profile);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update NGO Profile configuration
 * @route   PUT /api/ngos/profile
 * @access  Private (NGO Admin only)
 */
const updateNGOProfile = async (req, res, next) => {
  try {
    const { ngoName, address, serviceRadiusKm, isActive, isAcceptingDonations, latitude, longitude } = req.body;

    const profile = await NGOProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'NGO Profile not found' });
    }

    profile.ngoName = ngoName || profile.ngoName;
    profile.address = address || profile.address;
    profile.serviceRadiusKm = serviceRadiusKm !== undefined ? Number(serviceRadiusKm) : profile.serviceRadiusKm;
    profile.isActive = isActive !== undefined ? isActive : profile.isActive;
    profile.isAcceptingDonations = isAcceptingDonations !== undefined ? isAcceptingDonations : profile.isAcceptingDonations;

    if (latitude && longitude) {
      profile.location = {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)]
      };
    }

    await profile.save();
    res.json(profile);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get volunteers registered under current NGO
 * @route   GET /api/ngos/volunteers
 * @access  Private (NGO Admin only)
 */
const getVolunteers = async (req, res, next) => {
  try {
    const volunteers = await VolunteerProfile.find({ assignedNGO: req.user._id })
      .populate('user', 'name email phoneNumber profileImage');
    res.json(volunteers);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve/Reject a volunteer registration application
 * @route   POST /api/ngos/volunteers/:volunteerId/status
 * @access  Private (NGO Admin only)
 */
const updateVolunteerStatus = async (req, res, next) => {
  try {
    const { status } = req.body; // 'APPROVED' or 'REJECTED'
    const { volunteerId } = req.params;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value. Must be APPROVED or REJECTED' });
    }

    const volunteerProfile = await VolunteerProfile.findOne({ user: volunteerId, assignedNGO: req.user._id });
    if (!volunteerProfile) {
      return res.status(404).json({ message: 'Volunteer profile not found under your NGO' });
    }

    volunteerProfile.status = status;
    volunteerProfile.isAvailable = status === 'APPROVED'; // Mark available if approved
    await volunteerProfile.save();

    res.json({ message: `Volunteer application status updated to ${status}`, volunteerProfile });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get basic statistics for NGO dashboard
 * @route   GET /api/ngos/analytics
 * @access  Private (NGO Admin only)
 */
const getNGOAnalytics = async (req, res, next) => {
  try {
    const totalAssigned = await Donation.countDocuments({ assignedNGO: req.user._id });
    const totalCompleted = await Donation.countDocuments({ assignedNGO: req.user._id, status: 'COMPLETED' });
    const activeDeliveries = await Donation.countDocuments({
      assignedNGO: req.user._id,
      status: { $in: ['LOCKED', 'VOLUNTEER_ASSIGNED', 'LIVE_TRACKING_STARTED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'] }
    });

    const activeVolunteersCount = await VolunteerProfile.countDocuments({
      assignedNGO: req.user._id,
      status: 'APPROVED',
      isAvailable: true
    });

    res.json({
      totalAssigned,
      totalCompleted,
      activeDeliveries,
      activeVolunteersCount
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify an NGO Admin account (Super Admin only)
 * @route   POST /api/ngos/:ngoId/verify
 * @access  Private (Super Admin only)
 */
const verifyNGO = async (req, res, next) => {
  try {
    const { ngoId } = req.params;
    const profile = await NGOProfile.findOne({ user: ngoId });

    if (!profile) {
      return res.status(404).json({ message: 'NGO Profile not found' });
    }

    profile.isVerified = true;
    await profile.save();

    res.json({ message: 'NGO successfully verified', profile });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNGOs,
  getNGOProfile,
  updateNGOProfile,
  getVolunteers,
  updateVolunteerStatus,
  getNGOAnalytics,
  verifyNGO
};
