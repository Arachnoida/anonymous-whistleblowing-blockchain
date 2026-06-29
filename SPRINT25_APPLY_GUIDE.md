# Sprint 2.5 Apply Guide: Role-Based UI Separation

Patch ini memisahkan UI AnonGuard WBS menjadi beberapa role boundary:

- `/` Public Landing Page
- `/report` Submit Report Page
- `/track` Track Report Status Page
- `/investigator` Investigator Access Page
- `/investigator/command` Investigator Command Center
- `/admin` Admin / Ethics Console Placeholder
- `/audit` Audit / Compliance View Placeholder

## 1. Buat branch baru

Dari root project:

```powershell
cd D:\Code\anonymous-whistleblowing-blockchain
git checkout -b feat/sprint-2-5-role-based-ui-separation
```

## 2. Hapus frontend/dist dari tracking Git

Karena `frontend/dist` adalah hasil build, folder ini tidak perlu berada di repository.

```powershell
git rm -r --cached frontend/dist
```

Jika PowerShell menampilkan error karena folder tidak sedang tracked, lanjutkan saja.

## 3. Ekstrak patch

Ekstrak isi zip ini ke root project:

```text
D:\Code\anonymous-whistleblowing-blockchain
```

Pilih replace/overwrite untuk file yang sama.

## 4. Verifikasi backend

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m py_compile app\schemas\report_schema.py app\routes\investigator_routes.py app\services\report_service.py
```

Jalankan backend:

```powershell
uvicorn app.main:app --reload --port 8000
```

## 5. Verifikasi frontend

Terminal baru:

```powershell
cd frontend
npm run build
npm run dev
```

Buka route berikut:

```text
http://localhost:5173/
http://localhost:5173/report
http://localhost:5173/track
http://localhost:5173/investigator
http://localhost:5173/investigator/command
http://localhost:5173/admin
http://localhost:5173/audit
```

## 6. Test acceptance criteria

- Public portal tampil light/friendly.
- Submit report berjalan.
- Tracking status berjalan.
- Investigator access memakai token MVP.
- Investigator Command Center tampil dark/SOC-style.
- Stats, case queue, case detail, audit trail, dan verify integrity berjalan.
- Admin dan Audit console tampil sebagai placeholder profesional.
- `frontend/dist` tidak muncul di `git status` sebagai file baru.

## 7. Commit

```powershell
git status
git add .
git commit -m "feat: separate role-based user interfaces"
git push -u origin feat/sprint-2-5-role-based-ui-separation
```

## Catatan keamanan

- Token investigator tetap mekanisme MVP.
- Token disimpan di `sessionStorage`, bukan `localStorage`.
- Public portal tidak menampilkan audit log internal.
- Blockchain tetap menyimpan hash, bukan isi laporan sensitif.
- Wallet-based investigator authentication disiapkan untuk Sprint 3.
