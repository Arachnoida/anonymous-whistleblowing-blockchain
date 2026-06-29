import os
from functools import lru_cache
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")

class Settings:
    app_name: str = os.getenv("APP_NAME", "Anonymous Whistleblowing Blockchain API")
    app_env: str = os.getenv("APP_ENV", "development")
    cors_origins: list[str] = [
        origin.strip() for origin in os.getenv(
            "CORS_ORIGINS",
            "http://127.0.0.1:5173,http://localhost:5173",
        ).split(",") if origin.strip()
    ]
    database_path: Path = Path(os.getenv("DATABASE_PATH", "app_data/wbs.sqlite3"))
    storage_dir: Path = Path(os.getenv("STORAGE_DIR", "app_data/storage"))
    investigator_token: str = os.getenv("INVESTIGATOR_TOKEN", "change-this-demo-token")
    master_key_b64: str | None = os.getenv("MASTER_KEY_B64") or None

    blockchain_enabled: bool = os.getenv("BLOCKCHAIN_ENABLED", "false").lower() == "true"
    web3_provider_url: str = os.getenv("WEB3_PROVIDER_URL", "http://127.0.0.1:8545")
    contract_artifact_path: Path = Path(os.getenv("CONTRACT_ARTIFACT_PATH", "app/blockchain/contract_artifact.json"))
    backend_wallet_private_key: str | None = os.getenv("BACKEND_WALLET_PRIVATE_KEY") or None

@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.database_path.parent.mkdir(parents=True, exist_ok=True)
    settings.storage_dir.mkdir(parents=True, exist_ok=True)
    (settings.storage_dir / "reports").mkdir(parents=True, exist_ok=True)
    (settings.storage_dir / "evidences").mkdir(parents=True, exist_ok=True)
    return settings

