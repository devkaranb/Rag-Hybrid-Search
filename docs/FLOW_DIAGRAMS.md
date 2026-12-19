# Flow Diagrams

## Document ingestion

```mermaid
flowchart TD
    A[Admin signs in] --> B[Upload PDF or text file]
    B --> C[Validate type and size]
    C --> D[Store original file]
    D --> E[Create ingestion job]
    E --> F[Extract plain text]
    F --> G[Split text into chunks]
    G --> H[Request embeddings from Ollama]
    H --> I[Store document, chunks, and vectors in PostgreSQL + pgvector]
    I --> J[Show ingestion result in admin page]
    C -. invalid .-> K[Return a clear validation error]
    F -. extraction or provider failure .-> L[Mark job failed and expose retry/status]
```

## Question answering

```mermaid
flowchart TD
    A[Visitor opens the chat page and asks a question] --> B[Chat page sends API request]
    B --> C[Validate request and apply limits]
    C --> D[Embed question through Ollama]
    D --> E[Vector search in PostgreSQL]
    C --> F[Keyword search in PostgreSQL]
    E --> G[Combine ranked results with RRF]
    F --> G
    G --> H[Build grounded prompt from selected chunks]
    H --> I[Generate answer with Google Gemini]
    I --> J[Return answer to chat page]
```

## Admin access and document management

```mermaid
flowchart LR
    A[Admin browser] --> B[Login endpoint]
    B --> C{Credentials valid?}
    C -- No --> D[Reject login]
    C -- Yes --> E[Create authenticated session]
    E --> F[Protected admin pages and document API]
    F --> G[Upload, list, or delete documents]
```

## Design notes

- These diagrams describe the agreed intended direction; implementation details such as the web framework, session store, upload limits, queue, chunking strategy, and exact fusion query remain to be selected and documented in the relevant phase.
- Answer citations are not part of the initial requested response experience. Source metadata should still be retained internally where practical for debugging and future improvements.
- The ingestion job is shown as background work because it is a scale-friendly design target; the queue mechanism and local development setup will be decided before implementation.
