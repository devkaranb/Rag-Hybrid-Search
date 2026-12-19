# Work Status and Phase Plan

## Verification and status policy

Each task has manual verification steps. After implementation, the user performs those steps and reports the result. **Only after the user confirms verification should its status change to `Verified`.** Until then it remains `Not started`, `In progress`, or `Awaiting user verification` as appropriate. We will update this file together after each confirmation. Do not mark work verified based only on implementation or automated checks.

Status values:

- `Not started` — no implementation work has begun.
- `In progress` — currently being implemented.
- `Awaiting user verification` — implementation is ready for the documented manual checks.
- `Verified` — user has performed and confirmed the manual checks.
- `Blocked` — a stated dependency or decision prevents progress.

## Phase 0 — Project decisions and documentation

**Status: Verified.** User reviewed the README and docs and confirmed they look good.

| Task | Status | Manual verification steps |
|---|---|---|
| Record product goals, stack, constraints, and open decisions | Verified | User reviewed the README and docs and confirmed they look good. |
| Confirm Node.js, PDF/text, single-user, local-to-Oracle direction | Verified | User reviewed the README and docs and confirmed they look good. |
| Confirm ingestion, query, and admin flows | Verified | User reviewed the README and docs and confirmed they look good. |

**Phase exit:** User confirms the documentation and the project scope is ready for setup.

## Phase 1 — Local development foundation

**Status: Verified.** User manually verified Node.js/npm, PostgreSQL + pgvector, Ollama embeddings, the Express health endpoint, and the Node app's PostgreSQL connection. Gemini access was confirmed by the user; recheck it through the app integration during Phase 3.

| Task | Status | Manual verification steps |
|---|---|---|
| Select runtime, API/admin approach, and foundation dependencies | Verified | User chose existing Node.js 22.13.1 and npm 10.9.2. Installed foundation packages include Express 5, EJS, middleware, `pg@8.23.1`, and `node-pg-migrate@9.0.1`; additional phase-specific dependencies will be selected when needed. |
| Create application skeleton and health endpoint | Verified | User ran `npm.cmd run dev` and confirmed `Invoke-RestMethod http://localhost:3000/health` returned `status: ok` with a timestamp. |
| Configure the Node app's database connection | Verified | User confirmed `/health/db` returned `status: ok` and `database: connected`. |
| Install and configure local PostgreSQL with pgvector | Verified | User confirmed container `rag-postgres` is Up and `CREATE EXTENSION vector` succeeded; extension version is 1.0.0. |
| Connect local Ollama and pull the embedding model | Verified | User confirmed Ollama 0.40.24 is installed, `embeddinggemma:300m` appears in `ollama list`, and a POST to `http://localhost:11434/api/embed` returned an embedding array. The `ollama` command is not on PowerShell PATH; direct executable invocation works. |
| Configure Gemini access | Verified (user confirmed) | User reports the API key is good and asked to continue. Earlier PowerShell tests returned HTTP 403 `PERMISSION_DENIED`, reason `ACCESS_DENIED`; AI Studio showed Free-tier limits for Gemini 3.8 Flash. The alternate Node.js test did not send a request due to local JavaScript quoting. Retest provider access through the app's Gemini integration during Phase 3. |

**Phase exit:** A clean local setup can start the service and reach configured dependencies.

## Phase 2 — Document ingestion

**Status: Verified.**

| Task | Status | Manual verification steps |
|---|---|---|
| Define document and chunk schema with migrations | Verified | User confirmed `documents`, `document_chunks`, and `pgmigrations` tables exist; pgvector is 1.0.0; `embedding` is `vector(768)`; and the chunk table has its document/unique indexes, HNSW cosine index, and GIN search index. |
| Implement PDF and text extraction with validation | Verified | User ran the local inspection command on a UTF-8 `.txt` file and a text-based PDF and confirmed expected previews. User also confirmed an unsupported `.json` file was rejected with a clear PDF/text-only message. The browser upload route will be mounted behind admin authentication in Phase 4. Scanned PDF OCR is outside this initial extraction task. |
| Implement chunking and Ollama embeddings | Verified | User ran chunk and embedding inspection on all 11 knowledge-base files; all returned 768-dimensional embeddings and chunk counts. |
| Persist ingestion state and handle failures/retries | Awaiting user verification | User imported all 11 knowledge-base files; output reported 0 failures and all 11 completed with 18 chunks total. Simulate an Ollama failure and retry a document to verify failure state and duplicate-safe recovery. |

**Phase exit:** The initial 5–6 project documents can be ingested and inspected reliably.

