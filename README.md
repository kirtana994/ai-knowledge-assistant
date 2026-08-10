# AI-Powered Internal Knowledge Assistant

An enterprise-ready, monolithic full-stack internal knowledge base built with React, Node.js, Express, and PostgreSQL (Supabase). It provides secure document management, text extraction, document chunking, hybrid retrieval (PostgreSQL Full-Text Search + pgvector semantic search), grounded AI question answering with strict citation validation, user Q&A history, feedback tracking, and a metrics dashboard.

---

## 1. Project Overview
The AI-Powered Internal Knowledge Assistant helps employees search internal company documentation, policies, and guidelines safely and receive grounded answers backed by verified citations.

## 2. Problem Statement
Internal organizational knowledge is often fragmented across multiple documents. Traditional keyword search often fails to capture context, while raw LLMs are prone to hallucinating inaccurate policy numbers or non-existent rules. This application bridges that gap by combining hybrid retrieval with strict grounding and citation validation.

## 3. Features
- **User Authentication**: Secure JWT-based registration, login, and protected routes.
- **Document Management**: Multi-format file upload (`.txt`, `.md`, `.pdf`, `.docx`), validation, and metadata management.
- **Text Extraction & Chunking**: Automatic text extraction and chunking with heading/page number metadata preservation.
- **Hybrid Retrieval**: PostgreSQL Full-Text Search (`websearch_to_tsquery`) combined with pgvector semantic similarity search (`<=>` cosine distance).
- **Graceful Fallbacks**: Fully operational keyword search if local embeddings are unavailable; AI provider issues still fall back safely at answer time.
- **Grounded AI Answers**: Strict RAG pipeline enforcing context-only answers, conflict handling (active vs archived policies), and anti-hallucination guardrail for unsupported questions.
- **Citation Validation**: Server-side cross-referencing ensuring every citation links to an actual, verified database chunk.
- **Question History**: Reproducible Q&A history allowing users to reopen past answers without re-calling the AI provider.
- **Feedback Loop**: Helpful / Not Helpful rating system with optional feedback comments.
- **Metrics Dashboard**: Scoped statistics (document status, query counts, helpfulness ratings, category distribution, and top cited documents).

---

## 4. Technology Stack
- **Frontend**: React 18, React Router DOM, Tailwind CSS, Lucide React icons, Vite.
- **Backend**: Node.js, Express, Multer, `pdf-parse`, `mammoth`, `bcryptjs`, `jsonwebtoken`.
- **Database**: PostgreSQL / Supabase, `pg` driver, `pgvector` extension, GIN indexes.

---

## 5. Architecture & Flow

```
React (Vite Frontend)
       ↓  (REST API / JWT)
Express Backend Server
       ↓
Supabase PostgreSQL DB (Full-Text Search + pgvector)
       ↓
OpenAI Chat Completions API (Grounded RAG)
```

---

## 6. Folder Structure
```
ai-knowledge-assistant/
├── client/                 # React Frontend application
│   ├── src/
│   │   ├── components/     # Layout, ProtectedRoute, UI components
│   │   ├── context/        # Auth & Theme context providers
│   │   ├── pages/          # Dashboard, Documents, Search, Ask, History, Login, Register
│   │   └── services/       # Axios API client methods
│   ├── package.json
│   └── vite.config.js
├── server/                 # Express Backend application
│   ├── src/
│   │   ├── config/         # Database pool configuration
│   │   ├── controllers/    # Auth, Document, Search, Question, History, Feedback, Dashboard
│   │   ├── extraction/     # PDF, DOCX, TXT text extractor
│   │   ├── middleware/     # Auth, Upload, Error handler
│   │   ├── routes/         # Express API routes
│   │   ├── services/       # Chunking, Embedding, Retrieval, AI services
│   │   └── app.js / server.js
│   ├── .env.example
│   └── package.json
├── database/               # Database initialization
│   ├── schema.sql          # Table definitions, extensions, indexes
│   └── seed.sql            # Initial seed data
├── sample-documents/       # Pre-built test markdown policies
└── docs/                   # System Architecture & AI Usage Report
```

---

## 7. Setup & Database Initialization

