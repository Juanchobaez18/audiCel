import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import cookieParser from 'cookie-parser'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { createDemoWorkspace, demoCompanies } from './demoData.js'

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

export const workspaceSchema = z.object({
  version: z.literal(1),
  period: z.enum(['2025', '2026']),
  materialityBase: z.enum(['assets', 'income', 'equity']),
  materialityRate: z.union([z.literal(1), z.literal(2), z.literal(5)]),
  riskStatuses: z.record(z.string().max(100), z.boolean()),
  marks: z.record(z.string().max(160), z.boolean()),
  notes: z.string().max(50000),
  findings: z.array(findingSchema).max(500),
  findingForm: findingFormSchema,
  uploadedFiles: z.array(z.string().trim().min(1).max(255)).max(500),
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
    if (error instanceof SyntaxError && Object.hasOwn(error, 'body')) {
      return response.status(400).json({ error: 'El cuerpo de la solicitud no es un JSON válido.' })
    }
    console.error('Error en la API de AuditPro RF.', error)
    return response.status(500).json({ error: 'No se pudo completar la solicitud. Intenta de nuevo.' })
  })

  return app
}
