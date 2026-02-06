const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

// Admin customers protection middleware
const protectAdmin = (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Not authorized to access this route' 
      });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.admin = decoded;
      
      if (!req.admin || !req.admin.id) {
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid admin token' 
        });
      }
    } catch (error) {
      return res.status(401).json({ 
        success: false, 
        message: 'Token is invalid or expired' 
      });
    }
    
    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false, 
      message: 'Not authorized to access this route' 
    });
  }
};

// GET all customers
router.get('/', protectAdmin, async (req, res) => {
  try {
    const customers = await User.find({ role: 'customer' })
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: customers
    });
  } catch (err) {
    console.error('Get customers error', err);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching customers', 
      error: err.message 
    });
  }
});

// GET single customer
router.get('/:id', protectAdmin, async (req, res) => {
  try {
    const customer = await User.findById(req.params.id).select('-password');
    
    if (!customer || customer.role !== 'customer') {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    res.json({
      success: true,
      data: customer
    });
  } catch (err) {
    console.error('Get customer error', err);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching customer', 
      error: err.message 
    });
  }
});

// UPDATE customer
router.put('/:id', protectAdmin, async (req, res) => {
  try {
    const { fullName, email, phone, address } = req.body;

    let customer = await User.findById(req.params.id);
    
    if (!customer || customer.role !== 'customer') {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Check if email is already taken by another user
    if (email && email !== customer.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email already in use'
        });
      }
    }

    // Update fields
    if (fullName) customer.fullName = fullName;
    if (email) customer.email = email;
    if (phone) customer.phone = phone;
    if (address) customer.address = address;

    await customer.save();

    res.json({
      success: true,
      message: 'Customer updated successfully',
      data: customer
    });
  } catch (err) {
    console.error('Update customer error', err);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating customer', 
      error: err.message 
    });
  }
});

// DELETE customer
router.delete('/:id', protectAdmin, async (req, res) => {
  try {
    const customer = await User.findById(req.params.id);
    
    if (!customer || customer.role !== 'customer') {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Customer deleted successfully'
    });
  } catch (err) {
    console.error('Delete customer error', err);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting customer', 
      error: err.message 
    });
  }
});

module.exports = router;
