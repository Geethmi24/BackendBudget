const express = require('express');
const Menu = require('../models/Menu');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Admin menu protection middleware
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

// GET all menus (admin only)
router.get('/', protectAdmin, async (req, res) => {
  try {
    const menus = await Menu.find().sort({ createdAt: -1 });
    res.json({ success: true, data: menus });
  } catch (err) {
    console.error('Get menus error:', err);
    res.status(500).json({ success: false, message: 'Error fetching menus', error: err.message });
  }
});

// GET single menu
router.get('/:id', protectAdmin, async (req, res) => {
  try {
    const menu = await Menu.findById(req.params.id);
    if (!menu) {
      return res.status(404).json({ success: false, message: 'Menu not found' });
    }
    res.json({ success: true, data: menu });
  } catch (err) {
    console.error('Get menu error:', err);
    res.status(500).json({ success: false, message: 'Error fetching menu', error: err.message });
  }
});

// UPDATE menu
router.put('/:id', protectAdmin, async (req, res) => {
  try {
    const { name, subCategory, price, discount, availability, description } = req.body;

    const menu = await Menu.findById(req.params.id);
    if (!menu) {
      return res.status(404).json({ success: false, message: 'Menu not found' });
    }

    // Update fields
    if (name) menu.name = name;
    if (subCategory) menu.subCategory = subCategory;
    if (price !== undefined) menu.price = price;
    if (discount !== undefined) menu.discount = discount;
    if (availability) menu.availability = availability;
    if (description !== undefined) menu.description = description;

    // Recalculate final price
    const discountAmount = (menu.price * (menu.discount / 100));
    menu.finalPrice = parseFloat((menu.price - discountAmount).toFixed(2));

    await menu.save();
    res.json({ success: true, data: menu });
  } catch (err) {
    console.error('Update menu error:', err);
    res.status(500).json({ success: false, message: 'Error updating menu', error: err.message });
  }
});

// DELETE menu
router.delete('/:id', protectAdmin, async (req, res) => {
  try {
    const menu = await Menu.findByIdAndDelete(req.params.id);
    if (!menu) {
      return res.status(404).json({ success: false, message: 'Menu not found' });
    }
    res.json({ success: true, message: 'Menu deleted successfully', data: menu });
  } catch (err) {
    console.error('Delete menu error:', err);
    res.status(500).json({ success: false, message: 'Error deleting menu', error: err.message });
  }
});

module.exports = router;
