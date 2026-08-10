const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { submitFeedback } = require('../controllers/feedbackController');

router.use(authMiddleware);

router.post('/:answerId/feedback', submitFeedback);

module.exports = router;
