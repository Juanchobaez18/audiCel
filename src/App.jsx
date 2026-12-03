import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Bell,
  BookOpenText,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Download,
  Ellipsis,
  Eye,
  FileText,
  FolderClosed,
  LayoutDashboard,
  LockKeyhole,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Upload,
  UserRound,
  X,
} from 'lucide-react'
import {
  accountCategories,
  buildFinancialReports,
  cashFlowGroups,
  equityMovementTypes,
  monthOptions,
} from '../shared/financialReports.js'
import './App.css'

const RevenueChart = lazy(() => import('./RevenueChart.jsx'))
const contactWhatsApp = '573124764986'
const maxDocumentSizeBytes = 25 * 1024 * 1024
const documentCategories = ['Contabilidad', 'Estados financieros', 'Tributario', 'Soportes', 'Societario', 'Otros']
const acceptedDocumentTypes = '.pdf,.xls,.xlsx,.csv,.doc,.docx,.txt,.png,.jpg,.jpeg'

const demoCompanies = [
  {
    id: 'inversiones-andinas',
    name: 'Inversiones Andinas S.A.S.',
    nit: '900.452.118-3',
    initials: 'IA',
    color: 'blue',
    progress: 72,
    reconciliation: 'Pendiente',
    revenue: 4280,
    expenses: 3160,
    assets: 8650000000,
    income: 12800000000,
    equity: 4920000000,
    balances: [1840000000, 2130000000, 1280000000, 942000000, 4280000000],
  },
  {
    id: 'transportes-boyaca',
    name: 'Transportes Boyacá Ltda.',
    nit: '891.800.412-1',
    initials: 'TB',
    color: 'green',
    progress: 54,
    reconciliation: 'En revisión',
    revenue: 3620,
    expenses: 2940,
    assets: 6420000000,
    income: 9750000000,
    equity: 3160000000,
    balances: [962000000, 1480000000, 830000000, 1070000000, 3620000000],
  },
  {
    id: 'clinica-del-valle',
    name: 'Clínica del Valle S.A.',
    nit: '800.123.987-5',
    initials: 'CV',
    color: 'violet',
    progress: 89,
    reconciliation: 'Conciliado',
    revenue: 5180,
    expenses: 4010,
    assets: 11900000000,
    income: 16300000000,
    equity: 6340000000,
    balances: [2310000000, 2940000000, 1820000000, 1310000000, 5180000000],
  },
]

const navigation = [
  { id: 'dashboard', label: 'Dashboard general', icon: 'grid', group: 'GENERAL' },
  { id: 'planeacion', label: 'Planeación y materialidad', icon: 'target', tag: 'NIA', group: 'AUDITORÍA' },
  { id: 'balances', label: 'Balances y cédulas sumarias', icon: 'ledger', group: 'AUDITORÍA' },
  { id: 'hallazgos', label: 'Hallazgos y control interno', icon: 'shield', group: 'AUDITORÍA' },
  { id: 'dictamen', label: 'Generador de dictámenes', icon: 'file', tag: 'NIA 700', group: 'ENTREGABLES' },
  { id: 'informes', label: 'Informes financieros', icon: 'book', group: 'ENTREGABLES' },
  { id: 'portal', label: 'Documentos del expediente', icon: 'folder', group: 'ENTREGABLES' },
]

const baseRisks = [
  { cycle: 'Efectivo y equivalentes', account: '11 · Disponible', risk: 'Alto', impact: 'Riesgo de fraude', status: 'En evaluación' },
  { cycle: 'Cartera y deudores', account: '13 · Deudores', risk: 'Medio', impact: 'Deterioro de cartera', status: 'En evaluación' },
  { cycle: 'Inventarios', account: '14 · Inventarios', risk: 'Medio', impact: 'Sobrevaloración', status: 'En evaluación' },
  { cycle: 'Nómina y beneficios', account: '25 · Obligaciones laborales', risk: 'Bajo', impact: 'Cálculo de provisiones', status: 'En evaluación' },
  { cycle: 'Impuestos', account: '24 · Impuestos por pagar', risk: 'Alto', impact: 'Cumplimiento fiscal', status: 'En evaluación' },
]

const demoFindings = {
  'inversiones-andinas': [
    { title: 'Conciliaciones bancarias pendientes', account: 'Efectivo y equivalentes', risk: 'Alto', recommendation: 'Realizar conciliaciones mensuales y documentar su revisión.' },
    { title: 'Diferencias en anticipos a proveedores', account: 'Deudores', risk: 'Medio', recommendation: 'Depurar saldos antiguos y solicitar confirmación a terceros.' },
    { title: 'Soportes de gastos incompletos', account: 'Gastos operacionales', risk: 'Bajo', recommendation: 'Fortalecer el archivo de soportes antes de cada cierre.' },
  ],
  'transportes-boyaca': [
    { title: 'Soportes de gastos incompletos', account: 'Gastos operacionales', risk: 'Bajo', recommendation: 'Fortalecer el archivo de soportes antes de cada cierre.' },
    { title: 'Diferencias en anticipos de viaje', account: 'Deudores', risk: 'Alto', recommendation: 'Conciliar anticipos pendientes y actualizar los soportes del personal.' },
  ],
  'clinica-del-valle': [
    { title: 'Validación de provisiones laborales', account: 'Obligaciones laborales', risk: 'Medio', recommendation: 'Documentar el recálculo de provisiones al cierre del periodo.' },
  ],
}
const defaultFindingForm = {
  title: '',
  account: 'Efectivo y equivalentes',
  risk: 'Medio',
  recommendation: '',
}
const defaultWorkspace = {
  version: 1,
  period: '2026',
  materialityBase: 'assets',
  materialityRate: 1,
  riskStatuses: {},
  marks: {},
  notes: '',
  findings: [],
  findingForm: defaultFindingForm,
  uploadedFiles: [],
  manualBalances: [{
    id: 'manual-balance-1',
    code: '',
    name: '',
    previous: null,
    current: null,
  }],
}
const createDemoWorkspace = (companyId) => ({
  ...defaultWorkspace,
  findings: demoFindings[companyId] || [],
})

const accounts = [
  { code: '11', name: 'Efectivo y equivalentes' },
  { code: '13', name: 'Deudores comerciales' },
  { code: '14', name: 'Inventarios' },
  { code: '22', name: 'Proveedores nacionales' },
  { code: '41', name: 'Ingresos operacionales' },
]

const formatMoney = (value) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value)

const formatFileSize = (bytes) => bytes >= 1024 * 1024
  ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  : `${Math.max(1, Math.round(bytes / 1024))} KB`

const fiscalYears = Array.from({ length: 11 }, (_, index) => String(new Date().getFullYear() - 5 + index))
const defaultMonth = String(new Date().getMonth() + 1).padStart(2, '0')

const createFinancialAccount = () => ({
  id: `financial-account-${crypto.randomUUID()}`,
  code: '',
  name: '',
  category: 'unclassified',
  cashFlowGroup: 'exclude',
  equityMovement: 'retained',
  nonCash: false,
  monthlyValues: {},
})

const migrateManualBalances = (workspace) => {
  const rows = workspace.manualBalances || []
  if (rows.length === 0) return [createFinancialAccount()]
  const year = Number(workspace.period || '2026')
  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    name: row.name,
    category: 'unclassified',
    cashFlowGroup: 'exclude',
    equityMovement: 'retained',
    nonCash: false,
    monthlyValues: {
      [`${year - 1}-12`]: row.previous,
      [`${year}-12`]: row.current,
    },
  }))
}

const icons = {
  grid: LayoutDashboard,
  target: Target,
  ledger: BookOpenText,
  shield: ShieldCheck,
  file: FileText,
  folder: FolderClosed,
  chevron: ChevronRight,
  down: ChevronDown,
  bell: Bell,
  search: Search,
  calendar: CalendarDays,
  arrow: ArrowUpRight,
  clock: Clock3,
  check: Check,
  plus: Plus,
  download: Download,
  upload: Upload,
  dots: Ellipsis,
  spark: Sparkles,
  eye: Eye,
  filter: SlidersHorizontal,
  lock: LockKeyhole,
  person: UserRound,
  building: Building2,
  book: BookOpenText,
  message: MessageCircle,
  close: X,
}

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const IconComponent = icons[name] || FileText
  return <IconComponent aria-hidden="true" size={size} strokeWidth={strokeWidth} />
}

async function readApiResponse(response) {
  if (response.status === 204) return null

  const contentType = (response.headers.get('content-type') || '').toLowerCase()
  if (!contentType.includes('application/json') && !contentType.includes('+json')) {
    const message = response.ok
      ? 'El servidor devolvió una respuesta no válida.'
      : `La API respondió con un error (${response.status}). Verifica que el servicio esté en ejecución.`
    throw new Error(message)
  }

  try {
    return await response.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('La API devolvió una respuesta incompleta. Inténtalo de nuevo.')
    }
    throw error
  }
}

async function requestApi(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  const payload = await readApiResponse(response)
  if (!response.ok) {
    throw new Error(payload?.error || 'No se pudo completar la solicitud.')
  }
  return payload
}

