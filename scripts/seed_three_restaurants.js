const mongoose = require('mongoose');
require('dotenv').config();

async function seed() {
  const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/finaldb';
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to DB for seeding 3 restaurants');

  const User = require('../models/User');
  const Restaurant = require('../models/Restaurant');
  const Menu = require('../models/Menu');

  try {
    // Create 3 restaurant owners and restaurants in Matara with affordable menu items
    const owners = [];
    for (let i = 1; i <= 3; i++) {
      const email = `seedowner${Date.now()}${i}@example.com`;
      const owner = new User({ fullName: `Seed Owner ${i}`, email, password: 'password', role: 'restaurant_owner' });
      await owner.save();
      owners.push(owner);

      const rest = await Restaurant.create({
        name: `Seeded Matara Rest ${i}`,
        owner: owner._id,
        ownerName: owner.fullName,
        description: 'Seeded restaurant for testing',
        address: { street: `Street ${i}`, city: 'Matara' },
        location: `Street ${i}, Matara`,
        isActive: true,
        approvalStatus: 'approved'
      });

      // Add one cheap menu item <= 1000
      await Menu.create({ owner: owner._id, restaurant: rest._id, name: `Budget Item ${i}`, subCategory: 'Rice', price: 1000 - (i * 100), discount: 0, finalPrice: 1000 - (i * 100), availability: 'Available' });
    }

    console.log('Seeding of 3 restaurants complete');
  } catch (err) {
    console.error('Seeding error', err);
  } finally {
    mongoose.disconnect();
  }
}

seed();
