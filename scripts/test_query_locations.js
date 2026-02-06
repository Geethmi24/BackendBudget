const mongoose = require('mongoose');
require('dotenv').config();

async function test() {
  const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/finaldb';
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to DB for test query');
  const Menu = require('../models/Menu');
  const Restaurant = require('../models/Restaurant');

  const budget = 1000;
  const menus = await Menu.find({ availability: 'Available', price: { $lte: budget } }).populate('restaurant', 'name location address').lean();
  console.log('Found menus count:', menus.length);

  const byRest = {};
  const resolved = await Promise.all(menus.map(async (m) => {
    if (m.restaurant) return m.restaurant;
    if (m.owner) {
      const r = await Restaurant.findOne({ owner: m.owner, isActive: true }).lean();
      return r || null;
    }
    return null;
  }));

  resolved.forEach(r => {
    if (!r) return;
    const city = (r.address && r.address.city) || '';
    if (!city || String(city).toLowerCase().indexOf('matara') === -1) return;
    const loc = (r.location && r.location.trim()) || (r.address && (r.address.street || r.address.city)) || '';
    const id = String(r._id);
    if (!byRest[id]) byRest[id] = { value: id, label: `${r.name} — ${loc}`, loc };
  });

  const list = Object.values(byRest);
  console.log('Locations list:', JSON.stringify(list, null, 2));
  mongoose.disconnect();
}

test();
