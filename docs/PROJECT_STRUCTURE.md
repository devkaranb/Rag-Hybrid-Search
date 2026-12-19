# Project structure

This tree reflects the current repository, rather than a future target layout.

```text
Rag Hybrid Search/
├── docs/
│   ├── ADMIN.md
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── DEPENDENCIES.md
│   ├── EVALUATION_SET.md
│   ├── FLOW_DIAGRAMS.md
│   ├── IMPLEMENTATION_GUIDE.md
│   ├── PROJECT_STRUCTURE.md
│   └── WORK_STATUS.md
├── knowledge_base/              # Source PDF and TXT material for import
├── migrations/                  # Versioned PostgreSQL and pgvector schema
├── public/                      # Chat/admin styles and browser JavaScript
├── scripts/                     # Import, inspect, search, ask, and secret helpers
├── src/
│   ├── app.js                    # Express middleware and route composition
│   ├── server.js                 # HTTP startup and graceful shutdown
│   ├── config/env.js             # Validated environment configuration
│   ├── database/pool.js          # PostgreSQL connection pool
│   ├── middleware/               # PostgreSQL-backed admin sessions
│   ├── repositories/             # Document/chunk SQL and search queries
│   ├── routes/                   # Health, chat API, page, and admin routes
│   ├── services/                 # Extraction, chunking, embeddings, RAG, Gemini
│   └── views/                    # EJS chat and admin pages
├── uploads/                      # Runtime admin uploads; ignored by Git
├── .env.example                  # Safe variable names and blank secret values
├── .gitignore
├── package.json
├── package-lock.json
├── rag-hybrid-search-guide.md    # RAG concepts aligned with the current design
└── README.md
```

## Main request paths

- `src/app.js` configures Helmet, CORS, body limits, static files, general rate limiting, and mounts routes.
- `src/routes/answer.routes.js` validates and limits `POST /api/ask` requests.
- `src/services/retrieval.service.js` obtains query embeddings, runs hybrid search, fuses ranks, and selects context.
- `src/services/question-answer.service.js` applies the evidence gate; `src/services/gemini-answer.service.js` handles grounded generation.
- `src/routes/admin.routes.js` protects admin pages and manages document uploads, listing, retries, and deletion.
- `src/services/document-ingestion.service.js` coordinates extraction, chunking, Ollama embeddings, and persistence.
- `src/repositories/document.repository.js` contains document/chunk SQL, vector search, full-text search, and deletion.

See [ARCHITECTURE.md](ARCHITECTURE.md) for component and sequence diagrams and [IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md) for implementation details.
