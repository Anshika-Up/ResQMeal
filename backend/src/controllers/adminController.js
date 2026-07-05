const User = require('../models/User');
const NGOProfile = require('../models/NGOProfile');
const Donation = require('../models/Donation');
const Report = require('../models/Report');
const Violation = require('../models/Violation');
const VolunteerProfile = require('../models/VolunteerProfile');
const Beneficiary = require('../models/Beneficiary');
const Notification = require('../models/Notification');
const sendEmail = require('../utils/sendEmail');

/**
 * @desc    Get dashboard statistics for Super Admin
 * @route   GET /api/admin/dashboard
 * @access  Private/Admin
 */
const getDashboardStats = async (req, res, next) => {
  try {
    // 1. Get user counts by role
    const totalNGOs = await NGOProfile.countDocuments({ status: 'VERIFIED' });
    const totalDonors = await User.countDocuments({ role: 'donor' });
    const totalVolunteers = await User.countDocuments({ role: 'volunteer' });

    // 2. Pending NGOs (NGOProfiles where status is PENDING)
    const pendingNGOs = await NGOProfile.countDocuments({ status: 'PENDING' });

    // 3. Total Donations and Completed Deliveries
    const totalDonations = await Donation.countDocuments();
    const completedDeliveries = await Donation.countDocuments({ 
      status: { $in: ['COMPLETED', 'DELIVERED'] } 
    });

    const activeDonations = await Donation.countDocuments({
      status: { $nin: ['COMPLETED', 'CANCELLED', 'EXPIRED'] }
    });

    // 4. Pending Reports
    const pendingReports = await Report.countDocuments({ status: 'PENDING_REVIEW' });

    // 5. Total Meals Rescued
    const allDonations = await Donation.find({}).select('quantity');
    let totalMealsRescued = 0;
    allDonations.forEach(donation => {
      if (donation.quantity) {
        const match = donation.quantity.match(/\d+/);
        if (match) totalMealsRescued += parseInt(match[0], 10);
      }
    });

    // 4. Aggregations for charts
    // Donation Status Breakdown
    const donationStatusDistribution = await Donation.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          name: '$_id',
          value: '$count',
          _id: 0
        }
      }
    ]);

    // Format final response
    res.json({
      metrics: {
        totalNGOs,
        pendingNGOs,
        totalDonors,
        totalVolunteers,
        totalDonations,
        completedDeliveries,
        activeDonations,
        pendingReports,
        totalMealsRescued
      },
      charts: {
        donationStatusDistribution: donationStatusDistribution.length > 0 ? donationStatusDistribution : [
          { name: 'AVAILABLE', value: 0 },
          { name: 'COMPLETED', value: 0 }
        ],
        userRoles: [
          { name: 'NGOs', value: totalNGOs },
          { name: 'Donors', value: totalDonors },
          { name: 'Volunteers', value: totalVolunteers }
        ]
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all pending NGO registrations
 * @route   GET /api/admin/ngos/pending
 * @access  Private/Admin
 */
const getPendingNGOs = async (req, res, next) => {
  try {
    const pendingNGOs = await NGOProfile.find({ status: 'PENDING' })
      .populate('user', 'name email phoneNumber profileImage')
      .sort({ createdAt: -1 });
    
    res.json(pendingNGOs);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve or Reject an NGO
 * @route   PUT /api/admin/ngos/:id/verify
 * @access  Private/Admin
 */
const verifyNGO = async (req, res, next) => {
  try {
    const { status } = req.body;
    
    if (!['VERIFIED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be VERIFIED or REJECTED.' });
    }

    const ngo = await NGOProfile.findById(req.params.id).populate('user');
    if (!ngo) {
      return res.status(404).json({ message: 'NGO Profile not found' });
    }

    if (status === 'REJECTED') {
      // 1. Send rejection email notification to NGO Admin first
      if (ngo.user && ngo.user.email) {
        const subject = `⚠️ Update on your NGO Registration with ResQMeal`;
        const htmlContent = `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
            <div style="text-align: center; border-bottom: 2px solid #ef4444; padding-bottom: 15px;">
              <h2 style="color: #ef4444; margin: 0;">Registration Rejected</h2>
            </div>
            <div style="padding-top: 20px;">
              <p>Dear <strong>${ngo.user.name}</strong>,</p>
              <p>We have reviewed the registration documents for your NGO, <strong>"${ngo.ngoName}"</strong>. Unfortunately, we were unable to verify your account credentials at this time, and your registration request has been rejected.</p>
              
              <p>For security and platform cleanliness, your pending account has been removed. You are welcome to register a new account with valid, high-resolution tax ID, government permits, or certificates.</p>
            </div>
            <div style="border-top: 1px solid #eee; padding-top: 15px; text-align: center; font-size: 11px; color: #999;">
              <p>ResQMeal Platform team.</p>
            </div>
          </div>
        `;

        await sendEmail({
          to: ngo.user.email,
          subject,
          html: htmlContent
        }).catch(err => console.error(`[Verification Rejection Email] Failed to email NGO Admin "${ngo.user.email}":`, err.message));
      }

      // 2. Delete User and NGOProfile records from database
      const userId = ngo.user?._id || ngo.user;
      await NGOProfile.findByIdAndDelete(req.params.id);
      if (userId) {
        await User.findByIdAndDelete(userId);
      }

      if (req.io) {
        req.io.emit('DATABASE_MUTATION', { entity: 'NGO', action: 'VERIFY', id: req.params.id, status: 'REJECTED' });
      }

      return res.json({ message: 'NGO registration successfully rejected and account deleted', status: 'REJECTED' });
    }

    // Otherwise: VERIFIED
    ngo.status = 'VERIFIED';
    ngo.isActive = true;
    ngo.isAcceptingDonations = true;
    await ngo.save();

    if (req.io) {
      req.io.emit('DATABASE_MUTATION', { entity: 'NGO', action: 'VERIFY', id: ngo._id, status: 'VERIFIED' });
    }

    // Send email notification to NGO Admin
    if (ngo.user && ngo.user.email) {
      const subject = `🎉 Congratulations! Your NGO has been verified on ResQMeal`;
      const htmlContent = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
          <div style="text-align: center; border-bottom: 2px solid #22c55e; padding-bottom: 15px;">
            <h2 style="color: #22c55e; margin: 0;">Registration Approved</h2>
          </div>
          <div style="padding-top: 20px;">
            <p>Dear <strong>${ngo.user.name}</strong>,</p>
            <p>We are thrilled to inform you that your NGO, <strong>"${ngo.ngoName}"</strong>, has been successfully verified by our administrators!</p>
            
            <p>Your account is now active, and you are fully authorized to claim available surplus food donations and assign rescue missions to your volunteer fleet.</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="http://localhost:3000/login" style="background-color: #22c55e; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Log in to NGO Dashboard</a>
            </div>
            
            <p>Thank you for your valuable partnership in combating hunger and rescuing surplus food!</p>
          </div>
          <div style="border-top: 1px solid #eee; padding-top: 15px; text-align: center; font-size: 11px; color: #999;">
            <p>ResQMeal Platform team.</p>
          </div>
        </div>
      `;

      await sendEmail({
        to: ngo.user.email,
        subject,
        html: htmlContent
      }).catch(err => console.error(`[Verification Email Alert] Failed to email NGO Admin "${ngo.user.email}":`, err.message));
    }

    res.json({ message: 'NGO has been VERIFIED', ngo });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all registered/verified NGOs with platform stats
 * @route   GET /api/admin/ngos/registered
 * @access  Private/Admin
 */
const getRegisteredNGOs = async (req, res, next) => {
  try {
    // Fetch all verified NGOs
    const verifiedNGOs = await NGOProfile.find({ status: 'VERIFIED' })
      .populate('user', 'name email phoneNumber profileImage accountStatus')
      .sort({ createdAt: -1 })
      .lean(); // Use lean() for faster performance as we will attach properties

    // Map over each NGO to fetch its concurrent statistics
    const ngosWithStats = await Promise.all(
      verifiedNGOs.map(async (ngo) => {
        // We only care about NGOs with a valid user reference
        if (!ngo.user) return ngo;
        
        const ngoUserId = ngo.user._id;

        // Run counts concurrently
        const [totalVolunteers, totalBeneficiaries, totalDonations] = await Promise.all([
          VolunteerProfile.countDocuments({ assignedNGO: ngoUserId }),
          Beneficiary.countDocuments({ ngo: ngoUserId }),
          Donation.countDocuments({ assignedNGO: ngoUserId })
        ]);

        return {
          ...ngo,
          stats: {
            totalVolunteers,
            totalBeneficiaries,
            totalDonationsHandled: totalDonations
          }
        };
      })
    );
    
    // Filter out any anomalous records where user might have been deleted but profile remains
    const validNGOs = ngosWithStats.filter(n => n.user);

    res.json(validNGOs);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all registered donors with their lifetime donations
 * @route   GET /api/admin/donors/registered
 * @access  Private/Admin
 */
const getRegisteredDonors = async (req, res, next) => {
  try {
    // Fetch all users with the 'donor' role
    const donors = await User.find({ role: 'donor' })
      .select('name email phoneNumber accountStatus profileImage createdAt')
      .sort({ createdAt: -1 })
      .lean();

    // Map over each donor to fetch their total lifetime donations
    const donorsWithStats = await Promise.all(
      donors.map(async (donor) => {
        const donations = await Donation.find({ donor: donor._id }).sort({ createdAt: -1 }).lean();

        let activeDonations = 0;
        let totalMeals = 0;

        donations.forEach(donation => {
          // Count active donations
          if (!['COMPLETED', 'CANCELLED', 'EXPIRED'].includes(donation.status)) {
            activeDonations++;
          }

          // Extract number from quantity string (e.g. "Serves 50 people" -> 50)
          if (donation.quantity) {
            const match = donation.quantity.match(/\d+/);
            if (match) {
              totalMeals += parseInt(match[0], 10);
            }
          }
        });

        const lastDonationDate = donations.length > 0 ? donations[0].createdAt : null;

        return {
          ...donor,
          donations,
          stats: {
            totalDonationsMade: donations.length,
            activeDonations,
            totalMeals,
            lastDonationDate
          }
        };
      })
    );
    
    res.json(donorsWithStats);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get pending reports
 * @route   GET /api/admin/reports/pending
 * @access  Private/Admin
 */
const getPendingReports = async (req, res, next) => {
  try {
    const reports = await Report.find({ status: 'PENDING_REVIEW' })
      .populate('reporter', 'name email role profileImage')
      .populate('reportedUser', 'name email role accountStatus profileImage')
      .populate('donationId', 'foodName quantity status pickupProofImage deliveryProofImage')
      .sort({ createdAt: 1 })
      .lean();

    res.json(reports);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Resolve a report (Two-Strike Policy)
 * @route   PUT /api/admin/reports/:id/resolve
 * @access  Private/Admin
 */
const resolveReport = async (req, res, next) => {
  try {
    const { action, adminNotes } = req.body; // action: 'APPROVE' or 'REJECT'
    const reportId = req.params.id;

    const report = await Report.findById(reportId);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    if (report.status !== 'PENDING_REVIEW') {
      return res.status(400).json({ message: 'Report has already been resolved' });
    }

    if (action === 'REJECT') {
      report.status = 'REJECTED';
      report.adminNotes = adminNotes;
      await report.save();
      return res.json({ message: 'Report rejected and closed' });
    }

    if (action === 'APPROVE') {
      report.status = 'APPROVED';
      report.adminNotes = adminNotes;
      await report.save();

      // Check violation history for the reported user
      const reportedUserId = report.reportedUser;
      const reportedUser = await User.findById(reportedUserId);

      if (!reportedUser) {
        return res.status(404).json({ message: 'Reported user no longer exists' });
      }

      const pastViolationsCount = await Violation.countDocuments({ reportedUserId });

      let actionTaken = 'WARNING';
      if (pastViolationsCount >= 1) {
        actionTaken = 'PERMANENT_SUSPENSION';
        // Strike 2: Suspend user
        reportedUser.accountStatus = 'SUSPENDED';
        await reportedUser.save();
      }

      // Create new Violation record
      const violation = new Violation({
        reportedUserId: reportedUserId,
        reportedUserRole: reportedUser.role,
        reportId: report._id,
        reason: report.description || 'Violation of platform guidelines',
        actionTaken: actionTaken,
        reviewedBy: req.user._id // The admin resolving it
      });

      await violation.save();

      // Dispatch Automated Email Notification
      try {
        if (actionTaken === 'WARNING') {
          await sendEmail({
            to: reportedUser.email,
            subject: '⚠️ Official Warning: ResQMeal Policy Violation',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
                <h2 style="color: #eab308;">Official Warning</h2>
                <p>Hello ${reportedUser.name},</p>
                <p>An official report against your account has been reviewed and verified by a platform administrator. This serves as your <strong>first official warning</strong>.</p>
                <p><strong>Reason:</strong> ${violation.reason}</p>
                ${adminNotes ? `<p><strong>Admin Notes:</strong> ${adminNotes}</p>` : ''}
                <p style="color: #dc2626; font-weight: bold; margin-top: 20px;">
                  Please be advised that ResQMeal operates on a strict Two-Strike policy. Any future verified offenses will result in the permanent suspension of your account.
                </p>
                <p>Thank you,<br/>ResQMeal Admin Team</p>
              </div>
            `
          });
        } else if (actionTaken === 'PERMANENT_SUSPENSION') {
          await sendEmail({
            to: reportedUser.email,
            subject: '🚫 Account Suspended: ResQMeal Policy Violation',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
                <h2 style="color: #dc2626;">Notice of Permanent Account Suspension</h2>
                <p>Hello ${reportedUser.name},</p>
                <p>An official report against your account has been reviewed and verified by a platform administrator. Because you already have a prior warning on record, your account has now been <strong>permanently suspended</strong> under our Two-Strike policy.</p>
                <p><strong>Reason:</strong> ${violation.reason}</p>
                ${adminNotes ? `<p><strong>Admin Notes:</strong> ${adminNotes}</p>` : ''}
                <p>You can no longer log in or participate on the ResQMeal platform.</p>
                <p>Thank you,<br/>ResQMeal Admin Team</p>
              </div>
            `
          });
        }
      } catch (emailError) {
        console.error('Failed to send violation email:', emailError);
        // We continue anyway, the action was already taken in DB
      }

      return res.json({ 
        message: 'Report verified and resolved.', 
        actionTaken 
      });
    }

    res.status(400).json({ message: 'Invalid action' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all donations for global monitoring
 * @route   GET /api/admin/donations/monitoring
 * @access  Private/Admin
 */
const getAllDonations = async (req, res, next) => {
  try {
    const donations = await Donation.find({})
      .populate('donor', 'name email profileImage phoneNumber')
      .populate('assignedNGO', 'name email phoneNumber')
      .populate('assignedVolunteer', 'name email phoneNumber')
      .sort({ createdAt: -1 })
      .lean();

    res.json(donations);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get advanced analytics for the dashboard
 * @route   GET /api/admin/analytics/advanced
 * @access  Private/Admin
 */
const getAdvancedAnalytics = async (req, res, next) => {
  try {
    // 1. User Roles Distribution
    const roleDistribution = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);
    
    // Format to recharts expected array
    const userRoles = roleDistribution.map(item => ({
      name: item._id === 'ngo_admin' ? 'NGOs' : 
            item._id === 'donor' ? 'Donors' : 
            item._id === 'volunteer' ? 'Volunteers' : 
            item._id === 'admin' || item._id === 'super_admin' ? 'Admins' : item._id,
      value: item.count
    }));

    // 2. Donation Status Distribution
    const statusDistribution = await Donation.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const donationStatuses = statusDistribution.map(item => ({
      name: item._id.replace(/_/g, ' '),
      value: item.count
    }));

    // 3. Dietary Preferences (Veg vs Non-Veg)
    const dietDistribution = await Donation.aggregate([
      { $group: { _id: '$isVeg', count: { $sum: 1 } } }
    ]);
    
    const dietStats = dietDistribution.map(item => ({
      name: item._id ? 'Vegetarian' : 'Non-Vegetarian',
      value: item.count
    }));

    // 4. Governance & Platform Health Metrics
    const totalReports = await Report.countDocuments();
    const resolvedReports = await Report.countDocuments({ status: { $ne: 'PENDING_REVIEW' } });
    const suspendedUsers = await User.countDocuments({ accountStatus: 'SUSPENDED' });
    
    const totalDonationsCount = await Donation.countDocuments();
    const completedDonationsCount = await Donation.countDocuments({ status: 'COMPLETED' });
    const successRate = totalDonationsCount > 0 
      ? Math.round((completedDonationsCount / totalDonationsCount) * 100) 
      : 0;

    res.json({
      metrics: {
        totalReports,
        resolvedReports,
        suspendedUsers,
        successRate
      },
      userRoles,
      donationStatuses,
      dietStats
    });

  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all notifications for the admin
 * @route   GET /api/admin/notifications
 * @access  Private/Admin
 */
const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50); // Get latest 50 for performance

    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });

    res.json({ notifications, unreadCount });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark a specific notification as read
 * @route   PUT /api/admin/notifications/:id/read
 * @access  Private/Admin
 */
const markNotificationAsRead = async (req, res, next) => {
  try {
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
 * @route   PUT /api/admin/notifications/read-all
 * @access  Private/Admin
 */
const markAllNotificationsAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getPendingNGOs,
  verifyNGO,
  getRegisteredNGOs,
  getRegisteredDonors,
  getPendingReports,
  resolveReport,
  getAllDonations,
  getAdvancedAnalytics,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
};
