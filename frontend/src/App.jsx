import { useEffect, useState } from 'react'
import {
  ShieldCheck,
  LockKeyhole,
  Network,
  Fingerprint,
  FileCheck,
  Search,
  UserCog,
  AlertTriangle,
} from 'lucide-react'
import {
  submitReport,
  checkStatus,
  listInvestigatorReports,
  getInvestigatorReport,
  updateReportStatus,
} from './services/api'

const statuses = [
  'SUBMITTED',
  'REGISTERED_ON_CHAIN',
  'VERIFIED',
  'UNDER_REVIEW',
  'INVESTIGATING',
  'REJECTED',
  'CLOSED',
  'TAMPERED',
]

function Pill({ children, tone = 'neutral' }) {
  return <span className={`pill pill-${tone}`}>{children}</span>
}

function FeatureCard({ icon, title, description }) {
  return (
    <article className="feature-card">
      <div className="feature-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
    </article>
  )
}

function SubmitReport() {
  const [form, setForm] = useState({
    title: '',
    category: 'Korupsi',
    incident_location: '',
    incident_date: '',
    description: '',
    evidence: null,
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const onChange = (event) => {
    const { name, value, files } = event.target
    setForm((prev) => ({ ...prev, [name]: files ? files[0] : value }))
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const data = await submitReport(form)
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="panel" id="submit">
      <div className="section-heading">
        <Pill tone="secure">Anonymous Submission</Pill>
        <h2>Kirim Laporan Anonim</h2>
        <p>Data akan dienkripsi, di-hash, dan hash integritasnya dicatat ke blockchain jika jaringan lokal aktif.</p>
      </div>

      <form className="form-grid" onSubmit={onSubmit}>
        <label>
          Judul Laporan
          <input name="title" value={form.title} onChange={onChange} minLength={5} required placeholder="Contoh: Dugaan penyalahgunaan dana pengadaan" />
        </label>
        <label>
          Kategori
          <select name="category" value={form.category} onChange={onChange}>
            <option>Korupsi</option>
            <option>Gratifikasi</option>
            <option>Penyalahgunaan Wewenang</option>
            <option>Fraud Internal</option>
            <option>Lainnya</option>
          </select>
        </label>
        <label>
          Lokasi Kejadian
          <input name="incident_location" value={form.incident_location} onChange={onChange} placeholder="Opsional" />
        </label>
        <label>
          Tanggal Kejadian
          <input type="date" name="incident_date" value={form.incident_date} onChange={onChange} />
        </label>
        <label className="span-2">
          Deskripsi Laporan
          <textarea name="description" value={form.description} onChange={onChange} minLength={20} required rows="6" placeholder="Tuliskan kronologi, pihak terkait, dan informasi pendukung tanpa membuka identitas pribadi." />
        </label>
        <label className="span-2 file-input">
          Bukti Digital
          <input type="file" name="evidence" onChange={onChange} />
          <span>{form.evidence ? form.evidence.name : 'PDF, gambar, dokumen, atau video kecil untuk demo'}</span>
        </label>
        <button className="primary-button span-2" disabled={loading}>{loading ? 'Memproses...' : 'Kirim Laporan Aman'}</button>
      </form>

      {error && <div className="alert alert-error"><AlertTriangle size={18} /> {error}</div>}
      {result && (
        <div className="result-card">
          <h3>Laporan Berhasil Dibuat</h3>
          <p>Simpan tracking code ini. Kode hanya ditampilkan sekali.</p>
          <code>{result.tracking_code}</code>
          <div className="hash-grid">
            <span>Report ID</span><strong>{result.report_id}</strong>
            <span>Status</span><strong>{result.status}</strong>
            <span>Chain</span><strong>{result.chain_status}</strong>
            <span>Combined Hash</span><strong>{result.combined_hash}</strong>
          </div>
        </div>
      )}
    </section>
  )
}

function StatusCheck() {
  const [trackingCode, setTrackingCode] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const onSubmit = async (event) => {
    event.preventDefault()
    setResult(null)
    setError(null)
    try {
      setResult(await checkStatus(trackingCode))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="panel" id="status">
      <div className="section-heading">
        <Pill>Tracking</Pill>
        <h2>Cek Status Laporan</h2>
        <p>Pelapor dapat mengecek status tanpa login dan tanpa membuka identitas.</p>
      </div>
      <form className="inline-form" onSubmit={onSubmit}>
        <input value={trackingCode} onChange={(e) => setTrackingCode(e.target.value)} placeholder="Masukkan tracking code" required />
        <button className="secondary-button"><Search size={18} /> Cek Status</button>
      </form>
      {error && <div className="alert alert-error"><AlertTriangle size={18} /> {error}</div>}
      {result && (
        <div className="status-card">
          <Pill tone="secure">{result.status}</Pill>
          <h3>{result.report_id}</h3>
          <p>Kategori: {result.category}</p>
          <small>Terakhir diperbarui: {new Date(result.updated_at).toLocaleString('id-ID')}</small>
        </div>
      )}
    </section>
  )
}

function InvestigatorDashboard() {
  const [token, setToken] = useState(localStorage.getItem('investigatorToken') || '')
  const [reports, setReports] = useState([])
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState(null)

  const loadReports = async () => {
    setError(null)
    try {
      localStorage.setItem('investigatorToken', token)
      setReports(await listInvestigatorReports(token))
    } catch (err) {
      setError(err.message)
    }
  }

  const openReport = async (reportId) => {
    setError(null)
    try {
      setSelected(await getInvestigatorReport(token, reportId))
    } catch (err) {
      setError(err.message)
    }
  }

  const changeStatus = async (status) => {
    if (!selected) return
    setError(null)
    try {
      await updateReportStatus(token, selected.report_id, status)
      await openReport(selected.report_id)
      await loadReports()
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    if (token) loadReports()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section className="panel" id="investigator">
      <div className="section-heading">
        <Pill tone="warning">Authorized Access</Pill>
        <h2>Dashboard Investigator</h2>
        <p>Akses memerlukan token investigator. Setiap pembukaan laporan akan dicatat sebagai audit log lokal.</p>
      </div>

      <div className="inline-form">
        <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Investigator token" />
        <button className="secondary-button" onClick={loadReports}><UserCog size={18} /> Muat Laporan</button>
      </div>
      {error && <div className="alert alert-error"><AlertTriangle size={18} /> {error}</div>}

      <div className="dashboard-grid">
        <div className="report-list">
          {reports.map((report) => (
            <button key={report.report_id} className="report-list-item" onClick={() => openReport(report.report_id)}>
              <strong>{report.title_preview}</strong>
              <span>{report.report_id}</span>
              <Pill tone={report.status === 'TAMPERED' ? 'danger' : 'neutral'}>{report.status}</Pill>
            </button>
          ))}
        </div>

        <div className="report-detail">
          {!selected && <p className="muted">Pilih laporan untuk melihat detail.</p>}
          {selected && (
            <>
              <div className="detail-header">
                <h3>{selected.title}</h3>
                <Pill tone={selected.integrity_valid ? 'secure' : 'danger'}>{selected.integrity_valid ? 'Integrity Valid' : 'Tampered'}</Pill>
              </div>
              <p>{selected.description}</p>
              <div className="hash-grid">
                <span>Report ID</span><strong>{selected.report_id}</strong>
                <span>Kategori</span><strong>{selected.category}</strong>
                <span>Lokasi</span><strong>{selected.incident_location || '-'}</strong>
                <span>Bukti</span><strong>{selected.evidence_filename || '-'}</strong>
                <span>Hash</span><strong>{selected.combined_hash}</strong>
              </div>
              <div className="status-actions">
                {statuses.map((status) => (
                  <button key={status} onClick={() => changeStatus(status)}>{status}</button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

function App() {
  return (
    <main>
      <header className="hero">
        <nav>
          <div className="brand"><ShieldCheck /> AnonGuard WBS</div>
          <div className="nav-links">
            <a href="#submit">Submit</a>
            <a href="#status">Status</a>
            <a href="#investigator">Investigator</a>
          </div>
        </nav>
        <div className="hero-content">
          <Pill tone="secure">Blockchain • Tor • Encryption • ZKP-ready</Pill>
          <h1>Sistem Whistleblowing Anonim Berbasis Blockchain</h1>
          <p>Platform pelaporan anonim dengan enkripsi, hashing, off-chain storage, dan audit trail blockchain untuk meningkatkan kepercayaan serta integritas laporan.</p>
        </div>
      </header>

      <section className="features">
        <FeatureCard icon={<Network />} title="Tor Network" description="Mendukung akses anonim agar identitas jaringan pelapor lebih terlindungi." />
        <FeatureCard icon={<LockKeyhole />} title="AES-256-GCM" description="Isi laporan dan bukti digital disimpan dalam bentuk terenkripsi." />
        <FeatureCard icon={<Fingerprint />} title="SHA-256 Hashing" description="Setiap perubahan data dapat terdeteksi melalui verifikasi hash." />
        <FeatureCard icon={<FileCheck />} title="Smart Contract" description="Hash dan status dicatat sebagai audit trail yang sulit dimanipulasi." />
      </section>

      <SubmitReport />
      <StatusCheck />
      <InvestigatorDashboard />

      <footer>
        <p>Prototype akademik. Tidak ditujukan untuk penggunaan produksi tanpa audit keamanan formal.</p>
      </footer>
    </main>
  )
}

export default App
