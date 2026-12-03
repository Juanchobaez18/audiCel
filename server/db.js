import { readFile } from 'node:fs/promises'
import pg from 'pg'

const { Pool } = pg

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
})

export async function initializeDatabase(database = pool) {
  for (const migrationName of ['001_initial.sql', '002_company_documents.sql', '003_remove_demo_companies.sql']) {
    const migration = await readFile(new URL(`./migrations/${migrationName}`, import.meta.url), 'utf8')
    await database.query(migration)
  }
}
