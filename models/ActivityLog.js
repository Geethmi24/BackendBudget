const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, required: true },
  userRole: { type: String, enum: ['customer', 'restaurant_owner', 'admin'], required: true },
  action: { type: String, required: true },
  actionType: { type: String, enum: ['create', 'read', 'update', 'delete'], required: true },
  entityType: { type: String, required: true },
  entityId: { type: mongoose.Schema.Types.ObjectId },
  entityName: { type: String },
  details: { type: mongoose.Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now }
}, {
  timestamps: false
});

ActivityLogSchema.index({ userId: 1, timestamp: -1 });
ActivityLogSchema.index({ userRole: 1, timestamp: -1 });

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
