const db = require('../config/database');

/**
 * @desc    Submit or update feedback for an answer
 * @route   POST /api/answers/:answerId/feedback
 * @access  Private
 */
const submitFeedback = async (req, res, next) => {
  try {
    const { answerId } = req.params;
    const { rating, comment = null } = req.body;

    // Validate rating
    if (!['helpful', 'not_helpful'].includes(rating)) {
      return res.status(400).json({
        success: false,
        error: { message: "Rating must be 'helpful' or 'not_helpful'", code: 'INVALID_RATING' }
      });
    }

    if (comment && typeof comment === 'string' && comment.length > 1000) {
      return res.status(400).json({
        success: false,
        error: { message: 'Comment exceeds maximum length of 1000 characters', code: 'COMMENT_TOO_LONG' }
      });
    }

    // Verify answer existence and user ownership (user owns the question tied to the answer)
    const checkResult = await db.query(
      `SELECT a.id 
       FROM answers a
       JOIN questions q ON a.question_id = q.id
       WHERE a.id = $1 AND q.user_id = $2`,
      [answerId, req.user.id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Answer not found or unauthorized', code: 'NOT_FOUND' }
      });
    }

    // Upsert feedback
    const upsertQuery = `
      INSERT INTO feedback (answer_id, user_id, rating, comment)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (answer_id, user_id) 
      DO UPDATE SET 
        rating = EXCLUDED.rating,
        comment = EXCLUDED.comment,
        created_at = CURRENT_TIMESTAMP
      RETURNING *
    `;

    const result = await db.query(upsertQuery, [answerId, req.user.id, rating, comment]);

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  submitFeedback
};
