# Portfolio Knowledge Base RAG

A learning-focused Retrieval-Augmented Generation (RAG) project that will power an AI assistant on a separate portfolio website. The portfolio will call this project's API.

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
- **Portfolio integration:** Separate portfolio project calls this project's API
- **Answer citations:** Not required in the initial experience

## Project status

Planning and documentation are in progress. No application code or dependencies have been selected or installed yet. Phase tasks are tracked in [docs/WORK_STATUS.md](docs/WORK_STATUS.md). Task status is updated only after the user completes and confirms the corresponding manual verification steps.

## Documentation

- [Project structure](docs/PROJECT_STRUCTURE.md)
- [Flow diagrams](docs/FLOW_DIAGRAMS.md)
- [Dependencies and services](docs/DEPENDENCIES.md)
- [Work status and phased plan](docs/WORK_STATUS.md)
- [Original RAG learning guide](rag-hybrid-search-guide.md)

## Proposed user experience

An administrator signs in, uploads PDF or text documents, and checks ingestion status. The service parses and chunks the documents, creates embeddings through Ollama, and stores searchable chunks in PostgreSQL. A visitor on the portfolio asks a question; the API retrieves relevant content and asks Gemini to form an answer from it.

## Initial scope and boundaries

The first implementation is a maintainable prototype, not a multi-tenant service. It will use hybrid retrieval (vector and keyword search) and a small evaluation set created from project documents. Deployment details for Oracle, including available compute and whether Ollama can run there, will be confirmed before deployment work.

## Getting started

The setup and implementation steps are documented in [docs/WORK_STATUS.md](docs/WORK_STATUS.md). No install or run commands are provided yet because the application framework, package choices, and environment configuration are to be selected during the relevant phases.
