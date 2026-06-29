# System Architecture

## Project Title

**Sistem Whistleblowing Anonim Berbasis Blockchain dengan Privacy-Preserving Mechanism**

## Architecture Overview

This system is designed as a privacy-preserving whistleblowing platform that separates sensitive report data from blockchain records.

The report content and evidence files are encrypted and stored off-chain, while the blockchain stores integrity proofs such as report hash, evidence hash, combined hash, timestamp, and status.

## High-Level Architecture

```text
Whistleblower
    ↓
React Frontend
    ↓
FastAPI Backend
    ↓
Encryption Service + Hashing Service
    ↓
Off-chain Storage + SQLite
    ↓
Blockchain Service
    ↓
Solidity Smart Contract on Hardhat Local Network
    ↓
Investigator Dashboard
```

| Component      | Technology              | Function                                                                    |
| -------------- | ----------------------- | --------------------------------------------------------------------------- |
| Frontend       | React + Vite            | User interface for whistleblower and investigator                           |
| Backend        | FastAPI                 | API layer, report handling, encryption, hashing, and blockchain integration |
| Database       | SQLite                  | Stores non-sensitive metadata and tracking information                      |
| Storage        | Local encrypted storage | Stores encrypted reports and evidence files                                 |
| Encryption     | AES-256-GCM             | Protects report and evidence confidentiality                                |
| Hashing        | SHA-256                 | Generates integrity fingerprints                                            |
| Blockchain     | Hardhat Local Network   | Development blockchain environment                                          |
| Smart Contract | Solidity                | Stores report hash, status, and audit-related data                          |
| Web3 Bridge    | web3.py                 | Connects FastAPI backend with smart contract                                |

On-chain vs Off-chain Data
On-chain
Report ID
Report hash
Evidence hash
Combined hash
Timestamp
Status
Transaction hash
Off-chain
Encrypted report content
Encrypted evidence file
Local metadata
Tracking code hash
Privacy-Preserving Design

This project uses multiple privacy-preserving concepts:

Anonymous Reporting
The whistleblower does not need to create an account.
Tracking Code
The whistleblower receives a tracking code to check report status.
Encryption
Report and evidence files are encrypted before storage.
Blockchain Integrity Proof
Blockchain stores hashes, not sensitive content.
Tor-ready Architecture
The system is designed to support anonymous access through Tor Browser or onion services in future development.
ZKP-ready Architecture
Zero-Knowledge Proof is planned as a future privacy layer for validating access without exposing sensitive secrets.
