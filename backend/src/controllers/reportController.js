const Report = require('../models/Report');

/**
 * @desc    Submit a report against a donor
 * @route   POST /api/reports
 * @access  Private (NGO Admin only)
 */
const createReport = async (req, res, next) => {
  try {
    const { reportedUser, donationId, description } = req.body;

    if (!reportedUser || !description) {
      return res.status(400).json({ message: 'Reported user and description are required' });
    }

    const photos = req.files ? req.files.map(file => file.path) : [];

    const report = await Report.create({
      reporter: req.user._id,
      reportedUser,
      donationId,
      description,
      photos
    });

    res.status(201).json({ message: 'Report submitted successfully for admin review', report });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReport
};