function getRequestErrorMessage(error) {
  if (error instanceof TypeError) {
    return 'No se pudo conectar con el servidor. Verifica que la API esté en ejecución e inténtalo de nuevo.'
  }
  return error.message || 'No se pudo completar la solicitud.'
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const [contactService, setContactService] = useState('')
  const accessButtonRef = useRef(null)
  const closeButtonRef = useRef(null)

  useEffect(() => {
    if (!loginOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setLoginOpen(false)
    }
    const accessButton = accessButtonRef.current

    window.addEventListener('keydown', handleKeyDown)
    closeButtonRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      accessButton?.focus()
    }
  }, [loginOpen])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const isRegistration = mode === 'register'
      const session = await requestApi(isRegistration ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(isRegistration ? { name, email, password } : { email, password }),
      })
      onAuthenticated(session.user)
    } catch (requestError) {
      setError(getRequestErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  const handleContactSubmit = (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const service = formData.get('service')
    const message = [
      'Hola, quiero recibir información sobre los servicios de AuditPro RF.',
      `Nombre: ${formData.get('name')}`,
      `Correo: ${formData.get('email') || 'No indicado'}`,
      `Servicio de interés: ${service}`,
      `Mensaje: ${formData.get('message')}`,
    ].join('\n')
    window.open(
      `https://wa.me/${contactWhatsApp}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <main className="marketing-page" id="inicio">
      <header className="marketing-header">
        <a className="brand marketing-brand" href="#inicio" aria-label="AuditPro RF, inicio">
          <span className="brand-symbol">a</span>
          <span className="brand-copy"><strong>auditpro<span>rf</span></strong><small>FISCAL & AUDITORÍA</small></span>
        </a>
        <nav className="marketing-nav" aria-label="Navegación principal">
          <a href="#servicios">Servicios</a>
          <a href="#diferencial">Nuestra propuesta</a>
          <a href="#contacto">Contacto</a>
        </nav>
        <button ref={accessButtonRef} type="button" className="button button-outline marketing-login-button" onClick={() => setLoginOpen(true)}>
          Acceso clientes <Icon name="lock" size={14} />
        </button>
      </header>

      <section className="marketing-hero" aria-labelledby="marketing-title">
        <div className="marketing-hero-copy">
          <span className="marketing-kicker"><i /> ASESORÍA CONTABLE Y FISCAL EN COLOMBIA</span>
          <h1 id="marketing-title">Claridad para tus finanzas.<br /><span>Confianza para avanzar.</span></h1>
          <p>Acompañamos a personas y empresas con servicios contables, tributarios y de auditoría, y herramientas que ayudan a ver cada decisión con más claridad.</p>
          <div className="marketing-hero-actions">
            <a className="button button-primary" href="#contacto">Conversemos sobre tu caso <Icon name="arrow" size={15} /></a>
            <a className="marketing-text-link" href="#servicios">Explorar servicios <Icon name="chevron" size={14} /></a>
          </div>
          <div className="marketing-hero-notes"><span><Icon name="check" size={15} />Personas naturales</span><i /><span><Icon name="check" size={15} />Empresas</span></div>
        </div>
        <div className="marketing-hero-art" aria-hidden="true">
          <div className="marketing-orbit marketing-orbit-one" />
          <div className="marketing-orbit marketing-orbit-two" />
          <div className="marketing-preview">
            <div className="preview-topbar">
              <span className="preview-brand-mark">a</span>
              <span className="preview-brand-copy"><strong>AuditPro RF</strong><small>ESPACIO DE AUDITORÍA</small></span>
              <span className="preview-live"><i />ACTIVO</span>
            </div>
            <div className="preview-intro"><small>VISTA GENERAL</small><strong>Todo en orden, empresa por empresa.</strong></div>
            <div className="preview-module-grid">
              <div><span><Icon name="target" size={16} /></span><small>PLANEACIÓN</small><strong>Materialidad y riesgos</strong></div>
              <div><span><Icon name="file" size={16} /></span><small>ENTREGABLES</small><strong>Hallazgos y dictámenes</strong></div>
            </div>
            <div className="preview-checklist"><span><Icon name="shield" size={16} />Seguimiento de control interno</span><Icon name="check" size={16} /></div>
            <div className="preview-checklist"><span><Icon name="folder" size={16} />Documentación centralizada</span><Icon name="check" size={16} /></div>
          </div>
          <div className="marketing-float-card"><span><Icon name="building" size={16} /></span><div><small>GESTIÓN ORGANIZADA</small><strong>Un espacio para cada empresa</strong></div></div>
        </div>
      </section>

      <section className="marketing-services" id="servicios" aria-labelledby="services-title">
        <div className="marketing-section-heading">
          <span className="marketing-section-kicker">SERVICIOS PARA CADA ETAPA</span>
          <h2 id="services-title">El respaldo que necesitas,<br /><span>para avanzar con confianza.</span></h2>
          <p>Atención cercana para tus obligaciones personales y soluciones de auditoría para la gestión de tu empresa.</p>
        </div>
        <div className="offer-grid">
          <article className="offer-card offer-card-personal">
            <div className="offer-card-icon"><Icon name="person" size={21} /></div>
            <span className="offer-eyebrow">PERSONAS NATURALES</span>
            <h3>Tu tranquilidad tributaria empieza aquí.</h3>
            <p>Te ayudamos a entender tus responsabilidades y cumplir con tus obligaciones fiscales.</p>
            <ul>
              <li><Icon name="check" size={15} />Declaración de renta</li>
              <li><Icon name="check" size={15} />Planeación y orientación tributaria</li>
              <li><Icon name="check" size={15} />Acompañamiento ante la DIAN</li>
            </ul>
            <a href="#contacto" onClick={() => setContactService('Declaración de renta - persona natural')}>Solicitar asesoría <Icon name="arrow" size={15} /></a>
          </article>
          <article className="offer-card offer-card-business">
            <div className="offer-card-icon"><Icon name="building" size={21} /></div>
            <span className="offer-eyebrow">EMPRESAS</span>
            <h3>Control para crecer con confianza.</h3>
            <p>Fortalece tus procesos con acompañamiento profesional y una visión clara de la auditoría.</p>
            <ul>
              <li><Icon name="check" size={15} />Revisoría fiscal y auditoría financiera</li>
              <li><Icon name="check" size={15} />Control interno y gestión de riesgos</li>
              <li><Icon name="check" size={15} />Cumplimiento contable y tributario</li>
            </ul>
            <a href="#contacto" onClick={() => setContactService('Revisoría fiscal y auditoría - empresa')}>Hablemos de tu empresa <Icon name="arrow" size={15} /></a>
          </article>
        </div>
      </section>

      <section className="marketing-difference" id="diferencial" aria-labelledby="difference-title">
        <div className="difference-heading">
          <span className="marketing-section-kicker">UNA MIRADA MÁS COMPLETA</span>
          <h2 id="difference-title">Más que cumplir.<br /><span>Una forma clara de avanzar.</span></h2>
          <p>Unimos acompañamiento profesional con herramientas pensadas para organizar el trabajo y facilitar mejores decisiones.</p>
        </div>
        <div className="difference-points">
          <article><span><Icon name="target" size={19} /></span><h3>Visibilidad para decidir</h3><p>Planeación, materialidad y riesgos visibles desde un mismo espacio de trabajo.</p></article>
          <article><span><Icon name="book" size={19} /></span><h3>Auditoría organizada</h3><p>Balances, hallazgos, papeles de trabajo y entregables con seguimiento por empresa.</p></article>
          <article><span><Icon name="person" size={19} /></span><h3>Atención para cada cliente</h3><p>Orientación tributaria para personas y soluciones de control para empresas.</p></article>
        </div>
      </section>

      <section className="marketing-contact" id="contacto" aria-labelledby="contact-title">
        <div className="contact-intro">
          <span className="marketing-section-kicker">HABLEMOS</span>
          <h2 id="contact-title">Cuéntanos qué necesitas.<br /><span>Estamos para orientarte.</span></h2>
          <p>Déjanos tus datos y abre una conversación por WhatsApp para conocer el servicio que mejor se ajusta a tu situación.</p>
          <div className="contact-whatsapp">
            <span><Icon name="message" size={19} /></span>
            <div><small>ESCRÍBENOS DIRECTAMENTE</small><strong>+57 312 476 4986</strong></div>
            <a href={`https://wa.me/${contactWhatsApp}`} target="_blank" rel="noopener noreferrer" aria-label="Abrir conversación por WhatsApp">Abrir <Icon name="arrow" size={14} /></a>
          </div>
        </div>
        <form className="contact-form" onSubmit={handleContactSubmit}>
          <h3>Solicita información</h3>
          <p>Completa estos datos y prepara tu mensaje.</p>
          <label htmlFor="contact-name">Nombre<input id="contact-name" name="name" autoComplete="name" placeholder="Tu nombre" required /></label>
          <label htmlFor="contact-email">Correo electrónico (opcional)<input id="contact-email" name="email" type="email" autoComplete="email" placeholder="nombre@correo.com" /></label>
          <label htmlFor="contact-service">¿Qué servicio te interesa?
            <select id="contact-service" name="service" value={contactService} onChange={(event) => setContactService(event.target.value)} required>
              <option value="">Selecciona un servicio</option>
              <option>Declaración de renta - persona natural</option>
              <option>Orientación tributaria - persona natural</option>
              <option>Acompañamiento ante la DIAN</option>
              <option>Revisoría fiscal y auditoría - empresa</option>
              <option>Control interno y gestión de riesgos</option>
              <option>Cumplimiento contable y tributario</option>
            </select>
          </label>
          <label htmlFor="contact-message">¿Cómo podemos ayudarte?<textarea id="contact-message" name="message" rows="3" placeholder="Cuéntanos brevemente qué necesitas..." required /></label>
          <button type="submit" className="button button-primary contact-submit">Continuar por WhatsApp <Icon name="message" size={16} /></button>
          <small className="contact-privacy-note">WhatsApp se abrirá con el mensaje preparado. Tú decides si enviarlo.</small>
        </form>
      </section>

      <footer className="marketing-footer">
        <a className="brand marketing-brand" href="#inicio" aria-label="Volver al inicio">
          <span className="brand-symbol">a</span>
          <span className="brand-copy"><strong>auditpro<span>rf</span></strong><small>FISCAL & AUDITORÍA</small></span>
        </a>
        <span>© 2026 AuditPro RF · Asesoría contable y fiscal en Colombia</span>
        <button type="button" onClick={() => setLoginOpen(true)}>Acceso clientes <Icon name="lock" size={13} /></button>
      </footer>

      {loginOpen && <div className="login-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setLoginOpen(false) }}>
        <section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-modal-title">
          <button ref={closeButtonRef} type="button" className="login-modal-close" aria-label="Cerrar inicio de sesión" onClick={() => setLoginOpen(false)}><Icon name="close" size={19} /></button>
          <div className="auth-portal-label"><span><Icon name="lock" size={15} /></span>PORTAL DE CLIENTES</div>
          <span className="auth-form-overline">{mode === 'login' ? 'BIENVENIDO DE NUEVO' : 'COMIENZA TU ESPACIO DE TRABAJO'}</span>
          <h2 id="login-modal-title">{mode === 'login' ? 'Inicia sesión' : 'Crea tu cuenta'}</h2>
          <p className="auth-description">{mode === 'login' ? 'Ingresa tus credenciales para acceder a AuditPro RF.' : 'Regístrate para acceder a tus espacios de auditoría privados.'}</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && <label htmlFor="auth-name">Nombre completo<input id="auth-name" autoComplete="name" minLength={2} maxLength={80} required value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Andrés Martínez" /></label>}
            <label htmlFor="auth-email">Correo electrónico<input id="auth-email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nombre@empresa.com" /></label>
            <label htmlFor="auth-password">Contraseña<input id="auth-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' ? 12 : 1} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'register' ? 'Mínimo 12 caracteres' : 'Ingresa tu contraseña'} /></label>
            {error && <div className="auth-error" role="alert"><Icon name="shield" size={15} />{error}</div>}
            <button type="submit" className="button button-primary auth-submit" disabled={loading}>{loading ? 'Conectando...' : mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'} <Icon name="chevron" size={15} /></button>
          </form>
          <div className="auth-switch">{mode === 'login' ? '¿Aún no tienes una cuenta?' : '¿Ya tienes una cuenta?'} <button type="button" onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login') }}>{mode === 'login' ? 'Crear cuenta' : 'Iniciar sesión'}</button></div>
          <div className="auth-data-note"><Icon name="lock" size={14} /><span>El acceso a tu espacio de trabajo es privado; cada cuenta mantiene su información separada.</span></div>
        </section>
      </div>}
    </main>
  )
}

function App() {
  const [sessionUser, setSessionUser] = useState(null)
  const [sessionLoading, setSessionLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(async (response) => {
        if (response.status === 401) return null
        const payload = await readApiResponse(response)
        if (!response.ok) throw new Error(payload.error || 'No se pudo validar la sesión.')
        return payload.user
      })
      .then((user) => {
        if (!active) return
        setSessionUser(user)
      })
      .catch(() => {
        // The public landing stays available; login requests show connection errors on submit.
      })
      .finally(() => {
        if (active) setSessionLoading(false)
      })
    return () => { active = false }
  }, [])

  if (sessionLoading) {
    return <main className="auth-loading"><span className="brand-symbol">a</span><strong>Conectando con AuditPro RF...</strong></main>
  }

  if (!sessionUser) {
    return <AuthScreen
      onAuthenticated={setSessionUser}
    />
  }

  const logout = async () => {
    await requestApi('/api/auth/logout', { method: 'POST' })
    setSessionUser(null)
  }

  return <WorkspaceDashboard key={sessionUser.id} user={sessionUser} onLogout={logout} />
}

function WorkspaceDashboard({ user, onLogout }) {
  const [companies, setCompanies] = useState(demoCompanies)
  const [workspaces, setWorkspaces] = useState(() => Object.fromEntries(demoCompanies.map((company) => [company.id, createDemoWorkspace(company.id)])))
  const [activeCompany, setActiveCompany] = useState(demoCompanies[0].id)
  const [workspaceLoading, setWorkspaceLoading] = useState(true)
  const [workspaceError, setWorkspaceError] = useState('')
  const [workspaceRetry, setWorkspaceRetry] = useState(0)
  const [syncError, setSyncError] = useState('')
  const [syncStatus, setSyncStatus] = useState('saved')
  const saveTimers = useRef(new Map())
  const pendingSaves = useRef(new Map())
  const saveChains = useRef(new Map())
  const saveRevisions = useRef(new Map())
  const [activePage, setActivePage] = useState('dashboard')
  const [companyMenu, setCompanyMenu] = useState(false)
  const [companyModalOpen, setCompanyModalOpen] = useState(false)
  const [companyForm, setCompanyForm] = useState({ name: '', nit: '' })
  const [companyFormError, setCompanyFormError] = useState('')
  const [companySaving, setCompanySaving] = useState(false)
  const [balanceImported, setBalanceImported] = useState(false)
  const [generated, setGenerated] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth)
  const [reportFrequency, setReportFrequency] = useState('monthly')
  const [portalFilter, setPortalFilter] = useState('Todos')
  const [documentSearch, setDocumentSearch] = useState('')
  const [documentItems, setDocumentItems] = useState([])
  const [documentsLoadedFor, setDocumentsLoadedFor] = useState('')
  const [documentCategory, setDocumentCategory] = useState('Contabilidad')
  const [documentError, setDocumentError] = useState('')
  const [documentUploadStatus, setDocumentUploadStatus] = useState('')

  useEffect(() => {
    let active = true
    const timers = saveTimers.current
    Promise.all([requestApi('/api/companies'), requestApi('/api/workspaces')])
      .then(([companyResponse, workspaceResponse]) => {
        if (!active) return
        const nextCompanies = companyResponse.companies
        setCompanies(nextCompanies)
        setWorkspaces(workspaceResponse.workspaces)
        setActiveCompany(nextCompanies[0]?.id || '')
        setWorkspaceError('')
      })
      .catch((error) => {
        if (active) setWorkspaceError(error.message || 'No se pudieron cargar las empresas.')
      })
      .finally(() => {
        if (active) setWorkspaceLoading(false)
      })
    return () => {
      active = false
      for (const timer of timers.values()) clearTimeout(timer)
    }
  }, [user.id, workspaceRetry])

  useEffect(() => {
    if (!activeCompany) return undefined

    let active = true
    requestApi(`/api/companies/${encodeURIComponent(activeCompany)}/documents`)
      .then(({ documents }) => {
        if (active) setDocumentItems(documents)
      })
      .catch((error) => {
        if (active) setDocumentError(error.message || 'No se pudieron cargar los documentos.')
      })
      .finally(() => {
        if (active) setDocumentsLoadedFor(activeCompany)
      })
    return () => { active = false }
  }, [activeCompany])

  const persistWorkspace = (companyId, data, revision) => {
    const previousSave = saveChains.current.get(companyId) || Promise.resolve(true)
    const save = previousSave.catch(() => false).then(async () => {
      try {
        await requestApi(`/api/companies/${encodeURIComponent(companyId)}/workspace`, {
          method: 'PUT',
          body: JSON.stringify(data),
        })
        if (saveRevisions.current.get(companyId) === revision) {
          setSyncStatus('saved')
          setSyncError('')
        }
        return true
      } catch (error) {
        if (saveRevisions.current.get(companyId) === revision) {
          setSyncStatus('error')
          setSyncError(error.message)
        }
        return false
      }
    })
    saveChains.current.set(companyId, save)
    return save
  }

  const queueWorkspaceSave = (companyId, data) => {
    const revision = (saveRevisions.current.get(companyId) || 0) + 1
    saveRevisions.current.set(companyId, revision)
    pendingSaves.current.set(companyId, { data, revision })
    setSyncStatus('saving')
    setSyncError('')
    const existingTimer = saveTimers.current.get(companyId)
    if (existingTimer) clearTimeout(existingTimer)
    const timer = setTimeout(() => {
      saveTimers.current.delete(companyId)
      const pending = pendingSaves.current.get(companyId)
      pendingSaves.current.delete(companyId)
      if (pending) persistWorkspace(companyId, pending.data, pending.revision)
    }, 350)
    saveTimers.current.set(companyId, timer)
  }

  const flushPendingSaves = async () => {
    for (const [companyId, pending] of pendingSaves.current) {
      const timer = saveTimers.current.get(companyId)
      if (timer) clearTimeout(timer)
      saveTimers.current.delete(companyId)
      pendingSaves.current.delete(companyId)
      persistWorkspace(companyId, pending.data, pending.revision)
    }
    const results = await Promise.all([...saveChains.current.values()])
    return results.every(Boolean)
  }

  const company = companies.find((item) => item.id === activeCompany) || companies[0] || demoCompanies[0]
  const isDemoCompany = demoCompanies.some((item) => item.id === company.id)
  const canCreateCompany = companies.some((item) => item.role === 'auditor')
  const canManageDocuments = company.role === 'auditor'
  const documentsLoading = Boolean(activeCompany && documentsLoadedFor !== activeCompany)
  const workspace = workspaces[company.id] || createDemoWorkspace(company.id)
  const { period, materialityBase, materialityRate, riskStatuses, marks, notes, findings, findingForm } = workspace
  const financialAccounts = useMemo(
    () => Array.isArray(workspace.financialAccounts) ? workspace.financialAccounts : migrateManualBalances(workspace),
    [workspace],
  )
  const financialReports = useMemo(
    () => buildFinancialReports(financialAccounts, { year: period, month: selectedMonth, frequency: reportFrequency }),
    [financialAccounts, period, selectedMonth, reportFrequency],
  )
  const activeFindings = findings
  const updateWorkspace = (updates) => {
    const nextWorkspace = { ...workspace, ...updates }
    setWorkspaces((current) => ({ ...current, [company.id]: nextWorkspace }))
    queueWorkspaceSave(company.id, nextWorkspace)
  }
  const updateFinancialAccount = (id, updates) => {
    updateWorkspace({
      financialAccounts: financialAccounts.map((account) => account.id === id ? { ...account, ...updates } : account),
    })
  }
  const addFinancialAccount = () => {
    updateWorkspace({ financialAccounts: [...financialAccounts, createFinancialAccount()] })
  }
  const removeFinancialAccount = (id) => {
    updateWorkspace({ financialAccounts: financialAccounts.filter((account) => account.id !== id) })
  }
  const updateFinancialCategory = (id, category) => {
    const account = financialAccounts.find((item) => item.id === id)
    const cashFlowGroup = category === 'cash' || category === 'unclassified'
      || (category === 'equity' && account?.equityMovement === 'retained')
      ? 'exclude'
      : category === 'noncurrent_asset'
        ? 'investing'
        : category === 'equity' || category === 'noncurrent_liability'
          ? 'financing'
          : 'operating'
    updateFinancialAccount(id, { category, cashFlowGroup })
  }
  const updateFinancialEquityMovement = (id, equityMovement) => {
    updateFinancialAccount(id, {
      equityMovement,
      cashFlowGroup: equityMovement === 'retained' ? 'exclude' : 'financing',
    })
  }
  const updateFinancialAmount = (account, event) => {
    const rawValue = event.target.value
    const amount = rawValue === '' ? null : Number(rawValue)
    if (amount !== null && !Number.isSafeInteger(amount)) {
      setSyncStatus('error')
      setSyncError('Ingresa importes enteros en pesos dentro del rango permitido.')
      return
    }
    const monthKey = `${period}-${selectedMonth}`
    updateFinancialAccount(account.id, {
      monthlyValues: { ...account.monthlyValues, [monthKey]: amount },
    })
  }
  const risks = baseRisks.map((risk, index) => ({
    ...risk,
    status: riskStatuses[index] ? 'Revisado' : 'En evaluación',
  }))
  const base = { assets: company.assets, income: company.income, equity: company.equity }[materialityBase]
  const materiality = Math.round(base * (materialityRate / 100))
  const dueDigit = Number(company.nit.split('-')[0].replace(/\D/g, '').slice(-1))
  const nextDueDay = String([10, 11, 12, 13, 14, 15, 16, 17, 18, 19][dueDigit] || 18).padStart(2, '0')
  const nextDueMonth = 'Jun'
  const persistenceLabel = syncStatus === 'error'
    ? 'Error al sincronizar'
    : syncStatus === 'saving'
      ? 'Guardando...'
      : 'Sincronizado'

  const balanceRows = useMemo(() => accounts.map((account, index) => {
    const current = company.balances[index]
    const previous = Math.round(current / [1.12, 0.94, 1.18, 0.89, 1.16][index])
    return { ...account, previous, current, variation: current - previous, percent: previous ? ((current - previous) / previous) * 100 : 0 }
  }), [company])
  const revenueData = useMemo(() =>
    ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun'].map((month, index) => ({
      month,
      ingresos: Math.round([0.69, 0.82, 0.74, 0.93, 1, 0.72][index] * company.revenue),
      gastos: Math.round([0.62, 0.72, 0.67, 0.79, 0.86, 0.65][index] * company.expenses),
    })),
  [company])

  const changeCompany = (companyId) => {
    setActiveCompany(companyId)
    setDocumentItems([])
    setDocumentError('')
    setDocumentUploadStatus('')
    setCompanyMenu(false)
    setGenerated(false)
    setBalanceImported(false)
  }

  const handleCreateCompany = async (event) => {
    event.preventDefault()
    setCompanyFormError('')
    setCompanySaving(true)
    try {
      const { company: createdCompany } = await requestApi('/api/companies', {
        method: 'POST',
        body: JSON.stringify(companyForm),
      })
      setCompanies((current) => [...current, createdCompany].sort((a, b) => a.name.localeCompare(b.name, 'es')))
      setWorkspaces((current) => ({ ...current, [createdCompany.id]: createDemoWorkspace(createdCompany.id) }))
      setActiveCompany(createdCompany.id)
      setDocumentItems([])
      setDocumentError('')
      setDocumentUploadStatus('')
      setActivePage('dashboard')
      setCompanyForm({ name: '', nit: '' })
      setCompanyModalOpen(false)
    } catch (error) {
      setCompanyFormError(error.message || 'No se pudo crear la empresa.')
    } finally {
      setCompanySaving(false)
    }
  }

  const handleDocumentUpload = async (event) => {
    const input = event.currentTarget
    const files = Array.from(input.files || [])
    input.value = ''
    if (files.length === 0) return

    setDocumentError('')
    let uploadedCount = 0
    const failures = []
    for (const file of files) {
      if (file.size > maxDocumentSizeBytes) {
        failures.push(`${file.name}: supera el límite de 25 MB.`)
        continue
      }

      setDocumentUploadStatus(`Subiendo ${file.name}...`)
      try {
        const response = await fetch(`/api/companies/${encodeURIComponent(activeCompany)}/documents`, {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-File-Name': encodeURIComponent(file.name),
            'X-Document-Category': documentCategory,
          },
          body: file,
        })
        const payload = await readApiResponse(response)
        if (!response.ok) throw new Error(payload?.error || 'No se pudo guardar el documento.')
        setDocumentItems((current) => [payload.document, ...current])
        uploadedCount += 1
      } catch (error) {
        failures.push(`${file.name}: ${error.message || 'no se pudo guardar.'}`)
      }
    }
    setDocumentUploadStatus(uploadedCount ? `${uploadedCount} documento(s) guardado(s) en PostgreSQL.` : '')
    if (failures.length) setDocumentError(failures.join(' '))
  }

  const pageTitle = navigation.find((item) => item.id === activePage)?.label || 'Dashboard general'

  const addFinding = (event) => {
    event.preventDefault()
    if (!findingForm.title.trim() || !findingForm.recommendation.trim()) return
    updateWorkspace({
      findings: [...findings, findingForm],
      findingForm: defaultFindingForm,
    })
  }

  const updateFindingForm = (updates) => {
    const nextForm = { ...findingForm, ...updates }
    updateWorkspace({ findingForm: nextForm })
  }

  const markRiskReviewed = (index) => {
    const key = String(index)
    updateWorkspace({ riskStatuses: { ...riskStatuses, [key]: !riskStatuses[key] } })
  }

  const renderDashboard = () => {
    if (!isDemoCompany) {
      return (
        <>
          <div className="welcome-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-dot" /> EXPEDIENTE DE AUDITORÍA</div>
              <h1>{company.name}</h1>
              <p className="welcome-subtitle">NIT {company.nit} · Periodo de trabajo {period}</p>
            </div>
            <button className="button button-primary" onClick={() => setActivePage('portal')}><Icon name="upload" size={15} /> Abrir documentos</button>
          </div>
          <section className="manual-company-summary">
            <article className="panel manual-summary-card">
              <span className="kpi-icon kpi-blue"><Icon name="folder" size={17} /></span>
              <strong>{documentItems.length}</strong>
              <span>Documentos en el expediente</span>
            </article>
            <article className="panel manual-summary-card">
              <span className="kpi-icon kpi-amber"><Icon name="shield" size={17} /></span>
              <strong>{activeFindings.length}</strong>
              <span>Hallazgos registrados</span>
            </article>
            <article className="panel manual-summary-note">
              <strong>Expediente listo para completar</strong>
              <p>Sube los soportes entregados por el cliente y registra manualmente tus cifras, procedimientos y hallazgos. El prototipo no extrae datos automáticamente de los archivos.</p>
              <button className="text-button" onClick={() => setActivePage('hallazgos')}>Ir a hallazgos <Icon name="chevron" size={13} /></button>
            </article>
          </section>
        </>
      )
    }

    return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> INFORME DE AUDITORÍA <span className="eyebrow-separator">/</span> CORTE A {period === '2026' ? '31 MAY 2026' : '31 DIC 2025'}</div>
          <h1>Buenos días, equipo <span className="wave">✳</span></h1>
          <p className="welcome-subtitle">Este es el estado de auditoría de <strong>{company.name}</strong>.</p>
        </div>
        <div className="welcome-actions">
          <select className="select-control period-select" value={period} onChange={(event) => updateWorkspace({ period: event.target.value })} aria-label="Periodo del informe">
            <option value="2026">Periodo 2026</option>
            <option value="2025">Periodo 2025</option>
          </select>
          <button className="button button-outline" onClick={() => window.print()}><Icon name="download" size={15} /> Exportar informe</button>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Indicadores clave">
        <article className="kpi-card">
          <div className="kpi-heading"><span>Avance de auditoría</span><span className="kpi-icon kpi-blue"><Icon name="target" size={17} /></span></div>
          <div className="kpi-value">{company.progress}<span className="kpi-unit">%</span></div>
          <div className="progress-track"><span style={{ width: `${company.progress}%` }} /></div>
          <div className="kpi-foot"><span>Plan de trabajo completado</span><span className="positive-text"><Icon name="arrow" size={12} /> 8%</span></div>
        </article>
        <article className="kpi-card">
          <div className="kpi-heading"><span>Hallazgos críticos abiertos</span><span className="kpi-icon kpi-amber"><Icon name="shield" size={17} /></span></div>
          <div className="kpi-value">{activeFindings.filter((finding) => finding.risk === 'Alto').length}<span className="kpi-unit"> abiertos</span></div>
          <div className="kpi-foot kpi-foot-spaced"><span className="status-pill status-warning"><span /> Requieren atención</span><button className="text-button" onClick={() => setActivePage('hallazgos')}>Ver hallazgos <Icon name="chevron" size={13} /></button></div>
        </article>
        <article className="kpi-card">
          <div className="kpi-heading"><span>Próximo vencimiento</span><span className="kpi-icon kpi-violet"><Icon name="calendar" size={17} /></span></div>
          <div className="kpi-value kpi-date">{nextDueDay}<span className="date-month">{nextDueMonth}</span></div>
          <div className="kpi-foot"><span>Retención en la fuente · DIAN</span><span className="due-timer"><Icon name="clock" size={12} /> En {Number(nextDueDay)} días</span></div>
        </article>
        <article className="kpi-card">
          <div className="kpi-heading"><span>Conciliación contable / fiscal</span><span className="kpi-icon kpi-green"><Icon name="check" size={17} /></span></div>
          <div className={`kpi-value kpi-state ${company.reconciliation === 'Conciliado' ? 'state-green' : 'state-amber'}`}><span className="state-dot" />{company.reconciliation}</div>
          <div className="kpi-foot"><span>Última revisión · 28 may, 2026</span><button className="text-button" onClick={() => setActivePage('balances')}>Ver balance <Icon name="chevron" size={13} /></button></div>
        </article>
      </section>

      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="panel-header">
            <div><h2>Ingresos vs. gastos</h2><p>Comparativo mensual · cifras en millones COP</p></div>
            <button className="icon-button" aria-label="Más opciones del gráfico"><Icon name="dots" /></button>
          </div>
          <div className="chart-legend"><span><i className="legend-dot legend-income" /> Ingresos</span><span><i className="legend-dot legend-expenses" /> Gastos</span><span className="legend-unit">COP · millones</span></div>
          <Suspense fallback={<div className="revenue-chart chart-placeholder" aria-label="Cargando gráfico" />}>
            <RevenueChart data={revenueData} formatMoney={formatMoney} />
          </Suspense>
          <div className="chart-summary"><span><strong>{formatMoney(company.revenue * 1000000)}</strong> ingresos acumulados</span><span><strong>{formatMoney(company.expenses * 1000000)}</strong> gastos auditados</span></div>
        </article>

        <article className="panel calendar-panel">
          <div className="panel-header">
            <div><h2>Obligaciones próximas</h2><p>Calendario tributario y societario</p></div>
            <button className="text-button" onClick={() => setActivePage('portal')}>Ver calendario <Icon name="chevron" size={13} /></button>
          </div>
          <div className="deadline-list">
            {[
              { type: 'Retefuente', detail: 'Formulario 350 · DIAN', date: `${nextDueDay} ${nextDueMonth.toUpperCase()}`, tone: 'amber', badge: `En ${Number(nextDueDay)} días` },
              { type: 'IVA bimestral', detail: 'Formulario 300 · DIAN', date: '16 JUN', tone: 'blue', badge: 'En 18 días' },
              { type: 'Información exógena', detail: 'Año gravable 2025', date: '24 JUN', tone: 'violet', badge: 'En 26 días' },
              { type: 'Asamblea general', detail: 'Reunión ordinaria', date: '30 JUN', tone: 'green', badge: 'En 32 días' },
            ].map((item) => <div className="deadline-row" key={item.type}>
              <span className={`deadline-date tone-${item.tone}`}>{item.date}</span>
              <span className="deadline-info"><strong>{item.type}</strong><small>{item.detail}</small></span>
              <span className="deadline-badge">{item.badge}</span>
            </div>)}
          </div>
          <div className="calendar-note"><span className="note-icon"><Icon name="spark" size={15} /></span><span>Fechas sujetas a calendario oficial DIAN y último dígito del NIT.</span></div>
        </article>
      </section>

      <section className="panel overview-panel">
        <div className="panel-header">
          <div><h2>Actividad de auditoría</h2><p>Seguimiento reciente del equipo auditor</p></div>
          <button className="button button-quiet" onClick={() => setActivePage('hallazgos')}>Ver actividad <Icon name="chevron" size={14} /></button>
        </div>
        <div className="activity-list">
          <div className="activity-item"><span className="activity-avatar activity-avatar-blue">ML</span><span><strong>María López</strong> completó la revisión de <b>Propiedad, planta y equipo</b><small>Hoy, 10:42 a. m. · Área de auditoría financiera</small></span><span className="activity-check"><Icon name="check" size={14} /></span></div>
          <div className="activity-item"><span className="activity-avatar activity-avatar-purple">CR</span><span><strong>Carlos Rojas</strong> registró un nuevo hallazgo en <b>Conciliaciones bancarias</b><small>Ayer, 4:18 p. m. · Control interno</small></span><span className="activity-review">Revisar</span></div>
        </div>
      </section>
    </>
    )
  }

  const renderPlanning = () => {
    if (!isDemoCompany) {
      return (
        <>
          <div className="page-intro"><div><div className="eyebrow"><span className="eyebrow-dot" /> AUDITORÍA <span className="eyebrow-separator">/</span> NIA 315 · NIA 320</div><h1>Planeación y materialidad</h1><p>Completa la planeación con base en los soportes de {company.name}.</p></div><button className="button button-primary" onClick={() => setActivePage('portal')}><Icon name="folder" size={15} /> Ver documentos</button></div>
          <section className="panel manual-data-state">
            <span className="empty-icon"><Icon name="target" size={22} /></span>
            <h2>Planeación pendiente</h2>
            <p>Ingresa los saldos en Balance de prueba. La calculadora de materialidad y la matriz de riesgos aún no están vinculadas a esos valores en este prototipo.</p>
            <button className="button button-outline" onClick={() => setActivePage('portal')}><Icon name="upload" size={14} /> Revisar documentos</button>
          </section>
          <section className="panel workpaper-panel"><div className="panel-header"><div><h2>Notas de planeación</h2><p>Documenta el alcance, los procedimientos y el juicio profesional.</p></div><span className={`saved-badge ${syncStatus === 'error' ? 'saved-badge-error' : ''}`}><Icon name={syncStatus === 'error' ? 'shield' : 'check'} size={12} />{syncStatus === 'saving' ? 'Guardando...' : syncStatus === 'error' ? 'Error al guardar' : 'Guardado en servidor'}</span></div><textarea className="workpaper-textarea" value={notes} onChange={(event) => updateWorkspace({ notes: event.target.value })} placeholder="Registra aquí las decisiones y procedimientos de planeación..." /><div className="workpaper-footer"><span>Periodo {period}</span><span>{notes.length} caracteres</span></div></section>
        </>
      )
    }

    return (
    <>
      <div className="page-intro"><div><div className="eyebrow"><span className="eyebrow-dot" /> AUDITORÍA <span className="eyebrow-separator">/</span> NIA 315 · NIA 320</div><h1>Planeación y materialidad</h1><p>Define la materialidad de auditoría y prioriza los riesgos por ciclo contable.</p></div><button className="button button-outline" onClick={() => window.print()}><Icon name="download" size={15} /> Exportar planeación</button></div>
      <section className="planning-layout">
        <article className="panel materiality-panel">
          <div className="panel-header"><div><h2>Calculadora de materialidad</h2><p>Referencia para la planificación de auditoría</p></div><span className="nia-badge">NIA 320</span></div>
          <div className="materiality-controls">
            <label>Base de cálculo<select className="select-control" value={materialityBase} onChange={(event) => updateWorkspace({ materialityBase: event.target.value })}><option value="assets">Activos totales</option><option value="income">Ingresos brutos</option><option value="equity">Patrimonio</option></select></label>
            <label>Porcentaje de referencia<select className="select-control" value={materialityRate} onChange={(event) => updateWorkspace({ materialityRate: Number(event.target.value) })}><option value={1}>1% · Activos / ingresos</option><option value={5}>5% · Patrimonio</option><option value={2}>2% · Base alternativa</option></select></label>
          </div>
          <div className="base-reference"><span>Base seleccionada</span><strong>{formatMoney(base)}</strong></div>
          <div className="materiality-results">
            <div className="materiality-result main-result"><span>Materialidad global</span><strong>{formatMoney(materiality)}</strong><small>Umbral para incorrecciones materiales</small></div>
            <div className="materiality-result"><span>Materialidad de ejecución</span><strong>{formatMoney(Math.round(materiality * 0.75))}</strong><small>75% · NIA 320</small></div>
            <div className="materiality-result"><span>Umbral de trivialidad</span><strong>{formatMoney(Math.round(materiality * 0.05))}</strong><small>5% · NIA 450</small></div>
          </div>
          <div className="info-note"><Icon name="spark" size={15} /><span>Cálculo orientativo. El auditor debe documentar su juicio profesional y las circunstancias de la entidad.</span></div>
        </article>
        <article className="panel risk-summary-panel">
          <div className="panel-header"><div><h2>Perfil de riesgo</h2><p>Valoración inherente por ciclo</p></div><span className="risk-summary-total">{risks.filter((risk) => risk.risk === 'Alto').length} riesgos altos</span></div>
          <div className="risk-bars">{risks.map((risk) => <div className="risk-bar-row" key={risk.cycle}><span>{risk.cycle.split(' y ')[0]}</span><div className="risk-mini-track"><i className={`risk-mini-fill risk-${risk.risk.toLowerCase()}`} style={{ width: risk.risk === 'Alto' ? '83%' : risk.risk === 'Medio' ? '55%' : '27%' }} /></div><span className={`risk-label risk-label-${risk.risk.toLowerCase()}`}>{risk.risk}</span></div>)}</div>
        </article>
      </section>
      <section className="panel risk-matrix-panel">
        <div className="panel-header"><div><h2>Matriz de evaluación de riesgos</h2><p>Evaluación por ciclo · NIA 315</p></div><button className="button button-outline button-small" onClick={() => updateWorkspace({ riskStatuses: {} })}><Icon name="filter" size={14} /> Restablecer matriz</button></div>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>CICLO / RUBRO</th><th>CUENTA PUC</th><th>NIVEL DE RIESGO</th><th>RIESGO IDENTIFICADO</th><th>ESTADO</th><th>ACCIÓN</th></tr></thead><tbody>{risks.map((risk, index) => <tr key={risk.cycle}><td><strong>{risk.cycle}</strong></td><td className="muted-cell">{risk.account}</td><td><span className={`risk-pill risk-pill-${risk.risk.toLowerCase()}`}><i />{risk.risk}</span></td><td>{risk.impact}</td><td><span className={`table-status ${risk.status === 'Revisado' ? 'table-status-done' : ''}`}><i />{risk.status}</span></td><td><button className="icon-button table-action" aria-label={`Cambiar estado de ${risk.cycle}`} onClick={() => markRiskReviewed(index)}><Icon name={risk.status === 'Revisado' ? 'check' : 'eye'} size={16} /></button></td></tr>)}</tbody></table></div>
        <div className="table-footnote">La evaluación de riesgos debe actualizarse cuando se identifiquen cambios significativos en la entidad.</div>
      </section>
    </>
    )
  }

  const renderBalances = () => {
    if (!isDemoCompany) {
      return (
        <>
          <div className="page-intro"><div><div className="eyebrow"><span className="eyebrow-dot" /> CONTABILIDAD <span className="eyebrow-separator">/</span> CAPTURA MENSUAL</div><h1>Ingresos, costos y gastos</h1><p>Clasifica las cuentas y registra los valores de {company.name} mes a mes.</p></div><div className="financial-page-actions"><button className="button button-outline" onClick={() => setActivePage('portal')}><Icon name="folder" size={15} /> Ver documentos</button><button className="button button-primary" onClick={() => setActivePage('informes')}><Icon name="book" size={15} /> Ver informes</button></div></div>
          <section className="panel balance-table-panel financial-entry-panel">
            <div className="panel-header">
              <div><h2>Registro por cuenta</h2><p>Activos, pasivos y patrimonio: saldo al cierre. Ingresos, costos y gastos: movimiento del mes.</p></div>
              <div className="financial-entry-controls">
                <label>Año<select className="select-control" value={period} onChange={(event) => updateWorkspace({ period: event.target.value })}>{fiscalYears.map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
                <label>Mes<select className="select-control" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>{monthOptions.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select></label>
                <span className={`saved-badge ${syncStatus === 'error' ? 'saved-badge-error' : ''}`}><Icon name={syncStatus === 'error' ? 'shield' : 'check'} size={12} />{syncStatus === 'saving' ? 'Guardando...' : syncStatus === 'error' ? 'Error al guardar' : 'Guardado en servidor'}</span>
                <button className="button button-outline button-small" onClick={addFinancialAccount} disabled={financialAccounts.length >= 500}><Icon name="plus" size={14} /> Agregar cuenta</button>
              </div>
            </div>
            <div className="financial-entry-guidance" role="note">Los espacios vacíos no se consideran cero en la revisión de integridad. Clasifica cada cuenta para incluirla en los informes. Registra los valores en COP enteros y usa negativos para saldos contrarios a su naturaleza.</div>
            <div className="table-scroll">
              <table className="data-table financial-entry-table">
                <thead><tr><th>CÓDIGO PUC</th><th>NOMBRE DE LA CUENTA</th><th>CLASIFICACIÓN</th><th className="num-cell">{monthOptions.find(({ id }) => id === selectedMonth)?.label.toUpperCase()} · {period} · COP</th><th>CLASIFICACIÓN ADICIONAL</th><th>ACCIÓN</th></tr></thead>
                <tbody>{financialAccounts.map((account, index) => {
                  const accountLabel = account.name.trim() || `cuenta ${index + 1}`
                  const category = accountCategories.find((item) => item.id === account.category)
                  const isBalanceAccount = category?.statement === 'balance'
                  const supportsCashFlow = isBalanceAccount && account.category !== 'cash' && account.category !== 'unclassified'
                  const supportsNonCashAdjustment = category?.statement === 'income' && account.category !== 'unclassified'
                  const amount = account.monthlyValues?.[`${period}-${selectedMonth}`] ?? ''
                  return <tr key={account.id}>
                    <td><input className="manual-balance-input financial-code-input" aria-label={`Código PUC de ${accountLabel}`} maxLength={30} value={account.code} onChange={(event) => updateFinancialAccount(account.id, { code: event.target.value })} placeholder="Ej. 4135" /></td>
                    <td><input className="manual-balance-input financial-name-input" aria-label={`Nombre de ${accountLabel}`} maxLength={160} value={account.name} onChange={(event) => updateFinancialAccount(account.id, { name: event.target.value })} placeholder="Nombre de la cuenta" /></td>
                    <td><select className="select-control financial-category-select" aria-label={`Clasificación de ${accountLabel}`} value={account.category} onChange={(event) => updateFinancialCategory(account.id, event.target.value)}>{accountCategories.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select></td>
                    <td><input className="manual-balance-input manual-balance-amount" aria-label={`${isBalanceAccount ? 'Saldo de cierre' : 'Movimiento'} de ${accountLabel} en ${monthOptions.find(({ id }) => id === selectedMonth)?.label} ${period}`} type="number" step="1" min={Number.MIN_SAFE_INTEGER} max={Number.MAX_SAFE_INTEGER} inputMode="numeric" value={amount} onChange={(event) => updateFinancialAmount(account, event)} placeholder="0" /></td>
                    <td><div className="financial-additional-controls">
                      {supportsCashFlow
                        ? <select className="select-control financial-category-select" aria-label={`Clasificación de flujo de efectivo de ${accountLabel}`} value={account.cashFlowGroup} onChange={(event) => updateFinancialAccount(account.id, { cashFlowGroup: event.target.value })}>{cashFlowGroups.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select>
                        : supportsNonCashAdjustment
                          ? <label className="noncash-account-toggle"><input type="checkbox" checked={account.nonCash} onChange={(event) => updateFinancialAccount(account.id, { nonCash: event.target.checked })} /> No monetaria</label>
                          : account.category === 'cash' ? 'Efectivo' : '—'}
                      {account.category === 'equity' && <select className="select-control financial-category-select" aria-label={`Tipo de movimiento patrimonial de ${accountLabel}`} value={account.equityMovement} onChange={(event) => updateFinancialEquityMovement(account.id, event.target.value)}>{equityMovementTypes.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select>}
                    </div>
                    </td>
                    <td><button className="icon-button manual-balance-remove" aria-label={`Eliminar ${accountLabel}`} onClick={() => removeFinancialAccount(account.id)}><Icon name="close" size={15} /></button></td>
                  </tr>
                })}</tbody>
              </table>
              {financialAccounts.length === 0 && <div className="empty-state"><strong>No hay cuentas registradas.</strong><span>Usa “Agregar cuenta” para comenzar.</span></div>}
            </div>
            <div className="documents-footer manual-balance-footer"><span>{financialAccounts.filter((account) => account.code.trim() && account.name.trim() && account.category !== 'unclassified').length} cuentas clasificadas</span><span>Los cambios se guardan automáticamente en PostgreSQL.</span></div>
          </section>
          <section className="panel workpaper-panel"><div className="panel-header"><div><h2>Notas del papel de trabajo</h2><p>Documenta los procedimientos y conclusiones del periodo.</p></div><span className={`saved-badge ${syncStatus === 'error' ? 'saved-badge-error' : ''}`}><Icon name={syncStatus === 'error' ? 'shield' : 'check'} size={12} />{syncStatus === 'saving' ? 'Guardando...' : syncStatus === 'error' ? 'Error al guardar' : 'Guardado en servidor'}</span></div><textarea className="workpaper-textarea" value={notes} onChange={(event) => updateWorkspace({ notes: event.target.value })} placeholder="Registra aquí tus observaciones y conclusiones..." /><div className="workpaper-footer"><span>WP-01 · {monthOptions.find(({ id }) => id === selectedMonth)?.label} {period}</span><span>{notes.length} caracteres</span></div></section>
        </>
      )
    }

    return (
    <>
      <div className="page-intro"><div><div className="eyebrow"><span className="eyebrow-dot" /> AUDITORÍA <span className="eyebrow-separator">/</span> PAPELES DE TRABAJO</div><h1>Balances y cédulas sumarias</h1><p>Comparativo de saldos, variaciones automáticas y marcas de auditoría.</p></div><button className="button button-primary" onClick={() => setBalanceImported(true)}><Icon name="upload" size={15} /> {balanceImported ? 'Balance actualizado' : 'Importar balance de prueba'}</button></div>
      {balanceImported && <div className="inline-success"><Icon name="check" size={16} /> Balance de prueba importado correctamente. Se actualizaron los saldos de {company.name}.</div>}
      <section className="balance-stats">
        <article className="panel balance-stat"><span className="stat-label">CUENTAS ANALIZADAS</span><strong>05 <small>rubros</small></strong><span>Plan Único de Cuentas · Colombia</span></article>
        <article className="panel balance-stat"><span className="stat-label">VARIACIONES A REVISAR</span><strong className="state-amber">{balanceRows.filter((row) => Math.abs(row.percent) > 15).length} <small>superan 15%</small></strong><span>Variación relativa interanual</span></article>
        <article className="panel balance-stat"><span className="stat-label">MARCAS DOCUMENTADAS</span><strong>{Object.values(marks).filter(Boolean).length} <small>de {balanceRows.length * 3}</small></strong><span>Verificado · Sumado · Circularizado</span></article>
      </section>
      <section className="panel balance-table-panel">
        <div className="panel-header"><div><h2>Balance comparativo</h2><p>{company.name} <span className="dot-separator">·</span> Cifras expresadas en pesos colombianos</p></div><button className="button button-quiet" onClick={() => window.print()}><Icon name="download" size={14} /> Exportar cédula</button></div>
        <div className="table-scroll"><table className="data-table balance-table"><thead><tr><th>CUENTA PUC</th><th className="num-cell">2025 · COP</th><th className="num-cell">2026 · COP</th><th className="num-cell">VARIACIÓN ABS.</th><th>VARIACIÓN REL.</th><th>MARCAS DE AUDITORÍA</th></tr></thead><tbody>{balanceRows.map((row) => {
          const highVariation = Math.abs(row.percent) > 15
          return <tr key={row.code}><td><span className="account-code">{row.code}</span><strong>{row.name}</strong></td><td className="num-cell">{formatMoney(row.previous)}</td><td className="num-cell">{formatMoney(row.current)}</td><td className={`num-cell ${highVariation ? 'variation-alert' : ''}`}>{row.variation < 0 ? '−' : '+'}{formatMoney(Math.abs(row.variation))}</td><td><span className={`variation-pill ${highVariation ? 'variation-high' : 'variation-normal'}`}>{row.percent > 0 ? '+' : ''}{row.percent.toFixed(1).replace('.', ',')}%</span></td><td><div className="audit-marks">{[['✓', 'Verificado'], ['Σ', 'Sumado'], ['©', 'Circularizado']].map(([symbol, label]) => {
            const key = `${row.code}-${label}`
            return <button key={key} className={`mark-button ${marks[key] ? 'mark-active' : ''}`} onClick={() => updateWorkspace({ marks: { ...marks, [key]: !marks[key] } })} title={label} aria-label={`${marks[key] ? 'Quitar' : 'Añadir'} marca ${label} para ${row.name}`}>{symbol}</button>
          })}</div></td></tr>
        })}</tbody></table></div>
        <div className="variation-legend"><span><i className="legend-amber" /> Variación superior al 15% · requiere revisión del auditor</span><span>Marcas: <b>✓</b> Verificado <b>Σ</b> Sumado <b>©</b> Circularizado</span></div>
      </section>
      <section className="panel workpaper-panel"><div className="panel-header"><div><h2>Notas del papel de trabajo</h2><p>Documenta los procedimientos y conclusiones de auditoría.</p></div><span className={`saved-badge ${syncStatus === 'error' ? 'saved-badge-error' : ''}`}><Icon name={syncStatus === 'error' ? 'shield' : 'check'} size={12} />{syncStatus === 'saving' ? 'Guardando...' : syncStatus === 'error' ? 'Error al guardar' : 'Guardado en servidor'}</span></div><textarea className="workpaper-textarea" value={notes} onChange={(event) => updateWorkspace({ notes: event.target.value })} placeholder="Registra aquí tus observaciones, procedimientos realizados y conclusiones sobre las variaciones del periodo..." /><div className="workpaper-footer"><span>WP-01 · Balance de prueba · Periodo {period}</span><span>{notes.length} caracteres</span></div></section>
    </>
    )
  }

  const renderFindings = () => (
    <>
      <div className="page-intro"><div><div className="eyebrow"><span className="eyebrow-dot" /> AUDITORÍA <span className="eyebrow-separator">/</span> CONTROL INTERNO</div><h1>Hallazgos y control interno</h1><p>Centraliza observaciones, riesgos y recomendaciones del equipo auditor.</p></div><button className="button button-outline" onClick={() => document.getElementById('finding-title')?.focus()}><Icon name="plus" size={15} /> Nuevo hallazgo</button></div>
      <section className="finding-summary">
        <article className="panel finding-summary-card"><span className="kpi-icon kpi-amber"><Icon name="shield" size={17} /></span><span><strong>{activeFindings.length}</strong><small>Hallazgos registrados</small></span></article>
        <article className="panel finding-summary-card"><span className="risk-pill risk-pill-alto"><i /></span><span><strong>{activeFindings.filter((finding) => finding.risk === 'Alto').length}</strong><small>Riesgo alto · atención prioritaria</small></span></article>
        <article className="panel finding-summary-card"><span className="kpi-icon kpi-green"><Icon name="check" size={17} /></span><span><strong>{activeFindings.filter((finding) => finding.risk === 'Bajo').length}</strong><small>Recomendaciones de mejora</small></span></article>
      </section>
      <section className="findings-layout">
        <article className="panel finding-form-panel"><div className="panel-header"><div><h2>Registrar hallazgo</h2><p>Agrega una observación al expediente actual.</p></div></div><form className="finding-form" onSubmit={addFinding}><label htmlFor="finding-title">Título del hallazgo</label><input id="finding-title" className="form-control" value={findingForm.title} onChange={(event) => updateFindingForm({ title: event.target.value })} placeholder="Ej. Diferencias en conciliación bancaria" required /><label htmlFor="finding-account">Rubro afectado</label><select id="finding-account" className="select-control" value={findingForm.account} onChange={(event) => updateFindingForm({ account: event.target.value })}><option>Efectivo y equivalentes</option><option>Deudores</option><option>Inventarios</option><option>Ingresos operacionales</option><option>Impuestos</option><option>Gastos operacionales</option></select><label htmlFor="finding-risk">Nivel de riesgo</label><select id="finding-risk" className="select-control" value={findingForm.risk} onChange={(event) => updateFindingForm({ risk: event.target.value })}><option>Alto</option><option>Medio</option><option>Bajo</option></select><label htmlFor="finding-recommendation">Recomendación</label><textarea id="finding-recommendation" className="form-control form-textarea" value={findingForm.recommendation} onChange={(event) => updateFindingForm({ recommendation: event.target.value })} placeholder="Describe la acción correctiva recomendada..." required /><button className="button button-primary submit-finding" type="submit"><Icon name="plus" size={15} /> Guardar hallazgo</button></form></article>
        <article className="panel findings-list-panel"><div className="panel-header"><div><h2>Hallazgos del expediente</h2><p>{activeFindings.length} observaciones para {company.initials}</p></div><button className="icon-button" aria-label="Opciones de hallazgos"><Icon name="filter" size={16} /></button></div>{activeFindings.length ? <div className="finding-list">{activeFindings.map((finding, index) => <article className="finding-item" key={`${finding.title}-${index}`}><div className="finding-item-head"><span className={`risk-pill risk-pill-${finding.risk.toLowerCase()}`}><i />Riesgo {finding.risk.toLowerCase()}</span><button className="icon-button"><Icon name="dots" size={17} /></button></div><h3>{finding.title}</h3><span className="finding-account"><Icon name="ledger" size={13} /> {finding.account}</span><div className="recommendation"><strong>Recomendación</strong><p>{finding.recommendation}</p></div><div className="finding-item-footer"><span>Responsable: Equipo auditor</span><span><Icon name="clock" size={12} /> {index < 2 ? '28 may, 2026' : 'Hoy'}</span></div></article>)}</div> : <div className="empty-state"><span className="empty-icon"><Icon name="shield" size={22} /></span><strong>No hay hallazgos registrados</strong><span>Los hallazgos nuevos aparecerán aquí.</span></div>}</article>
      </section>
    </>
  )

  const renderDictamen = () => {
    if (!isDemoCompany) {
      return (
        <section className="panel manual-data-state">
          <span className="empty-icon"><Icon name="file" size={22} /></span>
          <h1>Dictamen pendiente de revisión</h1>
          <p>Esta vista es una plantilla de demostración y no debe emitirse para una empresa real. Completa la auditoría y valida los documentos y cifras antes de preparar un dictamen.</p>
        </section>
      )
    }

    return (
    <>
      <div className="page-intro"><div><div className="eyebrow"><span className="eyebrow-dot" /> ENTREGABLES <span className="eyebrow-separator">/</span> NIA 700 · NIA 705</div><h1>Generador de dictámenes</h1><p>Prepara una vista previa de la opinión del revisor fiscal para el periodo seleccionado.</p></div><button className="button button-primary" onClick={() => setGenerated(true)}><Icon name="spark" size={15} /> Generar dictamen</button></div>
      <section className="opinion-banner"><span className="opinion-banner-icon"><Icon name="file" size={21} /></span><span><strong>Opinión del revisor fiscal</strong><small>Vista previa basada en la información del expediente de auditoría.</small></span><span className="nia-badge">NIA 700</span></section>
      {generated && <div className="inline-success"><Icon name="check" size={16} /> Dictamen generado para {company.name}. Ya puedes imprimir o guardar como PDF.</div>}
      <div className="report-layout"><article className="report-paper"><div className="report-brand"><span className="brand-symbol report-brand-symbol">a</span><span><strong>AuditPro RF</strong><small>REVISORÍA FISCAL</small></span><span className="report-label">DICTAMEN · {period}</span></div><div className="report-rule" /><div className="report-content"><p className="report-date">Bogotá D. C., 31 de marzo de 2026</p><p>Señores<br /><strong>Accionistas de {company.name}</strong><br />Ciudad</p><h2>Informe del revisor fiscal sobre los estados financieros</h2><p className="report-section-title">Opinión</p><p>He auditado los estados financieros adjuntos de <strong>{company.name}</strong>, identificada con NIT <strong>{company.nit}</strong>, que comprenden el estado de situación financiera al 31 de diciembre de {Number(period) - 1}, el estado de resultados integral, el estado de cambios en el patrimonio y el estado de flujos de efectivo correspondientes al ejercicio terminado en esa fecha, así como las notas a los estados financieros.</p><p>En mi opinión, los estados financieros adjuntos, tomados de los libros de contabilidad, presentan razonablemente, en todos sus aspectos materiales, la situación financiera de <strong>{company.name}</strong> al 31 de diciembre de {Number(period) - 1}, de conformidad con el marco de información financiera aplicable en Colombia.</p><p className="report-section-title">Fundamento de la opinión</p><p>He llevado a cabo mi auditoría de conformidad con las Normas Internacionales de Auditoría (NIA) aceptadas en Colombia. Mi responsabilidad conforme a dichas normas se describe en la sección «Responsabilidades del revisor fiscal en relación con la auditoría de los estados financieros» de este informe.</p><p className="report-section-title">Responsabilidad de la administración</p><p>La administración es responsable de la preparación y presentación fiel de los estados financieros adjuntos de conformidad con el marco de información financiera aceptable en Colombia.</p><div className="signature-block"><span className="signature-line" /><strong>Revisor(a) fiscal</strong><span>Tarjeta profesional No. __________</span><span>AuditPro RF · Firma de auditoría</span></div></div><div className="report-footer"><span>{company.name} · NIT {company.nit}</span><span>Documento de demostración · AuditPro RF</span></div></article><aside className="report-sidebar"><section className="panel report-detail-panel"><h3>Datos del dictamen</h3><div className="report-detail-row"><span>Entidad</span><strong>{company.name}</strong></div><div className="report-detail-row"><span>NIT</span><strong>{company.nit}</strong></div><div className="report-detail-row"><span>Periodo auditado</span><strong>{Number(period) - 1}</strong></div><div className="report-detail-row"><span>Tipo de opinión</span><strong><span className="status-pill status-ready"><span /> Sin salvedades</span></strong></div></section><section className="panel report-disclaimer"><Icon name="lock" size={16} /><span><strong>Documento de demostración</strong><small>Completa la revisión profesional y los datos de identificación antes de emitir un dictamen oficial.</small></span></section><button className="button button-outline report-print" onClick={() => window.print()}><Icon name="download" size={15} /> Imprimir / Guardar PDF</button></aside></div>
    </>
    )
  }

  const renderFinancialReports = () => {
    const reportTitle = reportFrequency === 'annual'
      ? `Año terminado el 31 de diciembre de ${period}`
      : `${monthOptions.find(({ id }) => id === selectedMonth)?.label} ${period}`
    const incomeLines = (categories) => financialReports.incomeStatement.lines
      .filter((line) => categories.includes(line.category) && (line.code.trim() || line.name.trim()))
    const balanceLines = (categories) => financialReports.balanceSheet.lines
      .filter((line) => categories.includes(line.category) && (line.code.trim() || line.name.trim()))
    const renderAccountLines = (lines, emptyKey) => lines.length
      ? lines.map((line) => <tr key={line.id}><td><span className="report-account-code">{line.code || '—'}</span>{line.name || 'Cuenta sin nombre'}</td><td className="num-cell">{formatMoney(line.amount ?? 0)}</td></tr>)
      : [<tr key={emptyKey}><td className="financial-report-empty" colSpan="2">Sin cuentas clasificadas.</td></tr>]
    const renderReportTotal = (label, amount, emphasis = false) => <tr key={label} className={emphasis ? 'financial-report-total financial-report-total-emphasis' : 'financial-report-total'}><th>{label}</th><th className="num-cell">{formatMoney(amount)}</th></tr>
    const hasClassifiedAccounts = financialAccounts.some((account) =>
      account.code.trim() && account.name.trim() && account.category !== 'unclassified',
    )
    const reportWarnings = []
    if (!hasClassifiedAccounts) reportWarnings.push('Agrega cuentas, clasifícalas y registra los valores de cada mes; por ahora los estados mostrarán valores en cero.')
    if (financialReports.unclassifiedAccounts) reportWarnings.push(`${financialReports.unclassifiedAccounts} cuenta(s) están sin clasificar y no entran en los cálculos.`)
    if (financialReports.incomeStatement.missingValues) reportWarnings.push(`${financialReports.incomeStatement.missingValues} valor(es) mensuales de ingresos/costos/gastos están vacíos; se toman como cero.`)
    if (financialReports.balanceSheet.missingAccounts) reportWarnings.push(`${financialReports.balanceSheet.missingAccounts} cuenta(s) de balance no tienen saldo para el cierre seleccionado.`)
    if (financialReports.cashFlow.missingAccounts) reportWarnings.push('Faltan saldos de apertura o cierre en algunas cuentas; el flujo de efectivo calculado puede no conciliar.')
    const incomeStatementRows = [
      <tr key="income-group" className="financial-report-group"><th colSpan="2">Ingresos operacionales</th></tr>,
      ...renderAccountLines(incomeLines(['income']), 'empty-income'),
      renderReportTotal('Total ingresos operacionales', financialReports.incomeStatement.incomeTotal),
      <tr key="cost-group" className="financial-report-group"><th colSpan="2">Costos de ventas y servicios</th></tr>,
      ...renderAccountLines(incomeLines(['cost']), 'empty-cost'),
      renderReportTotal('Utilidad bruta', financialReports.incomeStatement.grossProfit, true),
      <tr key="operating-expense-group" className="financial-report-group"><th colSpan="2">Gastos operacionales</th></tr>,
      ...renderAccountLines(incomeLines(['operating_expense']), 'empty-operating-expenses'),
      renderReportTotal('Resultado operacional', financialReports.incomeStatement.operatingProfit),
      <tr key="other-income-group" className="financial-report-group"><th colSpan="2">Otros ingresos, gastos e impuestos</th></tr>,
      ...renderAccountLines(incomeLines(['other_income', 'financial_expense', 'other_expense', 'tax_expense']), 'empty-other-results'),
      renderReportTotal('Resultado antes de impuestos', financialReports.incomeStatement.profitBeforeTax),
      renderReportTotal('Impuesto a las ganancias', -financialReports.incomeStatement.taxes),
      renderReportTotal('Resultado neto del periodo', financialReports.incomeStatement.netIncome, true),
    ]
    const balanceSheetRows = [
      <tr key="assets-group" className="financial-report-group"><th colSpan="2">Activos</th></tr>,
      ...renderAccountLines(balanceLines(['cash', 'current_asset', 'noncurrent_asset']), 'empty-assets'),
      renderReportTotal('Total activos corrientes', financialReports.balanceSheet.currentAssets),
      renderReportTotal('Total activos no corrientes', financialReports.balanceSheet.noncurrentAssets),
      renderReportTotal('Total activos', financialReports.balanceSheet.totalAssets, true),
      <tr key="liabilities-group" className="financial-report-group"><th colSpan="2">Pasivos</th></tr>,
      ...renderAccountLines(balanceLines(['current_liability', 'noncurrent_liability']), 'empty-liabilities'),
      renderReportTotal('Total pasivos corrientes', financialReports.balanceSheet.currentLiabilities),
      renderReportTotal('Total pasivos no corrientes', financialReports.balanceSheet.noncurrentLiabilities),
      renderReportTotal('Total pasivos', financialReports.balanceSheet.totalLiabilities, true),
      <tr key="equity-group" className="financial-report-group"><th colSpan="2">Patrimonio</th></tr>,
      ...renderAccountLines(balanceLines(['equity']), 'empty-equity'),
      renderReportTotal('Patrimonio registrado', financialReports.balanceSheet.accountEquity),
      renderReportTotal('Resultado acumulado del ejercicio', financialReports.balanceSheet.netIncome),
      renderReportTotal('Total pasivo y patrimonio', financialReports.balanceSheet.totalLiabilitiesAndEquity, true),
      renderReportTotal('Diferencia de comprobación', financialReports.balanceSheet.difference),
    ]
    const cashFlowRows = [
      renderReportTotal('Resultado neto del periodo', financialReports.incomeStatement.netIncome),
      renderReportTotal('Ajustes por partidas no monetarias', financialReports.cashFlow.nonCashAdjustments),
      renderReportTotal('Cambios en cuentas de operación', financialReports.cashFlow.cashFromOperations - financialReports.incomeStatement.netIncome - financialReports.cashFlow.nonCashAdjustments),
      renderReportTotal('Flujo neto de actividades de operación', financialReports.cashFlow.cashFromOperations, true),
      renderReportTotal('Flujo neto de actividades de inversión', financialReports.cashFlow.investingChanges),
      renderReportTotal('Flujo neto de actividades de financiación', financialReports.cashFlow.financingChanges),
      renderReportTotal('Variación calculada del efectivo', financialReports.cashFlow.netCashFlow, true),
      renderReportTotal('Variación observada en cuentas de efectivo', financialReports.cashFlow.observedCashChange),
      renderReportTotal('Diferencia por conciliar', financialReports.cashFlow.reconciliationDifference),
    ]
    const equityChangesRows = [
      renderReportTotal('Patrimonio al inicio', financialReports.equityChanges.openingEquity),
      renderReportTotal('Aportes de capital', financialReports.equityChanges.contributions),
      renderReportTotal('Resultado neto del periodo', financialReports.equityChanges.netIncome),
      renderReportTotal('Distribuciones / dividendos', -financialReports.equityChanges.distributions),
      renderReportTotal('Otros cambios patrimoniales', financialReports.equityChanges.otherChanges),
      renderReportTotal('Patrimonio al cierre', financialReports.equityChanges.closingEquity, true),
    ]

    return <>
      <div className="page-intro"><div><div className="eyebrow"><span className="eyebrow-dot" /> ENTREGABLES <span className="eyebrow-separator">/</span> INFORMACIÓN FINANCIERA</div><h1>Informes financieros</h1><p>Prepara estados mensuales o anuales a partir de las cuentas clasificadas.</p></div><button className="button button-primary" onClick={() => window.print()}><Icon name="download" size={15} /> Imprimir / Guardar PDF</button></div>
      <section className="panel financial-report-controls">
        <label>Año<select className="select-control" value={period} onChange={(event) => updateWorkspace({ period: event.target.value })}>{fiscalYears.map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
        <label>Informe<select className="select-control" value={reportFrequency} onChange={(event) => setReportFrequency(event.target.value)}><option value="monthly">Mensual</option><option value="annual">Anual</option></select></label>
        <label>Mes<select className="select-control" value={selectedMonth} disabled={reportFrequency === 'annual'} onChange={(event) => setSelectedMonth(event.target.value)}>{monthOptions.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select></label>
        <span className="saved-badge"><Icon name="check" size={12} />Datos guardados en el expediente</span>
      </section>
      <div className="financial-report-draft-note" role="note"><Icon name="shield" size={15} /><span><strong>Borrador para revisión del auditor.</strong> Estos cálculos no sustituyen la validación contable, los soportes ni la aprobación profesional. El flujo de efectivo se estima por método indirecto según los cambios de saldos clasificados.</span></div>
      {reportWarnings.length > 0 && <section className="financial-report-warnings" role="status"><strong>Revisa la integridad de los datos</strong><ul>{reportWarnings.map((warning) => <li key={warning}>{warning}</li>)}</ul><button className="text-button" onClick={() => setActivePage('balances')}>Ir a captura mensual <Icon name="chevron" size={13} /></button></section>}
      <div className="reports-print-area">
        <header className="financial-report-cover"><span className="brand-symbol report-brand-symbol">a</span><div><strong>AuditPro RF · {company.name}</strong><span>NIT {company.nit} · {reportTitle}</span></div><span className="financial-report-draft-badge">BORRADOR</span></header>
        <section className="panel financial-report-section">
          <div className="financial-report-heading"><span>01 · RESULTADOS</span><h2>Estado de resultados</h2><p>{reportTitle} · valores en COP</p></div>
          <div className="table-scroll"><table className="data-table financial-report-table"><thead><tr><th>CUENTA / CONCEPTO</th><th className="num-cell">VALOR · COP</th></tr></thead><tbody>{incomeStatementRows}</tbody></table></div>
        </section>
        <section className="panel financial-report-section">
          <div className="financial-report-heading"><span>02 · POSICIÓN FINANCIERA</span><h2>Estado de situación financiera</h2><p>Corte al {monthOptions.find(({ id }) => id === String(financialReports.month).padStart(2, '0'))?.label} {period} · valores en COP</p></div>
          <div className="table-scroll"><table className="data-table financial-report-table"><thead><tr><th>CUENTA / CONCEPTO</th><th className="num-cell">VALOR · COP</th></tr></thead><tbody>{balanceSheetRows}</tbody></table></div>
          <p className="financial-report-footnote">La comprobación incorpora el resultado del periodo al patrimonio; confirma que no esté ya cerrado dentro de los saldos patrimoniales ingresados.</p>
        </section>
        <section className="panel financial-report-section">
          <div className="financial-report-heading"><span>03 · FLUJOS</span><h2>Estado de flujos de efectivo · método indirecto</h2><p>{reportTitle} · valores en COP</p></div>
          <div className="table-scroll"><table className="data-table financial-report-table"><thead><tr><th>CONCEPTO</th><th className="num-cell">VALOR · COP</th></tr></thead><tbody>{cashFlowRows}</tbody></table></div>
          <p className="financial-report-footnote">La conciliación depende de la clasificación de las cuentas y de que los saldos de apertura/cierre y los movimientos no monetarios estén completos.</p>
        </section>
        <section className="panel financial-report-section">
          <div className="financial-report-heading"><span>04 · CAMBIOS PATRIMONIALES</span><h2>Estado de cambios en el patrimonio</h2><p>{reportTitle} · valores en COP</p></div>
          <div className="table-scroll"><table className="data-table financial-report-table"><thead><tr><th>CONCEPTO</th><th className="num-cell">VALOR · COP</th></tr></thead><tbody>{equityChangesRows}</tbody></table></div>
        </section>
        <section className="panel financial-report-section">
          <div className="financial-report-heading"><span>05 · NOTAS Y ANEXOS</span><h2>Notas y documentos de soporte</h2><p>{company.name} · periodo {period}</p></div>
          <h3>Notas del auditor</h3><p className="financial-report-notes">{notes.trim() || 'No se han registrado notas de auditoría para este expediente.'}</p>
          <h3>Documentos anexos</h3>{documentItems.length ? <ul className="financial-report-list">{documentItems.map((document) => <li key={document.id}>{document.name} · {document.category}</li>)}</ul> : <p className="financial-report-notes">No hay documentos cargados en este expediente.</p>}
        </section>
        <section className="panel financial-report-section">
          <div className="financial-report-heading"><span>06 · CONTROL INTERNO</span><h2>Hallazgos y recomendaciones</h2><p>{activeFindings.length} hallazgo(s) registrados</p></div>
          {activeFindings.length ? <div className="financial-report-findings">{activeFindings.map((finding, index) => <article key={`${finding.title}-${index}`}><div><strong>{finding.title}</strong><span>{finding.account} · Riesgo {finding.risk}</span></div><p>{finding.recommendation}</p></article>)}</div> : <p className="financial-report-notes">No se han registrado hallazgos para este expediente.</p>}
          <footer className="financial-report-footer">Borrador interno generado el {new Date().toLocaleDateString('es-CO')}. Requiere revisión y aprobación profesional antes de ser presentado.</footer>
        </section>
      </div>
    </>
  }

  const renderPortal = () => {
    const visibleDocuments = documentItems.filter((document) =>
      (portalFilter === 'Todos' || document.category === portalFilter)
      && document.name.toLowerCase().includes(documentSearch.toLowerCase()),
    )
    return <>
      <div className="page-intro">
        <div><div className="eyebrow"><span className="eyebrow-dot" /> EXPEDIENTE <span className="eyebrow-separator">/</span> SOPORTES</div><h1>Documentos del expediente</h1><p>Organiza los archivos que te entregue {company.name}; los clientes no tienen acceso al sistema.</p></div>
        {canManageDocuments && <div className="document-upload-controls">
          <label className="select-control document-category-select">Categoría
            <select value={documentCategory} onChange={(event) => setDocumentCategory(event.target.value)}>
              {documentCategories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className={`button button-primary upload-label ${documentUploadStatus.startsWith('Subiendo') ? 'button-disabled' : ''}`}>
            <Icon name="upload" size={15} /> Subir documentos
            <input type="file" multiple accept={acceptedDocumentTypes} disabled={documentUploadStatus.startsWith('Subiendo')} onChange={handleDocumentUpload} />
          </label>
        </div>}
      </div>
      <section className="portal-welcome"><div className="portal-welcome-icon"><Icon name="folder" size={22} /></div><div><strong>{company.name}</strong><span>Los archivos se almacenan en PostgreSQL junto al expediente.</span></div><div className="portal-secure"><Icon name="lock" size={14} /> Solo auditor</div></section>
      <div className="document-prototype-note" role="note">{canManageDocuments ? 'Prototipo local: máximo 25 MB por archivo. Se aceptan PDF, Excel, CSV, Word, TXT y fotos PNG/JPG. Los datos no se extraen automáticamente; revisa los documentos y registra tus conclusiones manualmente. No expongas esta app a Internet.' : 'La carga y consulta de documentos está disponible únicamente para el auditor asignado.'}</div>
      {documentError && <div className="auth-error document-message" role="alert"><Icon name="shield" size={15} />{documentError}</div>}
      {documentUploadStatus && <div className="inline-success document-message"><Icon name="check" size={15} />{documentUploadStatus}</div>}
      <section className="panel documents-panel">
        <div className="panel-header documents-header">
          <div><h2>Archivos cargados</h2><p>{documentsLoading ? 'Cargando...' : `${documentItems.length} documentos en este expediente`}</p></div>
          <div className="document-actions">
            <label className="search-field"><Icon name="search" size={16} /><input placeholder="Buscar documento..." aria-label="Buscar documento" value={documentSearch} onChange={(event) => setDocumentSearch(event.target.value)} /></label>
            <select className="select-control filter-select" value={portalFilter} onChange={(event) => setPortalFilter(event.target.value)} aria-label="Filtrar por categoría"><option>Todos</option>{documentCategories.map((category) => <option key={category}>{category}</option>)}</select>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table document-table"><thead><tr><th>NOMBRE DEL ARCHIVO</th><th>CATEGORÍA</th><th>FECHA DE CARGA</th><th>TAMAÑO</th><th>ACCIÓN</th></tr></thead>
            <tbody>{visibleDocuments.map((document) => {
              const format = document.name.split('.').pop().slice(0, 4).toUpperCase()
              const downloadUrl = `/api/companies/${encodeURIComponent(company.id)}/documents/${encodeURIComponent(document.id)}/download`
              return <tr key={document.id}>
                <td><span className="document-file-icon file-blue">{format}</span><strong>{document.name}</strong></td>
                <td><span className="document-category">{document.category}</span></td>
                <td>{new Date(document.createdAt).toLocaleString('es-CO')}</td>
                <td className="muted-cell">{formatFileSize(document.fileSize)}</td>
                <td><a className="icon-button document-download" href={downloadUrl} download={document.name} aria-label={`Descargar ${document.name}`}><Icon name="download" size={16} /></a></td>
              </tr>
            })}</tbody>
          </table>
          {!documentsLoading && visibleDocuments.length === 0 && <div className="empty-state"><strong>{documentItems.length ? 'No hay documentos que coincidan con el filtro.' : 'Todavía no hay documentos en este expediente.'}</strong><span>Sube un balance, estados financieros o soportes para comenzar la revisión.</span></div>}
        </div>
        <div className="documents-footer"><span>Mostrando {visibleDocuments.length} de {documentItems.length} documentos</span><span>El contenido del archivo queda en la base de datos local.</span></div>
      </section>
    </>
  }

  const renderPage = () => {
    if (activePage === 'planeacion') return renderPlanning()
    if (activePage === 'balances') return renderBalances()
    if (activePage === 'hallazgos') return renderFindings()
    if (activePage === 'dictamen') return renderDictamen()
    if (activePage === 'informes') return renderFinancialReports()
    if (activePage === 'portal') return renderPortal()
    return renderDashboard()
  }

  const handleLogout = async () => {
    const saved = await flushPendingSaves()
    if (!saved) return
    try {
      await onLogout()
    } catch (error) {
      setSyncStatus('error')
      setSyncError(error.message)
    }
  }

  if (workspaceLoading) {
    return <main className="auth-loading"><span className="brand-symbol">a</span><strong>Cargando empresas y expedientes...</strong></main>
  }

  if (workspaceError) {
    return <main className="auth-loading"><span className="auth-error" role="alert">{workspaceError}</span><button className="button button-primary" onClick={() => { setWorkspaceLoading(true); setWorkspaceRetry((value) => value + 1) }}>Reintentar carga</button><button className="text-button" onClick={handleLogout}>Cerrar sesión</button></main>
  }

  const userInitials = user.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')

  return (
    <div className="app-shell min-h-screen">
      <aside className="sidebar">
        <div className="brand"><span className="brand-symbol">a</span><span className="brand-copy"><strong>auditpro<span>rf</span></strong><small>FISCAL & AUDITORÍA</small></span></div>
        <div className="company-select-wrap"><span className="nav-section-label company-label">EMPRESA ACTIVA</span><button className={`company-select ${companyMenu ? 'company-select-open' : ''}`} onClick={() => setCompanyMenu(!companyMenu)} aria-expanded={companyMenu}><span className={`company-avatar company-${company.color}`}>{company.initials}</span><span className="company-select-info"><strong>{company.name}</strong><small>NIT {company.nit}</small></span><Icon name="down" size={15} /></button>{companyMenu && <div className="company-menu">{companies.map((item) => <button className={`company-menu-item ${activeCompany === item.id ? 'company-menu-active' : ''}`} key={item.id} onClick={() => changeCompany(item.id)}><span className={`company-avatar company-${item.color}`}>{item.initials}</span><span><strong>{item.name}</strong><small>NIT {item.nit}</small></span>{activeCompany === item.id && <Icon name="check" size={15} />}</button>)}</div>}{canCreateCompany && <button className="company-create-button" onClick={() => { setCompanyFormError(''); setCompanyModalOpen(true) }}><Icon name="plus" size={14} /> Crear empresa</button>}</div>
        <nav className="sidebar-nav" aria-label="Navegación principal">{['GENERAL', 'AUDITORÍA', 'ENTREGABLES'].map((group) => <div className="nav-group" key={group}><span className="nav-section-label">{group}</span>{navigation.filter((item) => item.group === group).map((item) => <button className={`nav-item ${activePage === item.id ? 'nav-item-active' : ''}`} key={item.id} onClick={() => setActivePage(item.id)}><Icon name={item.icon} size={17} /><span>{item.label}</span>{item.tag && <small>{item.tag}</small>}</button>)}</div>)}</nav>
        <div className="sidebar-bottom"><div className="help-card"><span className="help-icon"><Icon name="spark" size={16} /></span><strong>¿Necesitas ayuda?</strong><span>Estamos aquí para ti.</span><button onClick={() => window.alert('El equipo de soporte se pondrá en contacto contigo.')}>Contactar soporte <Icon name="chevron" size={13} /></button></div><button className="profile-button" onClick={handleLogout} title="Cerrar sesión"><span className="profile-avatar">{userInitials}</span><span><strong>{user.name}</strong><small>Cerrar sesión</small></span><Icon name="dots" size={16} /></button></div>
      </aside>
      <main className="main-area">
        <header className="topbar"><div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{pageTitle}</strong></div><div className="topbar-actions"><span className="secure-label"><Icon name="lock" size={13} /> Entorno seguro</span><span className={`save-indicator ${syncStatus === 'error' ? 'save-indicator-error' : ''}`} title={syncError || 'Los cambios se sincronizan con PostgreSQL.'}><Icon name={syncStatus === 'error' ? 'shield' : 'check'} size={13} /> {persistenceLabel}</span><button className="icon-button notification-button" aria-label="Notificaciones" onClick={() => window.alert('No tienes notificaciones nuevas.')}><Icon name="bell" size={18} /><i /></button><span className="topbar-divider" /><span className="topbar-avatar">{userInitials}</span></div></header>
        <div className="content-area">{syncError && <div className="storage-error-banner" role="alert"><Icon name="shield" size={16} /><span>{syncError}</span><button className="button button-outline button-small" onClick={() => updateWorkspace({})}>Reintentar guardado</button></div>}{renderPage()}<footer className="app-footer"><span>© 2026 AuditPro RF · Revisoría fiscal con propósito</span><span>{syncStatus === 'error' ? 'Hay cambios pendientes de sincronización.' : 'Expediente sincronizado con PostgreSQL.'} <span className="footer-flag">●</span></span></footer></div>
      </main>
      {companyModalOpen && <div className="login-modal-backdrop">
        <section className="login-modal company-modal" role="dialog" aria-modal="true" aria-labelledby="create-company-title">
          <button className="login-modal-close" type="button" aria-label="Cerrar" onClick={() => setCompanyModalOpen(false)}><Icon name="close" size={17} /></button>
          <span className="auth-form-overline">GESTIÓN DEL EXPEDIENTE</span>
          <h2 id="create-company-title">Crear empresa</h2>
          <p className="auth-description">Registra la empresa y empieza a organizar los documentos que te entregue el cliente.</p>
          <form className="auth-form" onSubmit={handleCreateCompany}>
            <label>Razón social<input value={companyForm.name} onChange={(event) => setCompanyForm((current) => ({ ...current, name: event.target.value }))} autoComplete="organization" maxLength={150} required /></label>
            <label>NIT<input value={companyForm.nit} onChange={(event) => setCompanyForm((current) => ({ ...current, nit: event.target.value }))} inputMode="numeric" maxLength={30} placeholder="900.123.456-7" required /></label>
            {companyFormError && <div className="auth-error" role="alert"><Icon name="shield" size={15} />{companyFormError}</div>}
            <button className="button button-primary auth-submit" type="submit" disabled={companySaving}>{companySaving ? 'Creando empresa...' : 'Crear empresa'}</button>
          </form>
        </section>
      </div>}
    </div>
  )
}

export default App
