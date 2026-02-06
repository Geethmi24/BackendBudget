const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: false },
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: false },
  text: { type: String, required: true },
  isRead: { type: Boolean, default: false },
}, { timestamps: { createdAt: 'createdAt' } });

module.exports = mongoose.model('Message', MessageSchema);
