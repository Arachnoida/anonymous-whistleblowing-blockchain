import sqlite3
from contextlib import contextmanager
from pathlib import Path
from app.core.config import get_settings

SCHEMA = """
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id TEXT UNIQUE NOT NULL,
    tracking_code_hash TEXT UNIQUE NOT NULL,
    title_preview TEXT NOT NULL,
    category TEXT NOT NULL,
    incident_location TEXT,
    incident_date TEXT,
    report_path TEXT NOT NULL,
    evidence_path TEXT,
    evidence_filename TEXT,
    report_hash TEXT NOT NULL,
    evidence_hash TEXT,
    combined_hash TEXT NOT NULL,
    status TEXT NOT NULL,
    tx_hash TEXT,
    chain_status TEXT NOT NULL DEFAULT 'OFFCHAIN_ONLY',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    details TEXT,
    tx_hash TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY(report_id) REFERENCES reports(report_id)
);
"""

@contextmanager
def get_db():
    settings = get_settings()
    conn = sqlite3.connect(settings.database_path)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()

def init_db() -> None:
    settings = get_settings()
    Path(settings.database_path).parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(settings.database_path) as conn:
        conn.executescript(SCHEMA)
        conn.commit()
