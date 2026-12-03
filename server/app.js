import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import cookieParser from 'cookie-parser'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { createDemoWorkspace, demoCompanies } from './demoData.js'
import { accountCategories, cashFlowGroups, equityMovementTypes } from '../shared/financialReports.js'

const sessionCookie = 'auditpro_session'
const sessionLifetimeSeconds = 60 * 60 * 12
const cookieOptions = (production) => ({
  httpOnly: true,
  secure: production,
  sameSite: 'strict',
  path: '/',
  maxAge: sessionLifetimeSeconds * 1000,
})

const registrationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
}).strict()

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
}).strict()

const companySchema = z.object({
  name: z.string().trim().min(2).max(150),
  nit: z.string().trim().min(3).max(30).regex(/^[\d.\-\s]+$/),
}).strict()

const documentCategorySchema = z.enum([
  'Contabilidad',
  'Estados financieros',
  'Tributario',
  'Soportes',
  'Societario',
  'Otros',
])

const maxDocumentSize = 25 * 1024 * 1024
const documentUploadParser = express.raw({
  type: 'application/octet-stream',
  limit: maxDocumentSize,
})
const documentTypes = {
  csv: { contentType: 'text/csv', signature: (content) => content.indexOf(0) === -1 },
  doc: { contentType: 'application/msword', signature: (content) => content.subarray(0, 8).equals(Buffer.from('D0CF11E0A1B11AE1', 'hex')) },
  docx: { contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', signature: (content) => content.subarray(0, 2).toString('ascii') === 'PK' },
  jpg: { contentType: 'image/jpeg', signature: (content) => content[0] === 0xff && content[1] === 0xd8 && content[2] === 0xff },
  jpeg: { contentType: 'image/jpeg', signature: (content) => content[0] === 0xff && content[1] === 0xd8 && content[2] === 0xff },
  pdf: { contentType: 'application/pdf', signature: (content) => content.subarray(0, 5).toString('ascii') === '%PDF-' },
  png: { contentType: 'image/png', signature: (content) => content.subarray(0, 8).equals(Buffer.from('89504E470D0A1A0A', 'hex')) },
  txt: { contentType: 'text/plain', signature: (content) => content.indexOf(0) === -1 },
  xls: { contentType: 'application/vnd.ms-excel', signature: (content) => content.subarray(0, 8).equals(Buffer.from('D0CF11E0A1B11AE1', 'hex')) },
  xlsx: { contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', signature: (content) => content.subarray(0, 2).toString('ascii') === 'PK' },
}

const findingSchema = z.object({
  title: z.string().trim().min(1).max(200),
  account: z.string().trim().min(1).max(120),
  risk: z.enum(['Alto', 'Medio', 'Bajo']),
  recommendation: z.string().trim().min(1).max(4000),
}).strict()

const findingFormSchema = z.object({
  title: z.string().max(200),
  account: z.string().max(120),
  risk: z.enum(['Alto', 'Medio', 'Bajo']),
  recommendation: z.string().max(4000),
}).strict()

const manualBalanceSchema = z.object({
  id: z.string().min(1).max(80),
  code: z.string().max(30),
  name: z.string().max(160),
  previous: z.number().int().min(Number.MIN_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER).nullable(),
  current: z.number().int().min(Number.MIN_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER).nullable(),
}).strict()

const financialAccountSchema = z.object({
  id: z.string().min(1).max(80),
  code: z.string().max(30),
  name: z.string().max(160),
  category: z.enum(accountCategories.map(({ id }) => id)),
  cashFlowGroup: z.enum(cashFlowGroups.map(({ id }) => id)),
  equityMovement: z.enum(equityMovementTypes.map(({ id }) => id)),
  nonCash: z.boolean(),
  monthlyValues: z.record(z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), z.number().int().min(Number.MIN_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER).nullable()),
}).strict()

export const workspaceSchema = z.object({
  version: z.literal(1),
  period: z.string().regex(/^(19|20|21)\d{2}$/),
  materialityBase: z.enum(['assets', 'income', 'equity']),
  materialityRate: z.union([z.literal(1), z.literal(2), z.literal(5)]),
  riskStatuses: z.record(z.string().max(100), z.boolean()),
  marks: z.record(z.string().max(160), z.boolean()),
  notes: z.string().max(50000),
  findings: z.array(findingSchema).max(500),
  findingForm: findingFormSchema,
  uploadedFiles: z.array(z.string().trim().min(1).max(255)).max(500),
  manualBalances: z.array(manualBalanceSchema)
    .max(500)
    .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length, 'Cada rubro debe tener un identificador único.')
    .optional(),
  financialAccounts: z.array(financialAccountSchema)
    .max(500)
    .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length, 'Cada cuenta debe tener un identificador único.')
    .optional(),
}).strict()

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos antes de volver a intentarlo.' },
})

