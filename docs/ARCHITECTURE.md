# High-level architecture

The application is a single Node.js service with a visitor chat page and a protected administrator area. PostgreSQL stores document metadata, chunks, vectors, full-text search data, and admin sessions. Ollama creates embeddings locally. Gemini generates the final answer from the selected knowledge context.

## Component diagram

```mermaid
flowchart LR
    subgraph Browser[Browser clients]
      Visitor[Visitor]
      Administrator[Administrator]
    end

    subgraph App[Node.js / Express application]
      ChatPage[EJS chat page]
      AdminUI[EJS admin pages]
      AskAPI[POST /api/ask]
      Ingest[Extraction and ingestion service]
      Retrieval[Hybrid retrieval and context selection]
      Answer[Grounded answer service]
      Auth[Password and session middleware]
    end

    subgraph Local[Local services and storage]
      Ollama[Ollama<br/>EmbeddingGemma 300M]
      PostgreSQL["PostgreSQL with pgvector"]
      Uploads["Ignored uploads directory"]
    end

    Gemini[Google Gemini API]

    Visitor --> ChatPage
    ChatPage --> AskAPI
    Administrator --> AdminUI
    AdminUI --> Auth
    Auth --> PostgreSQL
    AdminUI --> Ingest
    Ingest --> Uploads
    Ingest --> Ollama
    Ingest --> PostgreSQL
    AskAPI --> Retrieval
    Retrieval --> Ollama
    Retrieval --> PostgreSQL
    Retrieval --> Answer
    Answer --> Gemini
    Gemini --> Answer
    Answer --> AskAPI
    AskAPI --> ChatPage
```

## Question-answer path

```mermaid
sequenceDiagram
    actor Visitor
    participant Chat as Chat page
    participant API as Express API
    participant Ollama
    participant DB as PostgreSQL + pgvector
    participant Gemini

    Visitor->>Chat: Enter a question
    Chat->>API: POST /api/ask
    API->>Ollama: Embed question
    Ollama-->>API: 768-dimensional vector
    par Vector retrieval
      API->>DB: Cosine-distance search
    and Keyword retrieval
      API->>DB: PostgreSQL English full-text search
    end
    DB-->>API: Ranked chunks and source metadata
    Note over API: Fuse rankings with RRF; select up to 5 chunks / 8,000 characters
    Note over API: Weak evidence returns the abstention answer without Gemini
    API->>Gemini: Question plus selected knowledge context
    Gemini-->>API: Grounded answer
    API-->>Chat: Answer, abstention flag, and source citations
    Chat-->>Visitor: Display answer and sources
```

## Ingestion path

```mermaid
flowchart TD
    Admin[Authenticated admin] --> Upload[Upload one PDF or TXT, maximum 10 MB]
    Upload --> Validate{Type, size, content valid?}
    Validate -- No --> Validation[Show input error]
    Validate -- Yes --> Save[Store original under uploads/]
    Save --> Extract[Extract normalized text]
    Extract --> Chunk[Split into 1,800-character chunks with 250-character overlap]
    Chunk --> Embed[Create one 768-dimensional Ollama embedding per chunk]
    Embed --> Persist[Persist document, chunks, vectors, and search metadata]
    Persist --> Complete[Show completed status and chunk count]
    Embed -. service error .-> Failed[Mark ingestion failed; allow retry]
```

## Trust and persistence boundaries

- The browser never receives the Gemini API key, database credentials, password hash, or session secret.
- Admin passwords are stored as scrypt hashes. Session records are stored in PostgreSQL; the browser receives an HTTP-only session cookie.
- Original admin-uploaded files are written under `uploads/`, which is ignored by Git. Imported source files stay in their source directory.
- Document chunks cascade-delete with their parent document. The vector and full-text indexes are database-managed.
- Gemini receives the question and only the selected context, not a request to search the database itself.

For the data model and the step-by-step explanation of the embedding/vector process, see [IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md).
