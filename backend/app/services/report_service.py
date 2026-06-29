import json
import secrets
from datetime import datetime, timezone
from pathlib import Path
from fastapi import UploadFile
from app.database import get_db
from app.models.status import ReportStatus
from app.services.encryption_service import encrypt_bytes, decrypt_bytes
from app.services.hashing_service import sha256_bytes, sha256_text, combined_hash as make_combined_hash
from app.services.storage_service import save_encrypted_report, save_encrypted_evidence, read_file, report_payload_to_bytes
from app.services import blockchain_service
from app.services.blockchain_service import BlockchainUnavailable


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def generate_report_id() -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
    return f"RPT-{stamp}-{secrets.token_hex(3).upper()}"


def generate_tracking_code() -> str:
    return f"TRK-{secrets.token_urlsafe(18)}"


async def submit_report(
    title: str,
    category: str,
    incident_location: str | None,
    incident_date: str | None,
    description: str,
    evidence: UploadFile | None,
) -> dict:
    report_id = generate_report_id()
    tracking_code = generate_tracking_code()
    created_at = now_iso()

    payload = {
        "report_id": report_id,
        "title": title,
        "category": category,
        "incident_location": incident_location,
        "incident_date": incident_date,
        "description": description,
        "created_at": created_at,
    }
    payload_bytes = report_payload_to_bytes(payload)
    encrypted_report = encrypt_bytes(payload_bytes, associated_data=report_id.encode("utf-8"))
    report_path = save_encrypted_report(report_id, encrypted_report)
    report_hash = sha256_bytes(encrypted_report)

    evidence_path = None
    evidence_hash = None
    evidence_filename = None
    if evidence is not None and evidence.filename:
        raw_evidence = await evidence.read()
        if raw_evidence:
            evidence_filename = evidence.filename
            encrypted_evidence = encrypt_bytes(raw_evidence, associated_data=report_id.encode("utf-8"))
            evidence_path = save_encrypted_evidence(report_id, encrypted_evidence, evidence.filename)
            evidence_hash = sha256_bytes(encrypted_evidence)

    combined = make_combined_hash(report_hash, evidence_hash)
    tracking_code_hash = sha256_text(tracking_code)

    tx_hash = None
    chain_status = "OFFCHAIN_ONLY"
    status = ReportStatus.SUBMITTED.value
    try:
        tx_hash = blockchain_service.register_report(report_id, report_hash, evidence_hash, combined)
        chain_status = "ON_CHAIN"
        status = ReportStatus.REGISTERED_ON_CHAIN.value
    except Exception as exc:
        print(f"[BLOCKCHAIN ERROR] {type(exc).__name__}: {exc}")
        tx_hash = f"OFFCHAIN_ONLY: {type(exc).__name__}: {str(exc)}"

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO reports (
                report_id, tracking_code_hash, title_preview, category,
                incident_location, incident_date, report_path, evidence_path,
                evidence_filename, report_hash, evidence_hash, combined_hash,
                status, tx_hash, chain_status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                report_id, tracking_code_hash, title[:120], category,
                incident_location, incident_date, str(report_path), str(evidence_path) if evidence_path else None,
                evidence_filename, report_hash, evidence_hash, combined,
                status, tx_hash, chain_status, created_at, created_at,
            ),
        )
        conn.execute(
            "INSERT INTO audit_logs (report_id, actor_role, action, details, tx_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (report_id, "WHISTLEBLOWER", "SUBMITTED", "Report submitted anonymously", tx_hash, created_at),
        )

    return {
        "report_id": report_id,
        "tracking_code": tracking_code,
        "status": status,
        "report_hash": report_hash,
        "evidence_hash": evidence_hash,
        "combined_hash": combined,
        "tx_hash": tx_hash,
        "chain_status": chain_status,
    }


