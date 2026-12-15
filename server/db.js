const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('./config');

fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
const db = new Database(config.dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS astrologers (
  id          INTEGER PRIMARY KEY,
  slug        TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  photo       TEXT,
  verified    INTEGER NOT NULL DEFAULT 1,
  rating      REAL,              -- real ratings only; NULL hides it
  reviews     INTEGER,
  experience  INTEGER,
  languages   TEXT,
  tags        TEXT NOT NULL,     -- JSON array, max 4 shown
  topics      TEXT NOT NULL,     -- JSON array used by search routing
  bio         TEXT,
  featured    INTEGER NOT NULL DEFAULT 0,
  sort        INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY,
  slug        TEXT UNIQUE NOT NULL,
  title       TEXT NOT NULL,
  price       INTEGER NOT NULL,  -- rupees
  compare_at  INTEGER,
  image       TEXT,
  description TEXT,
  bestseller  INTEGER NOT NULL DEFAULT 0,
  sort        INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS testimonials (
  id        INTEGER PRIMARY KEY,
  kind      TEXT NOT NULL CHECK (kind IN ('video','quote')),
  name      TEXT NOT NULL,
  place     TEXT,
  text      TEXT,
  rating    INTEGER,
  video_url TEXT,
  topic     TEXT,
  date_label TEXT,
  sort      INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS team (
  id    INTEGER PRIMARY KEY,
  name  TEXT NOT NULL,
  role  TEXT,
  photo TEXT,
  sort  INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS packages (
  id        INTEGER PRIMARY KEY,
  code      TEXT UNIQUE NOT NULL,
  label     TEXT NOT NULL,
  price     INTEGER,             -- NULL for Custom
  duration  TEXT,
  badge     TEXT,
  benefits  TEXT NOT NULL,       -- JSON [{text, included}]
  is_custom INTEGER NOT NULL DEFAULT 0,
  sort      INTEGER NOT NULL DEFAULT 0
);
-- "Someone is viewing" (yellow). Short-lived, refreshed by heartbeat.
CREATE TABLE IF NOT EXISTS holds (
  client_id     TEXT NOT NULL,
  astrologer_id INTEGER NOT NULL REFERENCES astrologers(id),
  date          TEXT NOT NULL,   -- YYYY-MM-DD
  time          TEXT NOT NULL,   -- HH:MM
  expires_at    INTEGER NOT NULL,
  PRIMARY KEY (client_id, astrologer_id, date)
);
-- UNIQUE constraint = no double booking, even under a race.
CREATE TABLE IF NOT EXISTS bookings (
  id             INTEGER PRIMARY KEY,
  astrologer_id  INTEGER NOT NULL REFERENCES astrologers(id),
  date           TEXT NOT NULL,
  time           TEXT NOT NULL,
  package_code   TEXT NOT NULL,
  amount         INTEGER NOT NULL,
  customer_name  TEXT NOT NULL,
  phone          TEXT NOT NULL,
  email          TEXT,
  concern        TEXT,
  status         TEXT NOT NULL DEFAULT 'confirmed',
  payment_status TEXT NOT NULL DEFAULT 'pending',
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (astrologer_id, date, time)
);
CREATE TABLE IF NOT EXISTS orders (
  id             INTEGER PRIMARY KEY,
  items          TEXT NOT NULL,
  total          INTEGER NOT NULL,
  customer_name  TEXT NOT NULL,
  phone          TEXT NOT NULL,
  email          TEXT,
  address        TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'received',
  payment_status TEXT NOT NULL DEFAULT 'pending',
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS enquiries (
  id         INTEGER PRIMARY KEY,
  kind       TEXT NOT NULL,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  message    TEXT,
  astrologer TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

// Add columns introduced after the first release.
const tcols = db.prepare('PRAGMA table_info(testimonials)').all().map((c) => c.name);
if (!tcols.includes('topic')) db.exec('ALTER TABLE testimonials ADD COLUMN topic TEXT');
if (!tcols.includes('date_label')) db.exec('ALTER TABLE testimonials ADD COLUMN date_label TEXT');

module.exports = db;
