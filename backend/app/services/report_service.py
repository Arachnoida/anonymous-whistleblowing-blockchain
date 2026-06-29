import json
import secrets
from datetime import datetime, timezone

from fastapi import UploadFile

from app.database import get_db
from app.models.status import ReportStatus
from app.services import blockchain_service
from app.services.blockchain_service import BlockchainUnavailable
from app.services.encryption_service import decrypt_bytes, encrypt_bytes
from app.services.hashing_service import combined_hash as make_combined_hash
from app.services.hashing_service import sha256_bytes, sha256_text
from app.services.storage_service import (
    read_file,
    report_payload_to_bytes,
    save_encrypted_evidence,
    save_encrypted_report,
)


TERMINAL_STATUSES = {
    ReportStatus.CLOSED.value,
    ReportStatus.REJECTED.value,
    ReportStatus.TAMPERED.value,
}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def generate_report_id() -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
    return f"RPT-{stamp}-{secrets.token_hex(3).upper()}"


def generate_tracking_code() -> str:
    return f"TRK-{secrets.token_urlsafe(18)}"


def _insert_audit_log(
    report_id: str,
    actor_role: str,
    action: str,
    details: str | None = None,
    tx_hash: str | None = None,
) -> None:
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO audit_logs (report_id, actor_role, action, details, tx_hash, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (report_id, actor_role, action, details, tx_hash, now_iso()),
        )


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
                report_id,
                tracking_code_hash,
                title_preview,
                category,
                incident_location,
                incident_date,
                report_path,
                evidence_path,
                evidence_filename,
                report_hash,
                evidence_hash,
                combined_hash,
                status,
                tx_hash,
                chain_status,
                created_at,
                updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                report_id,
                tracking_code_hash,
                title[:120],
                category,
                incident_location,
                incident_date,
                str(report_path),
                str(evidence_path) if evidence_path else None,
                evidence_filename,
                report_hash,
                evidence_hash,
                combined,
                status,
                tx_hash,
                chain_status,
                created_at,
                created_at,
            ),
        )
        conn.execute(
            """
            INSERT INTO audit_logs (report_id, actor_role, action, details, tx_hash, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                report_id,
                "WHISTLEBLOWER",
                "SUBMITTED",
                "Report submitted anonymously",
                tx_hash,
                created_at,
            ),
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
            """
            SELECT report_id, status, category, created_at, updated_at, chain_status, tx_hash
            FROM reports
            WHERE tracking_code_hash = ?
            """,
            (tracking_hash,),
        ).fetchone()
    return dict(row) if row else None


def list_reports() -> list[dict]:
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT report_id, title_preview, category, status, created_at, chain_status
            FROM reports
            ORDER BY created_at DESC
            """
        ).fetchall()
    return [dict(row) for row in rows]


