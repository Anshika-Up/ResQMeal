const Beneficiary = require('../models/Beneficiary');

/**
 * @desc    Add a beneficiary to the NGO's database
 * @route   POST /api/beneficiaries
 * @access  Private (NGO Admin only)
 */
const addBeneficiary = async (req, res, next) => {
  try {
    const { name, contactPerson, phoneNumber, address, latitude, longitude } = req.body;

    if (!name || !contactPerson || !phoneNumber || !address || !latitude || !longitude) {
      return res.status(400).json({ message: 'All fields including coordinates are required' });
    }

    const beneficiary = await Beneficiary.create({
      ngo: req.user._id,
      name,
      contactPerson,
      phoneNumber,
      address,
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)]
      }
    });

    res.status(201).json(beneficiary);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all active/inactive beneficiaries for the NGO
 * @route   GET /api/beneficiaries
 * @access  Private (NGO Admin only)
 */
const getBeneficiaries = async (req, res, next) => {
  try {
    const beneficiaries = await Beneficiary.find({ ngo: req.user._id }).sort({ createdAt: -1 });
    res.json(beneficiaries);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a beneficiary details
 * @route   PUT /api/beneficiaries/:id
 * @access  Private (NGO Admin only)
 */
const updateBeneficiary = async (req, res, next) => {
  try {
    const { name, contactPerson, phoneNumber, address, latitude, longitude, isActive } = req.body;

    const beneficiary = await Beneficiary.findOne({ _id: req.params.id, ngo: req.user._id });
    if (!beneficiary) {
      return res.status(404).json({ message: 'Beneficiary not found in your database' });
    }

    beneficiary.name = name || beneficiary.name;
    beneficiary.contactPerson = contactPerson || beneficiary.contactPerson;
    beneficiary.phoneNumber = phoneNumber || beneficiary.phoneNumber;
    beneficiary.address = address || beneficiary.address;
    beneficiary.isActive = isActive !== undefined ? isActive : beneficiary.isActive;

    if (latitude && longitude) {
      beneficiary.location = {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)]
      };
    }

    await beneficiary.save();
    res.json(beneficiary);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a beneficiary from database
 * @route   DELETE /api/beneficiaries/:id
 * @access  Private (NGO Admin only)
 */
const deleteBeneficiary = async (req, res, next) => {
  try {
    const beneficiary = await Beneficiary.findOneAndDelete({ _id: req.params.id, ngo: req.user._id });
    if (!beneficiary) {
      return res.status(404).json({ message: 'Beneficiary not found in your database' });
    }
    res.json({ message: 'Beneficiary record deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addBeneficiary,
  getBeneficiaries,
  updateBeneficiary,
  deleteBeneficiary
};
