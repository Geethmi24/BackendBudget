const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { registerAdmin, loginAdmin, getMe } = require('../controllers/adminAuthController');

// Middleware to verify JWT token
const verifyAdminToken = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    req.user = { id: decoded.id };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

// Public routes
router.post('/register', registerAdmin);
router.post('/login', loginAdmin);

// Protected routes
router.get('/me', verifyAdminToken, getMe);

module.exports = router;
