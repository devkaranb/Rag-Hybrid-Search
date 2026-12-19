# RAG Pipeline with Hybrid Search: Concepts and Starting Plan

## Context for the agent

- **Goal:** Build a RAG (Retrieval-Augmented Generation) pipeline with hybrid search.
- **Developer background:** Node.js, PHP, Laravel. No Python requirement. Comfortable with MySQL-style relational databases and Eloquent/migrations.
- **Scale:** Document count is unknown and could be large. The design must scale (queue-based ingestion, indexed search).
- **Current stage:** Learning the concepts first, then choosing what to learn and build. Do not jump to code unless asked. Explain concepts with concrete examples when asked.

---

## 1. The problem RAG solves

An LLM does not know private documents, and thousands of documents cannot be pasted into every prompt. RAG works in two steps:

1. **Retrieve** only the few relevant pieces of text.
2. **Generate** an answer by giving the LLM those pieces plus the question.

---

## 2. System flow

```
INDEXING (offline, done once per document)

  Documents -> Parse -> Chunk -> Embed -> Store in dual index
                                          (vector index + keyword index)


QUERY TIME (every user question)

  User question
       |
       +--> Vector search (meaning)   --+
       |                                |
       +--> Keyword search (BM25)     --+--> Fuse (RRF) --> Rerank --> LLM --> Answer
                                                            (top 50)   (top 5-10)
```

Mermaid version:

```mermaid
flowchart TD
    subgraph Indexing
    A[Documents] --> B[Parse]
    B --> C[Chunk]
    C --> D[Embed]
    D --> E[(Vector index)]
    C --> F[(Keyword index)]
    end
    subgraph Query
    Q[User question] --> V[Vector search]
    Q --> K[Keyword search BM25]
    E -.-> V
    F -.-> K
    V --> R[Fuse results RRF]
    K --> R
    R --> RR[Rerank]
    RR --> L[LLM answer]
    end
```

---

## 3. Concepts

### Part 1: Indexing

| Concept | What it is | Why it matters |
|---|---|---|
| **Parsing** | Convert PDF, DOCX, HTML into plain text | Messy parts are tables and scanned pages (OCR) |
| **Chunking** | Split documents into pieces of roughly 200-1000 words, usually with some overlap | Retrieve the relevant paragraph, not an 80-page file. Bad boundaries (cutting sentences, separating headings from content) hurt retrieval quality |
| **Embeddings** | An embedding model turns text into a list of numbers (e.g. 1536 dims) representing meaning. Similar meaning gives similar numbers | Lets search match "forgot my login" with "reset password" without shared words. Used via API; the math inside is not needed |
| **Vector index (ANN, HNSW)** | Index for finding nearest embeddings without comparing against every row | Makes semantic search fast at scale |
| **Keyword index (inverted index)** | Maps each word to the chunks containing it, like a book's back-of-book index | Makes keyword search fast |

### Part 2: Query time

| Concept | What it is | Strength | Weakness |
|---|---|---|---|
| **Vector search (semantic)** | Embed the question with the same model, find nearest chunks by cosine similarity | Meaning, paraphrases | Exact terms: error codes, names, IDs |
| **Keyword search (BM25)** | Scores chunks by query-word matches, weighting rare words more and common words less | Exact terms | Synonyms, paraphrases |
| **Hybrid search** | Run both and combine | Covers each method's blind spots | Needs a fusion step |
| **Fusion (RRF)** | Reciprocal Rank Fusion. Ignores raw scores (not comparable) and uses rank positions. Each list contributes `1 / (60 + rank)`; sum per chunk | Simple, robust | Only ranks matter, not score magnitude |
| **Reranking** | A cross-encoder model reads the question and each candidate together and re-scores them | Large quality boost | Slow, so only run on about 50 candidates, then keep top 5-10 |
| **Generation** | Put top chunks and the question into a prompt: "Answer using only this context, cite sources, say you don't know if missing" | Grounded answers | Poor retrieval means poor answers |

### Part 3: Surrounding concerns

- **Metadata filtering:** restrict search by user, date, document type, tenant.
- **Evaluation:** a set of 30-50 test questions with known answers. Metrics: recall@k, MRR, answer faithfulness. Without it, changes cannot be judged.
- **Background jobs:** ingestion should be queued (one job per document: parse, chunk, embed in batches, store). Use a content hash per document to avoid duplicates and detect changes.
- **Query rewriting (optional):** have an LLM rephrase vague questions before searching.

---

## 4. The three ideas that matter most

1. Embeddings: meaning represented as numbers.
2. Why keyword and vector search fail in opposite ways, which is the reason for hybrid.
3. Chunking: it quietly determines overall quality.

---

## 5. Suggested stack (developer knows Node and Laravel)

| Part | Option |
|---|---|
| Language | Laravel (PHP) or Node/TypeScript, whichever will be maintained |
| Parsing | PDF/DOCX parser libraries, or a service like Unstructured |
| Embeddings | OpenAI, Voyage, or Cohere embedding API |
| Storage | PostgreSQL with `pgvector` (vectors) and built-in full-text search (keywords) |
| Reranker | Cohere Rerank or Voyage rerank API |
| LLM | Claude API |
| Queue | Laravel Queues or BullMQ |

### Storage choice by scale

- **Up to about 1-5 million chunks:** Postgres + pgvector. One database does vector search, keyword search, filters, and RRF fusion in a single SQL query.
- **Larger, or less manual work wanted:** Qdrant, Weaviate, or Elasticsearch/OpenSearch, which have hybrid search built in.
- **Note:** Postgres built-in full-text search is not true BM25. If keyword quality matters, add `pg_search` (ParadeDB) or use Elasticsearch for the keyword side.

### Postgres-specific things to learn (small)

1. Install pgvector: `CREATE EXTENSION vector;`
2. A vector column, e.g. `embedding vector(1536)` (dimension must match the embedding model).
3. Two indexes: HNSW for vectors, GIN for full-text.
4. Queries: `<=>` distance operator for vectors, `to_tsvector` / `ts_rank` for keywords, merged with RRF.

Eloquent, migrations, and general SQL knowledge carry over from MySQL.

---

## 6. Recommended learning and build order

1. Embeddings and vector similarity
2. Chunking
3. Vector database basics (pgvector or alternative) and ANN/HNSW at a high level
4. Keyword search: TF-IDF, then BM25
5. Fusion: RRF (and weighted score blending as an alternative)
6. Reranking with cross-encoders
7. Prompting and generation (context injection, citations, "I don't know")
8. Evaluation: build the test-question set early

### Practical build path

1. Build vector-only RAG first and measure it on the test questions.
2. Add keyword search and RRF. Measure again.
3. Add the reranker. Measure again.
4. Add metadata filtering and queue-based ingestion at scale.

---

## 7. How the agent should help from here

- The developer is still in the learning phase. Explain concepts one at a time with concrete examples before suggesting code.
- When code is requested, ask whether to use Laravel or Node, and keep Postgres-specific parts minimal and explained.
- Prefer writing the pipeline by hand over heavy frameworks (LangChain, LlamaIndex) at first, so each step is understood.
- Always tie suggestions back to measurement with the test-question set.

### Open questions to settle next

- Laravel or Node for the implementation?
- Expected document types (PDF, DOCX, web pages, mixed) and approximate volume?
- Hosted (Supabase, Neon, RDS) or self-managed Postgres?
- Single-tenant or multi-tenant (affects metadata filtering design)?