### 7.1 Supabase / PostgreSQL Setup
1. Create a PostgreSQL database on [Supabase](https://supabase.com) or use a local PostgreSQL instance.
2. Obtain your `DATABASE_URL` (e.g. `postgresql://postgres:password@aws-0-region.pooler.supabase.com:5432/postgres`).

### 7.2 Run Schema & Seed SQL
From the project directory, run:
```bash
cd server
# Execute schema.sql against your database:
node -e "const fs = require('fs'); const db = require('./src/config/database'); db.query(fs.readFileSync('../database/schema.sql', 'utf8')).then(() => console.log('Schema created')).finally(() => db.pool.end())"

# Execute seed.sql against your database:
node -e "const fs = require('fs'); const db = require('./src/config/database'); db.query(fs.readFileSync('../database/seed.sql', 'utf8')).then(() => console.log('Seed created')).finally(() => db.pool.end())"
```

---

## 8. Environment Variables

Create `server/.env` with the following variables:

```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/postgres
JWT_SECRET=super_secret_jwt_key_2026
AI_API_KEY=sk-proj-your-openai-api-key
AI_MODEL=gpt-4o-mini
EMBEDDING_PROVIDER=local
EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
EMBEDDING_DIMENSION=384
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
```

---

## 9. Installation & Startup Commands

### 9.1 Install Dependencies
```bash
# Install Server Dependencies
cd server
npm install

# Install Client Dependencies
cd ../client
npm install
```

### 9.2 Start Server (Backend)
```bash
cd server
npm run dev
# Server runs on http://localhost:5000
```

### 9.3 Start Client (Frontend)
```bash
cd client
npm run dev
# Application runs on http://localhost:3000
```

---

## 10. Sample Document Import
To automatically upload and chunk all sample policies from `sample-documents/`:
```bash
cd server
node test_search.js
```

---

## 11. Core System Mechanics

### 11.1 Document Chunking Strategy
Text is normalized and split by headings (`#`) and double-newlines into logical chunks of ~1000 characters. Each chunk preserves section heading metadata and index order.

### 11.2 Hybrid Retrieval & Fallback
- **Full-Text Search**: Uses PostgreSQL `websearch_to_tsquery('english', query)` against GIN-indexed `search_vector`.
- **Vector Search**: Computes cosine distance (`<=>`) using `pgvector(384)` with local `sentence-transformers/all-MiniLM-L6-v2` embeddings.
- **Score Fusion**: Normalizes and weights keyword and vector scores, applying a `+0.2` score boost to active documents and penalizing older/archived documents.
- **Fallback**: If the local embedding model cannot load, the backend logs a safe warning and continues with PostgreSQL Full-Text Search only.

### 11.3 Citation Validation & Guardrails
- Candidate citations returned by AI are verified against the actual list of retrieved chunks in PostgreSQL.
- Invalid or hallucinated chunk IDs are rejected server-side.
- Excerpts and section headings are pulled directly from verified database records.

---

## 12. Complete API Reference

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register a new user | No |
| `POST` | `/api/auth/login` | Login and receive JWT | No |
| `GET` | `/api/auth/me` | Get current user profile | Yes |
| `GET` | `/api/documents` | List user documents (supports filters) | Yes |
| `GET` | `/api/documents/:id` | Get document details & text preview | Yes |
| `POST` | `/api/documents` | Upload document file | Yes |
| `PUT` | `/api/documents/:id` | Update document metadata | Yes |
| `DELETE` | `/api/documents/:id` | Delete document and file | Yes |
| `GET` | `/api/search` | Search knowledge base chunks | Yes |
| `POST` | `/api/questions/ask` | Grounded AI RAG Question Answering | Yes |
| `GET` | `/api/history` | List question history | Yes |
| `GET` | `/api/history/:id` | Get historical question details & citations | Yes |
| `DELETE` | `/api/history/:id` | Delete question history item | Yes |
| `POST` | `/api/answers/:id/feedback` | Submit/update helpfulness feedback | Yes |
| `GET` | `/api/dashboard` | Get user-scoped metrics & statistics | Yes |

---

## 13. End-to-End Automated Testing
Run the automated verification suite:
```bash
cd server
node test_e2e.js
```

---

## 14. Demo Flow
1. **Login**: Authenticate at `/login`.
2. **Dashboard**: View document/question metrics at `/dashboard`.
3. **Documents**: View uploaded policies at `/documents`.
4. **Search**: Query `"work from home"` at `/search` to inspect passage snippets.
5. **Ask AI**: Ask `"How many work-from-home days are currently allowed?"` at `/ask` ➔ Receives `2 days` answer with active policy citation.
6. **Unsupported Guardrail**: Ask `"Is maternity leave available for six months?"` ➔ Triggers `unsupported` status without calling LLM.
7. **Conflict Handling**: Ask `"What happens when two policies provide different work-from-home limits?"` ➔ Explains superseding active policy vs archived policy.
8. **Feedback**: Click **Helpful** or **Not Helpful** under the generated answer.
9. **History**: Open `/history` to review saved Q&A and citations without re-calling the LLM.

---

## 15. Known Limitations
- File storage uses the local server filesystem (`server/uploads`).
- Chunking uses a rule-based paragraph/heading splitter.
- AI answer generation still relies on the OpenAI chat completions API.
# ai-knowledge-builder
