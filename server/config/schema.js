// schema.js — single source of truth for table definitions and indexes
// imported by setup.js and run once to reset the database
// any changes to table structure should be made here

export const schema = `
  DROP TABLE IF EXISTS comments;
  DROP TABLE IF EXISTS violations;
  DROP TABLE IF EXISTS scofflaws;

  CREATE TABLE violations (
    id                 SERIAL PRIMARY KEY,
    violation_id       TEXT,
    address            TEXT,
    violation_date     DATE,
    violation_code     TEXT,
    violation_status   TEXT,
    description        TEXT,
    inspector_comments TEXT
  );

  CREATE TABLE scofflaws (
    id      SERIAL PRIMARY KEY,
    address TEXT,
    owner   TEXT
  );

  CREATE TABLE comments (
    id         SERIAL PRIMARY KEY,
    address    TEXT      NOT NULL,
    author     TEXT      NOT NULL,
    comment    TEXT      NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
  );

  CREATE INDEX idx_violations_address ON violations(address);
  CREATE INDEX idx_scofflaws_address  ON scofflaws(address);
  CREATE INDEX idx_violations_date    ON violations(violation_date);
  CREATE INDEX idx_comments_address   ON comments(address);
`;
