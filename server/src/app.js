const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const healthRoutes = require('./routes/health');
const authRoutes = require('./routes/auth');
const documentRoutes = require('./routes/documents');
const searchRoutes = require('./routes/search');
const questionsRoutes = require('./routes/questions');
const historyRoutes = require('./routes/history');
const feedbackRoutes = require('./routes/feedback');
const dashboardRoutes = require('./routes/dashboard');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Ensure upload directory exists safely
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Simple request logger
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[API Request] ${req.method} ${req.originalUrl}`);
  }
  next();
});

// API Routes
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/questions', questionsRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/answers', feedbackRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({
    name: 'AI-Powered Internal Knowledge Assistant API',
    version: '1.0.0',
    health: '/api/health'
  });
});

// 404 Route
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Endpoint ${req.originalUrl} not found`,
      code: 'NOT_FOUND'
    }
  });
});

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;
