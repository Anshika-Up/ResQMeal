const VolunteerProfile = require('../models/VolunteerProfile');
const NGOProfile = require('../models/NGOProfile');
const Donation = require('../models/Donation');
const { cloudinary } = require('../config/cloudinary');

/* ─────────── helper: upload a single buffer to Cloudinary ─────────── */
const uploadToCloudinary = (buffer, originalname) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'ResQMeal_proofs', resource_type: 'image', use_filename: false },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });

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
    const { isAvailable, vehicleType, latitude, longitude, name, phoneNumber, profileImage, emergencyContact, availability } = req.body;

    const profile = await VolunteerProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'Volunteer profile not found' });
    }

    const User = require('../models/User');
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (phoneNumber) user.phoneNumber = phoneNumber;
    if (profileImage !== undefined) user.profileImage = profileImage;
    await user.save();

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

    if (emergencyContact !== undefined) {
      profile.emergencyContact = emergencyContact;
    }

    if (availability !== undefined) {
      profile.availability = availability;
    }

    if (latitude && longitude) {
      profile.currentLocation = {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)]
      };
      profile.lastLocationUpdate = Date.now();
    }

    await profile.save();

    // Fetch and return populated profile details
    const updatedProfile = await VolunteerProfile.findById(profile._id)
      .populate('user', 'name email phoneNumber profileImage')
      .populate({
        path: 'assignedNGO',
        select: 'name email phoneNumber'
      });

    res.json(updatedProfile);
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
      .sort({ updatedAt: -1 })
      .lean();

    // Attach coordinates/address from NGOProfile to assignedNGO object
    for (let delivery of deliveries) {
      if (delivery.assignedNGO) {
        const ngoProfile = await NGOProfile.findOne({ user: delivery.assignedNGO._id }).lean();
        if (ngoProfile) {
          delivery.assignedNGO.address = ngoProfile.address;
          delivery.assignedNGO.location = ngoProfile.location;
        }
      }
    }

    res.json(deliveries);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get notifications for current volunteer
 * @route   GET /api/volunteers/notifications
 * @access  Private (Volunteer only)
 */
const getNotifications = async (req, res, next) => {
  try {
    const Notification = require('../models/Notification');
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });
    res.json({ notifications, unreadCount });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark a notification as read
 * @route   PUT /api/volunteers/notifications/:id/read
 * @access  Private (Volunteer only)
 */
const markNotificationRead = async (req, res, next) => {
  try {
    const Notification = require('../models/Notification');
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    res.json(notification);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark all notifications as read
 * @route   PUT /api/volunteers/notifications/read-all
 * @access  Private (Volunteer only)
 */
const markAllNotificationsRead = async (req, res, next) => {
  try {
    const Notification = require('../models/Notification');
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Accept a delivery assignment
 * @route   POST /api/volunteers/deliveries/:id/accept
 * @access  Private (Volunteer only)
 */
const acceptAssignment = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Delivery not found' });
    }
    if (donation.assignedVolunteer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this delivery' });
    }
    if (donation.status !== 'LOCKED') {
      return res.status(400).json({ message: 'Delivery is not pending acceptance' });
    }

    donation.status = 'VOLUNTEER_ASSIGNED';
    donation.deliveryTimeline.push({
      status: 'VOLUNTEER_ASSIGNED',
      message: `${req.user.name} accepted the assignment.`
    });
    await donation.save();

    // Notify NGO via WebSockets
    if (req.io) {
      const payload = {
        donationId: donation._id,
        status: 'VOLUNTEER_ASSIGNED',
        message: `Volunteer ${req.user.name} accepted the assignment.`
      };
      req.io.to(`ngo_room_${donation.assignedNGO}`).emit('DONATION_STATUS_UPDATED', payload);
    }

    res.json({ message: 'Assignment accepted successfully', donation });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Decline a delivery assignment
 * @route   POST /api/volunteers/deliveries/:id/decline
 * @access  Private (Volunteer only)
 */
const declineAssignment = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ message: 'Reason is required to decline assignment' });
    }

    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Delivery not found' });
    }
    if (donation.assignedVolunteer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this delivery' });
    }

    // Release volunteer availability and log rejection in profile
    const volunteerProfile = await VolunteerProfile.findOne({ user: req.user._id });
    if (volunteerProfile) {
      volunteerProfile.isAvailable = true;
      volunteerProfile.rejections.push({
        donationId: donation._id,
        foodName: donation.foodName || 'Food Item',
        reason: reason,
        date: Date.now()
      });
      await volunteerProfile.save();
    }

    donation.status = 'REQUESTED';
    donation.declineReason = reason;
    donation.assignedVolunteer = undefined; // Clear the volunteer
    donation.deliveryTimeline.push({
      status: 'REQUESTED',
      message: `${req.user.name} declined the assignment. Reason: ${reason}`
    });
    await donation.save();

    // Notify NGO via WebSockets
    if (req.io) {
      const payload = {
        donationId: donation._id,
        status: 'REQUESTED',
        message: `Volunteer ${req.user.name} declined the assignment. Reason: ${reason}`
      };
      req.io.to(`ngo_room_${donation.assignedNGO}`).emit('DONATION_STATUS_UPDATED', payload);
    }

    res.json({ message: 'Assignment declined successfully', donation });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Start journey
 * @route   POST /api/volunteers/deliveries/:id/start-journey
 * @access  Private (Volunteer only)
 */
