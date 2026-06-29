import json
from pathlib import Path
from app.core.config import get_settings


def save_encrypted_report(report_id: str, encrypted_payload: bytes) -> Path:
    path = get_settings().storage_dir / "reports" / f"{report_id}_report.enc"
    path.write_bytes(encrypted_payload)
    return path


def save_encrypted_evidence(report_id: str, encrypted_payload: bytes, original_filename: str) -> Path:
    safe_name = original_filename.replace("/", "_").replace("\\", "_")
    path = get_settings().storage_dir / "evidences" / f"{report_id}_{safe_name}.enc"
    path.write_bytes(encrypted_payload)
    return path


def read_file(path: str | Path) -> bytes:
    return Path(path).read_bytes()


def report_payload_to_bytes(payload: dict) -> bytes:
    return json.dumps(payload, ensure_ascii=False, sort_keys=True).encode("utf-8")