function validationMessage(result) {
  return result.error.issues[0]?.message || 'Revisa la información enviada.'
}

function issueSession(response, user, jwtSecret, production) {
  const token = jwt.sign(
    { sub: user.id },
    jwtSecret,
    { expiresIn: sessionLifetimeSeconds, issuer: 'auditpro-rf', audience: 'auditpro-web' },
  )
  response.cookie(sessionCookie, token, cookieOptions(production))
}

function createAuthenticationMiddleware(jwtSecret) {
  return (request, response, next) => {
    const token = request.cookies[sessionCookie]
    if (!token) {
      return response.status(401).json({ error: 'Inicia sesión para continuar.' })
    }

    try {
      const payload = jwt.verify(token, jwtSecret, {
        issuer: 'auditpro-rf',
        audience: 'auditpro-web',
      })
      if (typeof payload === 'string' || typeof payload.sub !== 'string') {
        return response.status(401).json({ error: 'La sesión no es válida. Inicia sesión de nuevo.' })
      }
      request.user = { id: payload.sub }
      return next()
    } catch (error) {
      if (!(error instanceof jwt.JsonWebTokenError) && !(error instanceof jwt.TokenExpiredError)) {
        return next(error)
      }
      response.clearCookie(sessionCookie, { ...cookieOptions(process.env.NODE_ENV === 'production'), maxAge: undefined })
      return response.status(401).json({ error: 'La sesión expiró. Inicia sesión de nuevo.' })
    }
  }
}

