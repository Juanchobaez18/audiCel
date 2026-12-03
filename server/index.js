import 'dotenv/config'
import { createApp } from './app.js'
import { initializeDatabase, pool } from './db.js'

const port = Number(process.env.PORT || 3001)

try {
  if (!process.env.DATABASE_URL) {
    throw new Error('Falta DATABASE_URL. Copia .env.example a .env y configura PostgreSQL.')
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Configura JWT_SECRET con al menos 32 caracteres aleatorios.')
  }

  await initializeDatabase()
  const app = createApp({
    pool,
    jwtSecret: process.env.JWT_SECRET,
    production: process.env.NODE_ENV === 'production',
  })
  const server = app.listen(port, () => {
    console.log(`API de AuditPro RF disponible en http://localhost:${port}`)
  })

  const shutdown = () => {
    server.close(async () => {
      await pool.end()
      process.exit(0)
    })
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
} catch (error) {
  console.error('No se pudo iniciar el backend de AuditPro RF.', error)
  await pool.end()
  process.exitCode = 1
}
