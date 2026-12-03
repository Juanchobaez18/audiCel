export function createWorkspace() {
  return {
    version: 1,
    period: '2026',
    materialityBase: 'assets',
    materialityRate: 1,
    riskStatuses: {},
    marks: {},
    notes: '',
    findings: [],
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
