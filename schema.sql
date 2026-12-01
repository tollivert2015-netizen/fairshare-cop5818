PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS roommates (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE CHECK (length(trim(name)) > 0)
);

CREATE TABLE IF NOT EXISTS expenses (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  roommate_id  INTEGER NOT NULL REFERENCES roommates(id),
  description  TEXT    NOT NULL CHECK (length(trim(description)) > 0),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  expense_date TEXT    NOT NULL,  -- YYYY-MM-DD
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);
