const mongoose = require('mongoose');

const violationSchema = new mongoose.Schema(
  {
    reportedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    reportedUserRole: {
      type: String,
      required: true
    },
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      required: true
    },
    reason: {
      type: String,
      required: true
    },
    actionTaken: {
      type: String,
      enum: ['WARNING', 'PERMANENT_SUSPENSION'],
      required: true
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    reviewedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Violation', violationSchema);
