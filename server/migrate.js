import 'dotenv/config'
import { initializeDatabase, pool } from './db.js'

try {
  if (!process.env.DATABASE_URL) {
    throw new Error('Configura DATABASE_URL antes de ejecutar las migraciones.')
  }
  await initializeDatabase()
  console.log('Esquema de AuditPro RF actualizado correctamente.')
} catch (error) {
  console.error('No se pudo actualizar la base de datos.', error)
  process.exitCode = 1
} finally {
  await pool.end()
}
