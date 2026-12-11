import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

export type Db = Database.Database;

/** Opens (and migrates) a SQLite database file. */
export function openDb(file: string): Db {
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      passwordHash  TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('USER','ADMIN'))
    );
    CREATE TABLE IF NOT EXISTS events (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      code            TEXT NOT NULL UNIQUE,
      name            TEXT NOT NULL,
      venue           TEXT NOT NULL,
      category        TEXT NOT NULL,
      dateTime        TEXT NOT NULL,
      price           REAL NOT NULL CHECK (price >= 0),
      seatsAvailable  INTEGER NOT NULL CHECK (seatsAvailable >= 0)
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      userId      INTEGER NOT NULL REFERENCES users(id),
      eventId     INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      tickets     INTEGER NOT NULL CHECK (tickets >= 1),
      totalPrice  REAL NOT NULL,
      bookedAt    TEXT NOT NULL,
      status      TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED','CANCELLED'))
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(userId);
  `);
  return db;
}