const startJourney = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Delivery not found' });
    }
    if (donation.assignedVolunteer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this delivery' });
    }

    donation.status = 'LIVE_TRACKING_STARTED';
    donation.deliveryTimeline.push({
      status: 'LIVE_TRACKING_STARTED',
      message: `${req.user.name} started the journey. Live tracking is active!`
    });
    await donation.save();

    if (req.io) {
      const msg = {
        donationId: donation._id,
        status: 'LIVE_TRACKING_STARTED',
        message: 'Volunteer has started the journey. Live tracking is active!'
      };
      req.io.to(`donor_room_${donation.donor}`).emit('TRACKING_STARTED', msg);
      req.io.to(`ngo_room_${donation.assignedNGO}`).emit('TRACKING_STARTED', msg);
    }

    res.json({ message: 'Journey started. Tracking active.', donation });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark food as picked up
 * @route   POST /api/volunteers/deliveries/:id/pickup
 * @access  Private (Volunteer only)
 */
const pickUpFood = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Delivery not found' });
    }
    if (donation.assignedVolunteer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this delivery' });
    }

    // Validate & upload proof images to Cloudinary
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ message: 'At least 1 proof image is required to confirm pickup.' });
    }
    const proofUrls = await Promise.all(
      files.map(f => uploadToCloudinary(f.buffer, f.originalname))
    );

    donation.status = 'PICKED_UP';
    donation.pickupProofImages = proofUrls;
    donation.deliveryTimeline.push({
      status: 'PICKED_UP',
      message: 'Food picked up from donor.'
    });
    await donation.save();

    if (req.io) {
      const msg = {
        donationId: donation._id,
        status: 'PICKED_UP',
        message: 'Food has been successfully picked up by the volunteer!'
      };
      req.io.to(`donor_room_${donation.donor}`).emit('DONATION_STATUS_UPDATED', msg);
      req.io.to(`ngo_room_${donation.assignedNGO}`).emit('DONATION_STATUS_UPDATED', msg);
    }

    res.json({ message: 'Marked as Picked Up successfully.', donation });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Complete delivery
 * @route   POST /api/volunteers/deliveries/:id/deliver
 * @access  Private (Volunteer only)
 */
const completeDelivery = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Delivery not found' });
    }
    if (donation.assignedVolunteer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this delivery' });
    }

    // Validate & upload delivery proof images to Cloudinary
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ message: 'At least 1 proof image is required to confirm delivery.' });
    }
    const proofUrls = await Promise.all(
      files.map(f => uploadToCloudinary(f.buffer, f.originalname))
    );

    donation.status = 'COMPLETED';
    donation.deliveryProofImages = proofUrls;
    donation.deliveryTimeline.push({
      status: 'COMPLETED',
      message: 'Delivery completed successfully!'
    });
    await donation.save();

    // Release volunteer availability
    await VolunteerProfile.findOneAndUpdate(
      { user: req.user._id },
      { isAvailable: true }
    );

    if (req.io) {
      const msg = {
        donationId: donation._id,
        status: 'COMPLETED',
        message: 'Food delivered to beneficiary. Donation completed!'
      };
      req.io.to(`donor_room_${donation.donor}`).emit('DONATION_COMPLETED', msg);
      req.io.to(`ngo_room_${donation.assignedNGO}`).emit('DONATION_COMPLETED', msg);
    }

    res.json({ message: 'Delivery completed successfully.', donation });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel journey (accident/bike breakdown/medical emergency/other)
 * @route   POST /api/volunteers/deliveries/:id/cancel
 * @access  Private (Volunteer only)
 */
const interruptDelivery = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ message: 'Reason is required to interrupt delivery' });
    }

    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Delivery not found' });
    }
    if (donation.assignedVolunteer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this delivery' });
    }

    // Validate & upload proof images to Cloudinary (minimum 1 required)
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ message: 'At least 1 proof image is required to confirm cancellation.' });
    }
    const proofUrls = await Promise.all(
      files.map(f => uploadToCloudinary(f.buffer, f.originalname))
    );

    // Keep volunteer isAvailable = false (blocked until NGO reviews their status)
    await VolunteerProfile.findOneAndUpdate(
      { user: req.user._id },
      { isAvailable: false }
    );

    donation.status = 'INTERRUPTED';
    donation.cancellationReason = reason;
    donation.cancellationProofImages = proofUrls;
    donation.cancellationReviewed = false;
    // Note: assignedVolunteer is NOT cleared to prevent reassignment (marked as food wastage)
    
    donation.deliveryTimeline.push({
      status: 'INTERRUPTED',
      message: `Delivery interrupted by volunteer. Reason: ${reason}`
    });
    await donation.save();

    // Send realtime notification to NGO admin immediately
    const Notification = require('../models/Notification');
    await Notification.create({
      recipient: donation.assignedNGO,
      title: '⚠️ Delivery Interrupted',
      message: `Volunteer ${req.user.name} interrupted delivery for "${donation.foodName}" due to: ${reason}`,
      type: 'REPORT',
      link: `/ngo` // link to active donations review portal
    });

    if (req.io) {
      const msg = {
        donationId: donation._id,
        status: 'INTERRUPTED',
        message: `ALERT: Volunteer ${req.user.name} has interrupted the delivery. Reason: ${reason}`
      };
      req.io.to(`ngo_room_${donation.assignedNGO}`).emit('DELIVERY_INTERRUPTED', msg);
      req.io.to(`ngo_room_${donation.assignedNGO}`).emit('DONATION_STATUS_UPDATED', msg);
    }

    res.json({ message: 'Delivery marked as interrupted. NGO notified.', donation });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getVolunteerProfile,
  updateVolunteerProfile,
  getVolunteerDeliveries,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  acceptAssignment,
  declineAssignment,
  startJourney,
  pickUpFood,
  completeDelivery,
  interruptDelivery
};
