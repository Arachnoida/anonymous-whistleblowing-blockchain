from app.services.encryption_service import encrypt_bytes, decrypt_bytes
from app.services.hashing_service import sha256_bytes, combined_hash


def test_encrypt_decrypt_roundtrip():
    report_id = b"RPT-TEST"
    plaintext = b"laporan rahasia"
    encrypted = encrypt_bytes(plaintext, associated_data=report_id)
    assert encrypted != plaintext
    assert decrypt_bytes(encrypted, associated_data=report_id) == plaintext


def test_hash_changes_when_data_changes():
    h1 = sha256_bytes(b"abc")
    h2 = sha256_bytes(b"abcd")
    assert h1 != h2
    assert len(h1) == 64


def test_combined_hash_is_stable():
    a = combined_hash("a" * 64, "b" * 64)
    b = combined_hash("a" * 64, "b" * 64)
    assert a == b
