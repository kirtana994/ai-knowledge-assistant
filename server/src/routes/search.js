const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { search } = require('../controllers/searchController');

// All search routes require authentication
router.use(authMiddleware);

router.get('/', search);

module.exports = router;
