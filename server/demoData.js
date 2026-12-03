export const demoCompanies = [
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

export function createDemoWorkspace(companyId) {
  return {
    version: 1,
    period: '2026',
    materialityBase: 'assets',
    materialityRate: 1,
    riskStatuses: {},
    marks: {},
    notes: '',
    findings: demoFindings[companyId] || [],
    findingForm: {
      title: '',
      account: 'Efectivo y equivalentes',
      risk: 'Medio',
      recommendation: '',
    },
    uploadedFiles: [],
    manualBalances: [{
      id: 'manual-balance-1',
      code: '',
      name: '',
      previous: null,
      current: null,
    }],
  }
}
