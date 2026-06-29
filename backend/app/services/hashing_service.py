import hashlib


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_text(value: str) -> str:
    return sha256_bytes(value.encode("utf-8"))


def combined_hash(*hashes: str | None) -> str:
    clean = "|".join(h for h in hashes if h)
    return sha256_text(clean)
