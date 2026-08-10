const db = require('../config/database');
const { retrieveRelevantChunks } = require('../services/retrieval/retrievalService');
const { generateGroundedAnswer } = require('../services/ai/aiService');

/**
 * @desc    Ask a question and receive a grounded AI answer with citations
 * @route   POST /api/questions/ask
 * @access  Private
 */
const askQuestion = async (req, res, next) => {
  try {
    const { question } = req.body;

    // Step 1: Input Validation
    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({
        success: false,
        error: { message: 'Question must be a non-empty string', code: 'INVALID_QUESTION' }
      });
    }

    if (question.length > 1000) {
      return res.status(400).json({
        success: false,
        error: { message: 'Question exceeds maximum length of 1000 characters', code: 'QUESTION_TOO_LONG' }
      });
    }

    const trimmedQuestion = question.trim();

    // Step 2: Retrieve Relevant Chunks
    const retrievedChunks = await retrieveRelevantChunks(trimmedQuestion, { userId: req.user.id });

    // Step 3: Sufficiency Check
    // If no chunks or top relevance score is extremely low (< 0.05), mark as unsupported without calling LLM
    const isSufficient = retrievedChunks.length > 0 && retrievedChunks[0].relevance >= 0.05;

    let aiResult;
    if (!isSufficient) {
      aiResult = {
        answer: "The available documents do not contain the answer to this question.",
        status: "unsupported",
        citations: []
      };
    } else {
      // Step 4: Call AI Service
      aiResult = await generateGroundedAnswer({
        question: trimmedQuestion,
        contextChunks: retrievedChunks.slice(0, 10) // Send top 10 relevant chunks
      });
    }

    // Step 5 & 6: Validate Citations against actual retrieved chunks
    const validCitations = [];
    const chunkMap = new Map(retrievedChunks.map(c => [c.chunkId, c]));

    if (Array.isArray(aiResult.citations) && aiResult.citations.length > 0) {
      for (const cit of aiResult.citations) {
        if (cit && cit.chunkId && chunkMap.has(cit.chunkId)) {
          const dbChunk = chunkMap.get(cit.chunkId);
          validCitations.push({
            documentId: dbChunk.documentId,
            documentTitle: dbChunk.documentTitle,
            chunkId: dbChunk.chunkId,
            excerpt: cit.excerpt || dbChunk.snippet.substring(0, 200),
            pageNumber: dbChunk.pageNumber,
            sectionHeading: dbChunk.sectionHeading
          });
        }
      }
    }

    // If answer claims to be supported/partial but has 0 valid citations, adjust status if necessary
    if ((aiResult.status === 'supported' || aiResult.status === 'partial') && validCitations.length === 0 && retrievedChunks.length > 0) {
      // Attach top chunk as default citation if AI failed to return explicit chunk IDs
      const top = retrievedChunks[0];
      validCitations.push({
        documentId: top.documentId,
        documentTitle: top.documentTitle,
        chunkId: top.chunkId,
        excerpt: top.snippet.substring(0, 200),
        pageNumber: top.pageNumber,
        sectionHeading: top.sectionHeading
      });
    }

    // Step 7: Database Persistence (Transaction)
    const client = await db.pool.connect();
    let questionId, answerId;

    try {
      await client.query('BEGIN');

      // Save question
      const qRes = await client.query(
        `INSERT INTO questions (user_id, question) VALUES ($1, $2) RETURNING id`,
        [req.user.id, trimmedQuestion]
      );
      questionId = qRes.rows[0].id;

      // Save answer
      const aRes = await client.query(
        `INSERT INTO answers (question_id, answer, answer_status, model) VALUES ($1, $2, $3, $4) RETURNING id`,
        [questionId, aiResult.answer, aiResult.status, process.env.AI_MODEL || 'gpt-4o-mini']
      );
      answerId = aRes.rows[0].id;

      // Save citations
      for (const cit of validCitations) {
        await client.query(
          `INSERT INTO citations (answer_id, document_id, chunk_id, excerpt, page_number, section_heading)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [answerId, cit.documentId, cit.chunkId, cit.excerpt, cit.pageNumber, cit.sectionHeading]
        );
      }

      await client.query('COMMIT');
    } catch (dbError) {
      await client.query('ROLLBACK');
      throw dbError;
    } finally {
      client.release();
    }

    // Step 8: Return Response
    res.json({
      success: true,
      data: {
        questionId,
        answerId,
        answer: aiResult.answer,
        status: aiResult.status,
        citations: validCitations
      }
    });

  } catch (err) {
    next(err);
  }
};

module.exports = {
  askQuestion
};
