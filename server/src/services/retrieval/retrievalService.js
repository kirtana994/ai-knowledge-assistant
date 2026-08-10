const db = require('../../config/database');
const { generateEmbedding, areEmbeddingsAvailable } = require('../embedding/embeddingService');

const QUESTION_STOPWORDS = new Set([
  'how', 'many', 'what', 'who', 'where', 'when', 'why', 'which',
  'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'do', 'does', 'did', 'can', 'could', 'would', 'will', 'should', 'must',
  'the', 'a', 'an', 'of', 'to', 'for', 'in', 'on', 'at', 'by', 'with', 'from',
  'each', 'every', 'currently', 'please', 'tell', 'me', 'about', 'into', 'within',
  'this', 'that', 'these', 'those', 'there', 'their', 'them', 'then', 'than',
  'include', 'including', 'included', 'explain', 'describe', 'show', 'give', 'list'
]);

const normalizeSearchQuery = (query) => {
  return query
    .replace(/[-_/]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const buildSearchVariants = (query) => {
  const normalized = normalizeSearchQuery(query).toLowerCase();
  const tokens = normalized.split(' ').filter(Boolean);
  const reduced = tokens.filter((token) => {
    if (/^\d+$/.test(token)) return true;
    return token.length > 2 && !QUESTION_STOPWORDS.has(token);
  });

  const variants = [normalized, reduced.join(' ')].filter((value, index, array) => {
    return value && array.indexOf(value) === index;
  });

  return variants;
};

const searchByLooseMatch = async (query, userId, category, fileType, processingStatus) => {
  const normalized = normalizeSearchQuery(query).toLowerCase();
  const tokens = normalized
    .split(' ')
    .filter((token) => token.length > 3 && !QUESTION_STOPWORDS.has(token))
    .slice(0, 8);

  if (tokens.length === 0) return [];

  let sql = `
    SELECT 
      dc.id as chunk_id,
      dc.document_id,
      dc.content,
      dc.page_number,
      dc.section_heading,
      d.title as document_title,
      d.category,
      d.file_type,
      d.version,
      d.effective_date,
      d.status
    FROM document_chunks dc
    JOIN documents d ON dc.document_id = d.id
    WHERE d.processing_status = 'ready'
      AND d.user_id = $1
  `;

  const params = [userId];
  let paramIndex = 2;

  if (category) {
    sql += ` AND d.category = $${paramIndex++}`;
    params.push(category);
  }

  if (fileType) {
    sql += ` AND d.file_type = $${paramIndex++}`;
    params.push(fileType);
  }

  if (processingStatus) {
    sql += ` AND d.processing_status = $${paramIndex++}`;
    params.push(processingStatus);
  }

  const matchConditions = tokens.map((_, index) => `LOWER(COALESCE(d.title, '') || ' ' || COALESCE(dc.section_heading, '') || ' ' || COALESCE(dc.content, '')) LIKE $${paramIndex + index}`);

  sql += ` AND (${matchConditions.join(' OR ')}) LIMIT 50`;

  const matchParams = tokens.map((token) => `%${token}%`);
  params.push(...matchParams);

  const result = await db.query(sql, params);
  const scoredRows = result.rows.map((row) => {
    const haystack = normalizeSearchQuery([row.document_title, row.section_heading, row.content].join(' ')).toLowerCase();
    const looseScore = tokens.reduce((total, token) => total + (haystack.includes(token) ? 1 : 0), 0);
    return { ...row, loose_score: looseScore };
  });

  return scoredRows.sort((left, right) => right.loose_score - left.loose_score || (right.effective_date ? 1 : 0) - (left.effective_date ? 1 : 0)).slice(0, 20);
};

/**
 * Perform keyword-based full text search
 */
const searchByKeyword = async (query, userId, category, fileType, processingStatus) => {
  const variants = buildSearchVariants(query);
  const resultMap = new Map();

  for (const variant of variants) {
    let sql = `
      SELECT 
        dc.id as chunk_id,
        dc.document_id,
        dc.content,
        dc.page_number,
        dc.section_heading,
        ts_rank(dc.search_vector, websearch_to_tsquery('english', $1)) as keyword_score,
        d.title as document_title,
        d.category,
        d.file_type,
        d.version,
        d.effective_date,
        d.status
      FROM document_chunks dc
      JOIN documents d ON dc.document_id = d.id
      WHERE d.processing_status = 'ready' 
        AND d.user_id = $2
        AND dc.search_vector @@ websearch_to_tsquery('english', $1)
    `;

    const params = [variant, userId];
    let paramIndex = 3;

    if (category) {
      sql += ` AND d.category = $${paramIndex++}`;
      params.push(category);
    }
    
    if (fileType) {
      sql += ` AND d.file_type = $${paramIndex++}`;
      params.push(fileType);
    }
    
    if (processingStatus) {
      sql += ` AND d.processing_status = $${paramIndex++}`;
      params.push(processingStatus);
    }

    sql += ` ORDER BY keyword_score DESC LIMIT 20`;

    const result = await db.query(sql, params);

    for (const row of result.rows) {
      const existing = resultMap.get(row.chunk_id);
      if (!existing || row.keyword_score > existing.keyword_score) {
        resultMap.set(row.chunk_id, row);
      }
    }
  }

  return Array.from(resultMap.values()).sort((a, b) => b.keyword_score - a.keyword_score).slice(0, 20);
};

/**
 * Perform semantic vector search using pgvector
 */
const searchByVector = async (queryEmbedding, userId, category, fileType, processingStatus) => {
  // pgvector <#> operator returns negative inner product, <=> is cosine distance
  // We'll use <=> (cosine distance) for ranking, lower is better. 
  // We'll convert it to a similarity score: 1 - distance
  
  const embeddingString = `[${queryEmbedding.join(',')}]`;

  let sql = `
    SELECT 
      dc.id as chunk_id,
      dc.document_id,
      dc.content,
      dc.page_number,
      dc.section_heading,
      1 - (dc.embedding <=> $1::vector) as vector_score,
      d.title as document_title,
      d.category,
      d.file_type,
      d.version,
      d.effective_date,
      d.status
    FROM document_chunks dc
    JOIN documents d ON dc.document_id = d.id
    WHERE d.processing_status = 'ready' 
      AND d.user_id = $2
      AND dc.embedding IS NOT NULL
  `;
  
  const params = [embeddingString, userId];
  let paramIndex = 3;

  if (category) {
    sql += ` AND d.category = $${paramIndex++}`;
    params.push(category);
  }
  
  if (fileType) {
    sql += ` AND d.file_type = $${paramIndex++}`;
    params.push(fileType);
  }
  
  if (processingStatus) {
    sql += ` AND d.processing_status = $${paramIndex++}`;
    params.push(processingStatus);
  }

  // Order by distance ASC (which means score DESC)
  sql += ` ORDER BY dc.embedding <=> $1::vector ASC LIMIT 20`;

  const result = await db.query(sql, params);
  return result.rows;
};

/**
 * Main retrieval function combining keyword and vector search
 */
const retrieveRelevantChunks = async (query, filters = {}) => {
  if (!query || query.trim() === '') return [];
  
  const { userId, category, fileType, processingStatus } = filters;

  if (!userId) {
    throw new Error('retrieveRelevantChunks requires userId for scoped retrieval');
  }

  // 1. Perform Keyword Search
  const keywordResults = await searchByKeyword(query, userId, category, fileType, processingStatus);
  if (keywordResults.length === 0) {
    const looseResults = await searchByLooseMatch(query, userId, category, fileType, processingStatus);
    if (looseResults.length === 0) {
      return [];
    }

    return looseResults.map((row) => ({
      documentId: row.document_id,
      documentTitle: row.document_title,
      chunkId: row.chunk_id,
      content: row.content,
      snippet: row.content,
      relevance: Math.max(0.2, Math.min(1, row.loose_score || 1)),
      category: row.category,
      fileType: row.file_type,
      pageNumber: row.page_number,
      sectionHeading: row.section_heading,
      version: row.version,
      effectiveDate: row.effective_date,
      status: row.status
    }));
  }
  
  let vectorResults = [];
  
  // 2. Perform Vector Search only when embeddings are currently available.
  try {
    const checkVector = await db.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name='document_chunks' AND column_name='embedding'
    `);
    
    if (checkVector.rows.length > 0 && areEmbeddingsAvailable()) {
      const queryEmbedding = await generateEmbedding(query);
      if (queryEmbedding) {
        vectorResults = await searchByVector(queryEmbedding, userId, category, fileType, processingStatus);
      }
    }
  } catch (err) {
    console.warn('Vector search failed or not available, falling back to keyword search only:', err.message);
  }

  // 3. Combine Results & Deduplicate
  const chunkMap = new Map();

  // Normalize scores (simple normalization for combining)
  const maxKeyword = Math.max(...keywordResults.map(r => r.keyword_score), 0.001);
  const maxVector = Math.max(...vectorResults.map(r => r.vector_score), 0.001);

  keywordResults.forEach(r => {
    r.normalized_score = (r.keyword_score / maxKeyword) * (vectorResults.length > 0 ? 0.5 : 1);
    chunkMap.set(r.chunk_id, r);
  });

  vectorResults.forEach(r => {
    const normalizedVector = (r.vector_score / maxVector) * 0.5; // weight vector 50%
    
    if (chunkMap.has(r.chunk_id)) {
      const existing = chunkMap.get(r.chunk_id);
      existing.normalized_score += normalizedVector; // Combine scores
      chunkMap.set(r.chunk_id, existing);
    } else {
      r.normalized_score = normalizedVector;
      chunkMap.set(r.chunk_id, r);
    }
  });

  // 4. Apply Metadata Preferences & Rank
  let finalResults = Array.from(chunkMap.values());
  
  finalResults = finalResults.map(r => {
    let finalScore = r.normalized_score;
    
    // Boost active documents
    if (r.status === 'active') {
      finalScore += 0.2;
    } else if (r.status === 'archived') {
      finalScore -= 0.2; // penalty for archived
    }

    // Boost newer documents if effective_date is present
    if (r.effective_date) {
      const docDate = new Date(r.effective_date);
      const now = new Date();
      const yearsOld = (now - docDate) / (1000 * 60 * 60 * 24 * 365);
      if (yearsOld < 1) {
        finalScore += 0.1; // boost < 1 year old
      } else if (yearsOld > 5) {
        finalScore -= 0.1; // penalty > 5 years old
      }
    }

    return {
      documentId: r.document_id,
      documentTitle: r.document_title,
      chunkId: r.chunk_id,
      content: r.content,
      snippet: r.content,
      relevance: finalScore,
      category: r.category,
      fileType: r.file_type,
      pageNumber: r.page_number,
      sectionHeading: r.section_heading,
      version: r.version,
      effectiveDate: r.effective_date,
      status: r.status
    };
  });

  // Sort by final relevance DESC
  finalResults.sort((a, b) => b.relevance - a.relevance);

  return finalResults;
};

module.exports = {
  searchByKeyword,
  searchByVector,
  retrieveRelevantChunks
};
