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
  warnVolunteer,
  suspendVolunteer,
  getNGOAnalytics,
  verifyNGO,
  reviewInterruption
} = require('../controllers/ngoController');

const { upload } = require('../config/cloudinary');

// Public route: get NGOs (used by volunteers to register under an NGO)
router.get('/', getNGOs);

// NGO Admin protected routes
router.get('/profile', protect, authorize('ngo_admin'), getNGOProfile);
router.put('/profile', protect, authorize('ngo_admin'), upload.array('documents', 5), updateNGOProfile);
router.get('/volunteers', protect, authorize('ngo_admin'), getVolunteers);
router.put('/volunteers/:id/status', protect, authorize('ngo_admin'), updateVolunteerStatus);
router.post('/volunteers/:id/warn', protect, authorize('ngo_admin'), warnVolunteer);
router.post('/volunteers/:id/suspend', protect, authorize('ngo_admin'), suspendVolunteer);
router.get('/analytics', protect, authorize('ngo_admin'), getNGOAnalytics);
router.post('/deliveries/:id/review-interruption', protect, authorize('ngo_admin'), reviewInterruption);

// Super Admin protected route: verify NGO
router.post('/:ngoId/verify', protect, authorize('super_admin'), verifyNGO);

module.exports = router;
