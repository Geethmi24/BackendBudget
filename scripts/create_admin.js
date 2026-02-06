const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
require('dotenv').config();

const createAdminUser = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/finaldb', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('📦 MongoDB connected');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@budgetbites.com' });
    if (existingAdmin) {
      console.log('✅ Admin user already exists');
      await mongoose.connection.close();
      return;
    }

    // Create admin user
    const adminUser = new User({
      fullName: 'Admin User',
      email: 'admin@budgetbites.com',
      password: 'admin123456',
      role: 'admin'
    });

    await adminUser.save();
    console.log('✅ Admin user created successfully');
    console.log('📧 Email: admin@budgetbites.com');
    console.log('🔐 Password: admin123456');

    await mongoose.connection.close();
  } catch (err) {
    console.error('❌ Error creating admin user:', err);
    process.exit(1);
  }
};

createAdminUser();
