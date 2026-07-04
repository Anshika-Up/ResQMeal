const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { upload } = require('../config/cloudinary');
const { createReport } = require('../controllers/reportController');

router.post(
  '/',
  protect,
  authorize('ngo_admin'),
  upload.array('proofImages', 3), // Max 3 images
  createReport
);

module.exports = router;
