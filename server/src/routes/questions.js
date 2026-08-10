const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { askQuestion } = require('../controllers/questionsController');

// All question routes require authentication
router.use(authMiddleware);

router.post('/ask', askQuestion);

module.exports = router;
