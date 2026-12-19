# Implementation guide: how this RAG project works

This guide records the implemented design and the decisions made while building the project. It is intended as a technical companion to the [README](../README.md), not a claim that unfinished deployment or hardening work is complete.

## 1. Project goal and chosen stack

The project is a single-user knowledge-base chat prototype. A visitor asks a question; the app retrieves relevant document chunks and sends those chunks with the question to Gemini. An admin signs in to upload, inspect, retry, and delete PDF or text documents.

| Responsibility | Implementation |
|---|---|
| HTTP service | Node.js 22, Express 5 |
| Pages | EJS templates with browser JavaScript and CSS |
| Database | PostgreSQL 19 with pgvector extension |
| Document parsing | `pdf-parse` for text-based PDFs; UTF-8 decoding for `.txt` |
| Text embeddings | Local Ollama model `embeddinggemma:300m` |
| Embedding size | 768 floating-point values per embedding |
| Answer generation | Google Gemini Developer API, configurable model; default `gemini-3.8-flash` |
| Admin sessions | `express-session` with `connect-pg-simple` in PostgreSQL |

## 2. Document ingestion

An admin can upload one PDF or `.txt` file at a time, up to 10 MB. The server validates the extension and content, stores the uploaded original under the ignored `uploads/` directory, extracts text, and normalizes line endings and spacing. Scanned PDFs without selectable text are rejected; OCR is not implemented.

The importer and browser upload use the same ingestion service:

1. Calculate a SHA-256 hash of the original bytes. The hash prevents duplicate content from creating duplicate document records.
2. Extract text from a text-based PDF or decode a UTF-8 text file.
3. Split the normalized text into chunks of at most 1,800 characters, with 250 characters of overlap. The splitter prefers paragraph, sentence, line, and word boundaries.
4. Detect likely section headings and store the current heading on each chunk. This is heuristic metadata, not a PDF page number or formal document outline.
5. Ask Ollama to embed each chunk. Embeddings are generated once when a document is ingested or explicitly reprocessed.
6. Store document metadata, chunk content, section title, embedding vector, embedding model name, and PostgreSQL search data.
7. Mark ingestion `completed`. If Ollama or persistence fails after the document is claimed, mark it `failed`; uploading the same content again retries it.

The current browser upload performs ingestion synchronously in the request and embeds chunks sequentially. There is no background queue. The admin page shows the final status after the request finishes.

## 3. What Ollama embeddings are doing

An embedding is a list of numbers that represents text in a semantic space. Text with related meaning tends to have vectors that are close under a vector distance measure. The application uses those vectors to find relevant chunks even when a question does not repeat the exact words in a document.

The app calls Ollama's local `POST /api/embed` endpoint with `embeddinggemma:300m`. It validates that the response contains exactly 768 finite numbers. It adds task prefixes before making the request:

- Document chunk: `title: none | text: <chunk text>`
- User question: `task: search result | query: <question>`

Each stored chunk has its own 768-dimensional vector in a PostgreSQL `vector(768)` column. When someone asks a question, the app embeds only that question. It does **not** regenerate embeddings for every document on each chat message. Previously stored document vectors are reused until a document is reprocessed.

## 4. PostgreSQL and pgvector data model

### `documents`

Stores the original filename, storage key, MIME type, byte size, SHA-256 hash, ingestion status, error message, and timestamps. Status values allowed by the schema are `queued`, `processing`, `completed`, and `failed`; the current ingestion code claims work as `processing`, then records `completed` or `failed`.

### `document_chunks`

Stores a document ID, chunk index, optional page number, detected section title, text content, embedding vector, embedding model, and generated full-text search vector. A foreign key cascades deletion from a document to its chunks.

Database indexes include:

- HNSW index with cosine vector operations for approximate nearest-neighbor search.
- GIN index for PostgreSQL full-text search.
- B-tree index on `document_id` and a unique constraint on `(document_id, chunk_index)`.

The full-text column uses PostgreSQL's English text-search configuration. This is lexical ranking with `ts_rank_cd`, not an external BM25 search engine.

### `app_sessions`

Stores server-side admin session data and expiry timestamps for `connect-pg-simple`. The session secret and password hash are environment variables and must not be committed.

## 5. Question retrieval and answer generation

When a user asks a question:

1. Validate that it contains 1–1,000 characters.
2. Embed the question with the search-query prefix using Ollama.
3. Run vector search and PostgreSQL full-text search in parallel. Each search returns up to five chunks.
4. Merge the two result lists with Reciprocal Rank Fusion (RRF). With the current `k = 60`, each result contributes `1 / (60 + rank)` from each list where it appears. The merged list is capped at eight candidates.
5. Select at most five chunks and at most 8,000 context characters. Each chunk is labeled with its source filename and chunk index; section headings are also retained for citations.
6. Apply an evidence gate before calling Gemini. Evidence is accepted if either the best vector similarity is at least `0.60`, or both the best vector similarity is at least `0.45` and the best keyword rank is at least `0.5`. If the gate rejects the evidence, return the insufficient-information answer without making a Gemini request.
7. If evidence is sufficient, send the question and selected context to Gemini. The system prompt says to use only the supplied context, treat it as reference data, avoid unsupported claims, and abstain if the context does not support an answer.
8. Return the answer, abstention flag, and source filename/section/chunk metadata to the browser.

