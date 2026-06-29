const express = require('express');
const router = express.Router();
const { adminAuth } = require('../middleware/adminMiddleware');
const { 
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
} = require('../controllers/adminController');

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard data
// @access  Private/Admin
router.get('/dashboard', adminAuth, getDashboardStats);

// @route   GET /api/admin/ngos/pending
// @desc    Get pending NGOs
// @access  Private/Admin
router.get('/ngos/pending', adminAuth, getPendingNGOs);

// @route   PUT /api/admin/ngos/:id/verify
// @desc    Approve or Reject an NGO
// @access  Private/Admin
router.put('/ngos/:id/verify', adminAuth, verifyNGO);

// @route   GET /api/admin/ngos/registered
// @desc    Get all verified NGOs with stats
// @access  Private/Admin
router.get('/ngos/registered', adminAuth, getRegisteredNGOs);

// @route   GET /api/admin/donors/registered
// @desc    Get all registered donors with stats
// @access  Private/Admin
router.get('/donors/registered', adminAuth, getRegisteredDonors);

// @route   GET /api/admin/reports/pending
// @desc    Get all pending reports
// @access  Private/Admin
router.get('/reports/pending', adminAuth, getPendingReports);

// @route   PUT /api/admin/reports/:id/resolve
// @desc    Resolve a report (Approve/Reject)
// @access  Private/Admin
router.put('/reports/:id/resolve', adminAuth, resolveReport);

// @route   GET /api/admin/donations/monitoring
// @desc    Get all donations for monitoring
// @access  Private/Admin
router.get('/donations/monitoring', adminAuth, getAllDonations);

// @route   GET /api/admin/analytics/advanced
// @desc    Get advanced analytics for the dashboard
// @access  Private/Admin
router.get('/analytics/advanced', adminAuth, getAdvancedAnalytics);

// Notification Routes
router.get('/notifications', adminAuth, getNotifications);
router.put('/notifications/read-all', adminAuth, markAllNotificationsAsRead);
router.put('/notifications/:id/read', adminAuth, markNotificationAsRead);

module.exports = router;
