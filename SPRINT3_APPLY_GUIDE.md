# Sprint 3 Patch Pack: Enterprise Investigation Workspace

This patch upgrades the Investigator Command Center into an enterprise-style investigation workspace.

## Scope

Frontend-focused upgrade:

- Case workspace with tabs
- Case overview panel
- Blockchain evidence panel
- Copyable hash values
- Integrity verification flow
- Status transition confirmation
- Audit timeline v2
- Local investigator notes placeholder
- Severity and priority badges
- Better SOC-style workspace layout

Backend files are included only to keep endpoint compatibility with Sprint 2.5:

- `backend/app/routes/investigator_routes.py`
- `backend/app/services/report_service.py`
- `backend/app/schemas/report_schema.py`

## Apply Steps

From the project root:

```powershell
cd D:\Code\anonymous-whistleblowing-blockchain
```

Make sure you are on Sprint 2.5 branch:

```powershell
git checkout feat/sprint-2-5-role-based-ui-separation
```

Create Sprint 3 branch:

```powershell
git checkout -b feat/sprint-3-investigation-workspace
```

Remove frontend build output from Git tracking if it was previously committed:

```powershell
git rm -r --cached frontend/dist
```

If Git says the path does not exist, continue.

Extract this patch pack into the project root and choose replace/overwrite.

## Backend Check

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m py_compile app\schemas\report_schema.py app\routes\investigator_routes.py app\services\report_service.py
uvicorn app.main:app --reload --port 8000
```

## Frontend Check

Open a new terminal:

```powershell
cd frontend
npm run build
npm run dev
```

Open:

```text
http://localhost:5173/investigator
http://localhost:5173/investigator/command
```

## Test Checklist

- Login with investigator token.
- Case queue loads.
- Select a case.
- Overview tab displays metadata.
- Blockchain tab displays hashes and copy buttons.
- Verify Integrity works.
- Audit tab displays timeline.
- Actions tab shows allowed status transitions only.
- Status update requires confirmation.
- Notes tab shows local draft note placeholder.
- Build succeeds.
- `frontend/dist` is ignored.

## Commit

```powershell
git status
git add .
git commit -m "feat: add enterprise investigation workspace"
git push -u origin feat/sprint-3-investigation-workspace
```
