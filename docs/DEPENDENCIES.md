# Dependencies and Services

This file records selected services and dependencies. Installed package versions are reported from the user's local npm tree; `package-lock.json` is the authoritative resolved dependency tree.

## Agreed services

| Area | Current choice | Notes |
|---|---|---|
| Runtime | Node.js 22.13.1 with npm 10.9.2 | Existing installation retained at user's request |
| Embeddings | Ollama 0.40.24 running locally with `embeddinggemma:300m` | Output dimension is 768; model was manually verified with Ollama's embedding API |
| Answer generation | Google Gemini free tier | The app uses Gemini generation with a grounded prompt and evidence gate; default model is configurable |
| Database | PostgreSQL 19 + pgvector 1.0.0 in Docker | Local container publishes PostgreSQL on port 5432; Oracle deployment remains unverified |
| Documents | PDF and plain text | `pdf-parse` extracts text-based PDFs; Node.js built-ins decode UTF-8 text |
| Deployment | Oracle | Target compute, operating system, storage, and Ollama feasibility remain to be confirmed before deployment |

## Application dependency categories

| Category | Purpose | Decision status |
|---|---|---|
| HTTP server/framework | Express 5 (`express@5.3.0`) | Selected and installed |
| Admin page rendering | EJS (`ejs@7.0.2`) | Selected and installed; pages will be server-rendered |
| PostgreSQL client/query layer | `pg` (node-postgres, `pg@8.23.1`) | Installed and app connection manually verified |
| Database migrations | `node-pg-migrate@9.0.1` | Installed so migrations can run in the deployment environment |
| Vector column size | `vector(768)` | EmbeddingGemma 300M's default output is 768 dimensions; the app must keep this aligned with the model configuration |
| Keyword search index | PostgreSQL full-text search with GIN | Useful lexical retrieval for this prototype; PostgreSQL full-text search is not true BM25, so evaluate quality before deciding whether to add a BM25-capable search service |
| PDF text extraction | `pdf-parse@2.4.5` | Installed; supports the current Node 22 line and extracts text from text-based PDFs; it does not perform OCR |
| Upload handling | `multer@2.5.0` | Installed; attach only to the protected upload route and enforce file count, type, and size limits |
| Input validation | Zod (`zod@4.6.7`) | Selected and installed |
| Authentication/session | `express-session@1.19.0` with `connect-pg-simple@10.0.0` | Installed; session records use the PostgreSQL `app_sessions` table, and the administrator password is verified with Node.js scrypt |
| Logging | Pino (`pino@10.4.0`) and `pino-http@11.0.0` | Selected and installed |
| Background jobs | Process ingestion outside request lifecycle | Open |
| Test tooling | Automated checks if introduced | Open |
| Frontend/admin UI | EJS server-rendered pages | Selected; chat and protected document-management dashboard are implemented |
| Security and request controls | Helmet (`helmet@9.0.0`), CORS (`cors@2.8.6`), and `express-rate-limit@8.7.6` | Selected and installed |
| Environment configuration | dotenv (`dotenv@18.0.10`) | Selected and installed |
| Chunking and embeddings | In-repository character chunker plus Ollama `/api/embed` | Implemented with 1,800 character chunks, 250 character overlap, and 768-dimension validation; tune after retrieval evaluation |
| Answer generation | Gemini Developer API `generateContent` REST endpoint | `GEMINI_MODEL` is configurable (default `gemini-3.8-flash`); `GEMINI_THINKING_LEVEL` defaults to `low` for chat latency and can be set to `medium` or `high`; grounded prompt, initial evidence thresholds, and one retry for HTTP 503 overload are in place |

The versions above are the versions reported by the user's local `npm ls --depth=0` on 2026-12-19. The lockfile pins the resolved dependency tree.

## Configuration and secret handling

- Keep Gemini credentials and admin credentials out of source control.
- Keep `.env.example` limited to variable names and safe placeholders; `.env` is excluded from version control.
- Validate required configuration at startup and report missing values clearly without printing secret values.
- Document local Ollama and PostgreSQL prerequisites and health checks in the setup phase.

## Selection criteria

Prefer maintained, commonly used packages with clear documentation, compatible licenses, small operational burden, and a good fit for a learning project. Record the selected package, version policy, and reason here when each is chosen.
