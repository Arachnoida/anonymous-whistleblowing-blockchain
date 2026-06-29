# Sprint 2 Patch Guide: Investigator Command Center

Patch ini mengganti beberapa file frontend dan backend untuk membuat dashboard investigator lebih modern, lebih informatif, dan lebih siap untuk demo.

## File yang diganti

```text
frontend/src/App.jsx
frontend/src/styles.css
frontend/src/services/api.js
backend/app/schemas/report_schema.py
backend/app/routes/investigator_routes.py
backend/app/services/report_service.py
```

## Fitur baru

- Investigator Command Center dengan statistik laporan.
- Search dan filter laporan berdasarkan status.
- Detail laporan yang lebih rapi.
- Integrity verification button.
- Audit trail per laporan.
- Timeline status investigasi.
- Status action yang lebih aman.
- Token investigator dipindahkan dari `localStorage` ke `sessionStorage`.

## Cara menerapkan

1. Pastikan berada di root project:

```powershell
cd D:\Code\anonymous-whistleblowing-blockchain
```

2. Buat branch baru:

```powershell
git checkout -b feat/sprint-2-investigator-dashboard
```

3. Ekstrak isi zip ini ke root project dan pilih overwrite/replace file.

4. Jalankan backend:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```

5. Jalankan frontend:

```powershell
cd frontend
npm run dev
```

6. Buka:

```text
http://localhost:5173
```

7. Masukkan investigator token:

```text
change-this-demo-token
```

## Endpoint backend baru

```text
GET  /api/investigator/stats
GET  /api/investigator/reports/{report_id}/audit-logs
POST /api/investigator/reports/{report_id}/verify
```

## Verifikasi sebelum commit

```powershell
git status
cd backend
python -m py_compile app\schemas\report_schema.py app\routes\investigator_routes.py app\services\report_service.py
cd ..\frontend
npm run build
```

## Commit yang disarankan

```powershell
git add .
git commit -m "feat: improve investigator dashboard and audit trail"
git push -u origin feat/sprint-2-investigator-dashboard
```
