# Proposed Project Structure

This is the target structure for the Node.js RAG chat application. The application serves a chat page and a password-protected admin area; the question API is used by the chat page and remains available for future integrations.

```text
rag-knowledge-chat/
├── docs/                         # Architecture, flows, dependencies, task plan
├── src/
│   ├── app.js                    # HTTP app composition
│   ├── server.js                 # Startup and graceful shutdown
│   ├── config/                   # Validated environment configuration
│   ├── routes/                   # HTTP route definitions
│   ├── controllers/              # Request/response handling
│   ├── middleware/              # Authentication, validation, errors, limits
│   ├── services/                 # Ingestion, retrieval, answer generation
│   ├── repositories/             # Persistence and search queries
│   ├── providers/                # Ollama embeddings, Gemini generation
│   ├── repositories/             # Persistence and search queries
│   ├── database/                 # Connection, migrations, transaction helpers
│   ├── storage/                  # Local document storage adapter
│   └── utils/                    # Shared small utilities
├── migrations/                   # Versioned database schema changes
├── scripts/                      # Operational and development scripts
├── test/                         # Automated tests, if/when added
├── .env.example                  # Names and safe example values only
├── .gitignore
├── package.json
├── README.md
└── uploads/                       # Runtime files; ignored by version control
```

## Structure guidelines

- Keep HTTP handlers thin; put workflow logic in services.
- Keep provider-specific calls behind provider adapters so model/provider changes stay localized.
- Keep SQL and persistence details in repositories/database modules.
- Treat uploaded files as runtime data, not source code; exclude them and secrets from version control.
- Use migrations as the source of truth for schema changes.
- Add a queue only when ingestion is implemented; the initial queue technology is not yet chosen.
- Add files only when a phase needs them. This diagram is a direction, not a demand to create empty folders up front.
