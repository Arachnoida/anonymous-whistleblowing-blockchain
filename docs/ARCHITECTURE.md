# Arsitektur Sistem

## Tujuan

Sistem dirancang untuk memungkinkan pelaporan anonim dengan tiga prinsip utama:

1. **Anonimitas pelapor** melalui Tor Network.
2. **Kerahasiaan isi laporan** melalui enkripsi AES-256-GCM.
3. **Integritas dan audit trail** melalui SHA-256 dan blockchain.

## Diagram Konseptual

```mermaid
flowchart TD
    A[Pelapor] --> B[Tor Network]
    B --> C[React Frontend]
    C --> D[FastAPI Backend]
    D --> E[Encryption AES-256-GCM]
    D --> F[Hashing SHA-256]
    E --> G[Off-chain Storage]
    F --> H[Smart Contract]
    H --> I[Blockchain Local Network]
    D --> J[SQLite Metadata]
    K[Investigator] --> C
    K --> D
```

## Prinsip Penyimpanan Data

| Jenis Data | Lokasi | Alasan |
|---|---|---|
| Isi laporan | Off-chain, terenkripsi | Data sensitif tidak boleh masuk blockchain |
| Bukti digital | Off-chain, terenkripsi | File besar dan sensitif |
| Hash laporan | Blockchain | Verifikasi integritas |
| Status laporan | SQLite + Blockchain | UI cepat + audit trail |
| Tracking code | Hanya diberikan ke pelapor | Tidak disimpan plaintext |
| Hash tracking code | SQLite | Untuk pengecekan status anonim |

## Status Laporan

- `SUBMITTED`
- `REGISTERED_ON_CHAIN`
- `VERIFIED`
- `UNDER_REVIEW`
- `INVESTIGATING`
- `REJECTED`
- `CLOSED`
- `TAMPERED`
