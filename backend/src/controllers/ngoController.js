const NGOProfile = require('../models/NGOProfile');
const VolunteerProfile = require('../models/VolunteerProfile');
const Donation = require('../models/Donation');
const User = require('../models/User');
const Beneficiary = require('../models/Beneficiary');

/**
 * @desc    Get all NGOs (useful for volunteer registration dropdown)
 * @route   GET /api/ngos
 * @access  Public
 */
const getNGOs = async (req, res, next) => {
  try {
    const ngos = await NGOProfile.find()
      .populate('user', 'name email phoneNumber')
      .select('ngoName address location user');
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
    const { id: volunteerId } = req.params;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value. Must be APPROVED or REJECTED' });
    }

    const volunteerProfile = await VolunteerProfile.findOne({ _id: volunteerId, assignedNGO: req.user._id });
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
    const totalCompleted = await Donation.countDocuments({ assignedNGO: req.user._id, status: { $in: ['COMPLETED', 'DELIVERED'] } });
    const activeDeliveries = await Donation.countDocuments({
      assignedNGO: req.user._id,
      status: { $in: ['LOCKED', 'VOLUNTEER_ASSIGNED', 'LIVE_TRACKING_STARTED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'] }
    });

    const activeVolunteersCount = await VolunteerProfile.countDocuments({
      assignedNGO: req.user._id,
      status: 'APPROVED',
      isAvailable: true
    });

    const registeredBeneficiariesCount = await Beneficiary.countDocuments({
      ngo: req.user._id
    });

    // Mock chart data for now, ideally group by month in MongoDB
    const monthlyDonations = [
      { month: 'Jan', count: 12 }, { month: 'Feb', count: 19 },
      { month: 'Mar', count: 15 }, { month: 'Apr', count: 25 },
      { month: 'May', count: 22 }, { month: 'Jun', count: 30 }
    ];

    const monthlyDeliveries = [
      { month: 'Jan', count: 10 }, { month: 'Feb', count: 18 },
      { month: 'Mar', count: 14 }, { month: 'Apr', count: 24 },
      { month: 'May', count: 20 }, { month: 'Jun', count: 28 }
    ];

    res.json({
      totalAssigned,
      totalCompleted,
      activeDeliveries,
      activeVolunteersCount,
      registeredBeneficiariesCount,
      monthlyDonations,
      monthlyDeliveries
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

/**
 * @desc    Issue a warning to a volunteer
 * @route   POST /api/ngos/volunteers/:id/warn
 * @access  Private (NGO Admin only)
 */
const warnVolunteer = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ message: 'Warning reason is required' });
    }

    const volunteer = await VolunteerProfile.findOne({
      _id: req.params.id,
      assignedNGO: req.user._id
    });

    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer not found in your fleet' });
    }

    volunteer.warnings.push({ reason });
    await volunteer.save();

    res.json({ message: 'Warning issued successfully', volunteer });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Suspend a volunteer
 * @route   POST /api/ngos/volunteers/:id/suspend
 * @access  Private (NGO Admin only)
 */
