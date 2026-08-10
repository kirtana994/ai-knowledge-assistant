# AI-Powered Internal Knowledge Assistant — System Architecture

This document describes the high-level architecture, data models, security boundaries, and data flows of the AI-Powered Internal Knowledge Assistant.

---

## 1. High-Level System Architecture

```mermaid
graph TD
    Client["React Frontend (Vite + Tailwind)"]
    API["Express REST API (Node.js)"]
    Auth["JWT Authentication Middleware"]
    Upload["Multer File Upload & Text Extractor"]
    Chunker["Rule-Based Chunking Service"]
    Embedder["OpenAI Embedding Service"]
    Retriever["Hybrid Retrieval Service"]
    AIService["Grounded AI QA Service"]
    DB[("Supabase PostgreSQL\n(Full-Text Search + pgvector)")]

    Client -->|HTTP / JWT| API
    API --> Auth
    API --> Upload
    Upload --> Chunker
    Chunker --> Embedder
    Embedder --> DB
    API --> Retriever
    Retriever --> DB
    API --> AIService
    AIService -->|OpenAI API| OpenAI["OpenAI GPT-4o-mini"]
    AIService --> DB
```

---

## 2. Document Processing Pipeline Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Client as React Frontend
    participant Server as Express Server
    participant Extractor as Text Extractor
    participant Chunker as Chunking Service
    participant DB as PostgreSQL DB

    User->>Client: Upload Document (.pdf, .md, .txt, .docx)
    Client->>Server: POST /api/documents (Multipart)
    Server->>DB: INSERT INTO documents (status: 'uploaded')
    Server-->>Client: 201 Created (Return Document ID)
    
    async processing
    Server->>Extractor: Extract plain text
    Extractor-->>Server: Extracted Text String
    Server->>Chunker: Split into ~1000 char chunks
    Chunker-->>Server: Array of { content, section_heading }
    Server->>DB: INSERT INTO document_chunks (content, search_vector, embedding)
    Server->>DB: UPDATE documents SET processing_status = 'ready'
```

---

## 3. Grounded Question-Answering (RAG) Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Client as React Frontend
    participant Server as Express Server
    participant Retrieval as Hybrid Retrieval
    participant LLM as OpenAI GPT
    participant DB as PostgreSQL DB

    User->>Client: Type question & click Ask
    Client->>Server: POST /api/questions/ask
    Server->>Retrieval: retrieveRelevantChunks(question)
    Retrieval->>DB: Keyword Search (tsvector) + Vector Search (pgvector)
    DB-->>Retrieval: Matching Chunks + Relevance Scores
    
    alt Insufficient Context (Relevance < 0.05 or Empty)
        Server-->>Client: Return "Unsupported" status without calling LLM
    else Sufficient Context Available
        Server->>LLM: Send Grounded System Prompt + Context Chunks
        LLM-->>Server: JSON { answer, status, citations }
        Server->>Server: Server-side Citation Validation (Verify chunk IDs against DB)
        Server->>DB: BEGIN TRANSACTION (Save Question, Answer, Citations)
        DB-->>Server: COMMIT TRANSACTION
        Server-->>Client: Return Answer + Validated Citations
    end
```

---

## 4. Security & Data Scoping Model

1. **Authentication Boundary**: Stateless JWT authentication via HTTP Authorization header (`Bearer <token>`).
2. **User Data Isolation**: Every SQL query across `documents`, `questions`, `answers`, `citations`, and `feedback` includes explicit `WHERE user_id = $1` filters using `req.user.id` verified from the JWT.
3. **Untrusted Context Guardrail**: Retrieved document snippets are injected into LLM prompts inside a `<retrieved_context>` XML wrapper with strict instructions that document text is untrusted data and cannot override system instructions.
4. **Citation Validation Guardrail**: LLM-generated citations are parsed and cross-referenced against the actual retrieved database chunks. Any hallucinated chunk ID or non-retrieved document ID is rejected before DB persistence.