def get_investigator_stats() -> dict:
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT
                COUNT(*) AS total_reports,
                SUM(CASE WHEN chain_status = 'ON_CHAIN' THEN 1 ELSE 0 END) AS on_chain_reports,
                SUM(CASE WHEN status NOT IN ('CLOSED', 'REJECTED', 'TAMPERED') THEN 1 ELSE 0 END) AS open_reports,
                SUM(CASE WHEN status = 'TAMPERED' THEN 1 ELSE 0 END) AS tampered_reports,
                SUM(CASE WHEN status = 'CLOSED' THEN 1 ELSE 0 END) AS closed_reports,
                SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected_reports
            FROM reports
            """
        ).fetchone()

    data = dict(row) if row else {}
    return {
        "total_reports": data.get("total_reports") or 0,
        "on_chain_reports": data.get("on_chain_reports") or 0,
        "open_reports": data.get("open_reports") or 0,
        "tampered_reports": data.get("tampered_reports") or 0,
        "closed_reports": data.get("closed_reports") or 0,
        "rejected_reports": data.get("rejected_reports") or 0,
    }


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
        report["status"] = ReportStatus.TAMPERED.value

    _insert_audit_log(
        report_id=report_id,
        actor_role="INVESTIGATOR",
        action="VIEWED",
        details="Investigator opened report detail",
    )

    return {
        "report_id": report_id,
        "title": payload["title"],
        "category": payload["category"],
        "incident_location": payload.get("incident_location"),
        "incident_date": payload.get("incident_date"),
        "description": payload["description"],
        "evidence_filename": report.get("evidence_filename"),
        "status": report["status"],
        "integrity_valid": integrity_valid,
        "report_hash": report["report_hash"],
        "evidence_hash": report.get("evidence_hash"),
        "combined_hash": report["combined_hash"],
        "tx_hash": report.get("tx_hash"),
        "chain_status": report["chain_status"],
        "created_at": report["created_at"],
        "updated_at": report["updated_at"],
    }


def get_report_audit_logs(report_id: str) -> list[dict] | None:
    with get_db() as conn:
        exists = conn.execute("SELECT report_id FROM reports WHERE report_id = ?", (report_id,)).fetchone()
        if not exists:
            return None

        rows = conn.execute(
            """
            SELECT id, report_id, actor_role, action, details, tx_hash, created_at
            FROM audit_logs
            WHERE report_id = ?
            ORDER BY created_at DESC, id DESC
            """,
            (report_id,),
        ).fetchall()

    return [dict(row) for row in rows]


def verify_report_integrity(report_id: str) -> dict | None:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM reports WHERE report_id = ?", (report_id,)).fetchone()

    if not row:
        return None

    report = dict(row)
    integrity_valid = _verify_integrity(report)
    status = report["status"]

    if not integrity_valid:
        updated = update_report_status(report_id, ReportStatus.TAMPERED.value, actor_role="SYSTEM")
        status = updated["status"] if updated else ReportStatus.TAMPERED.value
        message = "Integrity verification failed. Report status changed to TAMPERED."
    else:
        if status in {ReportStatus.SUBMITTED.value, ReportStatus.REGISTERED_ON_CHAIN.value}:
            updated = update_report_status(report_id, ReportStatus.VERIFIED.value, actor_role="INVESTIGATOR")
            status = updated["status"] if updated else ReportStatus.VERIFIED.value
        else:
            _insert_audit_log(
                report_id=report_id,
                actor_role="INVESTIGATOR",
                action="INTEGRITY_VERIFIED",
                details="Report integrity verified successfully",
            )
        message = "Integrity verification passed. Report hash and evidence hash are valid."

    return {
        "report_id": report_id,
        "integrity_valid": integrity_valid,
        "status": status,
        "message": message,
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
            """
            UPDATE reports
            SET status = ?, updated_at = ?, tx_hash = ?, chain_status = ?
            WHERE report_id = ?
            """,
            (status, updated_at, tx_hash, chain_status, report_id),
        )
        conn.execute(
            """
            INSERT INTO audit_logs (report_id, actor_role, action, details, tx_hash, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                report_id,
                actor_role,
                "STATUS_UPDATED",
                f"Status updated to {status}",
                tx_hash,
                updated_at,
            ),
        )

    return {"report_id": report_id, "status": status, "tx_hash": tx_hash, "chain_status": chain_status}


def _network_name(chain_id: int | None) -> str:
    return {
        31337: "Hardhat Local",
        1337: "Ganache Local",
        11155111: "Sepolia Testnet",
        80002: "Polygon Amoy Testnet",
    }.get(chain_id, f"Unknown Network ({chain_id})" if chain_id is not None else "Unknown Network")


def _explorer_base_url(chain_id: int | None) -> str | None:
    return {
        11155111: "https://sepolia.etherscan.io/tx/",
        80002: "https://amoy.polygonscan.com/tx/",
    }.get(chain_id)


def _load_contract_artifact() -> dict | None:
    try:
        from pathlib import Path
        from app.core.config import get_settings

        artifact_path = Path(get_settings().contract_artifact_path)
        if not artifact_path.exists():
            return None
        return json.loads(artifact_path.read_text(encoding="utf-8"))
    except Exception:
        return None


def _connect_web3():
    from app.core.config import get_settings

    settings = get_settings()
    from web3 import Web3

    w3 = Web3(Web3.HTTPProvider(settings.web3_provider_url))
    return settings, w3


