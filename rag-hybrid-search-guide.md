# RAG fundamentals and project notes

This page summarizes the core ideas behind Retrieval-Augmented Generation (RAG). The implementation in this repository is documented in [docs/IMPLEMENTATION_GUIDE.md](docs/IMPLEMENTATION_GUIDE.md), and the current component diagram is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## What RAG does

A language model cannot be trusted to know private or changing facts from a project's documents. RAG adds a retrieval step before answer generation:

1. Search the indexed knowledge base for relevant passages.
2. Give a small selection of those passages and the question to the language model.
3. Return an answer with source information, or abstain when there is not enough evidence.

The quality of the answer depends on retrieval as well as the model. If the right evidence is not retrieved, a stronger generation prompt cannot reliably fix the miss.

## Core ideas

### Embeddings and vectors

An embedding model converts text into a fixed-length list of numbers. Semantically related text tends to have vectors that are near each other under a distance measure. This lets a search find related wording, not only exact word matches.

This project uses Ollama with `embeddinggemma:300m`, producing 768-dimensional vectors for document chunks and questions. Document vectors are generated at ingestion time and reused for later questions.

### Chunking

Chunking splits a long document into smaller passages. Smaller passages let retrieval send only relevant text to the language model, but poor boundaries can split a useful idea or separate a heading from its content. Overlap preserves some context across neighboring chunks.

This project currently uses 1,800-character chunks with 250 characters of overlap and records a detected section heading as source metadata. These are initial choices to evaluate, not universal settings.

### Vector search and keyword search

- **Vector search** finds passages by semantic similarity. It can retrieve a paraphrase but may rank exact names, IDs, or rare terms poorly.
- **Keyword search** finds passages containing query terms. This project uses PostgreSQL English full-text search with a GIN index and `ts_rank_cd`.
- **BM25** is a different lexical ranking algorithm. PostgreSQL full-text search in this project is not BM25.

Combining semantic and lexical results can cover some of each method's weaknesses.

### Reciprocal Rank Fusion

Reciprocal Rank Fusion (RRF) combines ranked lists without comparing their raw scores. A result at rank `r` contributes `1 / (k + r)` to its combined score for each list where it appears. This project uses `k = 60` and keeps the highest-ranked merged results for context selection.

### Grounded generation and abstention

Generation receives the user's question and selected passages. The system prompt instructs Gemini to use only that context, avoid unsupported claims, and say when information is missing. An evidence threshold can abstain before calling Gemini when retrieval itself is weak.

## What this project does not currently implement

- A cross-encoder reranker.
- BM25 or a separate search service.
- Background ingestion jobs or batch processing.
- OCR for scanned PDFs.
- Query rewriting or multi-tenant metadata filtering.
- A benchmark proving performance at the 100-document design target.

These are possible future improvements, not current features. See [docs/WORK_STATUS.md](docs/WORK_STATUS.md) for planned work and [docs/EVALUATION_SET.md](docs/EVALUATION_SET.md) for the current baseline questions.
