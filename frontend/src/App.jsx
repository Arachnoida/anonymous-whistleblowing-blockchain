import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Database,
  Eye,
  FileCheck,
  FileSearch,
  Fingerprint,
  Gauge,
  Home,
  KeyRound,
  Layers3,
  ListFilter,
  LockKeyhole,
  LogOut,
  Menu,
  Network,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Sparkles,
  UserCog,
  Users,
  X,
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

const INVESTIGATOR_TOKEN_KEY = 'investigatorToken'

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

const PUBLIC_WORKFLOW = [
  'SUBMITTED',
  'REGISTERED_ON_CHAIN',
  'UNDER_REVIEW',
  'INVESTIGATING',
  'CLOSED',
]

const INVESTIGATOR_WORKFLOW = [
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
  UNDER_REVIEW: 'Laporan sedang ditinjau pihak berwenang.',
  INVESTIGATING: 'Proses investigasi aktif berjalan.',
  REJECTED: 'Laporan ditolak setelah peninjauan.',
  CLOSED: 'Kasus telah ditutup.',
  TAMPERED: 'Sistem mendeteksi indikasi perubahan data.',
}

const STATUS_TONES = {
  SUBMITTED: 'neutral',
  REGISTERED_ON_CHAIN: 'info',
  VERIFIED: 'success',
  UNDER_REVIEW: 'warning',
  INVESTIGATING: 'info',
  REJECTED: 'danger',
  CLOSED: 'success',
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

function shortHash(value, visible = 10) {
  if (!value) return '-'
  const text = String(value)
  if (text.length <= visible * 2 + 3) return text
  return `${text.slice(0, visible)}...${text.slice(-visible)}`
}

function useRoute() {
  const [path, setPath] = useState(window.location.pathname)

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = (targetPath) => {
    if (targetPath === window.location.pathname) return
    window.history.pushState({}, '', targetPath)
    setPath(targetPath)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return { path, navigate }
}

function classNames(...values) {
  return values.filter(Boolean).join(' ')
}

function Badge({ children, tone = 'neutral', icon: Icon, variant = 'soft' }) {
  return (
    <span className={classNames('badge', `badge-${tone}`, `badge-${variant}`)}>
      {Icon && <Icon size={14} />}
      {children}
    </span>
  )
}

function StatusBadge({ status }) {
  return <Badge tone={STATUS_TONES[status] || 'neutral'}>{status || 'UNKNOWN'}</Badge>
}

function ChainBadge({ chainStatus }) {
  const tone = chainStatus === 'ON_CHAIN' ? 'success' : chainStatus === 'OFFCHAIN_ONLY' ? 'warning' : 'neutral'
  return <Badge tone={tone} icon={Layers3}>{chainStatus || 'UNKNOWN'}</Badge>
}

function IntegrityBadge({ valid }) {
  if (valid === true) return <Badge tone="success" icon={CheckCircle2}>Integrity Valid</Badge>
  if (valid === false) return <Badge tone="danger" icon={ShieldAlert}>Tampered</Badge>
  return <Badge tone="warning" icon={ShieldQuestion}>Pending</Badge>
}

function DataRow({ label, value, mono = false }) {
  return (
    <div className="data-row">
      <span>{label}</span>
      <strong className={mono ? 'mono' : ''}>{value || '-'}</strong>
    </div>
  )
}

function EmptyState({ icon: Icon = ShieldQuestion, title, description }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={24} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  )
}

function LoadingState({ title = 'Memuat data', description = 'Mengambil data dari backend.' }) {
  return <EmptyState icon={RefreshCw} title={title} description={description} />
}

function PublicLayout({ children, navigate, active = 'home' }) {
  return (
    <div className="public-shell">
      <header className="public-nav">
        <button className="brand-button" onClick={() => navigate('/')}>
          <span className="brand-mark"><ShieldCheck size={20} /></span>
          <span>AnonGuard WBS</span>
        </button>
        <nav className="public-nav-links">
          <button className={active === 'home' ? 'active' : ''} onClick={() => navigate('/')}>Beranda</button>
          <button className={active === 'report' ? 'active' : ''} onClick={() => navigate('/report')}>Buat Laporan</button>
          <button className={active === 'track' ? 'active' : ''} onClick={() => navigate('/track')}>Cek Status</button>
          <button onClick={() => navigate('/investigator')}>Investigator</button>
        </nav>
      </header>
      {children}
      <footer className="public-footer">
        <span>Academic Prototype</span>
        <span>Privacy-preserving whistleblowing system</span>
        <span>Blockchain stores hashes, not sensitive content.</span>
      </footer>
    </div>
  )
}

function LandingPage({ navigate }) {
  return (
    <PublicLayout navigate={navigate} active="home">
      <main className="public-main">
        <section className="public-hero">
          <div className="hero-copy">
            <Badge tone="success" icon={Sparkles}>Privacy-first reporting</Badge>
            <h1>Laporkan pelanggaran secara aman dan anonim.</h1>
            <p>
              AnonGuard WBS membantu karyawan mengirim laporan tanpa akun, menjaga kerahasiaan isi laporan
              melalui enkripsi, dan mencatat bukti integritas ke blockchain.
            </p>
            <div className="hero-actions">
              <button className="public-primary" onClick={() => navigate('/report')}>
                Buat Laporan <ArrowRight size={18} />
              </button>
              <button className="public-secondary" onClick={() => navigate('/track')}>
                Cek Status Laporan
              </button>
            </div>
          </div>
          <aside className="privacy-card-large">
            <div className="privacy-orbit">
              <ShieldCheck size={42} />
            </div>
            <h2>Safe room for truth</h2>
            <p>Dirancang agar pelapor tidak perlu memberikan nama, email, nomor HP, atau akun internal.</p>
            <div className="mini-proof-grid">
              <span><LockKeyhole size={16} /> Encrypted</span>
              <span><Fingerprint size={16} /> Hashed</span>
              <span><Layers3 size={16} /> On-chain proof</span>
            </div>
          </aside>
        </section>

        <section className="trust-grid">
          <article>
            <LockKeyhole />
            <h3>Anonim</h3>
            <p>Pelapor tidak perlu login dan tidak diminta memberikan identitas pribadi.</p>
          </article>
          <article>
            <Database />
            <h3>Terenkripsi</h3>
            <p>Isi laporan dan bukti digital disimpan dalam bentuk terenkripsi di off-chain storage.</p>
          </article>
          <article>
            <Fingerprint />
            <h3>Integrity Proof</h3>
            <p>Hash laporan digunakan untuk mendeteksi perubahan data setelah laporan dikirim.</p>
          </article>
          <article>
            <Network />
            <h3>Blockchain Registry</h3>
            <p>Blockchain menyimpan hash dan status, bukan isi laporan sensitif.</p>
          </article>
        </section>

        <section className="how-section">
          <div>
            <Badge tone="info" icon={ClipboardCheck}>Cara Kerja</Badge>
            <h2>Empat langkah sederhana</h2>
          </div>
          <div className="step-grid">
            {[
              ['01', 'Kirim laporan anonim', 'Isi laporan tanpa memasukkan identitas pribadi.'],
              ['02', 'Data dienkripsi', 'Sistem mengenkripsi laporan dan bukti sebelum disimpan.'],
              ['03', 'Hash dicatat', 'Fingerprint integritas laporan dicatat ke blockchain.'],
              ['04', 'Pantau status', 'Gunakan tracking code untuk melihat perkembangan laporan.'],
            ].map(([number, title, description]) => (
              <article className="step-card" key={number}>
                <span>{number}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </PublicLayout>
  )
}

function SubmitReportPage({ navigate }) {
  const [form, setForm] = useState({
    title: '',
    category: 'Korupsi',
    incident_location: '',
    incident_date: '',
    description: '',
    evidence: null,
  })
  const [acknowledged, setAcknowledged] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const onChange = (event) => {
    const { name, value, files } = event.target
    setForm((current) => ({ ...current, [name]: files ? files[0] : value }))
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    setError(null)
    setResult(null)

    if (!acknowledged) {
      setError('Konfirmasi bahwa Anda memahami tracking code harus disimpan secara mandiri.')
      return
    }

    setLoading(true)
    try {
      const response = await submitReport(form)
      setResult(response)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout navigate={navigate} active="report">
      <main className="public-page narrow-page">
        <section className="page-heading">
          <Badge tone="success" icon={LockKeyhole}>Anonymous Submission</Badge>
          <h1>Buat Laporan Anonim</h1>
          <p>Lengkapi informasi berikut tanpa mencantumkan identitas pribadi jika Anda ingin tetap anonim.</p>
        </section>

        <section className="privacy-reminder">
          <ShieldAlert size={20} />
          <div>
            <strong>Privacy reminder</strong>
            <p>Jangan masukkan nama, email, nomor HP, NIK, alamat rumah, atau data identitas lain di dalam deskripsi maupun bukti jika tidak diperlukan.</p>
          </div>
        </section>

        {!result && (
          <form className="public-form" onSubmit={onSubmit}>
            <div className="progress-line">
              <span className="active">Informasi Laporan</span>
              <span>Bukti Pendukung</span>
              <span>Review & Submit</span>
            </div>

            <label>
              Judul Laporan
              <input name="title" value={form.title} onChange={onChange} minLength={5} required placeholder="Contoh: Dugaan penyalahgunaan dana operasional" />
            </label>

            <div className="form-grid-2">
              <label>
                Kategori
                <select name="category" value={form.category} onChange={onChange}>
                  <option>Korupsi</option>
                  <option>Gratifikasi</option>
                  <option>Penyalahgunaan Wewenang</option>
                  <option>Fraud Internal</option>
                  <option>Pelanggaran Etik</option>
                  <option>Kekerasan / Pelecehan</option>
                  <option>Lainnya</option>
                </select>
              </label>
              <label>
                Tanggal Kejadian
                <input type="date" name="incident_date" value={form.incident_date} onChange={onChange} />
              </label>
            </div>

            <label>
              Lokasi Kejadian
              <input name="incident_location" value={form.incident_location} onChange={onChange} placeholder="Contoh: Kantor cabang, divisi, atau lokasi umum" />
            </label>

            <label>
              Deskripsi Laporan
              <textarea name="description" value={form.description} onChange={onChange} minLength={20} rows={7} required placeholder="Jelaskan kronologi, pihak terkait, waktu, dan bukti pendukung tanpa mencantumkan identitas pribadi yang tidak perlu." />
            </label>

            <label className="file-drop">
              <FileCheck size={20} />
              <strong>{form.evidence ? form.evidence.name : 'Upload bukti digital'}</strong>
              <span>PDF, gambar, dokumen, atau file kecil untuk demo lokal.</span>
              <input type="file" name="evidence" onChange={onChange} />
            </label>

            <label className="check-row">
              <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} />
              <span>Saya memahami bahwa tracking code hanya ditampilkan setelah submit dan harus saya simpan sendiri.</span>
            </label>

            {error && <div className="public-alert error"><AlertTriangle size={18} /> {error}</div>}

            <button className="public-primary full-button" disabled={loading}>
              {loading ? <RefreshCw className="spin" size={18} /> : <ShieldCheck size={18} />}
              {loading ? 'Memproses laporan...' : 'Kirim Laporan Anonim'}
            </button>
          </form>
        )}

        {result && (
          <section className="success-panel">
            <div className="success-icon"><CheckCircle2 size={32} /></div>
            <h2>Laporan berhasil dikirim</h2>
            <p>Simpan tracking code ini. Sistem tidak dapat memulihkannya jika hilang.</p>
            <div className="tracking-code-box">
              <span>Tracking Code</span>
              <code>{result.tracking_code}</code>
              <button onClick={() => navigator.clipboard?.writeText(result.tracking_code)}>Salin Tracking Code</button>
            </div>
            <div className="result-grid">
              <DataRow label="Report ID" value={result.report_id} mono />
              <DataRow label="Status" value={result.status} />
              <DataRow label="Chain Status" value={result.chain_status} />
              <DataRow label="Combined Hash" value={shortHash(result.combined_hash, 14)} mono />
            </div>
            <div className="hero-actions centered-actions">
              <button className="public-primary" onClick={() => navigate('/track')}>Cek Status Sekarang</button>
              <button className="public-secondary" onClick={() => navigate('/')}>Kembali ke Beranda</button>
            </div>
          </section>
        )}
      </main>
    </PublicLayout>
  )
}

function TrackStatusPage({ navigate }) {
  const [trackingCode, setTrackingCode] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const onSubmit = async (event) => {
    event.preventDefault()
    setResult(null)
    setError(null)
    setLoading(true)
    try {
      setResult(await checkStatus(trackingCode))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout navigate={navigate} active="track">
      <main className="public-page narrow-page">
        <section className="page-heading">
          <Badge tone="info" icon={Search}>Tracking</Badge>
          <h1>Cek Status Laporan</h1>
          <p>Masukkan tracking code yang Anda terima setelah mengirim laporan.</p>
        </section>

        <form className="track-card" onSubmit={onSubmit}>
          <label>
            Tracking Code
            <div className="track-input-row">
              <input value={trackingCode} onChange={(event) => setTrackingCode(event.target.value)} placeholder="TRK-..." required />
              <button className="public-primary" disabled={loading}>{loading ? <RefreshCw className="spin" size={18} /> : <Search size={18} />} Cek Status</button>
            </div>
          </label>
        </form>

        {error && <div className="public-alert error"><AlertTriangle size={18} /> {error}</div>}

        {result && (
          <section className="public-status-panel">
            <div className="status-panel-head">
              <div>
                <StatusBadge status={result.status} />
                <h2>{result.report_id}</h2>
              </div>
              <ChainBadge chainStatus={result.chain_status} />
            </div>
            <div className="result-grid">
              <DataRow label="Kategori" value={result.category} />
              <DataRow label="Dibuat" value={formatDate(result.created_at)} />
              <DataRow label="Diperbarui" value={formatDate(result.updated_at)} />
              <DataRow label="Tx Hash" value={shortHash(result.tx_hash, 12)} mono />
            </div>
            <PublicTimeline currentStatus={result.status} />
            <div className="privacy-note-box">
              <Eye size={18} />
              <p>Halaman ini hanya menampilkan status umum. Detail investigasi internal dan audit log tidak ditampilkan pada portal publik.</p>
            </div>
          </section>
        )}
      </main>
    </PublicLayout>
  )
}

function PublicTimeline({ currentStatus }) {
  const activeIndex = PUBLIC_WORKFLOW.indexOf(currentStatus)
  return (
    <div className="public-timeline">
      {PUBLIC_WORKFLOW.map((status, index) => {
        const done = activeIndex >= index
        const current = status === currentStatus
        return (
          <div className={classNames('public-timeline-item', done && 'done', current && 'current')} key={status}>
            <div className="timeline-dot">{done ? <CheckCircle2 size={15} /> : <Clock3 size={15} />}</div>
            <div>
              <strong>{status}</strong>
              <span>{STATUS_COPY[status]}</span>
            </div>
          </div>
        )
      })}
      {currentStatus === 'REJECTED' || currentStatus === 'TAMPERED' ? (
        <div className="public-timeline-item current exceptional">
          <div className="timeline-dot"><AlertTriangle size={15} /></div>
          <div>
            <strong>{currentStatus}</strong>
            <span>{STATUS_COPY[currentStatus]}</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function InvestigatorLayout({ children, navigate }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const navItems = [
    ['Command Center', '/investigator/command', Gauge],
    ['Public Portal', '/', Home],
    ['Admin Console', '/admin', Building2],
    ['Audit Console', '/audit', FileSearch],
  ]

  return (
    <div className="investigator-shell">
      <aside className={classNames('investigator-sidebar', menuOpen && 'open')}>
        <div className="soc-brand">
          <span><ShieldCheck size={20} /></span>
          <div>
            <strong>AnonGuard</strong>
            <small>Investigator SOC</small>
          </div>
        </div>
        <nav>
          {navItems.map(([label, route, Icon]) => (
            <button key={route} onClick={() => { setMenuOpen(false); navigate(route) }}>
              <Icon size={18} /> {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <LockKeyhole size={16} />
          <span>All investigator actions are auditable.</span>
        </div>
      </aside>
      <section className="investigator-content">
        <header className="soc-topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen((value) => !value)}>{menuOpen ? <X /> : <Menu />}</button>
          <div>
            <strong>Investigator Command Center</strong>
            <span>Restricted operational workspace</span>
          </div>
          <div className="topbar-badges">
            <Badge tone="info" icon={Network}>Hardhat Local</Badge>
            <Badge tone="success" icon={Layers3}>Chain-ready</Badge>
          </div>
        </header>
        {children}
      </section>
    </div>
  )
}

function InvestigatorAccessPage({ navigate }) {
  const [token, setToken] = useState(sessionStorage.getItem(INVESTIGATOR_TOKEN_KEY) || '')
  const [error, setError] = useState(null)

  const enterCommandCenter = () => {
    const trimmed = token.trim()
    if (!trimmed) {
      setError('Masukkan investigator token terlebih dahulu.')
      return
    }
    sessionStorage.setItem(INVESTIGATOR_TOKEN_KEY, trimmed)
    navigate('/investigator/command')
  }

  return (
    <div className="investigator-access-page">
      <button className="back-link" onClick={() => navigate('/')}><ArrowRight size={16} /> Return to Public Portal</button>
      <section className="access-card">
        <Badge tone="warning" icon={KeyRound}>Restricted Access</Badge>
        <h1>Investigator Access</h1>
        <p>Access to this command center is restricted to authorized personnel. Token authentication is used for MVP and will be replaced by wallet signature authentication.</p>
        <label>
          Investigator Token
          <input type="password" value={token} onChange={(event) => setToken(event.target.value)} autoComplete="off" placeholder="Enter investigator token" />
        </label>
        {error && <div className="soc-alert error"><AlertTriangle size={18} /> {error}</div>}
        <button className="soc-primary" onClick={enterCommandCenter}>Access Command Center <ArrowRight size={18} /></button>
        <div className="future-auth-box">
          <Network size={18} />
          <span>Future layer: Connect Wallet → Sign Message → Verify Investigator Role.</span>
        </div>
      </section>
    </div>
  )
}

function MetricCard({ label, value, description, icon: Icon, tone = 'neutral' }) {
  return (
    <article className={classNames('soc-metric', `metric-${tone}`)}>
      <div>
        <span>{label}</span>
        <strong>{value ?? 0}</strong>
        <small>{description}</small>
      </div>
      <div className="metric-icon"><Icon size={22} /></div>
    </article>
  )
}

function InvestigatorTimeline({ currentStatus }) {
  const isExceptional = currentStatus === 'TAMPERED' || currentStatus === 'REJECTED'
  const activeIndex = INVESTIGATOR_WORKFLOW.indexOf(currentStatus)

  return (
    <div className="soc-timeline">
      {INVESTIGATOR_WORKFLOW.map((status, index) => {
        const done = !isExceptional && activeIndex >= index
        const current = status === currentStatus
        return (
          <div className={classNames('soc-timeline-item', done && 'done', current && 'current')} key={status}>
            <div className="timeline-dot">{done ? <CheckCircle2 size={14} /> : <Clock3 size={14} />}</div>
            <div>
              <strong>{status}</strong>
              <span>{STATUS_COPY[status]}</span>
            </div>
          </div>
        )
      })}
      {isExceptional && (
        <div className={classNames('soc-timeline-item current', currentStatus === 'TAMPERED' ? 'danger' : 'warning')}>
          <div className="timeline-dot">{currentStatus === 'TAMPERED' ? <ShieldAlert size={14} /> : <XCircle size={14} />}</div>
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
    return <EmptyState icon={Activity} title="No audit event yet" description="Audit trail will appear after report access, verification, or status update." />
  }

  return (
    <div className="audit-list">
      {audits.map((item) => (
        <article className="audit-item" key={item.id}>
          <div className="audit-marker"><Activity size={14} /></div>
          <div>
            <div className="audit-head">
              <strong>{item.action}</strong>
              <span>{formatDate(item.created_at)}</span>
            </div>
            <p>{item.details || 'No details provided.'}</p>
            <div className="audit-meta">
              <Badge>{item.actor_role}</Badge>
              {item.tx_hash ? <code>{shortHash(item.tx_hash, 10)}</code> : null}
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}

function InvestigatorCommandCenter({ navigate }) {
  const [token, setToken] = useState(sessionStorage.getItem(INVESTIGATOR_TOKEN_KEY) || '')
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

  const filteredReports = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return reports.filter((report) => {
      const matchesStatus = statusFilter === 'ALL' || report.status === statusFilter
      const searchable = [report.report_id, report.title_preview, report.category, report.status, report.chain_status]
      const matchesQuery = !normalizedQuery || searchable.some((value) => String(value || '').toLowerCase().includes(normalizedQuery))
      return matchesStatus && matchesQuery
    })
  }, [reports, query, statusFilter])

  const loadReports = async () => {
    if (!token.trim()) {
      navigate('/investigator')
      return
    }
    setLoadingReports(true)
    setError(null)
    setMessage(null)
    try {
      const trimmed = token.trim()
      sessionStorage.setItem(INVESTIGATOR_TOKEN_KEY, trimmed)
      const [reportData, statsData] = await Promise.all([
        listInvestigatorReports(trimmed),
        getInvestigatorStats(trimmed),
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

  const refreshAll = async () => {
    await loadReports()
    await refreshSelected()
  }

  const openReport = async (reportId) => {
    setMessage(null)
    await refreshSelected(reportId)
  }

  const changeStatus = async (status) => {
    if (!selected || updatingStatus) return
    if (selected.status === status) {
      setMessage(`Status laporan sudah ${status}.`)
      return
    }

    const destructive = ['REJECTED', 'CLOSED', 'TAMPERED'].includes(status)
    if (destructive && !window.confirm(`Ubah status laporan menjadi ${status}?`)) return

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

  const logout = () => {
    sessionStorage.removeItem(INVESTIGATOR_TOKEN_KEY)
    setToken('')
    setReports([])
    setStats(null)
    setSelected(null)
    setAudits([])
    navigate('/investigator')
  }

  useEffect(() => {
    if (!token) {
      navigate('/investigator')
      return
    }
    loadReports()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <InvestigatorLayout navigate={navigate}>
      <main className="soc-dashboard">
        <section className="soc-hero-row">
          <div>
            <Badge tone="warning" icon={UserCog}>Authorized Investigator</Badge>
            <h1>Command Center</h1>
            <p>Review case queue, verify integrity proof, monitor audit trail, and update investigation status.</p>
          </div>
          <div className="soc-actions">
            <button className="soc-secondary" onClick={refreshAll} disabled={loadingReports}>
              {loadingReports ? <RefreshCw className="spin" size={17} /> : <RefreshCw size={17} />} Refresh
            </button>
            <button className="soc-ghost" onClick={logout}><LogOut size={17} /> Logout</button>
          </div>
        </section>

        {error && <div className="soc-alert error"><AlertTriangle size={18} /> {error}</div>}
        {message && <div className="soc-alert success"><CheckCircle2 size={18} /> {message}</div>}

        <section className="soc-metrics-grid">
          <MetricCard label="Total Reports" value={stats?.total_reports} description="All submitted reports" icon={Database} />
          <MetricCard label="On-chain" value={stats?.on_chain_reports} description="Registered integrity proof" icon={Layers3} tone="success" />
          <MetricCard label="Open Cases" value={stats?.open_reports} description="Active investigation queue" icon={Activity} tone="warning" />
          <MetricCard label="Tampered" value={stats?.tampered_reports} description="Integrity escalation" icon={ShieldAlert} tone="danger" />
        </section>

        <section className="soc-workspace-grid">
          <aside className="case-queue-panel">
            <div className="panel-heading compact-heading">
              <div>
                <h2>Case Queue</h2>
                <p>{filteredReports.length} visible reports</p>
              </div>
            </div>
            <div className="case-filters">
              <label>
                <Search size={16} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search report ID, category..." />
              </label>
              <label>
                <ListFilter size={16} />
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option value="ALL">All Statuses</option>
                  {WORKFLOW_STATUSES.map((status) => <option value={status} key={status}>{status}</option>)}
                </select>
              </label>
            </div>
            <div className="case-list">
              {loadingReports ? <LoadingState title="Loading case queue" description="Fetching investigator reports." /> : null}
              {!loadingReports && !filteredReports.length ? <EmptyState icon={FileSearch} title="No reports found" description="Submit a report or change the current filter." /> : null}
              {filteredReports.map((report) => (
                <button className={classNames('case-row', selected?.report_id === report.report_id && 'active')} key={report.report_id} onClick={() => openReport(report.report_id)}>
                  <div className="case-row-top">
                    <strong>{report.title_preview}</strong>
                    <StatusBadge status={report.status} />
                  </div>
                  <code>{report.report_id}</code>
                  <div className="case-row-meta">
                    <span>{report.category}</span>
                    <span>{formatDate(report.created_at)}</span>
                  </div>
                </button>
              ))}
            </div>
          </aside>

          <section className="case-detail-workspace">
            {!selected && !loadingDetail ? (
              <EmptyState icon={Eye} title="Select a case" description="Case detail, timeline, blockchain proof, and audit trail will appear here." />
            ) : null}
            {loadingDetail ? <LoadingState title="Loading secure case detail" description="Decrypting report payload metadata and fetching audit logs." /> : null}
            {selected && !loadingDetail ? (
              <div className="case-detail-grid">
                <article className="soc-panel case-summary-card">
                  <div className="case-summary-head">
                    <div>
                      <StatusBadge status={selected.status} />
                      <h2>{selected.title}</h2>
                      <p>{selected.description}</p>
                    </div>
                    <IntegrityBadge valid={selected.integrity_valid} />
                  </div>
                  <div className="soc-data-grid">
                    <DataRow label="Report ID" value={selected.report_id} mono />
                    <DataRow label="Category" value={selected.category} />
                    <DataRow label="Location" value={selected.incident_location || '-'} />
                    <DataRow label="Incident Date" value={selected.incident_date || '-'} />
                    <DataRow label="Evidence" value={selected.evidence_filename || '-'} />
                    <DataRow label="Updated" value={formatDate(selected.updated_at)} />
                  </div>
                </article>

                <article className="soc-panel blockchain-card">
                  <div className="panel-heading inline-heading">
                    <div>
                      <h2>Blockchain Evidence</h2>
                      <p>Integrity proof stored as hash metadata.</p>
                    </div>
                    <ChainBadge chainStatus={selected.chain_status} />
                  </div>
                  <div className="soc-data-grid one-column">
                    <DataRow label="Transaction Hash" value={shortHash(selected.tx_hash, 14)} mono />
                    <DataRow label="Report Hash" value={shortHash(selected.report_hash, 14)} mono />
                    <DataRow label="Evidence Hash" value={shortHash(selected.evidence_hash, 14)} mono />
                    <DataRow label="Combined Hash" value={shortHash(selected.combined_hash, 14)} mono />
                  </div>
                  <button className="soc-primary full-button" onClick={verifyIntegrity} disabled={verifying}>
                    {verifying ? <RefreshCw className="spin" size={17} /> : <Fingerprint size={17} />}
                    Verify Integrity
                  </button>
                </article>

                <article className="soc-panel">
                  <h2>Status Timeline</h2>
                  <InvestigatorTimeline currentStatus={selected.status} />
                </article>

                <article className="soc-panel">
                  <h2>Status Actions</h2>
                  <p className="muted">Use status changes only according to the authorized investigation workflow.</p>
                  <div className="status-action-grid">
                    {WORKFLOW_STATUSES.map((status) => (
                      <button key={status} className={classNames(selected.status === status && 'active')} onClick={() => changeStatus(status)} disabled={updatingStatus || selected.status === 'TAMPERED'}>
                        {status}
                      </button>
                    ))}
                  </div>
                </article>

                <article className="soc-panel audit-panel">
                  <div className="panel-heading inline-heading">
                    <div>
                      <h2>Audit Trail</h2>
                      <p>Local operational trace for report access, verification, and status update.</p>
                    </div>
                    <button className="soc-ghost compact" onClick={() => refreshSelected()}><RefreshCw size={15} /> Refresh</button>
                  </div>
                  <AuditTrail audits={audits} />
                </article>
              </div>
            ) : null}
          </section>
        </section>
      </main>
    </InvestigatorLayout>
  )
}

function AdminConsolePage({ navigate }) {
  return (
    <div className="neutral-console">
      <header className="neutral-nav">
        <button className="brand-button" onClick={() => navigate('/')}><span className="brand-mark"><ShieldCheck size={20} /></span> AnonGuard WBS</button>
        <button onClick={() => navigate('/investigator')}>Investigator</button>
      </header>
      <main className="neutral-main">
        <Badge tone="info" icon={Building2}>Governance Console</Badge>
        <h1>Admin / Ethics Console</h1>
        <p>This console will be used by authorized company administrators or ethics committee members to manage investigator authority and system policy.</p>
        <div className="neutral-card-grid">
          <PlaceholderCard icon={Users} title="Investigator Registry" description="Register and review authorized investigator identities." />
          <PlaceholderCard icon={Network} title="Wallet Authorization" description="Connect wallet address to investigator role in the next sprint." />
          <PlaceholderCard icon={KeyRound} title="Role Management" description="Grant and revoke investigator or auditor permissions." />
          <PlaceholderCard icon={Gauge} title="System Policy" description="Manage operational and security policy for the platform." />
        </div>
      </main>
    </div>
  )
}

function AuditConsolePage({ navigate }) {
  return (
    <div className="neutral-console audit-console">
      <header className="neutral-nav">
        <button className="brand-button" onClick={() => navigate('/')}><span className="brand-mark"><ShieldCheck size={20} /></span> AnonGuard WBS</button>
        <button onClick={() => navigate('/investigator')}>Investigator</button>
      </header>
      <main className="neutral-main">
        <Badge tone="success" icon={FileSearch}>Read-only View</Badge>
        <h1>Audit / Compliance View</h1>
        <p>This read-only console will provide audit trail visibility and blockchain integrity proof for authorized auditors.</p>
        <section className="audit-preview-card">
          <h2>Audit Log Preview</h2>
          <div className="audit-table-preview">
            <span>Time</span><span>Action</span><span>Actor</span>
            <strong>2026-06-29</strong><strong>Report Registered</strong><strong>System</strong>
            <strong>2026-06-29</strong><strong>Integrity Verified</strong><strong>Investigator</strong>
            <strong>2026-06-29</strong><strong>Status Updated</strong><strong>Investigator</strong>
          </div>
        </section>
        <div className="neutral-card-grid">
          <PlaceholderCard icon={Fingerprint} title="Blockchain Proof" description="Verify hash and transaction evidence without modifying reports." />
          <PlaceholderCard icon={ClipboardCheck} title="Export Audit Report" description="Generate compliance report package in future sprint." />
        </div>
      </main>
    </div>
  )
}

function PlaceholderCard({ icon: Icon, title, description }) {
  return (
    <article className="placeholder-card">
      <Icon size={24} />
      <h3>{title}</h3>
      <p>{description}</p>
      <Badge tone="warning">Planned</Badge>
    </article>
  )
}

function NotFoundPage({ navigate }) {
  return (
    <PublicLayout navigate={navigate}>
      <main className="public-page narrow-page">
        <EmptyState icon={ShieldQuestion} title="Halaman tidak ditemukan" description="Route yang Anda buka belum tersedia." />
        <button className="public-primary centered-button" onClick={() => navigate('/')}>Kembali ke Beranda</button>
      </main>
    </PublicLayout>
  )
}

function App() {
  const { path, navigate } = useRoute()

  if (path === '/') return <LandingPage navigate={navigate} />
  if (path === '/report') return <SubmitReportPage navigate={navigate} />
  if (path === '/track') return <TrackStatusPage navigate={navigate} />
  if (path === '/investigator') return <InvestigatorAccessPage navigate={navigate} />
  if (path === '/investigator/command') return <InvestigatorCommandCenter navigate={navigate} />
  if (path === '/admin') return <AdminConsolePage navigate={navigate} />
  if (path === '/audit') return <AuditConsolePage navigate={navigate} />

  return <NotFoundPage navigate={navigate} />
}

export default App