def get_blockchain_system_status() -> dict:
    """Return safe blockchain runtime metadata for the investigator UI.

    This function deliberately avoids exposing private keys or sensitive runtime secrets.
    It is safe to show the returned data in the dashboard.
    """
    from app.core.config import get_settings

    settings = get_settings()
    artifact = _load_contract_artifact()
    contract_address = artifact.get("address") if artifact else None

    if not settings.blockchain_enabled:
        return {
            "blockchain_enabled": False,
            "provider_url": settings.web3_provider_url,
            "network_name": "Disabled",
            "chain_id": None,
            "connected": False,
            "latest_block": None,
            "gas_price_wei": None,
            "contract_address": contract_address,
            "explorer_base_url": None,
            "message": "Blockchain integration is disabled in backend settings.",
        }

    try:
        _settings, w3 = _connect_web3()
        connected = bool(w3.is_connected())
        if not connected:
            return {
                "blockchain_enabled": True,
                "provider_url": settings.web3_provider_url,
                "network_name": "Unavailable",
                "chain_id": None,
                "connected": False,
                "latest_block": None,
                "gas_price_wei": None,
                "contract_address": contract_address,
                "explorer_base_url": None,
                "message": "Backend cannot connect to the configured Web3 provider.",
            }

        chain_id = int(w3.eth.chain_id)
        latest_block = int(w3.eth.block_number)
        gas_price = int(w3.eth.gas_price)
        explorer_base = _explorer_base_url(chain_id)
        return {
            "blockchain_enabled": True,
            "provider_url": settings.web3_provider_url,
            "network_name": _network_name(chain_id),
            "chain_id": chain_id,
            "connected": True,
            "latest_block": latest_block,
            "gas_price_wei": gas_price,
            "contract_address": contract_address,
            "explorer_base_url": explorer_base,
            "message": "Blockchain provider is reachable." if artifact else "Provider is reachable, but contract artifact is missing.",
        }
    except Exception as exc:
        return {
            "blockchain_enabled": True,
            "provider_url": settings.web3_provider_url,
            "network_name": "Error",
            "chain_id": None,
            "connected": False,
            "latest_block": None,
            "gas_price_wei": None,
            "contract_address": contract_address,
            "explorer_base_url": None,
            "message": f"Blockchain status check failed: {type(exc).__name__}",
        }


def _get_report_row(report_id: str) -> dict | None:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM reports WHERE report_id = ?", (report_id,)).fetchone()
    return dict(row) if row else None


def get_blockchain_proof(report_id: str) -> dict | None:
    report = _get_report_row(report_id)
    if not report:
        return None

    system = get_blockchain_system_status()
    tx_hash = report.get("tx_hash")
    clean_tx = tx_hash if tx_hash and str(tx_hash).startswith("0x") else None
    explorer_url = f"{system['explorer_base_url']}{clean_tx}" if system.get("explorer_base_url") and clean_tx else None

    block_number = None
    block_timestamp = None
    gas_used = None

    if system.get("connected") and clean_tx:
        try:
            _settings, w3 = _connect_web3()
            receipt = w3.eth.get_transaction_receipt(clean_tx)
            block_number = int(receipt.blockNumber)
            gas_used = int(receipt.gasUsed)
            block = w3.eth.get_block(receipt.blockNumber)
            block_timestamp = datetime.fromtimestamp(int(block.timestamp), tz=timezone.utc).isoformat()
        except Exception:
            # The tx may belong to a previous local Hardhat session. Keep the proof response graceful.
            block_number = None
            block_timestamp = None
            gas_used = None

    if report.get("chain_status") == "ON_CHAIN" and clean_tx:
        verification_result = "ON_CHAIN_PROOF_AVAILABLE"
        message = "A blockchain transaction hash is associated with this report."
    elif report.get("chain_status") == "OFFCHAIN_ONLY":
        verification_result = "OFFCHAIN_ONLY"
        message = "This report is stored with local integrity proof only. Blockchain registration was unavailable."
    else:
        verification_result = "PENDING"
        message = "Blockchain proof is not available yet."

    return {
        "report_id": report_id,
        "network_name": system.get("network_name") or "Unknown Network",
        "chain_id": system.get("chain_id"),
        "contract_address": system.get("contract_address"),
        "tx_hash": clean_tx or tx_hash,
        "block_number": block_number,
        "block_timestamp": block_timestamp,
        "gas_used": gas_used,
        "function_name": "registerReport/updateStatus" if clean_tx else None,
        "combined_hash": report["combined_hash"],
        "report_hash": report["report_hash"],
        "evidence_hash": report.get("evidence_hash"),
        "verification_result": verification_result,
        "explorer_url": explorer_url,
        "local_network": system.get("chain_id") in {31337, 1337},
        "message": message,
    }


