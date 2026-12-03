export const accountCategories = [
  { id: 'cash', label: 'Efectivo y equivalentes', statement: 'balance' },
  { id: 'current_asset', label: 'Activo corriente', statement: 'balance' },
  { id: 'noncurrent_asset', label: 'Activo no corriente', statement: 'balance' },
  { id: 'current_liability', label: 'Pasivo corriente', statement: 'balance' },
  { id: 'noncurrent_liability', label: 'Pasivo no corriente', statement: 'balance' },
  { id: 'equity', label: 'Patrimonio', statement: 'balance' },
  { id: 'income', label: 'Ingresos operacionales', statement: 'income' },
  { id: 'other_income', label: 'Otros ingresos', statement: 'income' },
  { id: 'cost', label: 'Costos de ventas/servicios', statement: 'income' },
  { id: 'operating_expense', label: 'Gastos operacionales', statement: 'income' },
  { id: 'financial_expense', label: 'Gastos financieros', statement: 'income' },
  { id: 'tax_expense', label: 'Impuesto a las ganancias', statement: 'income' },
  { id: 'other_expense', label: 'Otros gastos', statement: 'income' },
  { id: 'unclassified', label: 'Sin clasificar', statement: 'none' },
]

export const cashFlowGroups = [
  { id: 'operating', label: 'Operación' },
  { id: 'investing', label: 'Inversión' },
  { id: 'financing', label: 'Financiación' },
  { id: 'exclude', label: 'No aplica' },
]

export const equityMovementTypes = [
  { id: 'retained', label: 'Resultados acumulados / otros' },
  { id: 'contribution', label: 'Aportes de capital' },
  { id: 'distribution', label: 'Distribuciones / dividendos' },
]

export const monthOptions = [
  { id: '01', label: 'Enero' },
  { id: '02', label: 'Febrero' },
  { id: '03', label: 'Marzo' },
  { id: '04', label: 'Abril' },
  { id: '05', label: 'Mayo' },
  { id: '06', label: 'Junio' },
  { id: '07', label: 'Julio' },
  { id: '08', label: 'Agosto' },
  { id: '09', label: 'Septiembre' },
  { id: '10', label: 'Octubre' },
  { id: '11', label: 'Noviembre' },
  { id: '12', label: 'Diciembre' },
]

const balanceCategories = new Set([
  'cash',
  'current_asset',
  'noncurrent_asset',
  'current_liability',
  'noncurrent_liability',
  'equity',
])

const incomeCategories = new Set([
  'income',
  'other_income',
  'cost',
  'operating_expense',
  'financial_expense',
  'tax_expense',
  'other_expense',
])

const getMonthValue = (account, key) => {
  const value = account.monthlyValues?.[key]
  return Number.isSafeInteger(value) ? value : null
}

const sum = (values) => values.reduce((total, value) => total + value, 0)

const getPreviousMonthKey = (key) => {
  const [year, month] = key.split('-').map(Number)
  return month === 1
    ? `${year - 1}-12`
    : `${year}-${String(month - 1).padStart(2, '0')}`
}

