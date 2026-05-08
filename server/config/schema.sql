-- ─────────────────────────────────────────────────────────────────────────────
-- CREATE TABLE scriptlets
-- This documents the schema used in setup.js.
-- ─────────────────────────────────────────────────────────────────────────────

-- Building violations (City of Chicago dataset, filtered to Jan 1 2024+)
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

-- Building Code Scofflaw List (City of Chicago dataset)
CREATE TABLE scofflaws (
  id      SERIAL PRIMARY KEY,
  address TEXT,                       
  owner   TEXT
);

-- User-submitted comments tied to an address
CREATE TABLE comments (
  id         SERIAL PRIMARY KEY,
  address    TEXT      NOT NULL,   
  author     TEXT      NOT NULL,
  comment    TEXT      NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ─── indexes ─────────────────────────────────────────────────────────────────
-- Address indexes on all three tables for JOINS
-- Date index on violations for the scofflaws+date endpoint.

CREATE INDEX idx_violations_address ON violations(address);
CREATE INDEX idx_scofflaws_address  ON scofflaws(address);
CREATE INDEX idx_violations_date    ON violations(violation_date);
CREATE INDEX idx_comments_address   ON comments(address);