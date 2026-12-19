export const up = (pgm) => {
  pgm.sql('CREATE EXTENSION IF NOT EXISTS vector;');

  pgm.sql(`
    CREATE TABLE documents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      original_filename text NOT NULL,
      storage_key text NOT NULL UNIQUE,
      mime_type text NOT NULL CHECK (mime_type IN ('application/pdf', 'text/plain')),
      file_size_bytes bigint NOT NULL CHECK (file_size_bytes >= 0),
      content_sha256 char(64) NOT NULL UNIQUE,
      status text NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
      error_message text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  pgm.sql(`
    CREATE TABLE document_chunks (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      chunk_index integer NOT NULL CHECK (chunk_index >= 0),
      page_number integer CHECK (page_number IS NULL OR page_number > 0),
      content text NOT NULL CHECK (length(content) > 0),
      embedding vector(768),
      embedding_model text NOT NULL DEFAULT 'embeddinggemma:300m',
      search_vector tsvector GENERATED ALWAYS AS (to_tsvector('simple', content)) STORED,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT document_chunks_document_index_unique UNIQUE (document_id, chunk_index)
    );
  `);

  pgm.sql('CREATE INDEX documents_status_idx ON documents (status);');
  pgm.sql('CREATE INDEX documents_created_at_idx ON documents (created_at DESC);');
  pgm.sql('CREATE INDEX document_chunks_document_id_idx ON document_chunks (document_id);');
  pgm.sql('CREATE INDEX document_chunks_search_vector_idx ON document_chunks USING gin (search_vector);');
  pgm.sql('CREATE INDEX document_chunks_embedding_hnsw_idx ON document_chunks USING hnsw (embedding vector_cosine_ops);');
};

export const down = (pgm) => {
  pgm.sql('DROP TABLE IF EXISTS document_chunks;');
  pgm.sql('DROP TABLE IF EXISTS documents;');
};
