const { retrieveRelevantChunks } = require('../services/retrieval/retrievalService');

/**
 * @desc    Search knowledge base documents
 * @route   GET /api/search
 * @access  Private
 */
const search = async (req, res, next) => {
  try {
    const { q, category, fileType, processingStatus } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        error: { message: 'Search query (q) is required', code: 'MISSING_QUERY' }
      });
    }

    const filters = {
      category,
      fileType,
      processingStatus
    };

    const results = await retrieveRelevantChunks(q, { ...filters, userId: req.user.id });

    res.json({
      success: true,
      data: {
        results
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  search
};
