const mongoose = require('mongoose');
require('dotenv').config();

async function seed() {
  const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/finaldb';
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to DB for seeding');

  const User = require('../models/User');
  const Restaurant = require('../models/Restaurant');
  const Menu = require('../models/Menu');

  try {
    // Create a restaurant owner user
    const owner = new User({ fullName: 'Seed Owner', email: 'seedowner@example.com', password: 'password', role: 'restaurant_owner' });
    await owner.save();

    // Create a restaurant in Matara
    const rest = await Restaurant.create({
      name: 'Seeded Matara Rest',
      owner: owner._id,
      ownerName: owner.fullName,
      description: 'Seeded restaurant for testing',
      address: { street: 'Main St', city: 'Matara' },
      location: 'Main St, Matara',
      isActive: true,
      approvalStatus: 'approved'
    });

    // Create menus with various prices
    await Menu.create({ owner: owner._id, restaurant: rest._id, name: 'Budget Meal', subCategory: 'Rice', price: 150, discount: 0, finalPrice: 150, availability: 'Available' });
    await Menu.create({ owner: owner._id, restaurant: rest._id, name: 'Premium Meal', subCategory: 'Kottu', price: 350, discount: 0, finalPrice: 350, availability: 'Available' });

    console.log('Seeding complete');
  } catch (err) {
    console.error('Seeding error', err);
  } finally {
    mongoose.disconnect();
  }
}

seed();