def get_status_by_tracking_code(tracking_code: str) -> dict | None:
    tracking_hash = sha256_text(tracking_code)
    with get_db() as conn:
        row = conn.execute(
            "SELECT report_id, status, category, created_at, updated_at, chain_status, tx_hash FROM reports WHERE tracking_code_hash = ?",
            (tracking_hash,),
        ).fetchone()
    return dict(row) if row else None


def list_reports() -> list[dict]:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT report_id, title_preview, category, status, created_at, chain_status FROM reports ORDER BY created_at DESC"
        ).fetchall()
    return [dict(row) for row in rows]


def _verify_integrity(row: dict) -> bool:
    encrypted_report = read_file(row["report_path"])
    report_hash = sha256_bytes(encrypted_report)
    evidence_hash = None
    if row.get("evidence_path"):
        encrypted_evidence = read_file(row["evidence_path"])
        evidence_hash = sha256_bytes(encrypted_evidence)
    combined = make_combined_hash(report_hash, evidence_hash)
    return (
        report_hash == row["report_hash"]
        and (row["evidence_hash"] is None or evidence_hash == row["evidence_hash"])
        and combined == row["combined_hash"]
    )


def get_report_detail(report_id: str) -> dict | None:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM reports WHERE report_id = ?", (report_id,)).fetchone()
        if not row:
            return None
        report = dict(row)

    integrity_valid = _verify_integrity(report)
    encrypted_report = read_file(report["report_path"])
    payload_bytes = decrypt_bytes(encrypted_report, associated_data=report_id.encode("utf-8"))
    payload = json.loads(payload_bytes.decode("utf-8"))

    if not integrity_valid:
        update_report_status(report_id, ReportStatus.TAMPERED.value, actor_role="SYSTEM")

    with get_db() as conn:
        conn.execute(
            "INSERT INTO audit_logs (report_id, actor_role, action, details, tx_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (report_id, "INVESTIGATOR", "VIEWED", "Investigator opened report detail", None, now_iso()),
        )

    return {
        "report_id": report_id,
        "title": payload["title"],
        "category": payload["category"],
        "incident_location": payload.get("incident_location"),
        "incident_date": payload.get("incident_date"),
        "description": payload["description"],
        "evidence_filename": report.get("evidence_filename"),
        "status": ReportStatus.TAMPERED.value if not integrity_valid else report["status"],
        "integrity_valid": integrity_valid,
        "report_hash": report["report_hash"],
        "evidence_hash": report.get("evidence_hash"),
        "combined_hash": report["combined_hash"],
        "tx_hash": report.get("tx_hash"),
        "chain_status": report["chain_status"],
        "created_at": report["created_at"],
        "updated_at": report["updated_at"],
    }


def update_report_status(report_id: str, status: str, actor_role: str = "INVESTIGATOR") -> dict | None:
    allowed = {s.value for s in ReportStatus}
    if status not in allowed:
        raise ValueError(f"Unsupported status: {status}")

    updated_at = now_iso()
    tx_hash = None
    chain_status = "OFFCHAIN_ONLY"
    try:
        tx_hash = blockchain_service.update_status(report_id, status)
        chain_status = "ON_CHAIN"
    except (BlockchainUnavailable, Exception) as exc:
        tx_hash = f"OFFCHAIN_ONLY: {type(exc).__name__}"

    with get_db() as conn:
        existing = conn.execute("SELECT report_id FROM reports WHERE report_id = ?", (report_id,)).fetchone()
        if not existing:
            return None
        conn.execute(
            "UPDATE reports SET status = ?, updated_at = ?, tx_hash = ?, chain_status = ? WHERE report_id = ?",
            (status, updated_at, tx_hash, chain_status, report_id),
        )
        conn.execute(
            "INSERT INTO audit_logs (report_id, actor_role, action, details, tx_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (report_id, actor_role, "STATUS_UPDATED", f"Status updated to {status}", tx_hash, updated_at),
        )

    return {"report_id": report_id, "status": status, "tx_hash": tx_hash, "chain_status": chain_status}
