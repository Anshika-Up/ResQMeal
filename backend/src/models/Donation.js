const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema(
  {
    foodName: {
      type: String,
      required: [true, 'Please provide the food item name'],
      trim: true
    },
    quantity: {
      type: String,
      required: [true, 'Please specify the quantity (e.g., \"Serves 50 people\", \"20 kg\")']
    },
    expiryTime: {
      type: Date,
      required: [true, 'Please specify the food expiry time']
    },
    images: [
      {
        type: String // Cloudinary secure_url strings
      }
    ],
    pickupLocation: {
      address: {
        type: String,
        required: [true, 'Please provide a text address']
      },
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Coordinates (long, lat) are required']
      }
    },
    status: {
      type: String,
      enum: [
        'AVAILABLE',
        'REQUESTED',
        'LOCKED',
        'VOLUNTEER_ASSIGNED',
        'LIVE_TRACKING_STARTED',
        'PICKED_UP',
        'IN_TRANSIT',
        'DELIVERED',
        'COMPLETED',
        'CANCELLED',
        'EXPIRED',
        'INTERRUPTED'
      ],
      default: 'AVAILABLE'
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    assignedNGO: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    assignedBeneficiary: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Beneficiary'
    },
    pickupProofImages: [{ type: String }],   // Array of Cloudinary URLs uploaded at pickup stage
    deliveryProofImages: [{ type: String }],  // Array of Cloudinary URLs uploaded at delivery stage
    // Keep track of which NGOs requested this pickup
    requestedByNGOs: [
      {
        ngo: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        requestedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],
    // Extended form fields
    category: { type: String, trim: true },
    isVeg:    { type: Boolean },
    description: { type: String, trim: true },
    pickupTime: { type: Date },
    altPhone:   { type: String, trim: true },
    specialInstructions: { type: String, trim: true },
    
    // Volunteer delivery tracking fields
    declineReason: { type: String },
    cancellationReason: { type: String },
    cancellationProofImages: [{ type: String }],
    cancellationReviewed: { type: Boolean, default: false },
    cancellationReviewDecision: { type: String, enum: ['VALID', 'DONOR_FAULT', 'VOLUNTEER_FAULT'] },
    cancellationReviewNotes: { type: String },
    deliveryTimeline: [
      {
        status: { type: String, required: true },
        message: { type: String, required: true },
        timestamp: { type: Date, default: Date.now }
      }
    ]
  },
  {
    timestamps: true
  }
);

// Create 2dsphere index for location queries
donationSchema.index({ 'pickupLocation': '2dsphere' });

module.exports = mongoose.model('Donation', donationSchema);