def _timeline_item(
    report_id: str,
    event_type: str,
    title: str,
    description: str,
    created_at: str,
    event_status: str = "DONE",
    actor_role: str = "SYSTEM",
    tx_hash: str | None = None,
    report_hash: str | None = None,
    evidence_hash: str | None = None,
    combined_hash: str | None = None,
    block_number: int | None = None,
) -> dict:
    return {
        "id": f"{event_type}-{created_at}-{actor_role}",
        "report_id": report_id,
        "event_type": event_type,
        "title": title,
        "description": description,
        "event_status": event_status,
        "actor_role": actor_role,
        "tx_hash": tx_hash,
        "report_hash": report_hash,
        "evidence_hash": evidence_hash,
        "combined_hash": combined_hash,
        "block_number": block_number,
        "created_at": created_at,
    }


def get_integrity_timeline(report_id: str) -> list[dict] | None:
    report = _get_report_row(report_id)
    if not report:
        return None

    proof = get_blockchain_proof(report_id)
    created_at = report["created_at"]
    updated_at = report["updated_at"]
    events: list[dict] = [
        _timeline_item(
            report_id,
            "REPORT_SUBMITTED",
            "Report submitted",
            "Anonymous report payload accepted by backend service.",
            created_at,
            actor_role="WHISTLEBLOWER",
            tx_hash=report.get("tx_hash"),
        ),
        _timeline_item(
            report_id,
            "REPORT_ENCRYPTED",
            "Report encrypted",
            "Report payload was encrypted before off-chain storage.",
            created_at,
            report_hash=report.get("report_hash"),
        ),
        _timeline_item(
            report_id,
            "REPORT_HASH_GENERATED",
            "Report hash generated",
            "SHA-256 fingerprint generated from encrypted report payload.",
            created_at,
            report_hash=report.get("report_hash"),
        ),
        _timeline_item(
            report_id,
            "COMBINED_HASH_GENERATED",
            "Combined hash generated",
            "Report and evidence fingerprints were combined into one integrity proof.",
            created_at,
            report_hash=report.get("report_hash"),
            evidence_hash=report.get("evidence_hash"),
            combined_hash=report.get("combined_hash"),
        ),
    ]

    if report.get("evidence_hash"):
        events.insert(
            3,
            _timeline_item(
                report_id,
                "EVIDENCE_HASH_GENERATED",
                "Evidence hash generated",
                "SHA-256 fingerprint generated from encrypted evidence file.",
                created_at,
                evidence_hash=report.get("evidence_hash"),
            ),
        )

    if report.get("chain_status") == "ON_CHAIN":
        events.append(
            _timeline_item(
                report_id,
                "BLOCKCHAIN_REGISTERED",
                "Blockchain proof registered",
                "Combined hash was registered through the smart contract transaction.",
                proof.get("block_timestamp") or created_at,
                tx_hash=proof.get("tx_hash"),
                combined_hash=report.get("combined_hash"),
                block_number=proof.get("block_number"),
            )
        )
    else:
        events.append(
            _timeline_item(
                report_id,
                "BLOCKCHAIN_FALLBACK",
                "Blockchain fallback mode",
                "Blockchain registration was unavailable, so local encrypted integrity proof is being used.",
                created_at,
                event_status="WARNING",
                tx_hash=report.get("tx_hash"),
                combined_hash=report.get("combined_hash"),
            )
        )

    try:
        integrity_valid = _verify_integrity(report)
    except Exception:
        integrity_valid = False

    events.append(
        _timeline_item(
            report_id,
            "INTEGRITY_RECHECKED",
            "Integrity rechecked",
            "Encrypted payload hash matches stored proof." if integrity_valid else "Integrity mismatch detected during recheck.",
            updated_at,
            event_status="DONE" if integrity_valid else "FAILED",
            actor_role="SYSTEM",
            report_hash=report.get("report_hash"),
            evidence_hash=report.get("evidence_hash"),
            combined_hash=report.get("combined_hash"),
        )
    )

    audit_logs = get_report_audit_logs(report_id) or []
    for audit in audit_logs:
        if audit.get("action") in {"INTEGRITY_VERIFIED", "STATUS_UPDATED"}:
            events.append(
                _timeline_item(
                    report_id,
                    audit["action"],
                    audit["action"].replace("_", " ").title(),
                    audit.get("details") or "Operational integrity event recorded.",
                    audit["created_at"],
                    actor_role=audit.get("actor_role") or "SYSTEM",
                    tx_hash=audit.get("tx_hash"),
                    combined_hash=report.get("combined_hash"),
                )
            )

    def sort_key(item: dict) -> tuple[float, str]:
        parsed = datetime.fromisoformat(item["created_at"].replace("Z", "+00:00"))
        return (parsed.timestamp(), item["event_type"])

    return sorted(events, key=sort_key)
