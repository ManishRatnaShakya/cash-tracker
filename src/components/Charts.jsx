import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { money, moneyCompact, monthLabel } from '../lib/format.js'

const axisTick = { fill: 'var(--text-secondary)', fontSize: 12 }
const axisLine = { stroke: 'var(--axis)' }

function TooltipBox({ title, rows, currency }) {
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{title}</div>
      {rows.map((r) => (
        <div className="chart-tooltip-row" key={r.label}>
          {r.color && <span className="swatch" style={{ background: r.color }} />}
          <span className="chart-tooltip-label">{r.label}</span>
          <span className="chart-tooltip-value">{money(r.value, currency)}</span>
        </div>
      ))}
    </div>
  )
}

function Legend({ items }) {
  return (
    <ul className="legend">
      {items.map((i) => (
        <li key={i.label}>
          <span className={`swatch ${i.line ? 'line' : ''}`} style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  )
}

export function CashFlowChart({ data, currency }) {
  return (
    <section className="card chart-card" aria-labelledby="cashflow-title">
      <div className="chart-head">
        <h2 className="card-title" id="cashflow-title">
          Money in vs out
        </h2>
        <Legend
          items={[
            { label: 'Money in', color: 'var(--income)' },
            { label: 'Money out', color: 'var(--expense)' },
          ]}
        />
      </div>
      <div className="chart-body">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="month" tickFormatter={(m) => monthLabel(m)} tick={axisTick} axisLine={axisLine} tickLine={false} />
            <YAxis
              tickFormatter={(v) => moneyCompact(v, currency)}
              tick={axisTick}
              axisLine={false}
              tickLine={false}
              width={64}
            />
            <Tooltip
              cursor={{ fill: 'var(--hover-wash)' }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <TooltipBox
                    title={monthLabel(label, true)}
                    currency={currency}
                    rows={[
                      { label: 'Money in', value: payload[0].payload.income, color: 'var(--income)' },
                      { label: 'Money out', value: payload[0].payload.expense, color: 'var(--expense)' },
                      { label: 'Net', value: payload[0].payload.net },
                    ]}
                  />
                ) : null
              }
            />
            <Bar dataKey="income" name="Money in" fill="var(--income)" radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="expense" name="Money out" fill="var(--expense)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

export function BalanceChart({ data, currency }) {
  const hasNegative = data.some((d) => d.balance < 0)
  return (
    <section className="card chart-card" aria-labelledby="balance-title">
      <div className="chart-head">
        <h2 className="card-title" id="balance-title">
          Balance over time
        </h2>
        <span className="chart-sub">End of each month</span>
      </div>
      <div className="chart-body">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--balance)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--balance)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="month" tickFormatter={(m) => monthLabel(m)} tick={axisTick} axisLine={axisLine} tickLine={false} />
            <YAxis
              tickFormatter={(v) => moneyCompact(v, currency)}
              tick={axisTick}
              axisLine={false}
              tickLine={false}
              width={64}
            />
            {hasNegative && <ReferenceLine y={0} stroke="var(--axis)" />}
            <Tooltip
              cursor={{ stroke: 'var(--axis)', strokeWidth: 1 }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <TooltipBox
                    title={monthLabel(label, true)}
                    currency={currency}
                    rows={[{ label: 'Balance', value: payload[0].payload.balance, color: 'var(--balance)' }]}
                  />
                ) : null
              }
            />
            <Area
              type="monotone"
              dataKey="balance"
              stroke="var(--balance)"
              strokeWidth={2}
              fill="url(#balanceFill)"
              dot={data.length <= 12 ? { r: 3, strokeWidth: 2, fill: 'var(--surface-1)' } : false}
              activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--surface-1)', fill: 'var(--balance)' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

export function CategoryChart({ data, currency }) {
  const MAX = 8
  const rows =
    data.length > MAX
      ? [
          ...data.slice(0, MAX - 1),
          { category: 'Everything else', amount: data.slice(MAX - 1).reduce((s, d) => s + d.amount, 0) },
        ]
      : data
  const total = data.reduce((s, d) => s + d.amount, 0)
  return (
    <section className="card chart-card" aria-labelledby="category-title">
      <div className="chart-head">
        <h2 className="card-title" id="category-title">
          Spending by category
        </h2>
        <span className="chart-sub">{money(total, currency)} total</span>
      </div>
      {rows.length === 0 ? (
        <p className="empty">No spending in this period.</p>
      ) : (
        <div className="chart-body" style={{ height: Math.max(160, rows.length * 38 + 16) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" barCategoryGap={6} margin={{ top: 0, right: 72, left: 0, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="category"
                tick={{ fill: 'var(--text-primary)', fontSize: 13 }}
                axisLine={false}
                tickLine={false}
                width={110}
              />
              <Tooltip
                cursor={{ fill: 'var(--hover-wash)' }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipBox
                      title={payload[0].payload.category}
                      currency={currency}
                      rows={[
                        { label: 'Spent', value: payload[0].payload.amount, color: 'var(--expense)' },
                      ]}
                    />
                  ) : null
                }
              />
              <Bar
                dataKey="amount"
                fill="var(--expense)"
                radius={[0, 4, 4, 0]}
                maxBarSize={22}
                label={{
                  position: 'right',
                  fill: 'var(--text-secondary)',
                  fontSize: 12,
                  formatter: (v) => `${total ? Math.round((v / total) * 100) : 0}%`,
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
