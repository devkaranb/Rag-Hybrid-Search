export const up = (pgm) => {
  pgm.sql('DROP INDEX IF EXISTS document_chunks_search_vector_idx;');
  pgm.sql('ALTER TABLE document_chunks DROP COLUMN search_vector;');
  pgm.sql(`
    ALTER TABLE document_chunks
    ADD COLUMN search_vector tsvector
    GENERATED ALWAYS AS (to_tsvector('english', content)) STORED;
  `);
  pgm.sql('CREATE INDEX document_chunks_search_vector_idx ON document_chunks USING gin (search_vector);');
};

export const down = (pgm) => {
  pgm.sql('DROP INDEX IF EXISTS document_chunks_search_vector_idx;');
  pgm.sql('ALTER TABLE document_chunks DROP COLUMN search_vector;');
  pgm.sql(`
    ALTER TABLE document_chunks
    ADD COLUMN search_vector tsvector
    GENERATED ALWAYS AS (to_tsvector('simple', content)) STORED;
  `);
  pgm.sql('CREATE INDEX document_chunks_search_vector_idx ON document_chunks USING gin (search_vector);');
};
