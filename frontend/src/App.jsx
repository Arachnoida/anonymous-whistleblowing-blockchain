import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Database,
  Eye,
  FileCheck,
  FileWarning,
  Fingerprint,
  Layers3,
  ListFilter,
  LockKeyhole,
  Network,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  UserCog,
  XCircle,
} from 'lucide-react'
import {
  checkStatus,
  getInvestigatorReport,
  getInvestigatorStats,
  getReportAuditLogs,
  listInvestigatorReports,
  submitReport,
  updateReportStatus,
  verifyReportIntegrity,
} from './services/api'

const WORKFLOW_STATUSES = [
  'SUBMITTED',
  'REGISTERED_ON_CHAIN',
  'VERIFIED',
  'UNDER_REVIEW',
  'INVESTIGATING',
  'REJECTED',
  'CLOSED',
  'TAMPERED',
]

const PRIMARY_WORKFLOW = [
  'SUBMITTED',
  'REGISTERED_ON_CHAIN',
  'VERIFIED',
  'UNDER_REVIEW',
  'INVESTIGATING',
  'CLOSED',
]

const STATUS_COPY = {
  SUBMITTED: 'Laporan diterima sistem.',
  REGISTERED_ON_CHAIN: 'Hash integritas tercatat ke blockchain.',
  VERIFIED: 'Integritas laporan telah diverifikasi.',
  UNDER_REVIEW: 'Laporan sedang ditinjau investigator.',
  INVESTIGATING: 'Proses investigasi aktif berjalan.',
  REJECTED: 'Laporan ditolak setelah peninjauan.',
  CLOSED: 'Kasus telah ditutup.',
  TAMPERED: 'Sistem mendeteksi indikasi perubahan data.',
}

const STATUS_TONES = {
  SUBMITTED: 'neutral',
  REGISTERED_ON_CHAIN: 'secure',
  VERIFIED: 'secure',
  UNDER_REVIEW: 'warning',
  INVESTIGATING: 'warning',
  REJECTED: 'danger',
  CLOSED: 'neutral',
  TAMPERED: 'danger',
}

const ID_DATE_FORMAT = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function formatDate(value) {
  if (!value) return '-'

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value

  return ID_DATE_FORMAT.format(parsed)
}

function shortHash(value, visible = 12) {
  if (!value) return '-'
  if (String(value).length <= visible * 2 + 3) return value

  return `${String(value).slice(0, visible)}...${String(value).slice(-visible)}`
}

function Pill({ children, tone = 'neutral', icon: Icon }) {
  return (
    <span className={`pill pill-${tone}`}>
      {Icon && <Icon size={14} />}
      {children}
    </span>
  )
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

function DataRow({ label, value, mono = false }) {
  return (
    <div className="data-row">
      <span>{label}</span>
      <strong className={mono ? 'mono value-wrap' : 'value-wrap'}>{value || '-'}</strong>
    </div>
  )
}

function EmptyState({ title, description, icon: Icon = ShieldQuestion }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={26} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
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
        <Pill tone="secure" icon={ShieldCheck}>Anonymous Submission</Pill>
        <h2>Kirim Laporan Anonim</h2>
        <p>Data akan dienkripsi, di-hash, dan hash integritasnya dicatat ke blockchain jika jaringan lokal aktif.</p>
      </div>

      <form className="form-grid" onSubmit={onSubmit}>
        <label>
          Judul Laporan
          <input name="title" value={form.title} onChange={onChange} minLength={5} required />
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
          <input name="incident_location" value={form.incident_location} onChange={onChange} />
        </label>

        <label>
          Tanggal Kejadian
          <input type="date" name="incident_date" value={form.incident_date} onChange={onChange} />
        </label>

        <label className="span-2">
          Deskripsi Laporan
          <textarea name="description" value={form.description} onChange={onChange} minLength={20} rows={6} required />
        </label>

        <label className="span-2 file-input">
          Bukti Digital
          <input type="file" name="evidence" onChange={onChange} />
          <span>{form.evidence ? form.evidence.name : 'PDF, gambar, dokumen, atau video kecil untuk demo'}</span>
        </label>

        <button className="primary-button span-2" disabled={loading}>
          {loading ? <RefreshCw className="spin" size={18} /> : <ShieldCheck size={18} />}
          {loading ? 'Memproses...' : 'Kirim Laporan Aman'}
        </button>
      </form>

      {error && <div className="alert alert-error"><AlertTriangle size={18} /> {error}</div>}

      {result && (
        <div className="result-card">
          <h3>Laporan Berhasil Dibuat</h3>
          <p>Simpan tracking code ini. Kode hanya ditampilkan sekali.</p>
          <code>{result.tracking_code}</code>
          <div className="hash-grid">
            <DataRow label="Report ID" value={result.report_id} mono />
            <DataRow label="Status" value={result.status} />
            <DataRow label="Chain" value={result.chain_status} />
            <DataRow label="Combined Hash" value={result.combined_hash} mono />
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
        <Pill icon={Search}>Tracking</Pill>
        <h2>Cek Status Laporan</h2>
        <p>Pelapor dapat mengecek status tanpa login dan tanpa membuka identitas.</p>
      </div>

      <form className="inline-form" onSubmit={onSubmit}>
        <input value={trackingCode} onChange={(event) => setTrackingCode(event.target.value)} placeholder="Masukkan tracking code" required />
        <button className="secondary-button"><Search size={18} /> Cek Status</button>
      </form>

      {error && <div className="alert alert-error"><AlertTriangle size={18} /> {error}</div>}

      {result && (
        <div className="status-card">
          <Pill tone={STATUS_TONES[result.status] || 'neutral'}>{result.status}</Pill>
          <h3>{result.report_id}</h3>
          <p>Kategori: {result.category}</p>
          <small>Terakhir diperbarui: {formatDate(result.updated_at)}</small>
        </div>
      )}
    </section>
  )
}

function MetricCard({ label, value, description, icon: Icon, tone = 'neutral' }) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <div>
        <span>{label}</span>
        <strong>{value ?? 0}</strong>
        <small>{description}</small>
      </div>
      <div className="metric-icon"><Icon size={22} /></div>
    </article>
  )
}

