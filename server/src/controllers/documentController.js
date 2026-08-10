const db = require('../config/database');
const fs = require('fs');
const { extractText } = require('../extraction/textExtractor');
const { chunkText } = require('../services/extraction/chunkingService');
const { generateEmbedding } = require('../services/embedding/embeddingService');

/**
 * @desc    Upload a new document
 * @route   POST /api/documents
 * @access  Private
 */
const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: { message: 'No file uploaded', code: 'NO_FILE' }
      });
    }

    const {
      title,
      category = 'General',
      description = null,
      effective_date = null,
      version = '1.0',
      department = null,
      owner = null,
      status = 'active'
    } = req.body;

    if (!title) {
      // Remove uploaded file if title is missing
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        error: { message: 'Title is required', code: 'VALIDATION_ERROR' }
      });
    }

    const { originalname, filename, path: filePath, size, mimetype } = req.file;

    // Insert into DB as 'uploaded'
    const insertResult = await db.query(
      `INSERT INTO documents (
        user_id, title, file_name, category, description, file_type, 
        file_path, file_size, processing_status, effective_date, version, department, owner, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) 
      RETURNING *`,
      [
        req.user.id, title, filename, category, description, mimetype, 
        filePath, size, 'uploaded', effective_date, version, department, owner, status
      ]
    );

    const document = insertResult.rows[0];

    // Return immediately to the user, continue processing asynchronously
    res.status(201).json({
      success: true,
      data: document
    });

    // Asynchronous processing
    processDocument(document.id, filePath, originalname);

  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(err);
  }
};

const processDocument = async (documentId, filePath, originalName) => {
  try {
    await db.query(`UPDATE documents SET processing_status = 'processing' WHERE id = $1`, [documentId]);
    
    // Extract text
    const text = await extractText(filePath, originalName);
    
    await db.query(
      `UPDATE documents SET extracted_text = $1 WHERE id = $2`, 
      [text, documentId]
    );

    // Delete existing chunks if this is a reprocess
    await db.query(`DELETE FROM document_chunks WHERE document_id = $1`, [documentId]);

    // Create chunks
    const chunks = chunkText(text);

    // See if pgvector is enabled in DB schema
    const checkVector = await db.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name='document_chunks' AND column_name='embedding'
    `);
    const vectorEnabled = checkVector.rows.length > 0;

    // Process and store each chunk
    for (const chunk of chunks) {
      let embedding = null;
      
      if (vectorEnabled) {
        // Generate embedding
        embedding = await generateEmbedding(chunk.content);
      }
      
      if (embedding) {
        // pgvector format expects string '[1, 2, 3...]'
        const embeddingString = `[${embedding.join(',')}]`;
        await db.query(
          `INSERT INTO document_chunks (document_id, chunk_index, content, section_heading, page_number, embedding) 
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [documentId, chunk.chunk_index, chunk.content, chunk.section_heading, chunk.page_number, embeddingString]
        );
      } else {
        await db.query(
          `INSERT INTO document_chunks (document_id, chunk_index, content, section_heading, page_number) 
           VALUES ($1, $2, $3, $4, $5)`,
          [documentId, chunk.chunk_index, chunk.content, chunk.section_heading, chunk.page_number]
        );
      }
    }

    await db.query(`UPDATE documents SET processing_status = 'ready' WHERE id = $1`, [documentId]);

  } catch (error) {
    console.error(`Document processing failed for ID: ${documentId}`, error);
    await db.query(
      `UPDATE documents SET processing_status = 'failed', processing_error = $1 WHERE id = $2`, 
      [error.message || 'Failed to extract or chunk text', documentId]
    );
  }
};

/**
 * @desc    Get all documents for the current user
 * @route   GET /api/documents
 * @access  Private
 */
const getDocuments = async (req, res, next) => {
  try {
    const { search, category, file_type, processing_status } = req.query;
    
    let query = 'SELECT id, title, file_name, category, file_type, file_size, processing_status, created_at, status FROM documents WHERE user_id = $1';
    const params = [req.user.id];
    let paramIndex = 2;

    if (category) {
      query += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    if (file_type) {
      query += ` AND file_type = $${paramIndex}`;
      params.push(file_type);
      paramIndex++;
    }

    if (processing_status) {
      query += ` AND processing_status = $${paramIndex}`;
      params.push(processing_status);
      paramIndex++;
    }

    if (search) {
      query += ` AND title ILIKE $${paramIndex}`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    query += ' ORDER BY created_at DESC';

    const result = await db.query(query, params);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get single document by ID
 * @route   GET /api/documents/:id
 * @access  Private
 */
const getDocumentById = async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT id, title, file_name, category, description, file_type, file_size, processing_status, processing_error, effective_date, version, department, owner, status, created_at, updated_at, SUBSTRING(extracted_text, 1, 1000) as extracted_text_preview FROM documents WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    const document = result.rows[0];

    if (!document) {
      return res.status(404).json({
        success: false,
        error: { message: 'Document not found', code: 'NOT_FOUND' }
      });
    }

    res.json({
      success: true,
      data: document
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update document metadata
 * @route   PUT /api/documents/:id
 * @access  Private
 */
const updateDocument = async (req, res, next) => {
  try {
    const { title, category, description, effective_date, version, department, owner, status } = req.body;
    
    // Check ownership first
    const checkResult = await db.query('SELECT id FROM documents WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Document not found or unauthorized', code: 'NOT_FOUND' }
      });
    }

    const updateResult = await db.query(
      `UPDATE documents 
       SET title = COALESCE($1, title),
           category = COALESCE($2, category),
           description = COALESCE($3, description),
           effective_date = COALESCE($4, effective_date),
           version = COALESCE($5, version),
           department = COALESCE($6, department),
           owner = COALESCE($7, owner),
           status = COALESCE($8, status),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $9 AND user_id = $10
       RETURNING id, title, file_name, category, description, processing_status`,
      [title, category, description, effective_date, version, department, owner, status, req.params.id, req.user.id]
    );

    res.json({
      success: true,
      data: updateResult.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete document
 * @route   DELETE /api/documents/:id
 * @access  Private
 */
const deleteDocument = async (req, res, next) => {
  try {
    // Check ownership and get file path
    const checkResult = await db.query('SELECT id, file_path FROM documents WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    const document = checkResult.rows[0];
    
    if (!document) {
      return res.status(404).json({
        success: false,
        error: { message: 'Document not found or unauthorized', code: 'NOT_FOUND' }
      });
    }

    // Delete from DB
    await db.query('DELETE FROM documents WHERE id = $1', [req.params.id]);

    // Delete file from filesystem
    if (fs.existsSync(document.file_path)) {
      fs.unlinkSync(document.file_path);
    }

    res.json({
      success: true,
      data: { message: 'Document deleted successfully' }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  uploadDocument,
  getDocuments,
  getDocumentById,
  updateDocument,
  deleteDocument
};