export function createApp({ pool, jwtSecret, production = false }) {
  if (!pool) throw new Error('Se requiere una conexión PostgreSQL para iniciar la API.')
  if (typeof jwtSecret !== 'string' || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET debe tener al menos 32 caracteres.')
  }

  const app = express()
  const requireAuthentication = createAuthenticationMiddleware(jwtSecret)

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  app.get('/api/health', async (request, response, next) => {
    try {
      await pool.query('SELECT 1')
      response.json({ status: 'ok', database: 'connected' })
    } catch (error) {
      next(error)
    }
  })

  app.post('/api/auth/register', loginLimiter, async (request, response, next) => {
    const parsed = registrationSchema.safeParse(request.body)
    if (!parsed.success) {
      return response.status(400).json({ error: validationMessage(parsed) })
    }

    const { name, password } = parsed.data
    const email = parsed.data.email.toLowerCase()
    const passwordHash = await bcrypt.hash(password, 12)
    const user = { id: randomUUID(), name, email }
    const client = await pool.connect()

    try {
      await client.query('BEGIN')
      await client.query(
        'INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)',
        [user.id, user.name, user.email, passwordHash],
      )

      for (const company of demoCompanies) {
        await client.query(
          'INSERT INTO memberships (user_id, company_id, role) VALUES ($1, $2, $3)',
          [user.id, company.id, 'owner'],
        )
        await client.query(
          'INSERT INTO audit_workspaces (user_id, company_id, data) VALUES ($1, $2, $3::jsonb)',
          [user.id, company.id, JSON.stringify(createDemoWorkspace(company.id))],
        )
      }
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      if (error.code === '23505') {
        return response.status(409).json({ error: 'Ya existe una cuenta con ese correo electrónico.' })
      }
      return next(error)
    } finally {
      client.release()
    }

    issueSession(response, user, jwtSecret, production)
    return response.status(201).json({ user })
  })

  app.post('/api/auth/login', loginLimiter, async (request, response, next) => {
    const parsed = loginSchema.safeParse(request.body)
    if (!parsed.success) {
      return response.status(400).json({ error: validationMessage(parsed) })
    }

    try {
      const result = await pool.query(
        'SELECT id, name, email, password_hash FROM users WHERE lower(email) = $1',
        [parsed.data.email.toLowerCase()],
      )
      const account = result.rows[0]
      const passwordMatches = account
        ? await bcrypt.compare(parsed.data.password, account.password_hash)
        : false

      if (!passwordMatches) {
        return response.status(401).json({ error: 'Correo electrónico o contraseña incorrectos.' })
      }

      const user = { id: account.id, name: account.name, email: account.email }
      issueSession(response, user, jwtSecret, production)
      return response.json({ user })
    } catch (error) {
      return next(error)
    }
  })

  app.post('/api/auth/logout', (request, response) => {
    response.clearCookie(sessionCookie, {
      httpOnly: true,
      secure: production,
      sameSite: 'strict',
      path: '/',
    })
    response.status(204).end()
  })

  app.get('/api/auth/me', requireAuthentication, async (request, response, next) => {
    try {
      const result = await pool.query(
        'SELECT id, name, email FROM users WHERE id = $1',
        [request.user.id],
      )
      if (!result.rows[0]) {
        response.clearCookie(sessionCookie, {
          httpOnly: true,
          secure: production,
          sameSite: 'strict',
          path: '/',
        })
        return response.status(401).json({ error: 'La cuenta ya no está disponible.' })
      }
      return response.json({ user: result.rows[0] })
    } catch (error) {
      return next(error)
    }
  })

  app.use('/api', requireAuthentication)

  app.get('/api/companies', async (request, response, next) => {
    try {
      const result = await pool.query(
        `SELECT c.id, c.name, c.nit, c.metadata, m.role
         FROM companies c
         JOIN memberships m ON m.company_id = c.id
         WHERE m.user_id = $1
         ORDER BY c.name`,
        [request.user.id],
      )
      response.json({
        companies: result.rows.map(({ metadata, ...company }) => ({ ...company, ...metadata })),
      })
    } catch (error) {
      next(error)
    }
  })

  app.post('/api/companies', async (request, response, next) => {
    const parsed = companySchema.safeParse(request.body)
    if (!parsed.success) {
      return response.status(400).json({ error: validationMessage(parsed) })
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const auditor = await client.query(
        "SELECT 1 FROM memberships WHERE user_id = $1 AND role = 'auditor' LIMIT 1",
        [request.user.id],
      )
      if (!auditor.rows[0]) {
        await client.query('ROLLBACK')
        return response.status(403).json({ error: 'Solo el auditor puede crear empresas.' })
      }

      const id = randomUUID()
      const name = parsed.data.name
      const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0].toUpperCase()).join('')
      const metadata = {
        initials,
        color: 'blue',
        progress: 0,
        reconciliation: 'Pendiente',
        revenue: 0,
        expenses: 0,
        assets: 0,
        income: 0,
        equity: 0,
        balances: [0, 0, 0, 0, 0],
      }
      const company = await client.query(
        `INSERT INTO companies (id, name, nit, metadata)
         VALUES ($1, $2, $3, $4::jsonb)
         RETURNING id, name, nit, metadata`,
        [id, name, parsed.data.nit, JSON.stringify(metadata)],
      )
      await client.query(
        "INSERT INTO memberships (user_id, company_id, role) VALUES ($1, $2, 'auditor')",
        [request.user.id, id],
      )
      await client.query(
        'INSERT INTO audit_workspaces (user_id, company_id, data) VALUES ($1, $2, $3::jsonb)',
        [request.user.id, id, JSON.stringify(createDemoWorkspace(id))],
      )
      await client.query('COMMIT')
      return response.status(201).json({ company: { ...company.rows[0], ...company.rows[0].metadata, role: 'auditor' } })
    } catch (error) {
      await client.query('ROLLBACK')
      if (error.code === '23505') {
        return response.status(409).json({ error: 'Ya existe una empresa con ese NIT.' })
      }
      return next(error)
    } finally {
      client.release()
    }
  })

  app.get('/api/companies/:companyId/documents', async (request, response, next) => {
    try {
      const result = await pool.query(
        `SELECT d.id, d.original_filename AS name, d.category, d.content_type AS "contentType",
                d.file_size AS "fileSize", d.created_at AS "createdAt"
         FROM company_documents d
         JOIN memberships m ON m.company_id = d.company_id AND m.user_id = $2
         WHERE d.company_id = $1 AND m.role = 'auditor'
         ORDER BY d.created_at DESC`,
        [request.params.companyId, request.user.id],
      )
      const access = await pool.query(
        "SELECT 1 FROM memberships WHERE company_id = $1 AND user_id = $2 AND role = 'auditor' LIMIT 1",
        [request.params.companyId, request.user.id],
      )
      if (!access.rows[0]) {
        return response.status(404).json({ error: 'La empresa no existe o no tienes acceso.' })
      }
      return response.json({ documents: result.rows })
    } catch (error) {
      return next(error)
    }
  })

  app.post('/api/companies/:companyId/documents', documentUploadParser, async (request, response, next) => {
    try {
      const access = await pool.query(
        "SELECT 1 FROM memberships WHERE company_id = $1 AND user_id = $2 AND role = 'auditor' LIMIT 1",
        [request.params.companyId, request.user.id],
      )
      if (!access.rows[0]) {
        return response.status(404).json({ error: 'La empresa no existe o no tienes acceso.' })
      }
      if (!Buffer.isBuffer(request.body) || request.body.length === 0) {
        return response.status(400).json({ error: 'Selecciona un archivo para subir.' })
      }

      let requestedName
      try {
        requestedName = decodeURIComponent(request.get('x-file-name') || '')
      } catch {
        return response.status(400).json({ error: 'El nombre del archivo no es válido.' })
      }
      const originalFilename = requestedName.replace(/\\/g, '/').split('/').pop().trim()
      const hasControlCharacter = Array.from(originalFilename).some((character) => {
        const code = character.charCodeAt(0)
        return code <= 31 || code === 127
      })
      if (!originalFilename || originalFilename.length > 255 || hasControlCharacter) {
        return response.status(400).json({ error: 'El nombre del archivo no es válido.' })
      }

      const extension = originalFilename.split('.').pop().toLowerCase()
      const fileType = documentTypes[extension]
      if (!fileType) {
        return response.status(415).json({ error: 'Formato no permitido. Usa PDF, Excel, CSV, Word, TXT o imágenes PNG/JPG.' })
      }
      if (!fileType.signature(request.body)) {
        return response.status(415).json({ error: 'El contenido no coincide con el formato del archivo.' })
      }

      const categoryResult = documentCategorySchema.safeParse(request.get('x-document-category') || 'Otros')
      if (!categoryResult.success) {
        return response.status(400).json({ error: 'La categoría del documento no es válida.' })
      }

      const result = await pool.query(
        `INSERT INTO company_documents
          (id, company_id, uploaded_by, original_filename, category, content_type, file_size, content)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, original_filename AS name, category, content_type AS "contentType",
                   file_size AS "fileSize", created_at AS "createdAt"`,
        [
          randomUUID(),
          request.params.companyId,
          request.user.id,
          originalFilename,
          categoryResult.data,
          fileType.contentType,
          request.body.length,
          request.body,
        ],
      )
      return response.status(201).json({ document: result.rows[0] })
    } catch (error) {
      return next(error)
    }
  })

  app.get('/api/companies/:companyId/documents/:documentId/download', async (request, response, next) => {
    try {
      const result = await pool.query(
        `SELECT d.original_filename, d.content_type, d.file_size, d.content
         FROM company_documents d
         JOIN memberships m ON m.company_id = d.company_id AND m.user_id = $3
         WHERE d.company_id = $1 AND d.id = $2 AND m.role = 'auditor'`,
        [request.params.companyId, request.params.documentId, request.user.id],
      )
      const document = result.rows[0]
      if (!document) {
        return response.status(404).json({ error: 'El documento no existe o no tienes acceso.' })
      }
      response.set({
        'Content-Type': document.content_type,
        'Content-Length': document.file_size,
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(document.original_filename)}`,
        'X-Content-Type-Options': 'nosniff',
      })
      return response.send(document.content)
    } catch (error) {
      return next(error)
    }
  })

  app.get('/api/workspaces', async (request, response, next) => {
    try {
      const result = await pool.query(
        `SELECT company_id, data
         FROM audit_workspaces
         WHERE user_id = $1`,
        [request.user.id],
      )
      response.json({
        workspaces: Object.fromEntries(result.rows.map((row) => [row.company_id, row.data])),
      })
    } catch (error) {
      next(error)
    }
  })

  app.put('/api/companies/:companyId/workspace', async (request, response, next) => {
    const parsed = workspaceSchema.safeParse(request.body)
    if (!parsed.success) {
      return response.status(400).json({ error: validationMessage(parsed) })
    }

    try {
      const result = await pool.query(
        `INSERT INTO audit_workspaces (user_id, company_id, data, updated_at)
         SELECT $1, m.company_id, $3::jsonb, now()
         FROM memberships m
         WHERE m.user_id = $1 AND m.company_id = $2
         ON CONFLICT (user_id, company_id)
         DO UPDATE SET data = EXCLUDED.data, updated_at = now()
         RETURNING company_id, data, updated_at`,
        [request.user.id, request.params.companyId, JSON.stringify(parsed.data)],
      )
      if (!result.rows[0]) {
        return response.status(404).json({ error: 'La empresa no existe o no tienes acceso.' })
      }
      return response.json({ workspace: result.rows[0].data, updatedAt: result.rows[0].updated_at })
    } catch (error) {
      return next(error)
    }
  })

  app.use('/api', (request, response) => {
    response.status(404).json({ error: 'No se encontró el recurso solicitado.' })
  })

  app.use((error, request, response, next) => {
    if (response.headersSent) return next(error)
    if (error.type === 'entity.too.large') {
      return response.status(413).json({ error: 'El archivo supera el límite de 25 MB.' })
    }
    if (error instanceof SyntaxError && Object.hasOwn(error, 'body')) {
      return response.status(400).json({ error: 'El cuerpo de la solicitud no es un JSON válido.' })
    }
    console.error('Error en la API de AuditPro RF.', error)
    return response.status(500).json({ error: 'No se pudo completar la solicitud. Intenta de nuevo.' })
  })

  return app
}
