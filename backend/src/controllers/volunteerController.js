const VolunteerProfile = require('../models/VolunteerProfile');
const Donation = require('../models/Donation');

/**
 * @desc    Get volunteer profile details for current user
 * @route   GET /api/volunteers/profile
 * @access  Private (Volunteer only)
 */
const getVolunteerProfile = async (req, res, next) => {
  try {
    const profile = await VolunteerProfile.findOne({ user: req.user._id })
      .populate('user', 'name email phoneNumber profileImage')
      .populate({
        path: 'assignedNGO',
        select: 'name email phoneNumber',
        populate: {
          path: 'profile', // Optional: link nested profile
          model: 'NGOProfile',
          select: 'ngoName address'
        }
      });

    if (!profile) {
      return res.status(404).json({ message: 'Volunteer profile not found' });
    }
    res.json(profile);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update volunteer profile (availability, vehicle)
 * @route   PUT /api/volunteers/profile
 * @access  Private (Volunteer only)
 */
const updateVolunteerProfile = async (req, res, next) => {
  try {
    const { isAvailable, vehicleType, latitude, longitude } = req.body;

    const profile = await VolunteerProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'Volunteer profile not found' });
    }

    // Only allow changing availability if the application is APPROVED
    if (isAvailable !== undefined) {
      if (profile.status !== 'APPROVED') {
        return res.status(400).json({ message: 'Cannot set availability. Your application must be approved by the NGO Admin first.' });
      }
      profile.isAvailable = isAvailable;
    }

    if (vehicleType) {
      profile.vehicleType = vehicleType;
    }

    if (latitude && longitude) {
      profile.currentLocation = {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)]
      };
      profile.lastLocationUpdate = Date.now();
    }

    await profile.save();
    res.json(profile);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get active/historical deliveries assigned to the volunteer
 * @route   GET /api/volunteers/deliveries
 * @access  Private (Volunteer only)
 */
const getVolunteerDeliveries = async (req, res, next) => {
  try {
    const deliveries = await Donation.find({ assignedVolunteer: req.user._id })
      .populate('donor', 'name phoneNumber')
      .populate('assignedNGO', 'name phoneNumber')
      .populate('assignedBeneficiary')
      .sort({ updatedAt: -1 });

    res.json(deliveries);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getVolunteerProfile,
  updateVolunteerProfile,
  getVolunteerDeliveries
};
