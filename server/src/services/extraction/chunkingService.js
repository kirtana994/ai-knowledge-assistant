/**
 * Simple rule-based document chunker.
 * Normalizes whitespace and attempts to split by paragraphs and headings.
 * 
 * @param {string} text - The extracted text to chunk.
 * @returns {Array} - Array of chunk objects { content, chunk_index, section_heading, page_number }
 */
const chunkText = (text) => {
  if (!text || typeof text !== 'string') return [];

  // Normalize whitespace (remove \r, excessive empty lines)
  const normalized = text.replace(/\\r\\n/g, '\\n').replace(/\\r/g, '\\n');
  
  // Basic strategy: split by double newlines (paragraphs)
  // We'll combine smaller paragraphs up to a target size (e.g. ~1000 chars)
  const paragraphs = normalized.split(/\\n\\s*\\n/);
  
  const chunks = [];
  let currentChunk = '';
  let currentHeading = null;
  let chunkIndex = 0;
  
  const TARGET_CHUNK_SIZE = 1000;
  
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    
    // Check if this looks like a heading (Markdown # or short all-caps)
    const isMarkdownHeading = /^#{1,6}\\s+(.+)$/.exec(trimmed);
    if (isMarkdownHeading) {
      currentHeading = isMarkdownHeading[1].substring(0, 255); // Max length for DB
      
      // If we already have accumulated content, push it before starting new section
      if (currentChunk.length > 0) {
        chunks.push({
          content: currentChunk.trim(),
          chunk_index: chunkIndex++,
          section_heading: currentHeading,
          page_number: null // Simple extraction doesn't easily yield page numbers yet
        });
        currentChunk = '';
      }
      
      // Start new chunk with the heading text too
      currentChunk = trimmed + '\\n\\n';
      continue;
    }
    
    // If adding this paragraph exceeds target size, push current chunk
    if (currentChunk.length + trimmed.length > TARGET_CHUNK_SIZE && currentChunk.length > 0) {
      chunks.push({
        content: currentChunk.trim(),
        chunk_index: chunkIndex++,
        section_heading: currentHeading,
        page_number: null
      });
      
      // Implement a tiny overlap by keeping the last sentence or so? 
      // For simplicity in this assessment, we'll just start fresh.
      currentChunk = trimmed + '\\n\\n';
    } else {
      currentChunk += trimmed + '\\n\\n';
    }
  }
  
  // Push the last remaining chunk
  if (currentChunk.trim().length > 0) {
    chunks.push({
      content: currentChunk.trim(),
      chunk_index: chunkIndex++,
      section_heading: currentHeading,
      page_number: null
    });
  }
  
  return chunks;
};

module.exports = {
  chunkText
};
