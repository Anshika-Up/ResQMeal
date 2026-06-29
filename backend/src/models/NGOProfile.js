const mongoose = require('mongoose');

const ngoProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    ngoName: {
      type: String,
      required: [true, 'Please provide the NGO registration name'],
      trim: true
    },
    registrationNumber: {
      type: String,
      required: [true, 'Please provide NGO government registration/tax ID number'],
      unique: true
    },
    registrationDocuments: [
      {
        type: String // URLs to Cloudinary for uploaded documents
      }
    ],
    status: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'REJECTED'],
      default: 'PENDING'
    },
    serviceRadiusKm: {
      type: Number,
      default: 10,
      min: [1, 'Service radius must be at least 1 km']
    },
    isActive: {
      type: Boolean,
      default: true
    },
    isAcceptingDonations: {
      type: Boolean,
      default: true
    },
    address: {
      type: String,
      required: [true, 'NGO office address is required']
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'NGO coordinates are required']
      }
    }
  },
  {
    timestamps: true
  }
);

ngoProfileSchema.index({ 'location': '2dsphere' });

module.exports = mongoose.model('NGOProfile', ngoProfileSchema);
