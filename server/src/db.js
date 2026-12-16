/**
 * SQLite database (one file: server/data/gym.db).
 * Tables are created automatically on first start.
 * Back up = copy that file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ROOT } from './config.js';

const dir = process.env.GYM_DATA_DIR || path.join(ROOT, 'data');
fs.mkdirSync(dir, { recursive: true });

export const db = new DatabaseSync(path.join(dir, 'gym.db'));
db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

db.exec(`
CREATE TABLE IF NOT EXISTS members (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name    TEXT NOT NULL,
    phone        TEXT NOT NULL,                 -- +2519XXXXXXXX
    plan         TEXT NOT NULL DEFAULT '',      -- sports summary, e.g. "Boxing (+rent) + Aerobics"
    monthly_fee  REAL NOT NULL DEFAULT 0,
    start_date   TEXT NOT NULL,                 -- YYYY-MM-DD
    expiry_date  TEXT NOT NULL,                 -- next payment due date
    sms_enabled  INTEGER NOT NULL DEFAULT 1,
    status       TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','frozen','cancelled')),
    notes        TEXT,
    created_at   TEXT
);
CREATE INDEX IF NOT EXISTS idx_members_expiry ON members(expiry_date);
CREATE INDEX IF NOT EXISTS idx_members_phone ON members(phone);

CREATE TABLE IF NOT EXISTS sports (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    monthly_fee  REAL NOT NULL DEFAULT 0,
    rent_item    TEXT,                          -- e.g. "Boxing gloves" (NULL = nothing to rent)
    rent_fee     REAL NOT NULL DEFAULT 0,       -- per month
    is_active    INTEGER NOT NULL DEFAULT 1,
    sort_order   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS member_sports (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id   INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    sport_id    INTEGER NOT NULL REFERENCES sports(id),
    needs_rent  INTEGER NOT NULL DEFAULT 0,
    fee         REAL NOT NULL DEFAULT 0,        -- price when registered
    rent_fee    REAL NOT NULL DEFAULT 0,
    UNIQUE (member_id, sport_id)
);

CREATE TABLE IF NOT EXISTS payment_methods (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL UNIQUE COLLATE NOCASE,
    needs_ref   INTEGER NOT NULL DEFAULT 0,     -- ask for transaction / receipt number
    is_active   INTEGER NOT NULL DEFAULT 1,
    sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS payments (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id   INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    amount      REAL NOT NULL,
    months      INTEGER NOT NULL,
    method      TEXT NOT NULL,
    reference   TEXT,
    paid_on     TEXT NOT NULL,
    new_expiry  TEXT NOT NULL,
    created_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(paid_on);

CREATE TABLE IF NOT EXISTS sms_log (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id   INTEGER REFERENCES members(id) ON DELETE SET NULL,
    phone       TEXT NOT NULL,
    type        TEXT NOT NULL,                  -- before / due / overdue / manual / receipt / test
    due_date    TEXT,
    message     TEXT NOT NULL,
    status      TEXT NOT NULL,                  -- sent / failed / dry-run
    response    TEXT,
    created_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_sms_dupe ON sms_log(member_id, type, due_date);

-- Join / free-trial requests from the website form
CREATE TABLE IF NOT EXISTS leads (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    phone       TEXT NOT NULL,
    email       TEXT,
    plan        TEXT,
    message     TEXT,
    status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','joined')),
    created_at  TEXT NOT NULL
);

-- Staff ticked "reminded" for this member's current due date
CREATE TABLE IF NOT EXISTS reminder_marks (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id  INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    due_date   TEXT NOT NULL,
    marked_at  TEXT NOT NULL,
    marked_by  TEXT,
    UNIQUE (member_id, due_date)
);

CREATE TABLE IF NOT EXISTS admins (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    username  TEXT NOT NULL UNIQUE,
    pass_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    token    TEXT PRIMARY KEY,
    data     TEXT NOT NULL,
    expires  INTEGER NOT NULL
);
`);

/* ---------- Starting data (edit in Admin > Settings) ---------- */
if (!db.prepare('SELECT COUNT(*) AS n FROM sports').get().n) {
    const ins = db.prepare('INSERT INTO sports (name, monthly_fee, rent_item, rent_fee, sort_order) VALUES (?,?,?,?,?)');
    [
        ['Gym / Fitness', 2500, null, 0],
        ['Aerobics', 1500, null, 0],
        ['Zumba', 1500, null, 0],
        ['Taekwondo', 1800, 'Uniform (dobok)', 300],
        ['Karate', 1800, 'Uniform (gi)', 300],
        ['Boxing', 2000, 'Boxing gloves', 300],
        ['Kickboxing', 2000, 'Boxing gloves', 300],
        ['Yoga', 1500, 'Yoga mat', 150],
    ].forEach((s, i) => ins.run(...s, i + 1));
}
if (!db.prepare('SELECT COUNT(*) AS n FROM payment_methods').get().n) {
    const ins = db.prepare('INSERT INTO payment_methods (name, needs_ref, sort_order) VALUES (?,?,?)');
    [
        ['Cash', 0], ['Telebirr', 1], ['CBE Birr', 1], ['M-Pesa', 1],
        ['Bank transfer – CBE', 1], ['Bank transfer – Awash', 1], ['Bank transfer – Dashen', 1],
        ['Bank transfer – Abyssinia', 1], ['Cheque', 1],
    ].forEach((p, i) => ins.run(...p, i + 1));
}

/** Run fn inside a transaction: all changes are saved, or none. */
export function tx(fn) {
    db.exec('BEGIN');
    try {
        const result = fn();
        db.exec('COMMIT');
        return result;
    } catch (err) {
        db.exec('ROLLBACK');
        throw err;
    }
}