function StatusTimeline({ currentStatus }) {
  const isExceptional = currentStatus === 'TAMPERED' || currentStatus === 'REJECTED'
  const activeIndex = PRIMARY_WORKFLOW.indexOf(currentStatus)

  return (
    <div className="timeline">
      {PRIMARY_WORKFLOW.map((status, index) => {
        const completed = !isExceptional && activeIndex >= index
        const current = status === currentStatus

        return (
          <div className={`timeline-item ${completed ? 'done' : ''} ${current ? 'current' : ''}`} key={status}>
            <div className="timeline-dot">{completed ? <CheckCircle2 size={15} /> : <Clock3 size={15} />}</div>
            <div>
              <strong>{status}</strong>
              <span>{STATUS_COPY[status]}</span>
            </div>
          </div>
        )
      })}

      {isExceptional && (
        <div className={`timeline-item current ${currentStatus === 'TAMPERED' ? 'danger' : 'warning'}`}>
          <div className="timeline-dot">{currentStatus === 'TAMPERED' ? <ShieldAlert size={15} /> : <XCircle size={15} />}</div>
          <div>
            <strong>{currentStatus}</strong>
            <span>{STATUS_COPY[currentStatus]}</span>
          </div>
        </div>
      )}
    </div>
  )
}

function AuditTrail({ audits }) {
  if (!audits.length) {
    return <EmptyState title="Belum ada audit log" description="Audit log akan muncul setelah laporan dibuka, diverifikasi, atau statusnya diperbarui." icon={Activity} />
  }

  return (
    <div className="audit-list">
      {audits.map((item) => (
        <article className="audit-item" key={item.id}>
          <div className="audit-marker"><Activity size={15} /></div>
          <div>
            <div className="audit-head">
              <strong>{item.action}</strong>
              <span>{formatDate(item.created_at)}</span>
            </div>
            <p>{item.details || 'No details provided.'}</p>
            <div className="audit-meta">
              <Pill>{item.actor_role}</Pill>
              {item.tx_hash && <code>{shortHash(item.tx_hash, 10)}</code>}
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}

function InvestigatorDashboard() {
  const [token, setToken] = useState(sessionStorage.getItem('investigatorToken') || '')
  const [reports, setReports] = useState([])
  const [stats, setStats] = useState(null)
  const [selected, setSelected] = useState(null)
  const [audits, setAudits] = useState([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [loadingReports, setLoadingReports] = useState(false)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  const hasToken = token.trim().length > 0

  const filteredReports = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return reports.filter((report) => {
      const matchesStatus = statusFilter === 'ALL' || report.status === statusFilter
      const matchesQuery = !normalizedQuery || [
        report.report_id,
        report.title_preview,
        report.category,
        report.status,
        report.chain_status,
      ].some((field) => String(field || '').toLowerCase().includes(normalizedQuery))

      return matchesStatus && matchesQuery
    })
  }, [reports, query, statusFilter])

  const loadReports = async () => {
    if (!hasToken) {
      setError('Masukkan investigator token terlebih dahulu.')
      return
    }

    setLoadingReports(true)
    setError(null)
    setMessage(null)

    try {
      sessionStorage.setItem('investigatorToken', token.trim())
      const [reportData, statsData] = await Promise.all([
        listInvestigatorReports(token),
        getInvestigatorStats(token),
      ])
      setReports(reportData)
      setStats(statsData)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingReports(false)
    }
  }

  const refreshSelected = async (reportId = selected?.report_id) => {
    if (!reportId) return

    setLoadingDetail(true)
    setError(null)

    try {
      const [detailData, auditData] = await Promise.all([
        getInvestigatorReport(token, reportId),
        getReportAuditLogs(token, reportId),
      ])
      setSelected(detailData)
      setAudits(auditData)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingDetail(false)
    }
  }

  const openReport = async (reportId) => {
    setMessage(null)
    await refreshSelected(reportId)
  }

  const refreshAll = async () => {
    await loadReports()
    await refreshSelected()
  }

  const changeStatus = async (status) => {
    if (!selected || updatingStatus) return
    if (status === selected.status) {
      setMessage(`Status laporan sudah ${status}.`)
      return
    }

    const needsConfirmation = ['REJECTED', 'CLOSED', 'TAMPERED'].includes(status)
    if (needsConfirmation && !window.confirm(`Ubah status laporan menjadi ${status}?`)) return

    setUpdatingStatus(true)
    setError(null)
    setMessage(null)

    try {
      const response = await updateReportStatus(token, selected.report_id, status)
      setMessage(`Status berhasil diperbarui menjadi ${response.status}.`)
      await refreshAll()
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdatingStatus(false)
    }
  }

  const verifyIntegrity = async () => {
    if (!selected || verifying) return

    setVerifying(true)
    setError(null)
    setMessage(null)

    try {
      const response = await verifyReportIntegrity(token, selected.report_id)
      setMessage(response.message)
      await refreshAll()
    } catch (err) {
      setError(err.message)
    } finally {
      setVerifying(false)
    }
  }

  const clearSession = () => {
    sessionStorage.removeItem('investigatorToken')
    setToken('')
    setReports([])
    setStats(null)
    setSelected(null)
    setAudits([])
    setMessage('Sesi investigator dibersihkan dari browser.')
  }

  useEffect(() => {
    if (token) loadReports()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section className="panel investigator-panel" id="investigator">
      <div className="section-heading dashboard-heading">
        <div>
          <Pill tone="warning" icon={UserCog}>Authorized Access</Pill>
          <h2>Investigator Command Center</h2>
          <p>Dashboard operasional untuk meninjau laporan, memverifikasi integritas, memantau audit trail, dan memperbarui status investigasi.</p>
        </div>
        <div className="security-card">
          <LockKeyhole size={18} />
          <span>Token hanya disimpan di sessionStorage agar tidak bertahan permanen setelah sesi browser ditutup.</span>
        </div>
      </div>

      <div className="auth-strip">
        <input
          type="password"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder="Investigator token"
          autoComplete="off"
        />
        <button className="secondary-button" onClick={loadReports} disabled={loadingReports}>
          {loadingReports ? <RefreshCw className="spin" size={18} /> : <UserCog size={18} />}
          {loadingReports ? 'Memuat...' : 'Muat Dashboard'}
        </button>
        <button className="ghost-button" onClick={clearSession}>Bersihkan Sesi</button>
      </div>

      {error && <div className="alert alert-error"><AlertTriangle size={18} /> {error}</div>}
      {message && <div className="alert alert-info"><CheckCircle2 size={18} /> {message}</div>}

      <div className="metric-grid">
        <MetricCard label="Total Laporan" value={stats?.total_reports} description="Semua laporan tersimpan" icon={Database} />
        <MetricCard label="On-chain" value={stats?.on_chain_reports} description="Teregistrasi blockchain" icon={Layers3} tone="secure" />
        <MetricCard label="Aktif" value={stats?.open_reports} description="Belum ditutup/ditolak" icon={Activity} tone="warning" />
        <MetricCard label="Tampered" value={stats?.tampered_reports} description="Perlu eskalasi keamanan" icon={ShieldAlert} tone="danger" />
      </div>

      <div className="dashboard-grid dashboard-grid-v2">
        <aside className="report-browser">
          <div className="browser-toolbar">
            <div className="search-box">
              <Search size={17} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari ID, kategori, status..." />
            </div>
            <label className="filter-box">
              <ListFilter size={16} />
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="ALL">Semua Status</option>
                {WORKFLOW_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
          </div>

          <div className="report-list modern-list">
            {!filteredReports.length && <EmptyState title="Belum ada laporan" description="Muat dashboard atau ubah filter pencarian." icon={FileWarning} />}
            {filteredReports.map((report) => (
              <button
                key={report.report_id}
                className={`report-list-item ${selected?.report_id === report.report_id ? 'active' : ''}`}
                onClick={() => openReport(report.report_id)}
              >
                <div className="report-list-top">
                  <strong>{report.title_preview}</strong>
                  <Pill tone={STATUS_TONES[report.status] || 'neutral'}>{report.status}</Pill>
                </div>
                <span className="mono">{report.report_id}</span>
                <div className="report-list-meta">
                  <span>{report.category}</span>
                  <span>{formatDate(report.created_at)}</span>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <section className="report-workspace">
          {!selected && !loadingDetail && (
            <EmptyState title="Pilih laporan" description="Detail laporan, timeline status, hash blockchain, dan audit trail akan tampil di sini." icon={Eye} />
          )}

          {loadingDetail && <EmptyState title="Memuat detail laporan" description="Sedang mengambil detail terenkripsi dan audit trail." icon={RefreshCw} />}

          {selected && !loadingDetail && (
            <div className="workspace-grid">
              <article className="detail-card main-detail-card">
                <div className="detail-header">
                  <div>
                    <Pill tone={STATUS_TONES[selected.status] || 'neutral'}>{selected.status}</Pill>
                    <h3>{selected.title}</h3>
                    <p>{selected.description}</p>
                  </div>
                  <Pill tone={selected.integrity_valid ? 'secure' : 'danger'} icon={selected.integrity_valid ? CheckCircle2 : ShieldAlert}>
                    {selected.integrity_valid ? 'Integrity Valid' : 'Tampered'}
                  </Pill>
                </div>

                <div className="quick-meta-grid">
                  <DataRow label="Report ID" value={selected.report_id} mono />
                  <DataRow label="Kategori" value={selected.category} />
                  <DataRow label="Lokasi" value={selected.incident_location || '-'} />
                  <DataRow label="Tanggal Kejadian" value={selected.incident_date || '-'} />
                  <DataRow label="Bukti" value={selected.evidence_filename || '-'} />
                  <DataRow label="Diperbarui" value={formatDate(selected.updated_at)} />
                </div>
              </article>

              <article className="detail-card">
                <div className="card-title-row">
                  <div>
                    <h3>Integrity Verification</h3>
                    <p>Verifikasi ulang hash file terenkripsi dan pembanding blockchain.</p>
                  </div>
                  <button className="secondary-button compact" onClick={verifyIntegrity} disabled={verifying}>
                    {verifying ? <RefreshCw className="spin" size={16} /> : <Fingerprint size={16} />}
                    Verify
                  </button>
                </div>
                <div className="hash-grid compact-grid">
                  <DataRow label="Chain" value={selected.chain_status} />
                  <DataRow label="Tx Hash" value={shortHash(selected.tx_hash, 14)} mono />
                  <DataRow label="Report Hash" value={shortHash(selected.report_hash, 14)} mono />
                  <DataRow label="Evidence Hash" value={shortHash(selected.evidence_hash, 14)} mono />
                  <DataRow label="Combined Hash" value={shortHash(selected.combined_hash, 14)} mono />
                </div>
              </article>

              <article className="detail-card">
                <h3>Status Timeline</h3>
                <StatusTimeline currentStatus={selected.status} />
              </article>

              <article className="detail-card">
                <h3>Status Actions</h3>
                <p className="muted">Gunakan perubahan status secara bertahap sesuai proses investigasi.</p>
                <div className="status-actions modern-actions">
                  {WORKFLOW_STATUSES.map((status) => (
                    <button
                      key={status}
                      className={selected.status === status ? 'active' : ''}
                      onClick={() => changeStatus(status)}
                      disabled={updatingStatus || selected.status === 'TAMPERED'}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </article>

              <article className="detail-card audit-card">
                <div className="card-title-row">
                  <div>
                    <h3>Audit Trail</h3>
                    <p>Jejak aktivitas lokal untuk pembukaan, verifikasi, dan perubahan status laporan.</p>
                  </div>
                  <button className="ghost-button compact" onClick={() => refreshSelected()}><RefreshCw size={16} /> Refresh</button>
                </div>
                <AuditTrail audits={audits} />
              </article>
            </div>
          )}
        </section>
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
