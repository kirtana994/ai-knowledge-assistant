const fs = require('fs');
const path = require('path');
const db = require('./src/config/database');
const { extractText } = require('./src/extraction/textExtractor');
const { chunkText } = require('./src/services/extraction/chunkingService');
const { generateEmbedding } = require('./src/services/ai/embeddingService');
const { retrieveRelevantChunks } = require('./src/services/retrieval/retrievalService');

async function seedAndTest() {
  try {
    console.log('Seeding documents and testing retrieval...');
    
    // Create a mock user for testing
    const userRes = await db.query(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO UPDATE SET name=EXCLUDED.name RETURNING id`,
      ['Test User', 'test@example.com', 'hash']
    );
    const userId = userRes.rows[0].id;
    
    const sampleDocsDir = path.join(__dirname, '../sample-documents');
    const files = fs.readdirSync(sampleDocsDir).filter(f => f.endsWith('.md'));
    
    for (const file of files) {
      console.log(`Processing ${file}...`);
      const filePath = path.join(sampleDocsDir, file);
      
      // We will pretend we uploaded this
      // We'll map file names to nice titles
      const title = file.replace(/-/g, ' ').replace('.md', '');
      
      const stat = fs.statSync(filePath);
      
      const insertResult = await db.query(
        `INSERT INTO documents (
          user_id, title, file_name, category, description, file_type, 
          file_path, file_size, processing_status, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
        RETURNING id`,
        [
          userId, title, file, 'General', 'A sample doc', 'text/markdown', 
          filePath, stat.size, 'processing', 
          file.includes('archived') ? 'archived' : 'active'
        ]
      );
      
      const documentId = insertResult.rows[0].id;
      
      // Process it
      const text = fs.readFileSync(filePath, 'utf8');
      
      await db.query(
        `UPDATE documents SET extracted_text = $1 WHERE id = $2`, 
        [text, documentId]
      );

      const chunks = chunkText(text);

      for (const chunk of chunks) {
        let embedding = await generateEmbedding(chunk.content);
        if (embedding) {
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
    }
    
    console.log('\\nDocuments seeded successfully! Testing queries:\\n');
    
    const testQueries = [
      "work from home",
      "pull request approval",
      "production outage",
      "AI chatbot",
      "expense approval",
      "certification reimbursement"
    ];
    
    for (const q of testQueries) {
      console.log(`\\n--- Search Query: "${q}" ---`);
      const results = await retrieveRelevantChunks(q);
      
      if (results.length === 0) {
        console.log('No results found.');
      } else {
        for (let i = 0; i < Math.min(results.length, 3); i++) {
          console.log(`[Rank ${i+1}] Score: ${results[i].relevance.toFixed(3)} | Doc: ${results[i].documentTitle} (${results[i].status}) | Snippet length: ${results[i].snippet.length}`);
        }
      }
    }
    
    console.log('\\nTesting missing EMBEDDING_API_KEY fallback...');
    process.env.EMBEDDING_API_KEY = ''; // Clear it out to force fallback
    const fallbackResults = await retrieveRelevantChunks("work from home");
    console.log(`Fallback results found: ${fallbackResults.length}`);
    if (fallbackResults.length > 0) {
      console.log(`Fallback top match: ${fallbackResults[0].documentTitle}`);
    }
    
  } catch (err) {
    console.error(err);
  } finally {
    await db.pool.end();
  }
}

seedAndTest();
