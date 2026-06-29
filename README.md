# Sistem Whistleblowing Anonim Berbasis Blockchain dengan Privacy-Preserving Mechanism

Proyek ini adalah MVP untuk sistem whistleblowing anonim berbasis blockchain. Sistem memadukan:

- **React + Vite** untuk frontend modern.
- **FastAPI** untuk backend API.
- **SQLite** untuk metadata lokal.
- **AES-256-GCM** untuk enkripsi laporan dan bukti.
- **SHA-256** untuk integritas data.
- **Solidity + Hardhat** untuk smart contract dan blockchain lokal.
- **web3.py** untuk integrasi backend dengan smart contract.
- **Tor Network** sebagai anonymity layer pada tahap demo/opsional.
- **Zero-Knowledge Proof (ZKP)** sebagai conceptual/proof-of-concept layer.

> Catatan penting: MVP ini tidak menyimpan isi laporan di blockchain. Blockchain hanya menyimpan hash, timestamp, status, dan audit trail on-chain.

---

## Struktur Proyek

```text
anonymous-whistleblowing-blockchain/
├── backend/        # FastAPI backend, SQLite, encryption, hashing, blockchain integration
├── frontend/       # React + Vite frontend
├── blockchain/     # Solidity smart contract + Hardhat project
├── docs/           # Arsitektur, UAT, dan catatan privacy
└── README.md
```

---

## Prasyarat

- Python 3.11 atau lebih baru
- Node.js 22 direkomendasikan
- npm
- Git
- Tor Browser untuk demo akses anonim

---

## 1. Menjalankan Backend

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.venv\Scripts\Activate.ps1

# Linux / WSL / macOS
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
python -m app.db_init
uvicorn app.main:app --reload --port 8000
```

Backend berjalan di:

```text
http://127.0.0.1:8000
```

Dokumentasi API otomatis:

```text
http://127.0.0.1:8000/docs
```

---

## 2. Menjalankan Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend berjalan di:

```text
http://127.0.0.1:5173
```

---

## 3. Menjalankan Blockchain Lokal

```bash
cd blockchain
npm install
npx hardhat compile
npx hardhat node
```

Buka terminal baru:

```bash
cd blockchain
npx hardhat run scripts/deploy.js --network localhost
```

Script deploy akan menghasilkan file:

```text
backend/app/blockchain/contract_artifact.json
```

Setelah itu, sesuaikan `backend/.env`:

```env
BLOCKCHAIN_ENABLED=true
WEB3_PROVIDER_URL=http://127.0.0.1:8545
CONTRACT_ARTIFACT_PATH=app/blockchain/contract_artifact.json
BACKEND_WALLET_PRIVATE_KEY=<private_key_hardhat_account>
```

Restart backend.

---

## 4. Akun Demo Investigator

Default token investigator berada di `backend/.env`:

```env
INVESTIGATOR_TOKEN=change-this-demo-token
```

Pada dashboard investigator, masukkan token tersebut.

---

## 5. Alur Utama Sistem

1. Pelapor membuka sistem, idealnya melalui Tor Browser.
2. Pelapor mengirim laporan dan bukti digital.
3. Backend mengenkripsi laporan dan bukti menggunakan AES-256-GCM.
4. Backend membuat hash SHA-256 dari file terenkripsi.
5. Hash dan metadata non-sensitif dicatat ke blockchain jika blockchain aktif.
6. File terenkripsi disimpan off-chain.
7. Pelapor menerima tracking code anonim.
8. Investigator memverifikasi hash dan memperbarui status laporan.

---

## 6. Mode Tanpa Blockchain

Backend dirancang agar tetap berjalan meskipun blockchain lokal belum aktif. Pada kondisi tersebut:

- Laporan tetap dienkripsi.
- Hash tetap dibuat.
- Metadata tetap masuk ke SQLite.
- `tx_hash` akan bernilai `OFFCHAIN_ONLY`.

Ini sengaja dibuat untuk mengurangi single point of failure pada tahap pengembangan.

---

## 7. Tor Demo

Untuk demo paling sederhana:

1. Jalankan frontend dan backend lokal.
2. Buka Tor Browser.
3. Akses frontend melalui URL lokal jika konfigurasi Tor mendukung local access, atau gunakan browser biasa untuk demo UI.

Untuk onion service sungguhan, ikuti catatan pada:

```text
docs/TOR_ONION_SERVICE.md
```

---

## 8. ZKP dalam MVP

ZKP penuh tidak diimplementasikan pada versi awal karena kompleksitasnya tinggi. MVP menyediakan:

- `docs/ZKP_LAYER.md` untuk desain konseptual.
- Placeholder API dan struktur logika agar layer ZKP dapat ditambahkan pada fase lanjutan.

---

## 9. Pengujian

Backend:

```bash
cd backend
pytest
```

Frontend:

```bash
cd frontend
npm run lint
npm run build
```

UAT manual tersedia di:

```text
docs/UAT_CHECKLIST.md
```

---

## 10. Catatan Keamanan

MVP ini adalah prototipe akademik. Untuk produksi nyata, wajib ditambahkan:

- Audit smart contract.
- Key management yang lebih kuat.
- Rate limiting dan anti-spam.
- Onion service production setup.
- ZKP yang benar-benar diimplementasikan.
- Threat modeling formal.
- Logging yang tidak membocorkan identitas pelapor.