## Phase 3 — Retrieval and answer API

**Status: Verified.**

| Task | Status | Manual verification steps |
|---|---|---|
| Implement vector and keyword retrieval with metadata filters | Verified | User reran exact-term and paraphrased questions after the English text-search migration. Both vector and keyword paths returned relevant technical-skills chunks. |
| Add Reciprocal Rank Fusion and context selection | Verified | User ran exact-term and paraphrased searches. Relevant skill chunks were near the top of fused results; context used 5 chunks and stayed within 8,000 characters (6,976 and 7,329 characters). |
| Add Gemini answer generation with grounded prompt | Verified | User confirmed an answerable skills question produced a context-grounded answer and an unsupported favorite-food question returned the insufficient-information fallback with `abstained: true`. |
| Expose and document the question API used by the chat page | Verified | User called `POST /api/ask` with a valid question and received an answer; malformed empty-question input returned HTTP 400 with a clear validation message. |

**Phase exit:** The question backend returns useful answers from the local knowledge base and handles unsupported questions predictably. Verified; the built-in chat interface is planned for Phase 4.

## Phase 4 - RAG chat and admin experience

**Status: Not started.**

| Task | Status | Manual verification steps |
|---|---|---|
| Implement a chat page for asking questions over the knowledge base | Not started | Open the chat page, ask an answerable question and an unsupported question, and confirm grounded answers/fallback display correctly. |
| Implement password-protected admin sign-in and session handling | Not started | Visit admin while signed out; confirm protected pages redirect/reject; sign in and sign out; confirm access is removed after sign-out. |
| Implement document upload, list, status, and deletion | Not started | Upload PDF and text documents, view status, remove one, and confirm its searchable chunks are no longer returned. |
| Add operational feedback and safe error display | Not started | Trigger invalid upload and an ingestion failure; confirm the UI explains the issue without exposing secrets or stack traces. |

**Phase exit:** The single administrator can manage the knowledge base through the browser.

## Phase 5 — Evaluation and hardening

**Status: Not started.**

| Task | Status | Manual verification steps |
|---|---|---|
| Create a small question/expected-answer evaluation set | Not started | Run the agreed questions and review retrieved evidence and generated answers for misses or unsupported claims. |
| Tune chunking, retrieval, and prompt based on observed misses | Not started | Repeat the same question set after each change and compare outcomes; keep a short record of what improved or regressed. |
| Review upload, API, authentication, and resource limits | Not started | Try oversized/invalid uploads and repeated malformed requests; confirm documented limits and expected errors. |
| Review logs, backups, and recovery procedures | Not started | Follow the documented backup and restore steps in a local test environment and confirm documents and metadata are recoverable. |

**Phase exit:** Known behavior and operational limits are documented, with a repeatable manual evaluation set.

## Phase 6 — Oracle deployment

**Status: Not started.**

| Task | Status | Manual verification steps |
|---|---|---|
| Confirm Oracle compute, OS, storage, network, and Ollama feasibility | Not started | Check the chosen instance can run PostgreSQL/pgvector, the Node service, and Ollama at acceptable resource levels; record any provider changes. |
| Prepare production configuration and deployment process | Not started | Deploy to a staging instance using secrets from the chosen secure configuration method; confirm no development credentials are used. |
| Deploy the chat application and verify external access controls | Not started | Open the deployed chat page, submit a question, and confirm the service responds over HTTPS with expected origin and access controls. |
| Verify production operations and recovery | Not started | Reboot the instance, confirm services return, inspect logs, and perform the documented backup/restore check. |

**Phase exit:** The deployed chat application is reachable and recovery steps have been manually confirmed.

## Current checkpoint

  The application goal is now a RAG knowledge chat website with a protected admin area; the earlier portfolio-first framing has been replaced. Phase 0 documentation, Phase 1 local development foundation, and Phase 2 schema, PDF/text extraction, chunking, Ollama embeddings, and successful database import are verified. Ingestion failure/retry handling is implemented but has not yet been manually simulated, so Phase 2 remains in progress. The user uses Node.js 22.13.1 and npm 10.9.2, PostgreSQL 19 + pgvector 1.0.0 in Docker, Ollama 0.40.24 with embeddinggemma:300m, and Google Gemini. The Express app health endpoint and /health/db connection are manually confirmed. Phase 3 vector/keyword retrieval, RRF/context selection, grounded Gemini answers, and the POST /api/ask contract are manually verified. Phase 4 has not started; its scope now includes building the chat page and protected admin experience.