export function buildFinancialReports(accounts, { year, month, frequency }) {
  const targetYear = Number(year)
  const targetMonth = String(month).padStart(2, '0')
  const selectedMonths = frequency === 'annual'
    ? monthOptions.map(({ id }) => id)
    : [targetMonth]
  const closingMonth = frequency === 'annual' ? '12' : targetMonth
  const closingKey = `${targetYear}-${closingMonth}`
  const openingKey = `${targetYear - 1}-12`
  const incomeAccounts = accounts.filter((account) => incomeCategories.has(account.category))
  const balanceAccounts = accounts.filter((account) => balanceCategories.has(account.category))
  const accountHasPeriodData = (account) => selectedMonths.some((selectedMonth) =>
    getMonthValue(account, `${targetYear}-${selectedMonth}`) !== null,
  )

  const flowAmount = (account) => sum(selectedMonths.map((selectedMonth) =>
    getMonthValue(account, `${targetYear}-${selectedMonth}`) ?? 0,
  ))
  const netIncomeForMonths = (months) => {
    const categoryAmount = (category) => sum(incomeAccounts
      .filter((account) => account.category === category)
      .map((account) => sum(months.map((selectedMonth) =>
        getMonthValue(account, `${targetYear}-${selectedMonth}`) ?? 0,
      ))))
    return categoryAmount('income') + categoryAmount('other_income')
      - categoryAmount('cost') - categoryAmount('operating_expense')
      - categoryAmount('financial_expense') - categoryAmount('other_expense')
      - categoryAmount('tax_expense')
  }
  const incomeLines = incomeAccounts.map((account) => ({
    id: account.id,
    code: account.code,
    name: account.name,
    category: account.category,
    amount: flowAmount(account),
  }))
  const incomeTotal = sum(incomeLines.filter((line) => line.category === 'income').map((line) => line.amount))
  const otherIncome = sum(incomeLines.filter((line) => line.category === 'other_income').map((line) => line.amount))
  const costOfSales = sum(incomeLines.filter((line) => line.category === 'cost').map((line) => line.amount))
  const operatingExpenses = sum(incomeLines.filter((line) => line.category === 'operating_expense').map((line) => line.amount))
  const financialExpenses = sum(incomeLines.filter((line) => line.category === 'financial_expense').map((line) => line.amount))
  const taxes = sum(incomeLines.filter((line) => line.category === 'tax_expense').map((line) => line.amount))
  const otherExpenses = sum(incomeLines.filter((line) => line.category === 'other_expense').map((line) => line.amount))
  const grossProfit = incomeTotal - costOfSales
  const operatingProfit = grossProfit - operatingExpenses
  const profitBeforeTax = operatingProfit + otherIncome - financialExpenses - otherExpenses
  const netIncome = profitBeforeTax - taxes
  const yearToDateMonths = monthOptions
    .filter(({ id }) => id <= closingMonth)
    .map(({ id }) => id)
  const yearToDateNetIncome = netIncomeForMonths(yearToDateMonths)
  const openingYearToDateNetIncome = frequency === 'annual'
    ? 0
    : netIncomeForMonths(yearToDateMonths.filter((selectedMonth) => selectedMonth < closingMonth))

  const closingLines = balanceAccounts.map((account) => ({
    id: account.id,
    code: account.code,
    name: account.name,
    category: account.category,
    amount: (() => {
      const value = getMonthValue(account, closingKey)
      return value !== null && account.category === 'equity' && account.equityMovement === 'distribution'
        ? -value
        : value
    })(),
  }))
  const totalAssets = sum(closingLines
    .filter((line) => ['cash', 'current_asset', 'noncurrent_asset'].includes(line.category))
    .map((line) => line.amount ?? 0))
  const currentAssets = sum(closingLines
    .filter((line) => ['cash', 'current_asset'].includes(line.category))
    .map((line) => line.amount ?? 0))
  const noncurrentAssets = totalAssets - currentAssets
  const totalLiabilities = sum(closingLines
    .filter((line) => ['current_liability', 'noncurrent_liability'].includes(line.category))
    .map((line) => line.amount ?? 0))
  const currentLiabilities = sum(closingLines
    .filter((line) => line.category === 'current_liability')
    .map((line) => line.amount ?? 0))
  const noncurrentLiabilities = totalLiabilities - currentLiabilities
  const accountEquity = sum(closingLines
    .filter((line) => line.category === 'equity')
    .map((line) => line.amount ?? 0))
  const totalEquity = accountEquity + yearToDateNetIncome

  const cashFlowMonths = selectedMonths.map((selectedMonth) => `${targetYear}-${selectedMonth}`)
  const equityOpeningKey = frequency === 'annual' ? openingKey : getPreviousMonthKey(closingKey)
  const cashFlowMissingAccounts = new Set()
  let operatingChanges = 0
  let investingChanges = 0
  let financingChanges = 0
  let nonCashAdjustments = 0
  let observedCashChange = 0

  for (const account of incomeAccounts) {
    if (!account.nonCash) continue
    const amount = flowAmount(account)
    nonCashAdjustments += ['income', 'other_income'].includes(account.category) ? -amount : amount
  }

  for (const account of balanceAccounts) {
    if (account.category === 'cash' || account.cashFlowGroup === 'exclude') continue
    for (const key of cashFlowMonths) {
      const currentValue = getMonthValue(account, key)
      const previousValue = getMonthValue(account, getPreviousMonthKey(key))
      if (currentValue === null && previousValue === null) continue
      if (currentValue === null || previousValue === null) cashFlowMissingAccounts.add(account.id)
      const difference = (currentValue ?? 0) - (previousValue ?? 0)
      const cashImpact = account.category === 'equity' && account.equityMovement === 'distribution'
        ? -difference
        : ['current_asset', 'noncurrent_asset'].includes(account.category)
          ? -difference
          : difference
      if (account.cashFlowGroup === 'operating') operatingChanges += cashImpact
      if (account.cashFlowGroup === 'investing') investingChanges += cashImpact
      if (account.cashFlowGroup === 'financing') financingChanges += cashImpact
    }
  }

  for (const account of balanceAccounts.filter((item) => item.category === 'cash')) {
    for (const key of cashFlowMonths) {
      const currentValue = getMonthValue(account, key)
      const previousValue = getMonthValue(account, getPreviousMonthKey(key))
      if (currentValue === null && previousValue === null) continue
      if (currentValue === null || previousValue === null) cashFlowMissingAccounts.add(account.id)
      observedCashChange += (currentValue ?? 0) - (previousValue ?? 0)
    }
  }

  const cashFromOperations = netIncome + nonCashAdjustments + operatingChanges
  const netCashFlow = cashFromOperations + investingChanges + financingChanges

  const openingEquityLines = balanceAccounts
    .filter((account) => account.category === 'equity')
    .map((account) => {
      const amount = getMonthValue(account, equityOpeningKey) ?? 0
      return account.equityMovement === 'distribution' ? -amount : amount
    })
  const closingEquityLines = closingLines
    .filter((line) => line.category === 'equity')
    .map((line) => line.amount)
  const openingEquity = sum(openingEquityLines.map((value) => value ?? 0))
  const openingEquityWithResults = openingEquity + openingYearToDateNetIncome
  const closingEquity = sum(closingEquityLines.map((value) => value ?? 0)) + yearToDateNetIncome
  let contributions = 0
  let distributions = 0
  for (const account of balanceAccounts.filter((item) => item.category === 'equity')) {
    for (const key of cashFlowMonths) {
      const currentValue = getMonthValue(account, key)
      const previousValue = getMonthValue(account, getPreviousMonthKey(key))
      if (currentValue === null && previousValue === null) continue
      const difference = (currentValue ?? 0) - (previousValue ?? 0)
      if (account.equityMovement === 'contribution') contributions += difference
      if (account.equityMovement === 'distribution') distributions += difference
    }
  }
  const otherEquityChanges = closingEquity - openingEquityWithResults - contributions + distributions - netIncome

  const missingIncomeAccounts = incomeAccounts.filter((account) => !accountHasPeriodData(account)).length
  const missingIncomeValues = incomeAccounts.reduce((missing, account) =>
    missing + selectedMonths.filter((selectedMonth) =>
      getMonthValue(account, `${targetYear}-${selectedMonth}`) === null,
    ).length,
  0)
  const missingBalanceAccounts = balanceAccounts.filter((account) =>
    getMonthValue(account, closingKey) === null,
  ).length
  const unclassifiedAccounts = accounts.filter((account) =>
    account.code.trim() || account.name.trim(),
  ).filter((account) => account.category === 'unclassified').length

  return {
    year: targetYear,
    frequency,
    month: Number(closingMonth),
    incomeStatement: {
      lines: incomeLines,
      incomeTotal,
      otherIncome,
      costOfSales,
      grossProfit,
      operatingExpenses,
      operatingProfit,
      financialExpenses,
      otherExpenses,
      profitBeforeTax,
      taxes,
      netIncome,
      missingAccounts: missingIncomeAccounts,
      missingValues: missingIncomeValues,
    },
    balanceSheet: {
      lines: closingLines,
      currentAssets,
      noncurrentAssets,
      totalAssets,
      currentLiabilities,
      noncurrentLiabilities,
      totalLiabilities,
      accountEquity,
      netIncome: yearToDateNetIncome,
      totalEquity,
      totalLiabilitiesAndEquity: totalLiabilities + totalEquity,
      difference: totalAssets - totalLiabilities - totalEquity,
      missingAccounts: missingBalanceAccounts,
    },
    cashFlow: {
      cashFromOperations,
      investingChanges,
      financingChanges,
      netCashFlow,
      observedCashChange,
      reconciliationDifference: observedCashChange - netCashFlow,
      nonCashAdjustments,
      missingAccounts: cashFlowMissingAccounts.size,
    },
    equityChanges: {
      openingEquity: openingEquityWithResults,
      contributions,
      netIncome,
      distributions,
      otherChanges: otherEquityChanges,
      closingEquity,
    },
    unclassifiedAccounts,
  }
}
