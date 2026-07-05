const Donation = require('../models/Donation');
const NGOProfile = require('../models/NGOProfile');
const VolunteerProfile = require('../models/VolunteerProfile');
const { searchNearbyNGOs } = require('../services/geoService');
const User = require('../models/User');
const { cloudinary } = require('../config/cloudinary');

/* ──────────────── helper: upload a buffer to Cloudinary ──────────────── */
const uploadToCloudinary = (buffer, originalname) =>
  new Promise((resolve, reject) => {
    const folder = 'ResQMeal_data';
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image', use_filename: false },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });

/**
 * @desc    Create a new donation
 * @route   POST /api/donations
 * @access  Private (Donor only)
 */
const createDonation = async (req, res, next) => {
  try {
    const {
      foodName, quantity, expiryTime,
      address, latitude, longitude,
      category, isVeg, description,
      pickupTime, altPhone, specialInstructions
    } = req.body;

    // Upload each image file to Cloudinary (fail-safe: skips images if Cloudinary is misconfigured)
    const files = req.files || [];
    let imageUrls = [];
    if (files.length > 0) {
      const results = await Promise.all(
        files.map(f =>
          uploadToCloudinary(f.buffer, f.originalname).catch(err => {
            console.error(`[Cloudinary] Upload failed for "${f.originalname}":`, err.message);
            return null; // skip this file, don't crash
          })
        )
      );
      imageUrls = results.filter(url => url !== null);
    }

    const donation = await Donation.create({
      foodName,
      quantity,
      expiryTime: new Date(expiryTime),
      images: imageUrls,
      pickupLocation: {
        address,
        coordinates: [parseFloat(longitude), parseFloat(latitude)]
      },
      donor: req.user._id,
      status: 'AVAILABLE',
      // Extended fields
      category:            category            || undefined,
      isVeg:               isVeg !== undefined ? (isVeg === 'true' || isVeg === true) : undefined,
      description:         description         || undefined,
      pickupTime:          pickupTime          ? new Date(pickupTime) : undefined,
      altPhone:            altPhone            || undefined,
      specialInstructions: specialInstructions || undefined,
    });

    // NGO Geolocation Search Logic
    const nearbyNGOs = await searchNearbyNGOs(parseFloat(longitude), parseFloat(latitude), 10);

    if (req.io && nearbyNGOs.length > 0) {
      nearbyNGOs.forEach((ngo) => {
        req.io.to(`ngo_room_${ngo.user}`).emit('NEW_DONATION_ALERT', {
          message: 'A new donation is available near you!',
          donationId: donation._id,
          foodName: donation.foodName,
          quantity: donation.quantity
        });
      });
    }

    // Email alert for nearby NGOs
    if (nearbyNGOs.length > 0) {
      try {
        const ngoUserIds = nearbyNGOs.map(ngo => ngo.user);
        const ngoUsers = await User.find({ _id: { $in: ngoUserIds } });
        
        const sendEmail = require('../utils/sendEmail');
        
        for (const ngoAdmin of ngoUsers) {
          const ngoProfile = nearbyNGOs.find(p => p.user.toString() === ngoAdmin._id.toString());
          const ngoName = ngoProfile ? ngoProfile.ngoName : 'your NGO';

          await sendEmail({
            to: ngoAdmin.email,
            subject: '🍽️ New Surplus Food Donation Alert Near You!',
            html: `
              <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
                <div style="text-align: center; border-bottom: 2px solid #22c55e; padding-bottom: 15px;">
                  <h2 style="color: #22c55e; margin: 0;">Nearby Food Donation Alert</h2>
                </div>
                <div style="padding-top: 20px;">
                  <p>Hello <strong>${ngoAdmin.name}</strong>,</p>
                  <p>A new surplus food donation is available within your service radius for <strong>"${ngoName}"</strong>!</p>
                  
                  <div style="background-color: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #22c55e;">
                    <h4 style="margin: 0 0 10px 0; color: #22c55e;">Donation Details</h4>
                    <p style="margin: 5px 0;"><strong>Food item(s):</strong> ${donation.foodName}</p>
                    <p style="margin: 5px 0;"><strong>Quantity:</strong> ${donation.quantity}</p>
                    <p style="margin: 5px 0;"><strong>Expiry Time:</strong> ${new Date(donation.expiryTime).toLocaleString()}</p>
                    <p style="margin: 5px 0;"><strong>Pickup Location:</strong> ${donation.pickupLocation?.address || address}</p>
                  </div>

                  <p>Please log in to your NGO dashboard immediately to request pickup before the food expires or is claimed by another organization.</p>
                  
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="http://localhost:3000/login" style="background-color: #22c55e; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">View Donation & Claim</a>
                  </div>
                </div>
                <div style="border-top: 1px solid #eee; padding-top: 15px; text-align: center; font-size: 11px; color: #999;">
                  <p>This is an automated alert from ResQMeal.</p>
                </div>
              </div>
            `
          }).catch(err => console.error(`[Nearby Donation Email Alert] Failed to email NGO "${ngoAdmin.email}":`, err.message));
        }
      } catch (emailErr) {
        console.error('[Nearby Donation Email Alert] Failed to query or send email alerts:', emailErr.message);
      }
    }

    res.status(201).json(donation);
  } catch (error) {
    next(error);
  }
};


/**
 * @desc    Get donations based on role filters
 * @route   GET /api/donations
 * @access  Private
 */
const getDonations = async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role === 'donor') {
      // Donors see their own history
      query.donor = req.user._id;
    } else if (req.user.role === 'ngo_admin') {
      // Fetch NGO profile to get location and radius
      const ngoProfile = await NGOProfile.findOne({ user: req.user._id });
      
      let availableCondition = { status: 'AVAILABLE' };
      
      // If NGO has coordinates, filter AVAILABLE donations by radius
      if (ngoProfile && ngoProfile.location && ngoProfile.location.coordinates && ngoProfile.location.coordinates.length === 2) {
        const radiusInRadians = (ngoProfile.serviceRadiusKm || 10) / 6378.1;
        availableCondition = {
          status: 'AVAILABLE',
          pickupLocation: {
            $geoWithin: {
              $centerSphere: [ngoProfile.location.coordinates, radiusInRadians]
            }
          }
        };
      }

      query.$or = [
        availableCondition,
        { assignedNGO: req.user._id },
        { 'requestedByNGOs.ngo': req.user._id }
      ];
    } else if (req.user.role === 'volunteer') {
      // Volunteers see deliveries assigned to them
      query.assignedVolunteer = req.user._id;
    }

    const donations = await Donation.find(query)
      .populate('donor', 'name phoneNumber')
      .populate('assignedNGO', 'name phoneNumber')
      .populate('assignedVolunteer', 'name phoneNumber')
      .populate('assignedBeneficiary')
      .sort({ createdAt: -1 })
      .lean();

    // Attach coordinates/address from NGOProfile to assignedNGO object
    for (let donation of donations) {
      if (donation.assignedNGO) {
        const ngoProfile = await NGOProfile.findOne({ user: donation.assignedNGO._id }).lean();
        if (ngoProfile) {
          donation.assignedNGO.address = ngoProfile.address;
          donation.assignedNGO.location = ngoProfile.location;
        }
      }
    }

    res.json(donations);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single donation detail
 * @route   GET /api/donations/:id
 * @access  Private
 */
const getDonationById = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('donor', 'name phoneNumber')
      .populate('assignedNGO', 'name phoneNumber')
      .populate('assignedVolunteer', 'name phoneNumber')
      .populate('assignedBeneficiary')
      .lean();

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    if (donation.assignedNGO) {
      const ngoProfile = await NGOProfile.findOne({ user: donation.assignedNGO._id }).lean();
      if (ngoProfile) {
        donation.assignedNGO.address = ngoProfile.address;
        donation.assignedNGO.location = ngoProfile.location;
      }
    }

    res.json(donation);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Request to pick up a donation
 * @route   POST /api/donations/:id/request
 * @access  Private (NGO Admin only)
 */
const requestDonation = async (req, res, next) => {
  try {
    // Atomically find the donation IF it's still available and lock it to this NGO
    const donation = await Donation.findOneAndUpdate(
      { _id: req.params.id, status: 'AVAILABLE' },
      { 
        status: 'REQUESTED',
        $push: { requestedByNGOs: { ngo: req.user._id } } 
      },
      { new: true }
    );

    if (!donation) {
      // If we couldn't find it with status: 'AVAILABLE', it means another NGO claimed it first, or it doesn't exist
      const existingDonation = await Donation.findById(req.params.id);
      if (!existingDonation) {
        return res.status(404).json({ message: 'Donation not found' });
      }
      
      const alreadyRequested = existingDonation.requestedByNGOs.find(
        r => r.ngo.toString() === req.user._id.toString()
      );
      if (alreadyRequested) {
        return res.status(400).json({ message: 'You have already requested this donation' });
      }

      return res.status(409).json({ message: 'This donation was just claimed by another NGO closer or faster than you.' });
    }

    // Broadcast update
    if (req.io) {
      req.io.to(`donor_room_${donation.donor}`).emit('DONATION_STATUS_UPDATED', {
        donationId: donation._id,
        status: 'REQUESTED',
        message: 'An NGO has requested to pick up your donation.'
      });
    }

    res.json({ message: 'Pickup requested successfully', donation });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign volunteer and beneficiary to delivery, locking the donation
 * @route   POST /api/donations/:id/assign-volunteer
 * @access  Private (NGO Admin only)
 */
const assignVolunteer = async (req, res, next) => {
  try {
    const { volunteerId, beneficiaryId } = req.body;
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    // Lock the donation to this NGO and volunteer
    donation.assignedNGO = req.user._id;
    donation.assignedVolunteer = volunteerId;
    donation.assignedBeneficiary = beneficiaryId;
    donation.status = 'LOCKED'; // Locks the workflow

    await donation.save();

    // Set volunteer availability to false
    await VolunteerProfile.findOneAndUpdate(
      { user: volunteerId },
      { isAvailable: false }
    );

    // Notify donor and volunteer via WebSockets
    if (req.io) {
      req.io.to(`donor_room_${donation.donor}`).emit('DONATION_ASSIGNMENT_UPDATED', {
        donationId: donation._id,
        status: 'LOCKED',
        volunteerId,
        message: 'An NGO has locked your donation and assigned a volunteer!'
      });

      req.io.to(`volunteer_room_${volunteerId}`).emit('NEW_DELIVERY_ASSIGNED', {
        donationId: donation._id,
        message: 'You have been assigned a new delivery task!'
      });
    }

    // Send email notification to volunteer
    try {
      const volunteerUser = await User.findById(volunteerId);
      const ngoProfile = await NGOProfile.findOne({ user: req.user._id });
      const ngoName = ngoProfile ? ngoProfile.ngoName : 'ResQMeal NGO Partner';

      if (volunteerUser && volunteerUser.email) {
        const sendEmail = require('../utils/sendEmail');
        await sendEmail({
          to: volunteerUser.email,
          subject: '🚴 New Food Rescue Delivery Mission Assigned!',
          html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
              <div style="text-align: center; border-bottom: 2px solid #3b82f6; padding-bottom: 15px;">
                <h2 style="color: #3b82f6; margin: 0;">New Rescue Mission</h2>
              </div>
              <div style="padding-top: 20px;">
                <p>Hello <strong>${volunteerUser.name}</strong>,</p>
                <p>You have been assigned a new food rescue delivery mission by <strong>"${ngoName}"</strong>!</p>
                
                <div style="background-color: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #3b82f6;">
                  <h4 style="margin: 0 0 10px 0; color: #3b82f6;">Mission Details</h4>
                  <p style="margin: 5px 0;"><strong>Food Item:</strong> ${donation.foodName}</p>
                  <p style="margin: 5px 0;"><strong>Quantity:</strong> ${donation.quantity}</p>
                  <p style="margin: 5px 0;"><strong>Pickup Address:</strong> ${donation.pickupLocation?.address}</p>
                </div>

                <p>Please log in to your volunteer dashboard, accept the delivery task, and start your journey to retrieve the food surplus.</p>
                
                <div style="text-align: center; margin: 30px 0;">
                  <a href="http://localhost:3000/login" style="background-color: #3b82f6; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Accept Mission</a>
                </div>
              </div>
              <div style="border-top: 1px solid #eee; padding-top: 15px; text-align: center; font-size: 11px; color: #999;">
                <p>Thank you for your dedication to rescuing surplus food!</p>
              </div>
            </div>
          `
        }).catch(err => console.error(`[Volunteer Assignment Email Alert] Failed to email volunteer "${volunteerUser.email}":`, err.message));
      }
    } catch (emailErr) {
      console.error('[Volunteer Assignment Email Alert] Failed to send email alert:', emailErr.message);
    }

    res.json({ message: 'Volunteer and beneficiary assigned, donation locked.', donation });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Volunteer starts the journey
 * @route   POST /api/donations/:id/start-journey
 * @access  Private (Volunteer only)
 */
const startTracking = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    if (donation.assignedVolunteer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You are not assigned to this donation' });
    }

    donation.status = 'LIVE_TRACKING_STARTED';
    await donation.save();

    // Trigger Tracking Handler or emit status
    if (req.io) {
      const msg = {
        donationId: donation._id,
        status: 'LIVE_TRACKING_STARTED',
        message: 'Volunteer has started the journey. Live tracking is active!'
      };
      req.io.to(`donor_room_${donation.donor}`).emit('TRACKING_STARTED', msg);
      req.io.to(`ngo_room_${donation.assignedNGO}`).emit('TRACKING_STARTED', msg);
    }

    res.json({ message: 'Journey started. Tracking initiated.', donation });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Volunteer marks food as picked up
 * @route   POST /api/donations/:id/pickup
 * @access  Private (Volunteer only)
 */
const markPickedUp = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    // Simulate proof image storage
    const proofUrl = req.file ? `https://res.cloudinary.com/demo/image/upload/v12345678/${req.file.originalname}` : 'https://res.cloudinary.com/demo/image/upload/v12345678/pickup_proof.jpg';

    donation.status = 'PICKED_UP';
    donation.pickupProofImage = proofUrl;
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
 * @desc    Volunteer marks delivery completed
 * @route   POST /api/donations/:id/deliver
 * @access  Private (Volunteer only)
 */
const markDelivered = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    // Simulate proof image storage
    const proofUrl = req.file ? `https://res.cloudinary.com/demo/image/upload/v12345678/${req.file.originalname}` : 'https://res.cloudinary.com/demo/image/upload/v12345678/delivery_proof.jpg';

    donation.status = 'COMPLETED';
    donation.deliveryProofImage = proofUrl;
    await donation.save();

    // Release volunteer availability
    await VolunteerProfile.findOneAndUpdate(
      { user: donation.assignedVolunteer },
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

const cancelDonation = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    // Ensure user is the donor
    if (donation.donor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You are not authorized to cancel this donation' });
    }

    // Check if donation is already picked up/completed
    if (['PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED'].includes(donation.status)) {
      return res.status(400).json({ message: 'Donation has already been picked up or completed and cannot be cancelled' });
    }

    donation.status = 'CANCELLED';
    await donation.save();

    // Release volunteer availability if assigned
    if (donation.assignedVolunteer) {
      await VolunteerProfile.findOneAndUpdate(
        { user: donation.assignedVolunteer },
        { isAvailable: true }
      );
    }

    // Notify assigned NGO/volunteer if applicable via WebSockets
    if (req.io) {
      const msg = {
        donationId: donation._id,
        status: 'CANCELLED',
        foodName: donation.foodName,
        message: `Donation "${donation.foodName}" has been cancelled by the donor.`
      };
      if (donation.assignedNGO) {
        req.io.to(`ngo_room_${donation.assignedNGO}`).emit('DONATION_STATUS_UPDATED', msg);
      }
      if (donation.assignedVolunteer) {
        req.io.to(`volunteer_room_${donation.assignedVolunteer}`).emit('DONATION_STATUS_UPDATED', msg);
      }
    }

    res.json({ message: 'Donation cancelled successfully', donation });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createDonation,
  getDonations,
  getDonationById,
  requestDonation,
  assignVolunteer,
  startTracking,
  markPickedUp,
  markDelivered,
  cancelDonation
};
