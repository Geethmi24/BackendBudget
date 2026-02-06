 const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  menuId: { type: mongoose.Schema.Types.ObjectId, ref: 'Meal', required: true },
  menuName: { type: String, required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  customerName: { type: String, required: true },
  quantity: { type: Number, default: 1, min: 1 },
  unitPrice: { type: Number, default: 0, min: 0 },
  totalPrice: { type: Number, default: 0, min: 0 },
  status: {
    type: String,
    enum: ['pending', 'approved', 'in_process', 'completed', 'rejected'],
    default: 'pending'
  }
  ,
  rejectionReason: { type: String, default: '' },
  completedAt: { type: Date, default: null }
}, {
  timestamps: true
});

module.exports = mongoose.model('Order', OrderSchema);