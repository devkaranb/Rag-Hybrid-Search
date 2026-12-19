# RAG Knowledge Chat

A learning-focused Retrieval-Augmented Generation (RAG) application with a built-in chat page for asking questions about a curated knowledge base. A password-protected admin page manages the documents. The question API is the chat page's backend and can also support future integrations.

## Agreed direction

- **Runtime:** Node.js
- **Document types:** PDF and plain text
- **Initial collection:** 5–6 documents, with a design target of about 100
- **Users:** Single-user application
- **Development:** Local machine
- **Planned deployment:** Oracle
- **Embeddings:** EmbeddingGemma 300M via locally running Ollama
- **Answer generation:** Google Gemini free tier
- **Storage/search:** PostgreSQL with pgvector, installed locally for development
- **Document management:** Password-protected admin page
- **User experience:** Chat with the indexed knowledge base through this application's web page
- **Answer citations:** Not required in the initial experience

## Project status

The local app foundation, PDF/text extraction, chunking, and Ollama embedding inspection are implemented. Phase tasks are tracked in [docs/WORK_STATUS.md](docs/WORK_STATUS.md). Task status is updated only after the user completes and confirms the corresponding manual verification steps.

## Documentation

- [Project structure](docs/PROJECT_STRUCTURE.md)
- [Flow diagrams](docs/FLOW_DIAGRAMS.md)
- [Dependencies and services](docs/DEPENDENCIES.md)
- [Work status and phased plan](docs/WORK_STATUS.md)
- [Chat API contract](docs/API.md)
- [Original RAG learning guide](rag-hybrid-search-guide.md)

## Local app setup checkpoint

The current foundation uses the existing Node.js 22 installation with npm, Express 5, and EJS. Configure the local database credentials before starting the app:

```powershell
Copy-Item .env.example .env
notepad .env
```

Set `DATABASE_PASSWORD` in `.env` to the password configured for the Docker database. Keep `.env` private; it is excluded from version control. Then start the app from the repository root:

```powershell
npm.cmd run dev
```

Check the HTTP service and database connection from a second PowerShell window:

```powershell
Invoke-RestMethod http://localhost:3000/health
Invoke-RestMethod http://localhost:3000/health/db
```

The database response should report `status: ok` and `database: connected`. AI provider checks are separate setup tasks.

## Inspect a local text or PDF file

The extraction service can be checked from the command line before the protected admin upload page is implemented:

```powershell
npm.cmd run inspect-document -- "C:\path\to\sample.txt"
npm.cmd run inspect-document -- "C:\path\to\sample.pdf"
```

The command prints the detected type, extracted character count, and a short text preview. It accepts UTF-8 `.txt` files and text-based PDFs up to 10 MB. Image-only scanned PDFs need OCR, which is not included yet.

## Import local knowledge-base files

With the PostgreSQL container and Ollama running, import supported `.txt` and `.pdf` files from a folder, including subfolders:

```powershell
npm.cmd run import-documents -- .\knowledge_base
```

Check document status and stored chunk counts:

```powershell
npm.cmd run list-documents
```

Files are de-duplicated by SHA-256 content hash. Re-running the import skips completed files and retries failed files.

Apply pending migrations with PostgreSQL running:

```powershell
npm.cmd run migrate -- up --config-file migrations.config.mjs
```

Search stored chunks through vector similarity and PostgreSQL full-text search:

```powershell
npm.cmd run search-documents -- "What projects has Karan built?"
```

The command prints vector and keyword candidates separately, their Reciprocal Rank Fusion (RRF) ranking, and the selected context. Context is currently limited to five chunks and 8,000 characters. The chat page uses the `POST /api/ask` endpoint; see [docs/API.md](docs/API.md) for its request format.

## Ask a question with Gemini

Set `GEMINI_API_KEY` in your private `.env` file. The default model is `gemini-3.8-flash`; override it with `GEMINI_MODEL` if needed. Then ask an answerable question and an unsupported question:

```powershell
npm.cmd run ask-knowledge-base -- "What technologies does Karan use?"
npm.cmd run ask-knowledge-base -- "What is Karan's favorite food?"
```

The response includes the answer and retrieval metadata. The prompt instructs Gemini to use only selected knowledge-base context and state when that context is insufficient. A retrieval-evidence gate returns the fallback without calling Gemini when the search results are too weak; its initial thresholds will be tuned during evaluation.

## Proposed user experience

An administrator signs in, uploads PDF or text documents, and checks ingestion status. The service parses and chunks the documents, creates embeddings through Ollama, and stores searchable chunks in PostgreSQL. A visitor opens the chat page, asks a question, and receives a grounded Gemini answer based on relevant knowledge-base content.

## Initial scope and boundaries

The first implementation is a maintainable single-user prototype, not a multi-tenant service. It will use hybrid retrieval (vector and keyword search) and a small evaluation set created from project documents. Deployment details for Oracle, including available compute and whether Ollama can run there, will be confirmed before deployment work.

## Getting started

The setup and implementation steps are documented in [docs/WORK_STATUS.md](docs/WORK_STATUS.md).
