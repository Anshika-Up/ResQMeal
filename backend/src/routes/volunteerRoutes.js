const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  getVolunteerProfile,
  updateVolunteerProfile,
  getVolunteerDeliveries
} = require('../controllers/volunteerController');

router.use(protect);
router.use(authorize('volunteer'));

router.route('/profile')
  .get(getVolunteerProfile)
  .put(updateVolunteerProfile);

router.get('/deliveries', getVolunteerDeliveries);

module.exports = router;
