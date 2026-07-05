const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { upload } = require('../config/cloudinary');
const {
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
} = require('../controllers/volunteerController');

router.use(protect);
router.use(authorize('volunteer'));

router.route('/profile')
  .get(getVolunteerProfile)
  .put(updateVolunteerProfile);

router.get('/deliveries', getVolunteerDeliveries);
router.post('/deliveries/:id/accept', acceptAssignment);
router.post('/deliveries/:id/decline', declineAssignment);
router.post('/deliveries/:id/start-journey', startJourney);
router.post('/deliveries/:id/pickup', upload.array('proofImages', 5), pickUpFood);
router.post('/deliveries/:id/deliver', upload.array('proofImages', 5), completeDelivery);
router.post('/deliveries/:id/cancel', upload.array('proofImages', 5), interruptDelivery);

router.get('/notifications', getNotifications);
router.put('/notifications/read-all', markAllNotificationsRead);
router.put('/notifications/:id/read', markNotificationRead);

module.exports = router;
