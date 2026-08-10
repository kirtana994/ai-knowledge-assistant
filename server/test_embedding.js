const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const { generateEmbedding, generateEmbeddings } = require('./src/services/embedding/embeddingService');

const cosineSimilarity = (left, right) => {
  const dot = left.reduce((sum, value, index) => sum + value * right[index], 0);
  const leftMagnitude = Math.sqrt(left.reduce((sum, value) => sum + value * value, 0));
  const rightMagnitude = Math.sqrt(right.reduce((sum, value) => sum + value * value, 0));
  return dot / (leftMagnitude * rightMagnitude);
};

async function testEmbedding() {
  const input = 'How many work-from-home days are currently allowed each month?';
  const relatedA = 'Employees may work from home up to two days per month.';
  const relatedB = 'Work from home is limited to two days every month.';
  const unrelated = 'Quantum mechanics describes subatomic behavior.';

  const embedding = await generateEmbedding(input);
  if (!embedding) {
    console.error('Embedding generation failed: null returned');
    process.exitCode = 1;
    return;
  }

  console.log(`Embedding dimensions: ${embedding.length}`);
  console.log(`Dimension check: ${embedding.length === 384 ? 'PASS' : 'FAIL'}`);

  const [relatedEmbeddingA, relatedEmbeddingB, unrelatedEmbedding] = await generateEmbeddings([
    relatedA,
    relatedB,
    unrelated
  ]);

  const relatedSimilarity = cosineSimilarity(relatedEmbeddingA, relatedEmbeddingB);
  const unrelatedSimilarity = cosineSimilarity(relatedEmbeddingA, unrelatedEmbedding);

  console.log(`Related similarity: ${relatedSimilarity.toFixed(4)}`);
  console.log(`Unrelated similarity: ${unrelatedSimilarity.toFixed(4)}`);
  console.log(`Similarity check: ${relatedSimilarity > unrelatedSimilarity ? 'PASS' : 'FAIL'}`);
}

testEmbedding().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
