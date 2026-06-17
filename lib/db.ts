import { DatabaseSync } from 'node:sqlite';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'experiments.db');
export const db = new DatabaseSync(dbPath);

// Enable WAL (Write-Ahead Logging) mode and busy timeout for concurrent builds
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA busy_timeout = 5000');

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS experiments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      hypothesis TEXT NOT NULL,
      status TEXT NOT NULL,
      startDate TEXT NOT NULL,
      notes TEXT,
      winner TEXT,
      improvement REAL,
      confidence TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS variants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      experimentId INTEGER NOT NULL,
      name TEXT NOT NULL,
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      spend REAL NOT NULL DEFAULT 0.0,
      variantType TEXT NOT NULL,
      FOREIGN KEY (experimentId) REFERENCES experiments (id) ON DELETE CASCADE
    );
  `);

  try {
    db.exec('ALTER TABLE variants ADD COLUMN spend REAL DEFAULT 0.0');
  } catch (error) {
    // Column already exists, ignore
  }

  console.log('Database initialized.');
}

// Automatically initialize database when importing
initializeDatabase();