const suspendVolunteer = async (req, res, next) => {
  try {
    const volunteer = await VolunteerProfile.findOne({
      _id: req.params.id,
      assignedNGO: req.user._id
    });

    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer not found in your fleet' });
    }

    volunteer.status = 'SUSPENDED';
    volunteer.isAvailable = false;
    await volunteer.save();

    res.json({ message: 'Volunteer suspended successfully', volunteer });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    NGO Admin reviews an interrupted delivery cancellation
 * @route   POST /api/ngos/deliveries/:id/review-interruption
 * @access  Private (NGO Admin only)
 */
const reviewInterruption = async (req, res, next) => {
  try {
    const { isValid, warningReason } = req.body;
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Delivery donation context not found' });
    }
    if (donation.assignedNGO.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized, this delivery belongs to another NGO' });
    }
    if (donation.status !== 'INTERRUPTED') {
      return res.status(400).json({ message: 'This delivery is not in an INTERRUPTED state' });
    }

    const volunteerId = donation.assignedVolunteer;
    const volunteer = await VolunteerProfile.findOne({ user: volunteerId });

    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer profile not found' });
    }

    // Reset donation back to REQUESTED so another volunteer can pick it up
    donation.status = 'REQUESTED';
    donation.assignedVolunteer = undefined;
    donation.deliveryTimeline.push({
      status: 'REQUESTED',
      message: `NGO Admin reviewed interruption. Judgement: ${isValid ? 'VALID' : 'INVALID'}. Delivery reset for assignment.`
    });
    await donation.save();

    if (isValid) {
      // If cancellation was valid, release volunteer back to available
      volunteer.isAvailable = true;
      await volunteer.save();
      
      // Notify volunteer via WebSockets
      if (req.io) {
        req.io.to(`volunteer_room_${volunteerId}`).emit('WARNING_ISSUED', {
          message: 'Your emergency cancellation request was reviewed and marked as VALID. Your availability is restored.'
        });
      }
      
      res.json({ message: 'Interruption reviewed as VALID. Donation released and volunteer restored.', donation });
    } else {
      // If invalid, issue a warning to the volunteer
      const reason = warningReason || donation.cancellationReason || 'Unjustified delivery interruption';
      volunteer.warnings.push({ reason });
      
      // Check if warnings count reaches 2 -> Suspend
      let suspensionTriggered = false;
      const User = require('../models/User');
      if (volunteer.warnings.length >= 2) {
        volunteer.status = 'SUSPENDED';
        volunteer.isAvailable = false;
        suspensionTriggered = true;
        
        // Also update User accountStatus
        await User.findByIdAndUpdate(volunteerId, { accountStatus: 'SUSPENDED' });
      } else {
        // First violation warning -> Release availability
        volunteer.isAvailable = true;
      }
      
      await volunteer.save();

      // Send warning/suspension mail to volunteer
      const sendEmail = require('../utils/sendEmail');
      const userObj = await User.findById(volunteerId);
      
      let emailSubject = '⚠️ Warning Issued: ResQMeal';
      let emailHtml = `
        <h3>Dear ${userObj.name},</h3>
        <p>Your recent delivery interruption for "${donation.foodName}" has been reviewed by your NGO and marked as <strong>INVALID</strong>.</p>
        <p><strong>Reason:</strong> ${reason}</p>
        <p>This is warning <strong>#${volunteer.warnings.length}</strong> on your record. Please note that a second warning triggers permanent account suspension.</p>
      `;

      if (suspensionTriggered) {
        emailSubject = '🚫 Permanent Account Suspension: ResQMeal';
        emailHtml = `
          <h3>Dear ${userObj.name},</h3>
          <p>You have received your second verified violation on ResQMeal.</p>
          <p><strong>Reason:</strong> ${reason}</p>
          <p>As a result, your account has been <strong>PERMANENTLY SUSPENDED</strong>. You will no longer be able to log in or access the platform.</p>
        `;
      }

      try {
        await sendEmail({
          to: userObj.email,
          subject: emailSubject,
          html: emailHtml
        });
      } catch (emailErr) {
        console.error('Failed to send warning email:', emailErr.message);
      }

      // Notify volunteer via Socket
      if (req.io) {
        if (suspensionTriggered) {
          req.io.to(`volunteer_room_${volunteerId}`).emit('WARNING_ISSUED', {
            message: 'You have been blocked by NGO because of mislead. Your session is terminated.'
          });
        } else {
          req.io.to(`volunteer_room_${volunteerId}`).emit('WARNING_ISSUED', {
            message: `Warning Issued: "${reason}". Warning #${volunteer.warnings.length}/2.`
          });
        }
      }

      res.json({ 
        message: suspensionTriggered 
          ? 'Interruption reviewed as INVALID. Volunteer permanently suspended.' 
          : 'Interruption reviewed as INVALID. Warning issued to volunteer.',
        donation 
      });
    }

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
  verifyNGO,
  warnVolunteer,
  suspendVolunteer,
  reviewInterruption
};
