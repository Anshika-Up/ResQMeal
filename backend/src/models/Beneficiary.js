const mongoose = require('mongoose');

const beneficiarySchema = new mongoose.Schema(
  {
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    name: {
      type: String,
      required: [true, 'Please provide the beneficiary name (e.g., Hope Shelter)'],
      trim: true
    },
    contactPerson: {
      type: String,
      required: [true, 'Please provide a contact person name']
    },
    phoneNumber: {
      type: String,
      required: [true, 'Please provide a contact number']
    },
    address: {
      type: String,
      required: [true, 'Please provide the delivery address']
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Coordinates are required for navigation']
      }
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

beneficiarySchema.index({ 'location': '2dsphere' });

module.exports = mongoose.model('Beneficiary', beneficiarySchema);
