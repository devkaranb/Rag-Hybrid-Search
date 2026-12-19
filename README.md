# RAG Knowledge Chat

A single-user Retrieval-Augmented Generation (RAG) application. Visitors ask questions in a chat page and receive answers grounded in uploaded knowledge-base documents. An authenticated admin area supports PDF and text uploads, ingestion status, retry, and deletion.

## Architecture at a glance

```mermaid
flowchart LR
    Visitor["Visitor browser"] --> Chat["Express chat page"]
    Admin["Admin browser"] --> Auth["Protected admin area"]
    Chat --> Ask["Question API"]
    Auth --> Upload["Upload, list, and delete"]
    Auth --> Sessions["PostgreSQL session store"]
    Upload --> Extract["Validate, extract, and chunk"]
    Extract --> EmbedDocs["Ollama document embeddings"]
    EmbedDocs --> Store["PostgreSQL with pgvector"]
    Ask --> EmbedQuery["Ollama query embedding"]
    EmbedQuery --> Search["Vector and full-text search"]
    Store --> Search
    Search --> Fuse["Rank fusion and evidence check"]
    Fuse --> Gemini["Google Gemini"]
    Gemini --> Ask
    Ask --> Chat
    Upload --> Files["Local uploads directory"]
```

The full diagram and step-by-step flows are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The implementation details, including how embeddings and vectors are stored and searched, are in [docs/IMPLEMENTATION_GUIDE.md](docs/IMPLEMENTATION_GUIDE.md).

## Current status

- Phases 0–4 are manually verified: local foundation, document ingestion, hybrid retrieval, Gemini answers, chat, and protected document management.
- Phase 5 is in progress. A 12-question baseline evaluation set is documented; the first two questions passed, and the remaining questions were not run.
- Oracle deployment is planned, not yet completed.

See [docs/WORK_STATUS.md](docs/WORK_STATUS.md) for the phase plan and [docs/EVALUATION_SET.md](docs/EVALUATION_SET.md) for the evaluation questions and run log.

## Technology

| Area | Choice |
|---|---|
| Runtime and web app | Node.js 22, Express 5, EJS |
| Database | PostgreSQL 19 with pgvector |
| Embeddings | Ollama with `embeddinggemma:300m` (768 dimensions) |
| Answer generation | Google Gemini Developer API; default model `gemini-3.8-flash` |
| Supported documents | Text-based PDF and UTF-8 `.txt`, up to 10 MB each |
| Admin sessions | `express-session`, stored in PostgreSQL via `connect-pg-simple` |

## Requirements

- Node.js 22 or a compatible current Node.js release and npm.
- Docker Desktop (or another Docker installation) for PostgreSQL with pgvector.
- Ollama installed locally, with `embeddinggemma:300m` pulled.
- A Google Gemini API key.

## Local setup

### 1. Install dependencies and configure environment

From the repository root in PowerShell:

```powershell
npm.cmd ci
Copy-Item .env.example .env
notepad .env
```

Fill in `DATABASE_PASSWORD` and `GEMINI_API_KEY`. Keep `.env` private; it is excluded from Git. Configure the admin password hash and session secret using [docs/ADMIN.md](docs/ADMIN.md).

### 2. Start PostgreSQL with pgvector

If you do not already have a project database container, run this PowerShell command. Replace the example database password with a private value and use that same value in `.env`:

```powershell
docker run --name rag-postgres `
  -e POSTGRES_USER=raguser `
  -e POSTGRES_PASSWORD='change-this-private-password' `
  -e POSTGRES_DB=ragdb `
  -p 5432:5432 `
  -v rag-postgres-data-v19:/var/lib/postgresql `
  -d pgvector/pgvector:1.0.0-pg19
```

The named volume keeps database data when the container stops. If you already have the project container, start it with `docker start rag-postgres` instead of creating a second one.

### 3. Start Ollama and pull the embedding model

```powershell
ollama pull embeddinggemma:300m
ollama list
```

On Windows, Ollama normally runs in the background from its system tray app. If `ollama` is not on PowerShell's PATH, use the installed Ollama executable or update PATH.

### 4. Apply database migrations

```powershell
npm.cmd run migrate -- up --config-file migrations.config.mjs
```

### 5. Start the app and check its connections

```powershell
npm.cmd run dev
```

In another PowerShell window:

```powershell
Invoke-RestMethod http://localhost:3000/health
Invoke-RestMethod http://localhost:3000/health/db
```

Open [http://localhost:3000](http://localhost:3000) for chat. Open [http://localhost:3000/admin](http://localhost:3000/admin) for the protected admin area.

## Add and manage knowledge documents

Sign in at `/admin` and upload a text-based PDF or UTF-8 `.txt` file. The application extracts text, splits it into overlapping chunks, creates one embedding per chunk with Ollama, and stores the chunks and vectors in PostgreSQL. The admin page shows ingestion status and chunk count; failed files can be retried by uploading the same file again. Deleting a document removes its chunks and local uploaded copy.

The initial knowledge-base directory can also be imported from the command line:

```powershell
npm.cmd run import-documents -- .\knowledge_base
npm.cmd run list-documents
```

Documents are de-duplicated by SHA-256 content hash. Re-running import skips completed documents and retries failed ones. To intentionally reprocess them:

```powershell
npm.cmd run import-documents -- .\knowledge_base --reprocess
```

Scanned/image-only PDFs are not supported because OCR is not implemented.

## Ask questions from the command line or API

```powershell
npm.cmd run ask-knowledge-base -- "What technologies does Karan use?"
npm.cmd run ask-knowledge-base -- "What is Karan's favorite food?"
```

The first question should be answered from retrieved documents. The unsupported favorite-food question should abstain. The chat page uses the same `POST /api/ask` API; request and response formats are in [docs/API.md](docs/API.md).

To inspect retrieval without generating a Gemini answer:

```powershell
npm.cmd run search-documents -- "What projects has Karan built?"
```

This prints vector and keyword candidates, their fused ranking, and the context selected for the answer.

## Documentation

- [High-level architecture](docs/ARCHITECTURE.md)
- [Implementation guide: ingestion, Ollama, embeddings, vectors, retrieval, and Gemini](docs/IMPLEMENTATION_GUIDE.md)
- [Flow diagrams](docs/FLOW_DIAGRAMS.md)
- [Project structure](docs/PROJECT_STRUCTURE.md)
- [Dependencies and services](docs/DEPENDENCIES.md)
- [Chat API](docs/API.md)
- [Admin setup and document management](docs/ADMIN.md)
- [Evaluation set](docs/EVALUATION_SET.md)
- [Phase plan and manual verification status](docs/WORK_STATUS.md)
- [RAG fundamentals and project notes](rag-hybrid-search-guide.md)

## Scope and limitations

This is a learning-focused, single-user prototype. Ingestion currently runs in the web request and embeddings are generated sequentially; there is no background job queue. The design target is around 100 documents, but performance at that size has not yet been benchmarked. OCR, multi-user administration, and Oracle deployment are not implemented. Review the evaluation and operational-hardening tasks before deploying publicly.
