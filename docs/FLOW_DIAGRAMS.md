# Application flow diagrams

These diagrams show the current implementation. Ingestion is synchronous in the upload request; there is no job queue.

## Admin upload and indexing

```mermaid
flowchart TD
    A[Admin signs in] --> B[Upload PDF or TXT]
    B --> C{Allowed type and size?}
    C -- No --> D[Show validation message]
    C -- Yes --> E[Save original under uploads/]
    E --> F[Extract and normalize text]
    F --> G[Split into overlapping chunks]
    G --> H[Embed chunks with Ollama]
    H --> I[Persist document, chunks, vectors, and search data]
    I --> J[Show status and chunk count]
    H -. failure .-> K[Mark document failed; allow same-file retry]
```

## Chat question

```mermaid
flowchart TD
    A[Visitor submits question] --> B[Validate request]
    B --> C[Embed question once with Ollama]
    C --> D[Vector cosine search]
    B --> E[English full-text search]
    D --> F[Reciprocal Rank Fusion]
    E --> F
    F --> G[Select up to 5 chunks and 8,000 characters]
    G --> H{Evidence strong enough?}
    H -- No --> I[Return abstention answer]
    H -- Yes --> J[Ask Gemini using selected context]
    J --> K[Return answer and source citations]
```

## Admin session

```mermaid
sequenceDiagram
    actor Admin
    participant App as Express admin routes
    participant DB as PostgreSQL session store
    Admin->>App: Submit username and password
    App->>App: Verify configured username and scrypt password hash
    App->>DB: Save regenerated authenticated session
    DB-->>App: Session persisted
    App-->>Admin: HTTP-only session cookie
    Admin->>App: Open protected admin page
    App->>DB: Load session
    DB-->>App: Authenticated session
    App-->>Admin: Admin dashboard
```

For a component overview, see [ARCHITECTURE.md](ARCHITECTURE.md). For the embedding and retrieval details, see [IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md).
