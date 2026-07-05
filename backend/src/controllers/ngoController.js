const NGOProfile = require('../models/NGOProfile');
const VolunteerProfile = require('../models/VolunteerProfile');
const Donation = require('../models/Donation');
const User = require('../models/User');
const Beneficiary = require('../models/Beneficiary');
const { cloudinary } = require('../config/cloudinary');
const sendEmail = require('../utils/sendEmail');

/* ─────────── helper: upload a single buffer to Cloudinary ─────────── */
const uploadToCloudinary = (buffer, originalname) =>
  new Promise((resolve, reject) => {
    const folder = 'ResQMeal_documents';
    const isPdf = originalname.toLowerCase().endsWith('.pdf');
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: isPdf ? 'raw' : 'image', use_filename: true },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });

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
    const { ngoName, address, serviceRadiusKm, isActive, isAcceptingDonations, latitude, longitude, remainingDocuments } = req.body;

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

    // Handle documents deletion / list sync
    if (remainingDocuments !== undefined) {
      try {
        let docs = remainingDocuments;
        if (typeof docs === 'string') {
          docs = JSON.parse(docs);
        }
        if (Array.isArray(docs)) {
          profile.registrationDocuments = docs;
          profile.markModified('registrationDocuments');
        }
      } catch (err) {
        console.error('[NGOProfile] Failed to parse remainingDocuments:', err.message);
      }
    }

    // Handle new documents upload
    const files = req.files || [];
    if (files.length > 0) {
      const results = await Promise.all(
        files.map(f =>
          uploadToCloudinary(f.buffer, f.originalname).catch(err => {
            console.error(`[Cloudinary] NGO Upload failed for "${f.originalname}":`, err.message);
            return null;
          })
        )
      );
      const newUrls = results.filter(url => url !== null);
      profile.registrationDocuments = [...(profile.registrationDocuments || []), ...newUrls];
      profile.markModified('registrationDocuments');
    }

    await profile.save();

    if (req.io) {
      req.io.emit('DATABASE_MUTATION', { entity: 'NGO', action: 'UPDATE', id: profile._id });
    }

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

    const volunteerProfile = await VolunteerProfile.findOne({ _id: volunteerId, assignedNGO: req.user._id }).populate('user');
    if (!volunteerProfile) {
      return res.status(404).json({ message: 'Volunteer profile not found under your NGO' });
    }

    volunteerProfile.status = status;
    volunteerProfile.isAvailable = status === 'APPROVED'; // Mark available if approved
    await volunteerProfile.save();

    // Send email notification to volunteer
    if (volunteerProfile.user && volunteerProfile.user.email) {
      const ngoProfile = await NGOProfile.findOne({ user: req.user._id });
      const ngoName = ngoProfile ? ngoProfile.ngoName : 'ResQMeal NGO Partner';
      
      const isApproved = status === 'APPROVED';
      const subject = isApproved 
        ? `🎉 Welcome to the Fleet! Your Volunteer Application was Approved` 
        : `⚠️ Update on your Volunteer Application`;
        
      const htmlContent = isApproved ? `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
          <div style="text-align: center; border-bottom: 2px solid #22c55e; padding-bottom: 15px;">
            <h2 style="color: #22c55e; margin: 0;">Application Approved!</h2>
          </div>
          <div style="padding-top: 20px;">
            <p>Dear <strong>${volunteerProfile.user.name}</strong>,</p>
            <p>We are excited to let you know that your application to volunteer with <strong>"${ngoName}"</strong> has been approved!</p>
            
            <p>You are now an active member of our rescue fleet. You can log in to your volunteer dashboard to view open food rescue missions, accept delivery tasks, and start saving meals.</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="http://localhost:3000/login" style="background-color: #22c55e; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Log in to Volunteer Dashboard</a>
            </div>
            
            <p>Thank you for offering your time and support to make a difference in our community!</p>
          </div>
          <div style="border-top: 1px solid #eee; padding-top: 15px; text-align: center; font-size: 11px; color: #999;">
            <p>This is an automated message from ResQMeal in partnership with ${ngoName}.</p>
          </div>
        </div>
      ` : `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
          <div style="text-align: center; border-bottom: 2px solid #ef4444; padding-bottom: 15px;">
            <h2 style="color: #ef4444; margin: 0;">Application Status Update</h2>
          </div>
          <div style="padding-top: 20px;">
            <p>Dear <strong>${volunteerProfile.user.name}</strong>,</p>
            <p>Thank you for your interest in volunteering with <strong>"${ngoName}"</strong> on ResQMeal.</p>
            
            <p>After reviewing the fleet applications, we regret to inform you that we are unable to accept your volunteer request at this time.</p>
            
            <p>We truly appreciate your willingness to support our mission and wish you the best in your future endeavors.</p>
          </div>
          <div style="border-top: 1px solid #eee; padding-top: 15px; text-align: center; font-size: 11px; color: #999;">
            <p>This is an automated message from ResQMeal.</p>
          </div>
        </div>
      `;

      await sendEmail({
        to: volunteerProfile.user.email,
        subject,
        html: htmlContent
      }).catch(err => console.error(`[Volunteer Status Email Alert] Failed to email volunteer "${volunteerProfile.user.email}":`, err.message));
    }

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

    // Fetch all completed/delivered and assigned donations for this NGO from database
    const completedDonations = await Donation.find({
      assignedNGO: req.user._id,
      status: { $in: ['COMPLETED', 'DELIVERED'] }
    }).select('updatedAt');

    const assignedDonations = await Donation.find({
      assignedNGO: req.user._id
    }).select('createdAt');

    // Dynamically calculate actual counts for the last 6 calendar months (ending in the current month)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyDeliveries = [];
    const monthlyDonations = [];

    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mLabel = months[d.getMonth()];
      const year = d.getFullYear();
      const monthIndex = d.getMonth();

      // Count deliveries completed in this month and year
      const delCount = completedDonations.filter(don => {
        const donDate = new Date(don.updatedAt);
        return donDate.getMonth() === monthIndex && donDate.getFullYear() === year;
      }).length;

      // Count total donations assigned/created in this month and year
      const donCount = assignedDonations.filter(don => {
        const donDate = new Date(don.createdAt);
        return donDate.getMonth() === monthIndex && donDate.getFullYear() === year;
      }).length;

      monthlyDeliveries.push({ month: mLabel, count: delCount });
      monthlyDonations.push({ month: mLabel, count: donCount });
    }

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

    if (req.io) {
      req.io.emit('DATABASE_MUTATION', { entity: 'NGO', action: 'VERIFY', id: profile._id, status: 'VERIFIED' });
    }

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
    const { reason, rejectionId } = req.body;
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

    // If warned for a specific rejection, flag it
    if (rejectionId) {
      const rejection = volunteer.rejections.id(rejectionId);
      if (rejection) {
        rejection.warned = true;
      }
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
    const { decision, reason } = req.body;
    if (!['VALID', 'DONOR_FAULT', 'VOLUNTEER_FAULT'].includes(decision)) {
      return res.status(400).json({ message: 'Invalid decision type. Must be VALID, DONOR_FAULT, or VOLUNTEER_FAULT' });
    }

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

    const User = require('../models/User');
    const Notification = require('../models/Notification');
    const sendEmail = require('../utils/sendEmail');
    const userObj = await User.findById(volunteerId);

    // Save decision results on donation
    donation.cancellationReviewed = true;
    donation.cancellationReviewDecision = decision;
    donation.cancellationReviewNotes = reason || 'Reviewed by NGO';
    donation.deliveryTimeline.push({
      status: 'INTERRUPTED',
      message: `NGO Admin reviewed interruption. Judgement: ${decision}.`
    });
    await donation.save();

    if (decision === 'VALID') {
      // Release volunteer without penalty
      volunteer.isAvailable = true;
      await volunteer.save();

      // Create database notification for volunteer
      await Notification.create({
        recipient: volunteerId,
        title: '✅ Cancellation Excuse Accepted',
        message: `Your cancellation request for "${donation.foodName}" was reviewed and accepted. Availability restored.`,
        type: 'SYSTEM'
      });

      // Notify volunteer via WebSockets
      if (req.io) {
        req.io.to(`volunteer_room_${volunteerId}`).emit('WARNING_ISSUED', {
          message: 'Your emergency cancellation request was reviewed and marked as VALID. Your availability is restored.'
        });
      }

      return res.json({ message: 'Interruption reviewed as VALID. Volunteer availability restored.', donation });

    } else if (decision === 'DONOR_FAULT') {
      // 1. Submit a platform report against the donor (which will be reviewed by super_admin)
      const Report = require('../models/Report');
      await Report.create({
        reporter: req.user._id,
        reportedUser: donation.donor,
        donationId: donation._id,
        description: `NGO reported donor fault during delivery cancellation: ${reason || 'Donor fault reported during pickup/delivery'}`,
        photos: donation.cancellationProofImages || []
      });

      // 2. Release volunteer availability
      volunteer.isAvailable = true;
      await volunteer.save();

      // Create database notification for volunteer
      await Notification.create({
        recipient: volunteerId,
        title: '✅ Interruption Review Complete',
        message: `Your cancellation request for "${donation.foodName}" was reviewed. Donor fault verified. Availability restored.`,
        type: 'SYSTEM'
      });

      // Notify volunteer via WebSockets
      if (req.io) {
        req.io.to(`volunteer_room_${volunteerId}`).emit('WARNING_ISSUED', {
          message: 'Interruption reviewed as Donor Fault. Your availability is restored.'
        });
      }

      return res.json({ message: 'Interruption reviewed as DONOR_FAULT. Report submitted. Volunteer restored.', donation });

    } else if (decision === 'VOLUNTEER_FAULT') {
      const warningMsg = reason || donation.cancellationReason || 'Unjustified delivery interruption';
      
      // Push cancellation warning
      volunteer.cancellationWarnings.push({ reason: warningMsg });
      
      let suspensionTriggered = false;
      if (volunteer.cancellationWarnings.length >= 3) {
        // After 2nd warning, volunteer gets suspended permanently
        volunteer.status = 'SUSPENDED';
        volunteer.isAvailable = false;
        suspensionTriggered = true;

        // Also update User accountStatus
        await User.findByIdAndUpdate(volunteerId, { accountStatus: 'SUSPENDED' });
      } else {
        // 1st or 2nd warning -> Activate volunteer
        volunteer.isAvailable = true;
      }

      await volunteer.save();

      // Send warning/suspension notification to database
      await Notification.create({
        recipient: volunteerId,
        title: suspensionTriggered ? '🚫 Account Suspended' : '⚠️ Cancellation Warning Issued',
        message: suspensionTriggered
          ? 'Your account has been permanently suspended due to repeated invalid cancellations.'
          : `Warning #${volunteer.cancellationWarnings.length}/2 issued for invalid cancellation of "${donation.foodName}".`,
        type: 'SYSTEM'
      });

      // Send warning/suspension email to volunteer
      let emailSubject = '⚠️ Warning Issued: ResQMeal';
      let emailHtml = `
        <h3>Dear ${userObj.name},</h3>
        <p>Your recent delivery cancellation for "${donation.foodName}" has been reviewed by your NGO and marked as <strong>INVALID (Volunteer Fault)</strong>.</p>
        <p><strong>Reason:</strong> ${warningMsg}</p>
        <p>This is cancellation warning <strong>#${volunteer.cancellationWarnings.length}</strong> on your record. Please note that after 2 warnings, another violation triggers permanent account suspension.</p>
      `;

      if (suspensionTriggered) {
        emailSubject = '🚫 Permanent Account Suspension: ResQMeal';
        emailHtml = `
          <h3>Dear ${userObj.name},</h3>
          <p>You have received your 3rd verified cancellation violation on ResQMeal.</p>
          <p><strong>Reason:</strong> ${warningMsg}</p>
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

      // Notify volunteer via WebSockets
      if (req.io) {
        if (suspensionTriggered) {
          req.io.to(`volunteer_room_${volunteerId}`).emit('WARNING_ISSUED', {
            message: 'You have been permanently suspended by NGO due to invalid cancellations. Your session is terminated.'
          });
        } else {
          req.io.to(`volunteer_room_${volunteerId}`).emit('WARNING_ISSUED', {
            message: `Warning Issued: "${warningMsg}". Cancellation Warning #${volunteer.cancellationWarnings.length}/2.`
          });
        }
      }

      return res.json({ 
        message: suspensionTriggered 
          ? 'Interruption reviewed as Volunteer Fault. Volunteer permanently suspended.' 
          : `Interruption reviewed as Volunteer Fault. Warning #${volunteer.cancellationWarnings.length}/2 issued.`,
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
