const db = require('../config/database');

/**
 * @desc    Get user-scoped dashboard metrics and insights
 * @route   GET /api/dashboard
 * @access  Private
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // 1. Total Documents & status breakdown
    const docStatsRes = await db.query(
      `SELECT 
        COUNT(*)::int as total_documents,
        COUNT(CASE WHEN processing_status = 'ready' THEN 1 END)::int as ready_documents,
        COUNT(CASE WHEN processing_status = 'failed' THEN 1 END)::int as failed_documents
       FROM documents 
       WHERE user_id = $1`,
      [userId]
    );

    // 2. Question Stats & Unsupported Count
    const qStatsRes = await db.query(
      `SELECT 
        COUNT(q.id)::int as total_questions,
        COUNT(CASE WHEN a.answer_status = 'unsupported' THEN 1 END)::int as unsupported_questions
       FROM questions q
       LEFT JOIN answers a ON a.question_id = q.id
       WHERE q.user_id = $1`,
      [userId]
    );

    // 3. Feedback Stats
    const fStatsRes = await db.query(
      `SELECT 
        COUNT(CASE WHEN f.rating = 'helpful' THEN 1 END)::int as helpful_feedback,
        COUNT(CASE WHEN f.rating = 'not_helpful' THEN 1 END)::int as not_helpful_feedback
       FROM feedback f
       JOIN answers a ON f.answer_id = a.id
       JOIN questions q ON a.question_id = q.id
       WHERE q.user_id = $1`,
      [userId]
    );

    // 4. Documents by Category
    const categoryRes = await db.query(
      `SELECT category, COUNT(*)::int as count
       FROM documents
       WHERE user_id = $1
       GROUP BY category
       ORDER BY count DESC`,
      [userId]
    );

    // 5. Recent Documents (Top 5)
    const recentDocsRes = await db.query(
      `SELECT id, title, category, file_type, processing_status, status, created_at
       FROM documents
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 5`,
      [userId]
    );

    // 6. Recent Questions (Top 5)
    const recentQRes = await db.query(
      `SELECT 
        q.id as question_id,
        q.question,
        q.created_at,
        a.id as answer_id,
        a.answer_status
       FROM questions q
       LEFT JOIN answers a ON a.question_id = q.id
       WHERE q.user_id = $1
       ORDER BY q.created_at DESC
       LIMIT 5`,
      [userId]
    );

    // 7. Most Referenced Documents
    const mostRefRes = await db.query(
      `SELECT 
        d.id as document_id,
        COALESCE(d.title, d.file_name, 'Deleted document') as title,
        d.file_name,
        d.category,
        d.file_type,
        d.status,
        d.version,
        d.effective_date,
        COUNT(c.id)::int as citation_count
       FROM citations c
       JOIN answers a ON c.answer_id = a.id
       JOIN questions q ON a.question_id = q.id
      JOIN documents d ON c.document_id = d.id AND d.user_id = $1
       WHERE q.user_id = $1
       GROUP BY d.id, d.title, d.file_name, d.category, d.file_type, d.status, d.version, d.effective_date
       ORDER BY citation_count DESC
       LIMIT 5`,
      [userId]
    );

    const docStats = docStatsRes.rows[0] || {};
    const qStats = qStatsRes.rows[0] || {};
    const fStats = fStatsRes.rows[0] || {};

    res.json({
      success: true,
      data: {
        totalDocuments: docStats.total_documents || 0,
        readyDocuments: docStats.ready_documents || 0,
        failedDocuments: docStats.failed_documents || 0,
        totalQuestions: qStats.total_questions || 0,
        unsupportedQuestions: qStats.unsupported_questions || 0,
        helpfulFeedback: fStats.helpful_feedback || 0,
        notHelpfulFeedback: fStats.not_helpful_feedback || 0,
        documentsByCategory: categoryRes.rows,
        recentDocuments: recentDocsRes.rows,
        recentQuestions: recentQRes.rows,
        mostReferencedDocuments: mostRefRes.rows
      }
    });

  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboardStats
};
