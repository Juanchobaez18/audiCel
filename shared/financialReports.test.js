import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildFinancialReports } from './financialReports.js'

const accounts = [
  {
    id: 'cash',
    code: '1105',
    name: 'Caja',
    category: 'cash',
    cashFlowGroup: 'exclude',
    equityMovement: 'retained',
    nonCash: false,
    monthlyValues: { '2025-12': 80, '2026-01': 100, '2026-02': 120, '2026-12': 130 },
  },
  {
    id: 'receivables',
    code: '1305',
    name: 'Clientes',
    category: 'current_asset',
    cashFlowGroup: 'operating',
    equityMovement: 'retained',
    nonCash: false,
    monthlyValues: { '2025-12': 30, '2026-01': 35, '2026-02': 40, '2026-12': 50 },
  },
  {
    id: 'payables',
    code: '2205',
    name: 'Proveedores',
    category: 'current_liability',
    cashFlowGroup: 'operating',
    equityMovement: 'retained',
    nonCash: false,
    monthlyValues: { '2025-12': 20, '2026-01': 25, '2026-02': 28, '2026-12': 35 },
  },
  {
    id: 'equity',
    code: '3105',
    name: 'Capital',
    category: 'equity',
    cashFlowGroup: 'financing',
    equityMovement: 'retained',
    nonCash: false,
    monthlyValues: { '2025-12': 90, '2026-01': 90, '2026-02': 90, '2026-12': 90 },
  },
  {
    id: 'distributions',
    code: '3705',
    name: 'Dividendos',
    category: 'equity',
    cashFlowGroup: 'financing',
    equityMovement: 'distribution',
    nonCash: false,
    monthlyValues: { '2025-12': 0, '2026-01': 25, '2026-02': 25, '2026-12': 25 },
  },
  {
    id: 'sales',
    code: '4135',
    name: 'Ventas',
    category: 'income',
    cashFlowGroup: 'exclude',
    equityMovement: 'retained',
    nonCash: false,
    monthlyValues: { '2026-01': 100, '2026-02': 150 },
  },
  {
    id: 'cost',
    code: '6135',
    name: 'Costo de ventas',
    category: 'cost',
    cashFlowGroup: 'exclude',
    equityMovement: 'retained',
    nonCash: false,
    monthlyValues: { '2026-01': 30, '2026-02': 40 },
  },
  {
    id: 'operating-expense',
    code: '5105',
    name: 'Gastos de personal',
    category: 'operating_expense',
    cashFlowGroup: 'exclude',
    equityMovement: 'retained',
    nonCash: false,
    monthlyValues: { '2026-01': 20, '2026-02': 35 },
  },
  {
    id: 'tax',
    code: '5405',
    name: 'Impuesto',
    category: 'tax_expense',
    cashFlowGroup: 'exclude',
    equityMovement: 'retained',
    nonCash: false,
    monthlyValues: { '2026-01': 5, '2026-02': 10 },
  },
]

test('calculates monthly statements and indirect cash flow', () => {
  const reports = buildFinancialReports(accounts, { year: '2026', month: '01', frequency: 'monthly' })

  assert.equal(reports.incomeStatement.grossProfit, 70)
  assert.equal(reports.incomeStatement.operatingProfit, 50)
  assert.equal(reports.incomeStatement.netIncome, 45)
  assert.equal(reports.balanceSheet.totalAssets, 135)
  assert.equal(reports.balanceSheet.totalEquity, 110)
  assert.equal(reports.balanceSheet.difference, 0)
  assert.equal(reports.cashFlow.netCashFlow, 20)
  assert.equal(reports.cashFlow.observedCashChange, 20)
  assert.equal(reports.cashFlow.reconciliationDifference, 0)
  assert.equal(reports.equityChanges.openingEquity, 90)
  assert.equal(reports.equityChanges.distributions, 25)
  assert.equal(reports.equityChanges.otherChanges, 0)
  assert.equal(reports.equityChanges.closingEquity, 110)
})

test('aggregates income statement flows for the full fiscal year', () => {
  const reports = buildFinancialReports(accounts, { year: '2026', month: '01', frequency: 'annual' })

  assert.equal(reports.incomeStatement.incomeTotal, 250)
  assert.equal(reports.incomeStatement.costOfSales, 70)
  assert.equal(reports.incomeStatement.operatingExpenses, 55)
  assert.equal(reports.incomeStatement.taxes, 15)
  assert.equal(reports.incomeStatement.netIncome, 110)
  assert.equal(reports.balanceSheet.totalAssets, 180)
  assert.equal(reports.balanceSheet.totalEquity, 175)
  assert.equal(reports.equityChanges.closingEquity, 175)
})

test('uses the preceding month as opening equity for monthly reports', () => {
  const reports = buildFinancialReports(accounts, { year: '2026', month: '02', frequency: 'monthly' })

  assert.equal(reports.equityChanges.openingEquity, 110)
  assert.equal(reports.equityChanges.closingEquity, 175)
  assert.equal(reports.incomeStatement.netIncome, 65)
})
