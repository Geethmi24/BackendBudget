 const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  ownerName: {
    type: String,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  address: {
    street: String,
    city: {
      type: String,
      default: 'Matara'
    },
    postalCode: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  // Human-friendly plain location string (duplicates address.street for convenience)
  location: {
    type: String,
    trim: true
  },
  contact: {
    phone: String,
    email: String
  },
  cuisineType: [String],
  openingHours: {
    monday: { open: String, close: String },
    tuesday: { open: String, close: String },
    wednesday: { open: String, close: String },
    thursday: { open: String, close: String },
    friday: { open: String, close: String },
    saturday: { open: String, close: String },
    sunday: { open: String, close: String }
  },
  images: [String],
  // Primary photo URL for quick access/display
  photoURL: {
    type: String,
    trim: true,
    default: ''
  },
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },
  budgetRange: {
    min: Number,
    max: Number
  },
  isActive: {
    type: Boolean,
    default: true
  },
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  adminMessage: {
    type: String,
    trim: true
  },
  features: {
    hasDelivery: { type: Boolean, default: false },
    hasTakeaway: { type: Boolean, default: true },
    hasParking: { type: Boolean, default: false },
    isVeg: { type: Boolean, default: false }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Restaurant', restaurantSchema);