The evidence thresholds are initial settings, not universally correct relevance scores. They are documented so future evaluation can identify false abstentions or weakly supported answers.

## 6. Admin authentication and application protections

- The configured admin password is stored as a Node.js scrypt hash, not plaintext.
- Login regenerates the session ID. Session data is persisted in PostgreSQL.
- The session cookie is HTTP-only and SameSite Lax, has an `/admin` path, and rolls with an eight-hour maximum age. Production mode marks it Secure.
- Login is limited to five attempts per IP per 15-minute window. The question API is limited to ten requests per minute; the app also has a general 100-request per 15-minute limit.
- Helmet, request validation, upload type/size checks, and safe admin error pages are enabled.
- Admin upload failures are logged server-side, while the browser receives a helpful generic message. Unsupported or unreadable documents get a specific validation explanation.

## 7. Settings

Copy `.env.example` to `.env` and configure the local values. Important settings include:

| Variable | Purpose |
|---|---|
| `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USER`, `DATABASE_PASSWORD` | PostgreSQL connection |
| `OLLAMA_BASE_URL` | Ollama API, usually `http://127.0.0.1:11434` locally |
| `EMBEDDING_MODEL` | Ollama embedding model, default `embeddinggemma:300m` |
| `GEMINI_API_KEY` | Private Gemini API credential |
| `GEMINI_MODEL` | Gemini generation model, default `gemini-3.8-flash` |
| `GEMINI_THINKING_LEVEL` | Gemini thinking setting, default `low` |
| `ADMIN_USERNAME` | Admin login name |
| `ADMIN_PASSWORD_HASH` | Scrypt hash generated by `npm.cmd run hash-admin-password` |
| `SESSION_SECRET` | Random session signing secret generated by `npm.cmd run generate-session-secret` |

Never place real credentials in `.env.example` or commit `.env`. See [ADMIN.md](ADMIN.md) for private local admin setup steps.

## 8. Manual inspection commands

```powershell
# Inspect extracted text from a local document
npm.cmd run inspect-document -- "C:\path\to\sample.pdf"

# Inspect chunk boundaries and embeddings
npm.cmd run inspect-chunks -- "C:\path\to\sample.txt"

# Import documents and list their status/chunk counts
npm.cmd run import-documents -- .\knowledge_base
npm.cmd run list-documents

# Inspect hybrid retrieval without asking Gemini
npm.cmd run search-documents -- "What technologies does Karan use?"

# Run retrieval plus grounded Gemini generation
npm.cmd run ask-knowledge-base -- "What technologies does Karan use?"
```

## 9. Work completed and current limits

Manually verified work includes local PostgreSQL/pgvector and Ollama connectivity, PDF/text extraction, chunking and embedding dimensions, document import and retry after an Ollama outage, vector and keyword retrieval, RRF context selection, grounded Gemini responses and abstention, the chat UI and source citations, protected admin sessions, document management, and safe upload failure feedback.

The baseline question set is in [EVALUATION_SET.md](EVALUATION_SET.md). The user ran the first two questions and both passed; the remaining questions were intentionally not run. Resource-limit review, backup/recovery review, broader evaluation, tuning, and Oracle deployment remain planned work.

Known limits: no OCR; synchronous sequential ingestion; one admin account; no automated background jobs; design target of approximately 100 documents has not been benchmarked; no Oracle deployment yet. Gemini requests can be delayed by provider availability; the current timeout is 90 seconds, with one retry for HTTP 503 overload.

## 10. Main implementation locations

- `src/services/document-extractor.service.js` — PDF/text input validation and extraction.
- `src/services/document-chunker.service.js` — chunking and section-heading metadata.
- `src/services/ollama-embedding.service.js` — document/query embedding requests.
- `src/services/document-ingestion.service.js` — ingestion, duplicate handling, and retries.
- `src/repositories/document.repository.js` — PostgreSQL document/chunk persistence and search.
- `src/services/retrieval.service.js` — vector/keyword retrieval pipeline.
- `src/services/rank-fusion.service.js` — RRF ranking.
- `src/services/context-selection.service.js` — context size/chunk limits.
- `src/services/question-answer.service.js` and `gemini-answer.service.js` — evidence gate and Gemini answer generation.
- `src/routes/admin.routes.js` — login, document management, and admin routes.
- `migrations/` — versioned PostgreSQL schema changes.
