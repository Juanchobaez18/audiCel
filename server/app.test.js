import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { DataType, newDb } from 'pg-mem'
import request from 'supertest'
import { createApp } from './app.js'
import { initializeDatabase } from './db.js'
import { createDemoWorkspace } from './demoData.js'

const database = newDb()
database.public.registerFunction({
  name: 'char_length',
  args: [DataType.text],
  returns: DataType.integer,
  implementation: (value) => value.length,
})
database.public.registerFunction({
  name: 'jsonb_typeof',
  args: [DataType.jsonb],
  returns: DataType.text,
  implementation: (value) => (Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value),
})
const { Pool } = database.adapters.createPg()
const pool = new Pool()
const app = createApp({
  pool,
  jwtSecret: 'test-secret-with-more-than-thirty-two-characters',
})
const firstAccount = request.agent(app)
const secondAccount = request.agent(app)
let createdCompanyId

before(async () => {
  await initializeDatabase(pool)
})

after(async () => {
  await pool.end()
})

test('autentica cuentas y mantiene sus espacios de trabajo aislados', async (t) => {
  await t.test('requiere sesión y valida el registro', async () => {
    const unauthenticated = await request(app).get('/api/companies')
    assert.equal(unauthenticated.status, 401)

    const invalidRegistration = await firstAccount.post('/api/auth/register').send({
      name: 'Ana',
      email: 'ana@example.com',
      password: 'corta',
    })
    assert.equal(invalidRegistration.status, 400)
  })

  await t.test('registra una cuenta y asigna empresas de demostración', async () => {
    const registration = await firstAccount.post('/api/auth/register').send({
      name: 'Ana Auditora',
      email: 'ana@example.com',
      password: 'una-clave-segura-123',
    })
    assert.equal(registration.status, 201)
    assert.equal(registration.body.user.email, 'ana@example.com')

    const companies = await firstAccount.get('/api/companies')
    assert.equal(companies.status, 200)
    assert.equal(companies.body.companies.length, 3)
  })

  await t.test('el auditor crea empresas y guarda documentos reales', async () => {
    const identity = await firstAccount.get('/api/auth/me')
    await pool.query(
      "UPDATE memberships SET role = 'auditor' WHERE user_id = $1",
      [identity.body.user.id],
    )

    const created = await firstAccount.post('/api/companies').send({
      name: 'Empresa de prueba manual',
      nit: '901.234.567-8',
    })
    assert.equal(created.status, 201)
    assert.equal(created.body.company.role, 'auditor')
    createdCompanyId = created.body.company.id

    const duplicateNit = await firstAccount.post('/api/companies').send({
      name: 'Otra empresa',
      nit: '901.234.567-8',
    })
    assert.equal(duplicateNit.status, 409)

    const pdf = Buffer.from('%PDF-1.7\nSoporte de auditoría')
    const upload = await firstAccount
      .post(`/api/companies/${createdCompanyId}/documents`)
      .set('Content-Type', 'application/octet-stream')
      .set('X-File-Name', encodeURIComponent('Balance de prueba.pdf'))
      .set('X-Document-Category', 'Contabilidad')
      .send(pdf)
    assert.equal(upload.status, 201)
    assert.equal(upload.body.document.name, 'Balance de prueba.pdf')
    assert.equal(upload.body.document.fileSize, pdf.length)

    const documents = await firstAccount.get(`/api/companies/${createdCompanyId}/documents`)
    assert.equal(documents.status, 200)
    assert.equal(documents.body.documents.length, 1)

    const downloaded = await firstAccount.get(
      `/api/companies/${createdCompanyId}/documents/${upload.body.document.id}/download`,
    )
    assert.equal(downloaded.status, 200)
    assert.deepEqual(downloaded.body, pdf)

    const invalidFormat = await firstAccount
      .post(`/api/companies/${createdCompanyId}/documents`)
      .set('Content-Type', 'application/octet-stream')
      .set('X-File-Name', 'program.exe')
      .send(Buffer.from('not an allowed document'))
    assert.equal(invalidFormat.status, 415)
  })

  await t.test('guarda expedientes y rechaza el acceso a empresas no asignadas', async () => {
    const companyId = 'inversiones-andinas'
    const manualBalances = [{
      id: 'balance-row-1',
      code: '1105',
      name: 'Caja',
      previous: 120000,
      current: 150000,
    }]
    const workspace = { ...createDemoWorkspace(companyId), notes: 'Conciliación revisada.', manualBalances }
    const saved = await firstAccount
      .put(`/api/companies/${companyId}/workspace`)
      .send(workspace)
    assert.equal(saved.status, 200)
    assert.equal(saved.body.workspace.notes, workspace.notes)
    assert.deepEqual(saved.body.workspace.manualBalances, manualBalances)

    const financialAccounts = [{
      id: 'financial-account-1',
      code: '4135',
      name: 'Ingresos operacionales',
      category: 'income',
      cashFlowGroup: 'exclude',
      equityMovement: 'retained',
      nonCash: false,
      monthlyValues: { '2026-01': 1250000 },
    }]
    const savedFinancialAccounts = await firstAccount
      .put(`/api/companies/${companyId}/workspace`)
      .send({ ...workspace, financialAccounts })
    assert.equal(savedFinancialAccounts.status, 200)
    assert.deepEqual(savedFinancialAccounts.body.workspace.financialAccounts, financialAccounts)

    const invalidFinancialAccount = {
      ...financialAccounts[0],
      monthlyValues: { '2026-13': 1250000 },
    }
    const invalidFinancialWorkspace = await firstAccount
      .put(`/api/companies/${companyId}/workspace`)
      .send({ ...workspace, financialAccounts: [invalidFinancialAccount] })
    assert.equal(invalidFinancialWorkspace.status, 400)

    const invalidBalance = await firstAccount
      .put(`/api/companies/${companyId}/workspace`)
      .send({ ...workspace, manualBalances: [{ ...manualBalances[0], current: '150000' }] })
    assert.equal(invalidBalance.status, 400)

    const unknownCompany = await firstAccount
      .put('/api/companies/no-autorizada/workspace')
      .send(workspace)
    assert.equal(unknownCompany.status, 404)

    const loaded = await firstAccount.get('/api/workspaces')
    assert.equal(loaded.body.workspaces[companyId].notes, workspace.notes)
  })

  await t.test('aísla los datos entre cuentas y permite iniciar/cerrar sesión', async () => {
    const registration = await secondAccount.post('/api/auth/register').send({
      name: 'Bruno Auditor',
      email: 'bruno@example.com',
      password: 'otra-clave-segura-456',
    })
    assert.equal(registration.status, 201)

    const forbiddenCompany = await secondAccount.post('/api/companies').send({
      name: 'No autorizada',
      nit: '900.000.000-0',
    })
    assert.equal(forbiddenCompany.status, 403)

    const forbiddenDocuments = await secondAccount.get(`/api/companies/${createdCompanyId}/documents`)
    assert.equal(forbiddenDocuments.status, 404)

    const otherWorkspace = await secondAccount.get('/api/workspaces')
    assert.equal(otherWorkspace.body.workspaces['inversiones-andinas'].notes, '')

    const login = request.agent(app)
    const loggedIn = await login.post('/api/auth/login').send({
      email: 'ANA@example.com',
      password: 'una-clave-segura-123',
    })
    assert.equal(loggedIn.status, 200)
    assert.equal((await login.get('/api/auth/me')).body.user.email, 'ana@example.com')

    assert.equal((await login.post('/api/auth/logout')).status, 204)
    assert.equal((await login.get('/api/auth/me')).status, 401)
  })
})
