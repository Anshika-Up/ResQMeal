const express = require('express');
const router = express.Router();
const { getImpactStats, getMonthlyImpact, getCategoryImpact } = require('../controllers/publicController');

router.get('/impact/stats', getImpactStats);
router.get('/impact/monthly', getMonthlyImpact);
router.get('/impact/categories', getCategoryImpact);

module.exports = router;
