const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { upload } = require('../config/cloudinary');
const {
  createDonation,
  getDonations,
  getDonationById,
  requestDonation,
  assignVolunteer,
  startTracking,
  markPickedUp,
  markDelivered,
  cancelDonation
} = require('../controllers/donationController');

// All donation endpoints require authentication
router.use(protect);

router.route('/')
  .post(authorize('donor'), upload.array('images', 5), createDonation)
  .get(getDonations);

router.route('/:id')
  .get(getDonationById);

router.post('/:id/cancel', authorize('donor'), cancelDonation);
router.post('/:id/request', authorize('ngo_admin'), requestDonation);
router.post('/:id/assign-volunteer', authorize('ngo_admin'), assignVolunteer);
router.post('/:id/start-journey', authorize('volunteer'), startTracking);
router.post('/:id/pickup', authorize('volunteer'), upload.single('proofImage'), markPickedUp);
router.post('/:id/deliver', authorize('volunteer'), upload.single('proofImage'), markDelivered);

module.exports = router;
