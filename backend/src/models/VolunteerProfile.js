const mongoose = require('mongoose');

const volunteerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    assignedNGO: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // Refers to the User model of the NGO Admin
      required: [true, 'Please select an NGO to join']
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'],
      default: 'PENDING'
    },
    isAvailable: {
      type: Boolean,
      default: false // Set to true after NGO approval and volunteer sets active status
    },
    identityProofUrl: {
      type: String
    },
    address: {
      type: String
    },
    age: {
      type: Number,
      required: [true, 'Age is required']
    },
    availability: {
      type: String,
      default: 'Flexible'
    },
    emergencyContact: {
      type: String,
      default: ''
    },
    motivation: {
      type: String
    },
    vehicleType: {
      type: String,
      enum: ['walking', 'bicycle', 'motorcycle', 'car', 'van'],
      default: 'motorcycle'
    },
    currentLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0]
      }
    },
    lastLocationUpdate: {
      type: Date
    },
    warnings: [
      {
        reason: { type: String, required: true },
        date: { type: Date, default: Date.now }
      }
    ],
    rejections: [
      {
        donationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation' },
        foodName: { type: String },
        reason: { type: String, required: true },
        date: { type: Date, default: Date.now },
        warned: { type: Boolean, default: false }
      }
    ],
    cancellationWarnings: [
      {
        reason: { type: String, required: true },
        date: { type: Date, default: Date.now }
      }
    ]
  },
  {
    timestamps: true
  }
);

volunteerProfileSchema.index({ 'currentLocation': '2dsphere' });

module.exports = mongoose.model('VolunteerProfile', volunteerProfileSchema);
