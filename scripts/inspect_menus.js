const mongoose = require('mongoose');
require('dotenv').config();

async function inspect() {
  const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/finaldb';
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to DB for inspect');
  // ensure related models are registered
  require('../models/Restaurant');
  require('../models/User');
  const Menu = require('../models/Menu');
  const menus = await Menu.find({}).populate('restaurant').lean();
  console.log('Menus:', JSON.stringify(menus, null, 2));
  mongoose.disconnect();
}

inspect();
