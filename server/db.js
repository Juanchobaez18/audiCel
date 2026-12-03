import { readFile } from 'node:fs/promises'
import pg from 'pg'
import { demoCompanies } from './demoData.js'

const { Pool } = pg

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
})

export async function initializeDatabase(database = pool) {
  for (const migrationName of ['001_initial.sql', '002_company_documents.sql']) {
    const migration = await readFile(new URL(`./migrations/${migrationName}`, import.meta.url), 'utf8')
    await database.query(migration)
  }

  for (const { id, name, nit, ...metadata } of demoCompanies) {
    await database.query(
      `INSERT INTO companies (id, name, nit, metadata)
       VALUES ($1, $2, $3, $4::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [id, name, nit, JSON.stringify(metadata)],
    )
  }
}
