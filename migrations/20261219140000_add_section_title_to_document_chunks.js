export const up = (pgm) => {
  pgm.sql('ALTER TABLE document_chunks ADD COLUMN section_title text;');
};

export const down = (pgm) => {
  pgm.sql('ALTER TABLE document_chunks DROP COLUMN section_title;');
};
