export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE app_sessions (
      sid varchar PRIMARY KEY,
      sess json NOT NULL,
      expire timestamp(6) NOT NULL
    );
  `);
  pgm.sql('CREATE INDEX app_sessions_expire_idx ON app_sessions (expire);');
};

export const down = (pgm) => {
  pgm.sql('DROP TABLE IF EXISTS app_sessions;');
};
