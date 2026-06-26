import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth.jsx'
import { getSummary } from '../lib/api'
import { formatRupiah, formatRupiahFull, getCurrentMonth, formatMonth, prevMonth, nextMonth, CATEGORY_ICONS, CHART_COLORS } from '../lib/utils'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts'

export default function Dashboard() {
  const { group, profile } = useAuth()
  const [month, setMonth] = useState(getCurrentMonth())
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!group) return
    setLoading(true)
    getSummary(group.id, month)
      .then(setData)
      .finally(() => setLoading(false))
  }, [group, month])

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 11) return 'Selamat pagi'
    if (h < 15) return 'Selamat siang'
    if (h < 18) return 'Selamat sore'
    return 'Selamat malam'
  }

  // Expense by category
  const categoryData = data
    ? Object.entries(
        data.transactions
          .filter(t => t.type === 'expense')
          .reduce((acc, t) => {
            acc[t.category] = (acc[t.category] || 0) + t.amount
            return acc
          }, {})
      )
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
    : []

  // Daily balance trend (simplified: cumulative by date)
  const dailyData = data
    ? (() => {
        const byDate = {}
        data.transactions.forEach(t => {
          const d = t.date
          if (!byDate[d]) byDate[d] = 0
          byDate[d] += t.type === 'income' ? t.amount : -t.amount
        })
        let cumulative = 0
        return Object.entries(byDate)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, delta]) => {
            cumulative += delta
            return { date: date.slice(8), amount: cumulative }
          })
      })()
    : []

  return (
    <div>
      <div className="page-header">
        <div className="page-title">{greeting()}, {profile?.name?.split(' ')[0]} 👋</div>
        <div className="page-subtitle">{group?.name}</div>
      </div>

      <div className="month-nav">
        <button onClick={() => setMonth(prevMonth(month))}>‹</button>
        <span className="month-label">{formatMonth(month)}</span>
        <button onClick={() => setMonth(nextMonth(month))}>›</button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Memuat data...</div>
      ) : (
        <>
          <div className="metric-grid">
            <div className="metric">
              <div className="metric-label">Pemasukan</div>
              <div className="metric-value income">{formatRupiah(data?.income)}</div>
            </div>
            <div className="metric">
              <div className="metric-label">Pengeluaran</div>
              <div className="metric-value expense">{formatRupiah(data?.expense)}</div>
            </div>
            <div className="metric">
              <div className="metric-label">Saldo</div>
              <div className="metric-value balance">{formatRupiah(data?.balance)}</div>
            </div>
          </div>

          {dailyData.length > 1 && (
            <div className="card">
              <div className="card-title">Tren saldo bulan ini</div>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={dailyData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E7E3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#888780' }} />
                  <YAxis tickFormatter={v => formatRupiah(v)} tick={{ fontSize: 10, fill: '#888780' }} width={60} />
                  <Tooltip formatter={v => formatRupiahFull(v)} labelFormatter={l => `Tgl ${l}`} />
                  <Line type="monotone" dataKey="amount" stroke="#185FA5" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {categoryData.length > 0 && (
            <div className="card">
              <div className="card-title">Pengeluaran per kategori</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <ResponsiveContainer width={120} height={120}>
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" cx="50%" cy="50%" outerRadius={55} innerRadius={30}>
                      {categoryData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={v => formatRupiahFull(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ flex: 1 }}>
                  {categoryData.slice(0, 5).map((c, i) => (
                    <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 2, background: CHART_COLORS[i % CHART_COLORS.length], display: 'inline-block' }} />
                        {CATEGORY_ICONS[c.name] || '📦'} {c.name}
                      </span>
                      <span style={{ fontWeight: 500 }}>{formatRupiah(c.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Recent transactions */}
          {data?.transactions?.length > 0 && (
            <div className="card">
              <div className="card-title">Transaksi terbaru</div>
              <div className="tx-list">
                {data.transactions.slice(0, 5).map(tx => (
                  <div key={tx.id} className="tx-item">
                    <div className={`tx-icon ${tx.type}`}>{CATEGORY_ICONS[tx.category] || '📦'}</div>
                    <div className="tx-info">
                      <div className="tx-name">{tx.description || tx.category}</div>
                      <div className="tx-meta">{tx.category} · {tx.profiles?.name}</div>
                    </div>
                    <div className={`tx-amount ${tx.type}`}>
                      {tx.type === 'income' ? '+' : '-'}{formatRupiah(tx.amount)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(!data || data.transactions.length === 0) && (
            <div className="empty-state">
              <div className="empty-state-icon">📭</div>
              <div className="empty-state-text">Belum ada transaksi bulan ini</div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
