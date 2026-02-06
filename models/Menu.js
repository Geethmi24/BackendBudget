const mongoose = require('mongoose');

// Menu item schema for storing individual menu entries in `menus` collection
const MenuSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' },
  // location snapshot at time of menu creation (human friendly)
  location: { type: String, trim: true, default: '' },
  // store restaurant name and owner name at time of creation for quick display
  restaurantName: { type: String, trim: true, default: '' },
  restaurantOwnerName: { type: String, trim: true, default: '' },
  name: { type: String, required: true },
  subCategory: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0 },
  finalPrice: { type: Number, required: true, min: 0 },
  availability: { type: String, enum: ['Available', 'Out of Stock'], default: 'Available' },
  description: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
}, {
  collection: 'menus'
});

module.exports = mongoose.model('Menu', MenuSchema);
