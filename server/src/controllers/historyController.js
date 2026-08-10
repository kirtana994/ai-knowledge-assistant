const db = require('../config/database');

/**
 * @desc    Get user's question history (newest first)
 * @route   GET /api/history
 * @access  Private
 */
const getHistory = async (req, res, next) => {
  try {
    const query = `
      SELECT 
        q.id as question_id,
        q.question,
        q.created_at,
        a.id as answer_id,
        a.answer,
        a.answer_status,
        a.model,
        COUNT(c.id)::int as citation_count
      FROM questions q
      JOIN answers a ON a.question_id = q.id
      LEFT JOIN citations c ON c.answer_id = a.id
      WHERE q.user_id = $1
      GROUP BY q.id, a.id
      ORDER BY q.created_at DESC
    `;

    const result = await db.query(query, [req.user.id]);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get single question history item with full citations
 * @route   GET /api/history/:id
 * @access  Private
 */
const getHistoryById = async (req, res, next) => {
  try {
    const questionId = req.params.id;

    // Fetch question and answer for current user
    const qResult = await db.query(
      `SELECT 
        q.id as question_id,
        q.question,
        q.created_at,
        a.id as answer_id,
        a.answer,
        a.answer_status,
        a.model
       FROM questions q
       JOIN answers a ON a.question_id = q.id
       WHERE q.id = $1 AND q.user_id = $2`,
      [questionId, req.user.id]
    );

    if (qResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'History item not found', code: 'NOT_FOUND' }
      });
    }

    const qaData = qResult.rows[0];

    // Fetch full citation details
    const cResult = await db.query(
      `SELECT 
        c.id as citation_id,
        c.document_id,
        c.chunk_id,
        c.excerpt,
        c.page_number,
        c.section_heading,
        d.title as document_title,
        d.status as document_status,
        d.version as document_version,
        d.effective_date as document_effective_date
       FROM citations c
       LEFT JOIN documents d ON c.document_id = d.id
       WHERE c.answer_id = $1
       ORDER BY c.created_at ASC`,
      [qaData.answer_id]
    );

    // Fetch user feedback if any
    const fResult = await db.query(
      `SELECT rating, comment FROM feedback WHERE answer_id = $1 AND user_id = $2`,
      [qaData.answer_id, req.user.id]
    );

    res.json({
      success: true,
      data: {
        ...qaData,
        citations: cResult.rows,
        userFeedback: fResult.rows[0] || null
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete question from user history
 * @route   DELETE /api/history/:id
 * @access  Private
 */
const deleteHistory = async (req, res, next) => {
  try {
    const questionId = req.params.id;

    // Check ownership first
    const checkResult = await db.query(
      `SELECT id FROM questions WHERE id = $1 AND user_id = $2`,
      [questionId, req.user.id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'History item not found or unauthorized', code: 'NOT_FOUND' }
      });
    }

    // Delete question (ON DELETE CASCADE handles answers, citations, feedback)
    await db.query(`DELETE FROM questions WHERE id = $1`, [questionId]);

    res.json({
      success: true,
      data: { message: 'History item deleted successfully' }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getHistory,
  getHistoryById,
  deleteHistory
};
