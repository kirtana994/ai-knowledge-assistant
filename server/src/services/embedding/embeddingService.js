const { pipeline } = require('@xenova/transformers');

const LOCAL_MODEL = 'Xenova/all-MiniLM-L6-v2';
const DEFAULT_DIMENSION = 384;

let extractorPromise = null;
let embeddingUnavailable = false;
let warningLogged = false;

const getModelName = () => LOCAL_MODEL;

const getExpectedDimension = () => {
  const parsed = Number(process.env.EMBEDDING_DIMENSION || DEFAULT_DIMENSION);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_DIMENSION;
};

const logFallbackWarning = () => {
  if (!warningLogged) {
    console.warn('Embedding unavailable. Using PostgreSQL Full-Text Search fallback.');
    warningLogged = true;
  }
};

const markEmbeddingsUnavailable = () => {
  embeddingUnavailable = true;
  logFallbackWarning();
};

const normalizeVector = (values) => {
  const vector = Array.from(values, (value) => Number(value));
  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));

  if (!Number.isFinite(magnitude) || magnitude === 0) {
    throw new Error('Embedding normalization failed: zero-length vector returned by local model');
  }

  return vector.map((value) => value / magnitude);
};

const validateEmbedding = (embedding) => {
  const expectedDimension = getExpectedDimension();

  if (!Array.isArray(embedding)) {
    throw new Error('Embedding validation failed: expected an array of numbers');
  }

  if (embedding.length !== expectedDimension) {
    throw new Error(`Embedding validation failed: expected ${expectedDimension} dimensions, received ${embedding.length}`);
  }

  if (!embedding.every((value) => Number.isFinite(value))) {
    throw new Error('Embedding validation failed: embedding contains non-numeric values');
  }
};

const getExtractor = async () => {
  if (embeddingUnavailable) {
    return null;
  }

  if (!extractorPromise) {
    extractorPromise = pipeline('feature-extraction', getModelName(), {
      quantized: true
    }).catch((error) => {
      extractorPromise = null;
      markEmbeddingsUnavailable();
      console.warn(`Embedding model load failed: ${error.message}`);
      return null;
    });
  }

  return extractorPromise;
};

const generateEmbedding = async (text) => {
  if (!text || typeof text !== 'string' || text.trim() === '') {
    return null;
  }

  const extractor = await getExtractor();
  if (!extractor) {
    return null;
  }

  try {
    const output = await extractor(text.trim(), {
      pooling: 'mean',
      normalize: true
    });

    const rawValues = Array.isArray(output) ? output : output?.data;
    const embedding = normalizeVector(rawValues || []);
    validateEmbedding(embedding);
    return embedding;
  } catch (error) {
    if (/load|download|model/i.test(error.message)) {
      markEmbeddingsUnavailable();
      return null;
    }

    throw error;
  }
};

const generateEmbeddings = async (texts) => {
  if (!Array.isArray(texts)) {
    throw new Error('generateEmbeddings expects an array of strings');
  }

  const embeddings = [];
  for (const text of texts) {
    embeddings.push(await generateEmbedding(text));
  }

  return embeddings;
};

const areEmbeddingsAvailable = () => !embeddingUnavailable;

module.exports = {
  generateEmbedding,
  generateEmbeddings,
  areEmbeddingsAvailable,
  markEmbeddingsUnavailable
};