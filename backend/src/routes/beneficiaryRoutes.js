const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  addBeneficiary,
  getBeneficiaries,
  updateBeneficiary,
  deleteBeneficiary
} = require('../controllers/beneficiaryController');

router.use(protect);
router.use(authorize('ngo_admin'));

router.route('/')
  .post(addBeneficiary)
  .get(getBeneficiaries);

router.route('/:id')
  .put(updateBeneficiary)
  .delete(deleteBeneficiary);

module.exports = router;
