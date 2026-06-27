const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  getNGOs,
  getNGOProfile,
  updateNGOProfile,
  getVolunteers,
  updateVolunteerStatus,
  getNGOAnalytics,
  verifyNGO
} = require('../controllers/ngoController');

// Public route: get NGOs (used by volunteers to register under an NGO)
router.get('/', getNGOs);

// NGO Admin protected routes
router.get('/profile', protect, authorize('ngo_admin'), getNGOProfile);
router.put('/profile', protect, authorize('ngo_admin'), updateNGOProfile);
router.get('/volunteers', protect, authorize('ngo_admin'), getVolunteers);
router.post('/volunteers/:volunteerId/status', protect, authorize('ngo_admin'), updateVolunteerStatus);
router.get('/analytics', protect, authorize('ngo_admin'), getNGOAnalytics);

// Super Admin protected route: verify NGO
router.post('/:ngoId/verify', protect, authorize('super_admin'), verifyNGO);

module.exports = router;
