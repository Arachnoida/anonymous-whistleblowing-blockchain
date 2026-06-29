import base64
import os
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from app.core.config import get_settings

NONCE_SIZE = 12
KEY_SIZE = 32  # AES-256


def _load_or_create_master_key() -> bytes:
    settings = get_settings()
    if settings.master_key_b64:
        key = base64.urlsafe_b64decode(settings.master_key_b64.encode("utf-8"))
        if len(key) != KEY_SIZE:
            raise ValueError("MASTER_KEY_B64 must decode to exactly 32 bytes for AES-256-GCM.")
        return key

    key_path = Path("app_data/master.key")
    key_path.parent.mkdir(parents=True, exist_ok=True)
    if key_path.exists():
        return base64.urlsafe_b64decode(key_path.read_bytes())

    key = os.urandom(KEY_SIZE)
    key_path.write_bytes(base64.urlsafe_b64encode(key))
    return key


def encrypt_bytes(data: bytes, associated_data: bytes | None = None) -> bytes:
    key = _load_or_create_master_key()
    aesgcm = AESGCM(key)
    nonce = os.urandom(NONCE_SIZE)
    ciphertext = aesgcm.encrypt(nonce, data, associated_data)
    return nonce + ciphertext


def decrypt_bytes(encrypted_data: bytes, associated_data: bytes | None = None) -> bytes:
    key = _load_or_create_master_key()
    nonce = encrypted_data[:NONCE_SIZE]
    ciphertext = encrypted_data[NONCE_SIZE:]
    aesgcm = AESGCM(key)
    return aesgcm.decrypt(nonce, ciphertext, associated_data)
