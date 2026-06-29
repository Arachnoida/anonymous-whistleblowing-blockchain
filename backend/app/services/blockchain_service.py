import json
from pathlib import Path
from typing import Any
from app.core.config import get_settings

STATUS_TO_CHAIN = {
    "SUBMITTED": 0,
    "REGISTERED_ON_CHAIN": 1,
    "VERIFIED": 2,
    "UNDER_REVIEW": 3,
    "INVESTIGATING": 4,
    "REJECTED": 5,
    "CLOSED": 6,
    "TAMPERED": 7,
}

class BlockchainUnavailable(Exception):
    pass


def _to_bytes32(hex_hash: str) -> bytes:
    clean = hex_hash.removeprefix("0x")
    if len(clean) != 64:
        raise ValueError("Expected a 32-byte hex hash")
    return bytes.fromhex(clean)


def _load_contract() -> tuple[Any, Any, str]:
    settings = get_settings()
    if not settings.blockchain_enabled:
        raise BlockchainUnavailable("Blockchain disabled")
    if not settings.backend_wallet_private_key:
        raise BlockchainUnavailable("BACKEND_WALLET_PRIVATE_KEY is missing")
    artifact_path = Path(settings.contract_artifact_path)
    if not artifact_path.exists():
        raise BlockchainUnavailable(f"Contract artifact not found: {artifact_path}")

    from web3 import Web3

    artifact = json.loads(artifact_path.read_text(encoding="utf-8"))
    w3 = Web3(Web3.HTTPProvider(settings.web3_provider_url))
    if not w3.is_connected():
        raise BlockchainUnavailable("Cannot connect to Web3 provider")

    contract = w3.eth.contract(address=artifact["address"], abi=artifact["abi"])
    account = w3.eth.account.from_key(settings.backend_wallet_private_key)
    return w3, contract, account.address


def register_report(report_id: str, report_hash: str, evidence_hash: str | None, combined_hash: str) -> str:
    w3, contract, account_address = _load_contract()
    tx = contract.functions.registerReport(
        report_id,
        _to_bytes32(report_hash),
        _to_bytes32(evidence_hash or "0" * 64),
        _to_bytes32(combined_hash),
    ).build_transaction({
        "from": account_address,
        "nonce": w3.eth.get_transaction_count(account_address),
        "gas": 500000,
        "gasPrice": w3.eth.gas_price,
    })
    signed = w3.eth.account.sign_transaction(tx, private_key=get_settings().backend_wallet_private_key)
    tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    return receipt.transactionHash.hex()


def update_status(report_id: str, status: str) -> str:
    w3, contract, account_address = _load_contract()
    chain_status = STATUS_TO_CHAIN[status]
    tx = contract.functions.updateStatus(report_id, chain_status).build_transaction({
        "from": account_address,
        "nonce": w3.eth.get_transaction_count(account_address),
        "gas": 300000,
        "gasPrice": w3.eth.gas_price,
    })
    signed = w3.eth.account.sign_transaction(tx, private_key=get_settings().backend_wallet_private_key)
    tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    return receipt.transactionHash.hex()


def is_hash_valid(report_id: str, combined_hash: str) -> bool | None:
    try:
        _w3, contract, _account = _load_contract()
        return bool(contract.functions.isHashValid(report_id, _to_bytes32(combined_hash)).call())
    except BlockchainUnavailable:
        return None
