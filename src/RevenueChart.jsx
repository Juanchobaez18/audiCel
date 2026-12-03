import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

function RevenueChart({ data, formatMoney }) {
  return (
    <div className="revenue-chart" role="img" aria-label="Gráfico de barras de ingresos y gastos por mes">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} barGap={5}>
          <CartesianGrid stroke="#edf0f4" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#838d9c', fontSize: 10 }} dy={8} />
          <YAxis
            domain={[0, 6000]}
            ticks={[0, 1500, 3000, 4500, 6000]}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#9ba3b0', fontSize: 9 }}
            tickFormatter={(value) => `$${value / 1000}k`}
          />
          <Tooltip
            cursor={{ fill: '#f5f7fb' }}
            formatter={(value, name) => [formatMoney(Number(value) * 1000000), name === 'ingresos' ? 'Ingresos' : 'Gastos']}
            contentStyle={{ border: '1px solid #e8ebf0', borderRadius: 7, fontSize: 10, boxShadow: '0 4px 14px #17203312' }}
            labelStyle={{ color: '#475368', fontWeight: 600, marginBottom: 4 }}
          />
          <Bar dataKey="ingresos" name="ingresos" fill="#3974de" radius={[4, 4, 0, 0]} maxBarSize={23} />
          <Bar dataKey="gastos" name="gastos" fill="#adc0dc" radius={[4, 4, 0, 0]} maxBarSize={23} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default RevenueChart
