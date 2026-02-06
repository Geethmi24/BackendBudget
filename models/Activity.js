const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userType: {
    type: String,
    enum: ['customer', 'restaurant_owner', 'admin'],
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  userEmail: {
    type: String,
    required: true
  },
  activityType: {
    type: String,
    enum: [
      'login',
      'logout',
      'profile_update',
      'order_placed',
      'order_cancelled',
      'review_posted',
      'favorite_added',
      'favorite_removed',
      'restaurant_created',
      'restaurant_updated',
      'restaurant_deleted',
      'menu_updated',
      'meal_added',
      'meal_deleted',
      'meal_updated',
      'password_changed',
      'account_deleted',
      'other'
    ],
    required: true
  },
  description: {
    type: String,
    required: true
  },
  relatedId: {
    type: mongoose.Schema.Types.ObjectId,
    description: 'ID of the related resource (order, restaurant, meal, etc.)'
  },
  relatedType: {
    type: String,
    description: 'Type of related resource (order, restaurant, meal, etc.)'
  },
  ipAddress: {
    type: String
  },
  status: {
    type: String,
    enum: ['success', 'failed', 'pending'],
    default: 'success'
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    description: 'Additional data about the activity'
  }
}, { timestamps: true });

// Create indexes for better query performance
activitySchema.index({ userId: 1, createdAt: -1 });
activitySchema.index({ userType: 1, createdAt: -1 });
activitySchema.index({ activityType: 1 });
activitySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
