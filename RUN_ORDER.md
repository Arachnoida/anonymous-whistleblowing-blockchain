# Urutan Jalankan Proyek

## Mode MVP tanpa blockchain

1. Backend:
   ```bash
   cd backend
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   cp .env.example .env
   python -m app.db_init
   uvicorn app.main:app --reload --port 8000
   ```

2. Frontend:
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```

3. Buka:
   ```text
   http://127.0.0.1:5173
   ```

## Mode dengan blockchain lokal

1. Terminal A:
   ```bash
   cd blockchain
   npm install
   npx hardhat compile
   npx hardhat node
   ```

2. Terminal B:
   ```bash
   cd blockchain
   npx hardhat run scripts/deploy.js --network localhost
   ```

3. Salin private key akun pertama Hardhat ke `backend/.env`:
   ```env
   BLOCKCHAIN_ENABLED=true
   BACKEND_WALLET_PRIVATE_KEY=<private_key>
   ```

4. Restart backend.
