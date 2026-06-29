# Sprint 4 Apply Guide: Blockchain Explorer + Integrity Timeline

Sprint 4 adds an enterprise-grade blockchain proof explorer and an integrity lifecycle timeline to the Investigator Command Center.

## What this patch changes

### Frontend

- Adds Blockchain Proof Explorer tab content.
- Adds Integrity Timeline tab.
- Displays network, chain ID, latest block, gas price, contract address, transaction hash, block number, gas used, and explorer availability.
- Adds readable integrity lifecycle events for encryption, hashing, combined hash, blockchain registration, and recheck.
- Keeps Public Portal unchanged.

### Backend

- Adds blockchain runtime status endpoint.
- Adds per-report blockchain proof endpoint.
- Adds per-report integrity timeline endpoint.
- Adds integrity recheck alias endpoint.
- Does not expose private keys or sensitive content.

## Recommended branch

```powershell
cd D:\Code\anonymous-whistleblowing-blockchain
git checkout feat/sprint-3-investigation-workspace
git checkout -b feat/sprint-4-blockchain-explorer-integrity-timeline
```

## Apply patch

Extract this ZIP into the project root:

```text
D:\Code\anonymous-whistleblowing-blockchain
```

Choose replace/overwrite when prompted.

## Important Git hygiene

If `frontend/dist` is still tracked from an earlier build, remove it from Git tracking:

```powershell
git rm -r --cached frontend/dist
```

If Git says the path is not tracked, continue.

## Backend check

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m py_compile app\schemas\report_schema.py app\routes\investigator_routes.py app\services\report_service.py
uvicorn app.main:app --reload --port 8000
```

## Frontend check

Open a new terminal:

```powershell
cd frontend
npm run build
npm run dev
```

Open:

```text
http://localhost:5173/investigator/command
```

## Manual test checklist

- Login investigator.
- Select a report.
- Open `Explorer` tab.
- Confirm chain status, contract address, tx hash, hashes, and chain health display.
- Open `Integrity` tab.
- Confirm encryption, hash generation, combined hash, blockchain registration/fallback, and recheck events display.
- Click `Verify Integrity` or `Recheck`.
- Confirm the timeline refreshes.
- Confirm `npm run build` succeeds.

## Commit

```powershell
git status
git add .
git commit -m "feat: add blockchain explorer and integrity timeline"
git push -u origin feat/sprint-4-blockchain-explorer-integrity-timeline
```

## Notes

- Hardhat local networks do not have a public explorer, so the `Open Explorer` button is disabled for local chain IDs.
- When the project migrates to Sepolia, the backend will return an explorer URL and the button will become useful.
- The blockchain proof response never exposes private keys or plaintext report content.
