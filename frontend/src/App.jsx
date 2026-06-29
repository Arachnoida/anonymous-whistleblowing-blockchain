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
  getBlockchainStatus,
  getInvestigatorReport,
  getInvestigatorStats,
  getReportAuditLogs,
  getReportBlockchainProof,
  getReportIntegrityTimeline,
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

function formatNumber(value) {
  if (value === null || value === undefined || value === '') return '-'
  const parsed = Number(value)
  if (Number.isNaN(parsed)) return String(value)
  return new Intl.NumberFormat('id-ID').format(parsed)
}

function formatWei(value) {
  if (value === null || value === undefined) return '-'
  const parsed = Number(value)
  if (Number.isNaN(parsed)) return String(value)
  return `${formatNumber(parsed)} wei`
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

function getSeverity(report) {
  const category = String(report?.category || '').toLowerCase()
  const title = String(report?.title || report?.title_preview || '').toLowerCase()
  const text = `${category} ${title}`

  if (text.includes('kekerasan') || text.includes('pelecehan') || text.includes('tampered')) return 'CRITICAL'
  if (text.includes('korupsi') || text.includes('fraud') || text.includes('gratifikasi') || text.includes('penyalahgunaan')) return 'HIGH'
  if (text.includes('etik') || text.includes('data')) return 'MEDIUM'
  return 'LOW'
}

function severityTone(severity) {
  return {
    CRITICAL: 'danger',
    HIGH: 'warning',
    MEDIUM: 'info',
    LOW: 'success',
  }[severity] || 'neutral'
}

function getAllowedTransitions(status) {
  const transitions = {
    SUBMITTED: ['UNDER_REVIEW', 'REJECTED'],
    REGISTERED_ON_CHAIN: ['UNDER_REVIEW', 'REJECTED'],
    VERIFIED: ['UNDER_REVIEW', 'INVESTIGATING', 'REJECTED'],
    UNDER_REVIEW: ['INVESTIGATING', 'REJECTED', 'CLOSED'],
    INVESTIGATING: ['CLOSED', 'REJECTED'],
    CLOSED: [],
    REJECTED: [],
    TAMPERED: [],
  }
  return transitions[status] || []
}

function isTerminalStatus(status) {
  return ['CLOSED', 'REJECTED', 'TAMPERED'].includes(status)
}

function CopyableValue({ label, value, onCopied, emphasize = false }) {
  const displayValue = value || '-'
  const canCopy = Boolean(value)

  const copy = async () => {
    if (!canCopy) return
    try {
      await navigator.clipboard?.writeText(String(value))
      onCopied?.(`${label} berhasil disalin.`)
    } catch {
      onCopied?.(`Tidak dapat menyalin ${label}.`)
    }
  }

  return (
    <div className={classNames('copyable-value', emphasize && 'emphasize')}>
      <span>{label}</span>
      <code>{displayValue}</code>
      <button type="button" onClick={copy} disabled={!canCopy}>Copy</button>
    </div>
  )
}

function CaseHeader({ report }) {
  const severity = getSeverity(report)
  return (
    <div className="case-workspace-header">
      <div>
        <div className="case-header-badges">
          <StatusBadge status={report.status} />
          <Badge tone={severityTone(severity)} icon={AlertTriangle}>{severity}</Badge>
          <ChainBadge chainStatus={report.chain_status} />
        </div>
        <h2>{report.title}</h2>
        <p>{report.description}</p>
      </div>
      <div className="case-header-integrity">
        <IntegrityBadge valid={report.integrity_valid} />
        <small>Report ID</small>
        <code>{report.report_id}</code>
      </div>
    </div>
  )
}

function CaseOverviewTab({ report }) {
  const severity = getSeverity(report)
  return (
    <div className="workspace-tab-grid">
      <article className="soc-panel workspace-panel-large">
        <div className="panel-heading inline-heading">
          <div>
            <h2>Case Overview</h2>
            <p>Ringkasan operasional untuk investigator.</p>
          </div>
          <Badge tone={severityTone(severity)} icon={ShieldAlert}>{severity} Priority</Badge>
        </div>
        <div className="soc-data-grid">
          <DataRow label="Report ID" value={report.report_id} mono />
          <DataRow label="Category" value={report.category} />
          <DataRow label="Location" value={report.incident_location || 'Not provided'} />
          <DataRow label="Incident Date" value={report.incident_date || 'Not provided'} />
          <DataRow label="Evidence" value={report.evidence_filename || 'No evidence file'} />
          <DataRow label="Created" value={formatDate(report.created_at)} />
          <DataRow label="Updated" value={formatDate(report.updated_at)} />
          <DataRow label="Terminal Case" value={isTerminalStatus(report.status) ? 'Yes' : 'No'} />
        </div>
      </article>

      <article className="soc-panel decision-panel">
        <h2>Investigation Guidance</h2>
        <div className="guidance-stack">
          <div>
            <strong>1. Verify integrity</strong>
            <span>Pastikan hash lokal sesuai dengan proof yang dicatat.</span>
          </div>
          <div>
            <strong>2. Review evidence metadata</strong>
            <span>Periksa kategori, lokasi, bukti, dan kronologi laporan.</span>
          </div>
          <div>
            <strong>3. Update status carefully</strong>
            <span>Setiap perubahan status masuk ke audit trail.</span>
          </div>
        </div>
      </article>
    </div>
  )
}

function BlockchainEvidenceTab({ report, proof, systemStatus, loading, onCopied, onVerify, verifying }) {
  const explorerDisabled = !proof?.explorer_url
  const openExplorer = () => {
    if (proof?.explorer_url) window.open(proof.explorer_url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="workspace-tab-grid sprint4-blockchain-grid">
      <article className="soc-panel workspace-panel-large blockchain-evidence-v2 explorer-panel">
        <div className="panel-heading inline-heading">
          <div>
            <h2>Blockchain Proof Explorer</h2>
            <p>Readable proof package for smart contract evidence, transaction context, and integrity verification.</p>
          </div>
          <div className="chain-stack">
            <ChainBadge chainStatus={report.chain_status} />
            <IntegrityBadge valid={report.integrity_valid} />
          </div>
        </div>

        {loading ? (
          <LoadingState title="Loading blockchain proof" description="Fetching transaction receipt, network metadata, and contract context." />
        ) : (
          <>
            <div className="blockchain-proof-grid">
              <DataRow label="Network" value={proof?.network_name || systemStatus?.network_name || 'Unknown'} />
              <DataRow label="Chain ID" value={proof?.chain_id ? String(proof.chain_id) : systemStatus?.chain_id ? String(systemStatus.chain_id) : '-'} mono />
              <DataRow label="Latest Block" value={formatNumber(systemStatus?.latest_block)} mono />
              <DataRow label="Gas Price" value={formatWei(systemStatus?.gas_price_wei)} mono />
              <DataRow label="Function" value={proof?.function_name || 'registerReport()'} mono />
              <DataRow label="Gas Used" value={formatNumber(proof?.gas_used)} mono />
              <DataRow label="Block Number" value={formatNumber(proof?.block_number)} mono />
              <DataRow label="Block Timestamp" value={formatDate(proof?.block_timestamp)} />
            </div>

            <div className="proof-grid sprint4-proof-grid">
              <CopyableValue label="Contract Address" value={proof?.contract_address || systemStatus?.contract_address} onCopied={onCopied} emphasize />
              <CopyableValue label="Transaction Hash" value={proof?.tx_hash} onCopied={onCopied} emphasize />
              <CopyableValue label="Report Hash" value={proof?.report_hash || report.report_hash} onCopied={onCopied} />
              <CopyableValue label="Evidence Hash" value={proof?.evidence_hash || report.evidence_hash} onCopied={onCopied} />
              <CopyableValue label="Combined Hash" value={proof?.combined_hash || report.combined_hash} onCopied={onCopied} emphasize />
            </div>

            <div className="explorer-callout">
              <div className="explorer-status">
                <Fingerprint size={21} />
                <div>
                  <strong>{proof?.verification_result || 'PENDING'}</strong>
                  <span>{proof?.message || systemStatus?.message || 'Blockchain proof context is not available yet.'}</span>
                </div>
              </div>
              <div className="explorer-actions">
                <button className="soc-primary" onClick={onVerify} disabled={verifying || report.status === 'TAMPERED'}>
                  {verifying ? <RefreshCw className="spin" size={17} /> : <Fingerprint size={17} />}
                  {verifying ? 'Verifying...' : 'Verify Integrity'}
                </button>
                <button className="soc-secondary" onClick={openExplorer} disabled={explorerDisabled}>
                  <Network size={17} />
                  {explorerDisabled ? 'Local Explorer Unavailable' : 'Open Explorer'}
                </button>
              </div>
            </div>
          </>
        )}
      </article>

      <article className="soc-panel chain-health-panel">
        <h2>Chain Health</h2>
        <div className="soc-data-grid one-column">
          <DataRow label="Provider" value={systemStatus?.provider_url || 'Unknown'} mono />
          <DataRow label="Connection" value={systemStatus?.connected ? 'Connected' : 'Disconnected'} />
          <DataRow label="Blockchain Enabled" value={systemStatus?.blockchain_enabled ? 'Yes' : 'No'} />
          <DataRow label="Explorer Base" value={systemStatus?.explorer_base_url || 'Local network has no public explorer'} mono />
          <DataRow label="Sensitive Content" value="Never stored on-chain" />
        </div>
        <div className="locked-state-box">
          <ShieldCheck size={20} />
          <div>
            <strong>Privacy-preserving proof</strong>
            <span>Blockchain stores hashes and transaction proofs, not report descriptions or evidence files.</span>
          </div>
        </div>
      </article>
    </div>
  )
}

function IntegrityTimelineTab({ events, loading, onRefresh, onVerify, verifying }) {
  const toneByStatus = {
    DONE: 'success',
    PENDING: 'warning',
    WARNING: 'warning',
    FAILED: 'danger',
  }

  return (
    <article className="soc-panel integrity-lifecycle-panel full-height-panel">
      <div className="panel-heading inline-heading">
        <div>
          <h2>Integrity Timeline</h2>
          <p>Technical lifecycle from encryption, hashing, blockchain registration, to integrity recheck.</p>
        </div>
        <div className="soc-actions inline-actions">
          <button className="soc-ghost compact" onClick={onRefresh}><RefreshCw size={15} /> Refresh</button>
          <button className="soc-primary compact" onClick={onVerify} disabled={verifying}>
            {verifying ? <RefreshCw className="spin" size={15} /> : <Fingerprint size={15} />}
            {verifying ? 'Rechecking...' : 'Recheck'}
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState title="Loading integrity lifecycle" description="Fetching encryption, hashing, smart contract, and verification events." />
      ) : null}

      {!loading && !events?.length ? (
        <EmptyState icon={Fingerprint} title="No integrity event" description="Integrity events will appear after report submission and verification." />
      ) : null}

      {!loading && events?.length ? (
        <div className="integrity-timeline">
          {events.map((event) => (
            <article className={classNames('integrity-event', `integrity-${String(event.event_status || 'DONE').toLowerCase()}`)} key={event.id}>
              <div className="integrity-marker"><Fingerprint size={15} /></div>
              <div className="integrity-event-body">
                <div className="audit-head">
                  <strong>{event.title}</strong>
                  <span>{formatDate(event.created_at)}</span>
                </div>
                <p>{event.description}</p>
                <div className="audit-meta integrity-meta">
                  <Badge tone={toneByStatus[event.event_status] || 'neutral'}>{event.event_status || 'DONE'}</Badge>
                  <Badge>{event.actor_role || 'SYSTEM'}</Badge>
                  {event.block_number ? <code>Block #{formatNumber(event.block_number)}</code> : null}
                  {event.tx_hash ? <code>{shortHash(event.tx_hash, 10)}</code> : null}
                </div>
                {(event.report_hash || event.evidence_hash || event.combined_hash) ? (
                  <div className="integrity-hash-strip">
                    {event.report_hash ? <code>Report {shortHash(event.report_hash, 8)}</code> : null}
                    {event.evidence_hash ? <code>Evidence {shortHash(event.evidence_hash, 8)}</code> : null}
                    {event.combined_hash ? <code>Combined {shortHash(event.combined_hash, 8)}</code> : null}
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </article>
  )
}

function buildSyntheticTimeline(report, audits = []) {
  const base = [
    {
      key: 'submitted',
      title: 'Report submitted',
      description: 'Anonymous report accepted by backend service.',
      timestamp: report?.created_at,
      done: true,
      icon: ClipboardCheck,
    },
    {
      key: 'registered',
      title: 'Registered on-chain',
      description: report?.chain_status === 'ON_CHAIN' ? 'Integrity hash registered to blockchain.' : 'Blockchain registration fallback mode.',
      timestamp: report?.created_at,
      done: report?.chain_status === 'ON_CHAIN',
      icon: Layers3,
    },
    {
      key: 'verified',
      title: 'Integrity verified',
      description: report?.integrity_valid ? 'Local encrypted payload hash is valid.' : 'Integrity verification has not passed.',
      timestamp: report?.updated_at,
      done: report?.integrity_valid === true || ['VERIFIED', 'UNDER_REVIEW', 'INVESTIGATING', 'CLOSED'].includes(report?.status),
      icon: Fingerprint,
    },
  ]

  const auditEvents = audits.map((audit) => ({
    key: `audit-${audit.id}`,
    title: audit.action,
    description: audit.details || 'Operational event recorded.',
    timestamp: audit.created_at,
    actor: audit.actor_role,
    tx_hash: audit.tx_hash,
    done: true,
    icon: Activity,
  }))

  return [...base, ...auditEvents].sort((a, b) => {
    const at = new Date(a.timestamp || 0).getTime()
    const bt = new Date(b.timestamp || 0).getTime()
    return bt - at
  })
}

function AuditTimelineV2({ report, audits }) {
  const events = buildSyntheticTimeline(report, audits)

  if (!events.length) {
    return <EmptyState icon={Activity} title="No audit event yet" description="Audit trail will appear after report access, verification, or status update." />
  }

  return (
    <div className="audit-timeline-v2">
      {events.map((event) => {
        const Icon = event.icon || Activity
        return (
          <article className={classNames('timeline-v2-item', event.done && 'done')} key={event.key}>
            <div className="timeline-v2-marker"><Icon size={15} /></div>
            <div className="timeline-v2-body">
              <div className="audit-head">
                <strong>{event.title}</strong>
                <span>{formatDate(event.timestamp)}</span>
              </div>
              <p>{event.description}</p>
              <div className="audit-meta">
                {event.actor ? <Badge>{event.actor}</Badge> : null}
                {event.tx_hash ? <code>{shortHash(event.tx_hash, 10)}</code> : null}
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

function AuditTrailTab({ report, audits, onRefresh }) {
  return (
    <article className="soc-panel audit-panel full-height-panel">
      <div className="panel-heading inline-heading">
        <div>
          <h2>Audit Timeline</h2>
          <p>Traceable operational events for this report.</p>
        </div>
        <button className="soc-ghost compact" onClick={onRefresh}><RefreshCw size={15} /> Refresh</button>
      </div>
      <AuditTimelineV2 report={report} audits={audits} />
    </article>
  )
}

function StatusActionPanel({ report, pendingStatus, setPendingStatus, onConfirm, updatingStatus }) {
  const allowedTransitions = getAllowedTransitions(report.status)

  return (
    <div className="workspace-tab-grid">
      <article className="soc-panel workspace-panel-large">
        <div className="panel-heading inline-heading">
          <div>
            <h2>Status Transition</h2>
            <p>Perubahan status harus mengikuti workflow investigasi.</p>
          </div>
          <StatusBadge status={report.status} />
        </div>

        {allowedTransitions.length ? (
          <div className="status-action-grid v2">
            {allowedTransitions.map((status) => (
              <button key={status} className={pendingStatus === status ? 'active' : ''} onClick={() => setPendingStatus(status)} disabled={updatingStatus}>
                {status}
              </button>
            ))}
          </div>
        ) : (
          <div className="locked-state-box">
            <LockKeyhole size={20} />
            <div>
              <strong>Terminal case</strong>
              <span>Status {report.status} tidak memiliki transisi lanjutan pada UI investigator.</span>
            </div>
          </div>
        )}

        {pendingStatus && (
          <div className="confirmation-panel">
            <AlertTriangle size={20} />
            <div>
              <strong>Confirm status update</strong>
              <p>Ubah status laporan dari <code>{report.status}</code> menjadi <code>{pendingStatus}</code>? Aksi ini akan dicatat dalam audit trail.</p>
              <div className="confirmation-actions">
                <button className="soc-ghost" onClick={() => setPendingStatus(null)} disabled={updatingStatus}>Cancel</button>
                <button className="soc-primary" onClick={() => onConfirm(pendingStatus)} disabled={updatingStatus}>
                  {updatingStatus ? <RefreshCw className="spin" size={16} /> : <CheckCircle2 size={16} />}
                  Confirm Update
                </button>
              </div>
            </div>
          </div>
        )}
      </article>

      <article className="soc-panel decision-panel">
        <h2>Allowed Workflow</h2>
        <InvestigatorTimeline currentStatus={report.status} />
      </article>
    </div>
  )
}

function InvestigatorTimeline({ currentStatus }) {
  const isExceptional = currentStatus === 'TAMPERED' || currentStatus === 'REJECTED'
  const activeIndex = INVESTIGATOR_WORKFLOW.indexOf(currentStatus)

  return (
    <div className="soc-timeline compact-timeline">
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

function InvestigatorNotesTab({ report }) {
  const [note, setNote] = useState('')
  return (
    <div className="workspace-tab-grid">
      <article className="soc-panel workspace-panel-large">
        <div className="panel-heading inline-heading">
          <div>
            <h2>Investigator Notes</h2>
            <p>Draft-only notes for demo. Backend persistence is planned for Sprint 3B.</p>
          </div>
          <Badge tone="warning" icon={ClipboardCheck}>Local Draft</Badge>
        </div>
        <textarea
          className="notes-textarea"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={`Catatan investigasi internal untuk ${report.report_id}. Hindari menulis data pribadi yang tidak perlu.`}
          rows={8}
        />
        <div className="locked-state-box">
          <ShieldCheck size={20} />
          <div>
            <strong>Security note</strong>
            <span>Notes ini belum dikirim ke backend. Fitur persistence akan membutuhkan audit log dan role-based authorization.</span>
          </div>
        </div>
      </article>

      <article className="soc-panel decision-panel">
        <h2>Future Notes Model</h2>
        <div className="guidance-stack">
          <div><strong>Case note</strong><span>Catatan investigator yang tercatat di audit trail.</span></div>
          <div><strong>Evidence note</strong><span>Catatan terhadap bukti digital tertentu.</span></div>
          <div><strong>Decision note</strong><span>Alasan penutupan, penolakan, atau eskalasi kasus.</span></div>
        </div>
      </article>
    </div>
  )
}

function CaseWorkspace({
  report,
  audits,
  blockchainProof,
  blockchainStatus,
  integrityEvents,
  loadingBlockchain,
  loadingIntegrity,
  activeTab,
  setActiveTab,
  pendingStatus,
  setPendingStatus,
  onCopied,
  onVerify,
  verifying,
  onConfirmStatus,
  updatingStatus,
  onRefreshAudit,
  onRefreshIntegrity,
}) {
  const tabs = [
    ['overview', 'Overview', Eye],
    ['blockchain', 'Explorer', Layers3],
    ['integrity', 'Integrity', Fingerprint],
    ['audit', 'Audit Trail', Activity],
    ['actions', 'Actions', ClipboardCheck],
    ['notes', 'Notes', FileCheck],
  ]

  return (
    <div className="case-workspace-v2">
      <CaseHeader report={report} />
      <nav className="workspace-tabs">
        {tabs.map(([key, label, Icon]) => (
          <button key={key} className={activeTab === key ? 'active' : ''} onClick={() => setActiveTab(key)}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </nav>

      {activeTab === 'overview' && <CaseOverviewTab report={report} />}
      {activeTab === 'blockchain' && (
        <BlockchainEvidenceTab
          report={report}
          proof={blockchainProof}
          systemStatus={blockchainStatus}
          loading={loadingBlockchain}
          onCopied={onCopied}
          onVerify={onVerify}
          verifying={verifying}
        />
      )}
      {activeTab === 'integrity' && (
        <IntegrityTimelineTab
          events={integrityEvents}
          loading={loadingIntegrity}
          onRefresh={onRefreshIntegrity}
          onVerify={onVerify}
          verifying={verifying}
        />
      )}
      {activeTab === 'audit' && <AuditTrailTab report={report} audits={audits} onRefresh={onRefreshAudit} />}
      {activeTab === 'actions' && (
        <StatusActionPanel
          report={report}
          pendingStatus={pendingStatus}
          setPendingStatus={setPendingStatus}
          onConfirm={onConfirmStatus}
          updatingStatus={updatingStatus}
        />
      )}
      {activeTab === 'notes' && <InvestigatorNotesTab report={report} />}
    </div>
  )
}

function InvestigatorCommandCenter({ navigate }) {
  const [token, setToken] = useState(sessionStorage.getItem(INVESTIGATOR_TOKEN_KEY) || '')
  const [reports, setReports] = useState([])
  const [stats, setStats] = useState(null)
  const [selected, setSelected] = useState(null)
  const [audits, setAudits] = useState([])
  const [blockchainStatus, setBlockchainStatus] = useState(null)
  const [blockchainProof, setBlockchainProof] = useState(null)
  const [integrityEvents, setIntegrityEvents] = useState([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [severityFilter, setSeverityFilter] = useState('ALL')
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState('overview')
  const [pendingStatus, setPendingStatus] = useState(null)
  const [loadingReports, setLoadingReports] = useState(false)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [loadingBlockchain, setLoadingBlockchain] = useState(false)
  const [loadingIntegrity, setLoadingIntegrity] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  const filteredReports = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return reports.filter((report) => {
      const severity = getSeverity(report)
      const matchesStatus = statusFilter === 'ALL' || report.status === statusFilter
      const matchesSeverity = severityFilter === 'ALL' || severity === severityFilter
      const searchable = [report.report_id, report.title_preview, report.category, report.status, report.chain_status, severity]
      const matchesQuery = !normalizedQuery || searchable.some((value) => String(value || '').toLowerCase().includes(normalizedQuery))
      return matchesStatus && matchesSeverity && matchesQuery
    })
  }, [reports, query, statusFilter, severityFilter])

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
      const [reportData, statsData, chainData] = await Promise.all([
        listInvestigatorReports(trimmed),
        getInvestigatorStats(trimmed),
        getBlockchainStatus(trimmed),
      ])
      setReports(reportData)
      setStats(statsData)
      setBlockchainStatus(chainData)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingReports(false)
    }
  }

  const refreshSelected = async (reportId = selected?.report_id) => {
    if (!reportId) return
    setLoadingDetail(true)
    setLoadingBlockchain(true)
    setLoadingIntegrity(true)
    setError(null)
    try {
      const [detailData, auditData, proofData, timelineData] = await Promise.all([
        getInvestigatorReport(token, reportId),
        getReportAuditLogs(token, reportId),
        getReportBlockchainProof(token, reportId),
        getReportIntegrityTimeline(token, reportId),
      ])
      setSelected(detailData)
      setAudits(auditData)
      setBlockchainProof(proofData)
      setIntegrityEvents(timelineData)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingDetail(false)
      setLoadingBlockchain(false)
      setLoadingIntegrity(false)
    }
  }

  const refreshAll = async () => {
    await loadReports()
    await refreshSelected()
  }

  const openReport = async (reportId) => {
    setMessage(null)
    setPendingStatus(null)
    setActiveWorkspaceTab('overview')
    await refreshSelected(reportId)
  }

  const changeStatus = async (status) => {
    if (!selected || updatingStatus) return
    if (selected.status === status) {
      setMessage(`Status laporan sudah ${status}.`)
      return
    }

    setUpdatingStatus(true)
    setError(null)
    setMessage(null)
    try {
      const response = await updateReportStatus(token, selected.report_id, status)
      setMessage(`Status berhasil diperbarui menjadi ${response.status}.`)
      setPendingStatus(null)
      await refreshAll()
      setActiveWorkspaceTab('integrity')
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
      setMessage(response.message || (response.integrity_valid ? 'Integrity verification passed.' : 'Integrity verification failed.'))
      await refreshAll()
      setActiveWorkspaceTab('integrity')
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
    setBlockchainProof(null)
    setIntegrityEvents([])
    setBlockchainStatus(null)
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
      <main className="soc-dashboard sprint3-dashboard">
        <section className="soc-hero-row">
          <div>
            <Badge tone="warning" icon={UserCog}>Authorized Investigator</Badge>
            <h1>Investigation Workspace</h1>
            <p>Enterprise case review workspace for integrity verification, blockchain proof review, audit trail monitoring, and controlled status transition.</p>
          </div>
          <div className="soc-actions">
            {blockchainStatus ? <Badge tone={blockchainStatus.connected ? 'success' : 'warning'} icon={Layers3}>Block {formatNumber(blockchainStatus.latest_block)}</Badge> : null}
            <button className="soc-secondary" onClick={refreshAll} disabled={loadingReports}>
              {loadingReports ? <RefreshCw className="spin" size={17} /> : <RefreshCw size={17} />} Refresh
            </button>
            <button className="soc-ghost" onClick={logout}><LogOut size={17} /> Logout</button>
          </div>
        </section>

        {error && <div className="soc-alert error"><AlertTriangle size={18} /> {error}</div>}
        {message && <div className="soc-alert success"><CheckCircle2 size={18} /> {message}</div>}

        <section className="soc-metrics-grid sprint3-metrics">
          <MetricCard label="Total Reports" value={stats?.total_reports} description="All submitted reports" icon={Database} />
          <MetricCard label="On-chain" value={stats?.on_chain_reports} description="Registered integrity proof" icon={Layers3} tone="success" />
          <MetricCard label="Open Cases" value={stats?.open_reports} description="Active investigation queue" icon={Activity} tone="warning" />
          <MetricCard label="Closed" value={stats?.closed_reports} description="Completed or resolved cases" icon={CheckCircle2} tone="success" />
          <MetricCard label="Tampered" value={stats?.tampered_reports} description="Integrity escalation" icon={ShieldAlert} tone="danger" />
        </section>

        <section className="soc-workspace-grid sprint3-workspace-grid">
          <aside className="case-queue-panel sprint3-case-queue">
            <div className="panel-heading compact-heading">
              <div>
                <h2>Case Queue</h2>
                <p>{filteredReports.length} visible reports</p>
              </div>
            </div>
            <div className="case-filters">
              <label>
                <Search size={16} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search report ID, category, severity..." />
              </label>
              <label>
                <ListFilter size={16} />
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option value="ALL">All Statuses</option>
                  {WORKFLOW_STATUSES.map((status) => <option value={status} key={status}>{status}</option>)}
                </select>
              </label>
              <label>
                <AlertTriangle size={16} />
                <select value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)}>
                  <option value="ALL">All Severity</option>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </label>
            </div>
            <div className="case-list sprint3-case-list">
              {loadingReports ? <LoadingState title="Loading case queue" description="Fetching investigator reports." /> : null}
              {!loadingReports && !filteredReports.length ? <EmptyState icon={FileSearch} title="No reports found" description="Submit a report or change the current filter." /> : null}
              {filteredReports.map((report) => {
                const severity = getSeverity(report)
                return (
                  <button className={classNames('case-row sprint3-case-row', selected?.report_id === report.report_id && 'active')} key={report.report_id} onClick={() => openReport(report.report_id)}>
                    <div className="case-row-top">
                      <strong>{report.title_preview}</strong>
                      <Badge tone={severityTone(severity)}>{severity}</Badge>
                    </div>
                    <code>{report.report_id}</code>
                    <div className="case-row-status-line">
                      <StatusBadge status={report.status} />
                      <ChainBadge chainStatus={report.chain_status} />
                    </div>
                    <div className="case-row-meta">
                      <span>{report.category}</span>
                      <span>{formatDate(report.created_at)}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </aside>

          <section className="case-detail-workspace sprint3-detail-workspace">
            {!selected && !loadingDetail ? (
              <EmptyState icon={Eye} title="Select a case" description="Case workspace, blockchain evidence, audit timeline, notes, and actions will appear here." />
            ) : null}
            {loadingDetail ? <LoadingState title="Loading secure case detail" description="Fetching encrypted report metadata, integrity proof, and audit logs." /> : null}
            {selected && !loadingDetail ? (
              <CaseWorkspace
                report={selected}
                audits={audits}
                blockchainProof={blockchainProof}
                blockchainStatus={blockchainStatus}
                integrityEvents={integrityEvents}
                loadingBlockchain={loadingBlockchain}
                loadingIntegrity={loadingIntegrity}
                activeTab={activeWorkspaceTab}
                setActiveTab={setActiveWorkspaceTab}
                pendingStatus={pendingStatus}
                setPendingStatus={setPendingStatus}
                onCopied={setMessage}
                onVerify={verifyIntegrity}
                verifying={verifying}
                onConfirmStatus={changeStatus}
                updatingStatus={updatingStatus}
                onRefreshAudit={() => refreshSelected()}
                onRefreshIntegrity={() => refreshSelected()}
              />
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
