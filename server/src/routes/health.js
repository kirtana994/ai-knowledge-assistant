const express = require('express');
const router = express.Router();
const { testConnection } = require('../config/database');

/**
 * GET /api/health
 * Public health check endpoint
 */
router.get('/health', async (req, res, next) => {
  try {
    const dbStatus = await testConnection();

    res.status(200).json({
      success: true,
      data: {
        status: dbStatus.connected ? 'healthy' : 'degraded',
        timestamp: new Date().toISOString(),
        service: 'AI-Powered Internal Knowledge Assistant API',
        environment: process.env.NODE_ENV || 'development',
        database: dbStatus
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
