 const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();


const app = express();

// Simple request logger for debugging
app.use((req, res, next) => {
  try {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  } catch (e) {
    /* ignore logging errors */
  }
  next();
});

// ------------------- MIDDLEWARE ------------------- //
// Security
app.use(helmet());

// CORS
// Allow the configured CLIENT_URL or any localhost origin used during development
app.use(cors({
  origin: function (origin, callback) {
    // allow requests with no origin (like mobile apps or server-to-server)
    if (!origin) return callback(null, true);

    const configured = process.env.CLIENT_URL;

    // allow explicit configured origin
    if (configured && origin === configured) return callback(null, true);

    // allow any localhost origin (http://localhost:5173, 5178, 5179, etc.)
    if (/^https?:\/\/localhost:\d+$/.test(origin)) return callback(null, true);

    // allow 127.0.0.1 as well
    if (/^https?:\/\/127\.0\.0\.1:\d+$/.test(origin)) return callback(null, true);

    // otherwise block
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

// Rate Limiting
// Use strict rate limiting in production. In development, relax or skip limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP
});
if (process.env.NODE_ENV === 'production') {
  app.use(limiter);
  console.log('🔒 Rate limiting enabled (production)')
} else {
  // In development, do not apply strict rate limits to avoid 429 while testing
  console.log('⚠️ Rate limiting disabled or relaxed in development')
}

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
const fs = require('fs');
const uploadsRoot = path.join(__dirname, 'uploads');
try {
  fs.mkdirSync(uploadsRoot, { recursive: true });
} catch (err) {
  console.warn('Could not create uploads directory', err);
}
app.use('/uploads', express.static(uploadsRoot));

// ------------------- DATABASE CONNECTION ------------------- //
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/finaldb';

mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log(`✅ MongoDB connected to: ${mongoose.connection.db.databaseName}`))
.catch(err => console.error('❌ MongoDB connection error:', err));

// ------------------- SCHEDULER FOR AUTO-CANCEL ORDERS ------------------- //
// Auto-cancel expired orders every 5 minutes
const startAutoCancel = () => {
  setInterval(async () => {
    try {
      const Order = require('./models/Order');
      const Message = require('./models/Message');
      const Notification = require('./models/Notification');
      
      const now = new Date();
      const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000);
      
      // Find completed orders older than 2 hours that haven't been auto-cancelled
      const expiredOrders = await Order.find({
        status: 'completed',
        completedAt: { $lt: twoHoursAgo }
      }).populate('restaurantId customerId');
      
      if (expiredOrders.length > 0) {
        console.log(`[AutoCancel] Found ${expiredOrders.length} expired orders. Processing...`);
      }
      
      for (const order of expiredOrders) {
        try {
          order.status = 'rejected';
          order.rejectionReason = 'Order auto-cancelled - not collected within 2 hours of completion';
          await order.save();
          
          // Message to customer
          try {
            const msgText = `Your order for ${order.menuName} has been automatically cancelled as it was not collected within 2 hours of completion.`;
            await Message.create({ 
              userId: order.customerId._id, 
              orderId: order._id, 
              restaurantId: order.restaurantId._id, 
              text: msgText, 
              isRead: false 
            });
          } catch(e){console.error('Could not create customer message', e);}
          
          // Notification to restaurant owner
          try {
            await Notification.create({
              recipient: order.restaurantId.owner,
              role: 'restaurant_owner',
              type: 'order_auto_cancelled',
              message: `Order for ${order.customerName} (${order.menuName}) has been automatically cancelled as it was not collected within 2 hours.`,
              data: { orderId: order._id, orderName: order.menuName, customerName: order.customerName }
            });
            console.log(`[AutoCancel] Created notification for order ${order._id}`);
          } catch(e){console.error('Could not create notification', e);}
        } catch(e) {
          console.error(`[AutoCancel] Error processing order ${order._id}:`, e);
        }
      }
    } catch (err) {
      console.error('[AutoCancel] Error in auto-cancel scheduler:', err);
    }
  }, 5 * 60 * 1000); // Run every 5 minutes
};

// Start scheduler after a short delay to ensure DB is connected
setTimeout(() => startAutoCancel(), 5000);

// ------------------- ROUTES ------------------- //
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin-auth', require('./routes/adminAuth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/restaurants', require('./routes/restaurants'));
app.use('/api/meals', require('./routes/meals'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/menus', require('./routes/menus'));
app.use('/api/admin-menus', require('./routes/adminMenus'));
app.use('/api/admin-stats', require('./routes/adminStats'));
app.use('/api/admin-customers', require('./routes/adminCustomers'));
app.use('/api/admin-activities', require('./routes/adminActivities'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/stats', require('./routes/stats'));
// Mount reviews routes (use reviewRoutes.js for consistent filename)
app.use('/api/reviews', require('./routes/reviewRoutes'));

// ------------------- ROOT ROUTE ------------------- //
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: '🚀 Welcome to BudgetBites API!',
    version: '1.0.0',
    description: 'Backend API for BudgetBites - Find delicious meals that fit your budget',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      restaurants: '/api/restaurants',
      meals: '/api/meals',
      health: '/api/health'
    },
    documentation: 'Check /api/health for detailed server status',
    timestamp: new Date().toISOString()
  });
});

// Health check
app.get('/api/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected';
  const dbName = mongoose.connection.db?.databaseName || 'Not connected';
  
  res.status(200).json({
    status: 'OK',
    message: 'BudgetBites API is running smoothly',
    server: {
      environment: process.env.NODE_ENV || 'development',
      port: process.env.PORT || 5001,
      uptime: `${process.uptime().toFixed(2)} seconds`
    },
    database: {
      status: dbStatus,
      name: dbName,
      host: mongoose.connection.host,
      port: mongoose.connection.port
    },
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// ------------------- ERROR HANDLING ------------------- //
// Catch-all error handler
app.use((err, req, res, next) => {
  console.error('Error Stack:', err.stack);
  // ensure logs directory exists
  try {
    const logDir = path.join(__dirname, 'logs');
    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
    const logFile = path.join(logDir, 'error.log');
    const entry = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - ${err.message}\n${err.stack}\n\n`;
    fs.appendFileSync(logFile, entry);
  } catch (e) {
    console.warn('Failed to write error log', e);
  }

  res.status(500).json({
    success: false,
    message: 'Internal Server Error',
    error: process.env.NODE_ENV === 'production' ? {} : err.message,
    stack: process.env.NODE_ENV === 'production' ? {} : err.stack
  });
});

// 404 handler - for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.originalUrl} not found`
  });
});

// 404 handler - for all other routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found. Please check the API documentation at /'
  });
});

// ------------------- SERVER LISTEN ------------------- //
const startServer = (port) => {
  const server = app.listen(port, () => {
    console.log(`🚀 Server running on port ${port}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🗄️  Database: ${MONGO_URI}`);
    console.log(`🌐 API URL: http://localhost:${port}`);
    console.log(`✅ Health Check: http://localhost:${port}/api/health`);
    console.log(`📚 API Docs: http://localhost:${port}/`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`⚠️ Port ${port} is busy. Trying port ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error('❌ Server error:', err);
      process.exit(1);
    }
  });
};

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down server gracefully...');
  mongoose.connection.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Server terminated');
  mongoose.connection.close();
  process.exit(0);
});

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 5001;
startServer(PORT);

 