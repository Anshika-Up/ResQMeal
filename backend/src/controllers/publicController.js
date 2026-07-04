const Donation = require('../models/Donation');
const NGOProfile = require('../models/NGOProfile');
const VolunteerProfile = require('../models/VolunteerProfile');

// Helper to parse numeric values out of quantity strings (e.g. "Serves 50 people" -> 50)
const parseQuantity = (qtyStr) => {
  if (!qtyStr) return 0;
  const match = qtyStr.match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
};

/**
 * @desc    Get aggregate stats for landing page
 * @route   GET /api/public/impact/stats
 * @access  Public
 */
exports.getImpactStats = async (req, res, next) => {
  try {
    const completedDonations = await Donation.find({ status: 'COMPLETED' }, 'quantity');
    const successfulRescues = completedDonations.length;
    const mealsRescued = completedDonations.reduce((sum, d) => sum + parseQuantity(d.quantity), 0);

    const verifiedNGOs = await NGOProfile.countDocuments({ status: 'VERIFIED' });
    const activeVolunteers = await VolunteerProfile.countDocuments({ status: 'APPROVED' });

    const totalMissions = await Donation.countDocuments({ 
      status: { $in: ['COMPLETED', 'INTERRUPTED', 'CANCELLED'] } 
    });
    const rescueSuccessRate = totalMissions > 0 
      ? Math.round((successfulRescues / totalMissions) * 100) 
      : 100;

    res.json({
      mealsRescued,
      successfulRescues,
      verifiedNGOs,
      activeVolunteers,
      rescueSuccessRate
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get monthly metrics for the past 6 months
 * @route   GET /api/public/impact/monthly
 * @access  Public
 */
exports.getMonthlyImpact = async (req, res, next) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const completed = await Donation.find({
      status: 'COMPLETED',
      updatedAt: { $gte: sixMonthsAgo }
    }, 'quantity updatedAt');

    // Create target bins for last 6 months in chronological order
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const monthName = d.toLocaleString('default', { month: 'short' });
      months.push({
        month: monthName,
        year: d.getFullYear(),
        monthNum: d.getMonth(),
        mealsRescued: 0,
        successfulDeliveries: 0
      });
    }

    // Populate data
    completed.forEach(d => {
      const date = new Date(d.updatedAt);
      const m = date.getMonth();
      const y = date.getFullYear();
      const target = months.find(item => item.monthNum === m && item.year === y);
      if (target) {
        target.mealsRescued += parseQuantity(d.quantity);
        target.successfulDeliveries += 1;
      }
    });

    // Calculate MoM growth for mealsRescued
    for (let i = 0; i < months.length; i++) {
      if (i === 0) {
        months[i].growth = 0;
      } else {
        const prev = months[i-1].mealsRescued;
        const curr = months[i].mealsRescued;
        months[i].growth = prev > 0 ? Math.round(((curr - prev) / prev) * 100) : 0;
      }
    }

    const responseData = months.map(m => ({
      month: m.month,
      mealsRescued: m.mealsRescued,
      successfulDeliveries: m.successfulDeliveries,
      growth: m.growth
    }));

    res.json(responseData);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get distribution metrics by food category
 * @route   GET /api/public/impact/categories
 * @access  Public
 */
exports.getCategoryImpact = async (req, res, next) => {
  try {
    const completed = await Donation.find({ status: 'COMPLETED' }, 'category quantity');
    const categories = {};
    let totalMeals = 0;

    completed.forEach(d => {
      const cat = d.category || 'Other';
      const qty = parseQuantity(d.quantity);
      if (!categories[cat]) {
        categories[cat] = {
          category: cat,
          mealsRescued: 0,
          deliveriesCount: 0
        };
      }
      categories[cat].mealsRescued += qty;
      categories[cat].deliveriesCount += 1;
      totalMeals += qty;
    });

    const responseData = Object.values(categories).map(c => ({
      ...c,
      percentage: totalMeals > 0 ? Math.round((c.mealsRescued / totalMeals) * 100) : 0
    }));

    res.json(responseData);
  } catch (error) {
    next(error);
  }
};
