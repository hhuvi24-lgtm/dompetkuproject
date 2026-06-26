import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth.jsx'
import { getBudgets, upsertBudget, deleteBudget, getTransactions } from '../lib/api'
import { formatRupiah, formatRupiahFull, getCurrentMonth, formatMonth, prevMonth, nextMonth, CATEGORIES, CATEGORY_ICONS } from '../lib/utils'

function BudgetModal({ onClose, onSave, groupId, month, existing }) {
  const [form, setForm] = useState({
    category: existing?.category || CATEGORIES[0],
    amount: existing?.amount || '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async () => {
    if (!form.amount || isNaN(form.amount)) return setError('Jumlah anggaran wajib diisi')
    setLoading(true); setError('')
    try {
      await upsertBudget({
        id: existing?.id,
        group_id: groupId,
        category: form.category,
        amount: parseInt(form.amount),
        month,
      })
      onSave(); onClose()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-handle" />
        <div className="modal-title">{existing ? 'Edit' : 'Tambah'} Budget</div>

        <div className="form-group">
          <label className="form-label">Kategori</label>
          <select className="form-select" value={form.category}
            onChange={e => setForm(f => ({ ...f, category: e.target.value }))} disabled={!!existing}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Anggaran bulan ini (Rp)</label>
          <input className="form-input" type="number" placeholder="0"
            value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
            style={{ fontSize: 20, fontWeight: 600 }} inputMode="numeric" />
        </div>

        {error && <p className="form-error" style={{ marginBottom: 10 }}>{error}</p>}
        <button className="btn btn-primary btn-full" onClick={handleSave} disabled={loading}>
          {loading ? <span className="spinner" /> : 'Simpan Budget'}
        </button>
      </div>
    </div>
  )
}

export default function Budget() {
  const { group } = useAuth()
  const [month, setMonth] = useState(getCurrentMonth())
  const [budgets, setBudgets] = useState([])
  const [spent, setSpent] = useState({})
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editTarget, setEditTarget] = useState(null)

  const load = async () => {
    if (!group) return
    setLoading(true)
    try {
      const [buds, txs] = await Promise.all([
        getBudgets(group.id, month),
        getTransactions(group.id, month),
      ])
      setBudgets(buds)
      const spentMap = {}
      txs.filter(t => t.type === 'expense').forEach(t => {
        spentMap[t.category] = (spentMap[t.category] || 0) + t.amount
      })
      setSpent(spentMap)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [group, month])

  const handleDelete = async (id) => {
    if (!confirm('Hapus budget ini?')) return
    await deleteBudget(id)
    load()
  }

  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0)
  const totalSpent = budgets.reduce((s, b) => s + (spent[b.category] || 0), 0)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div className="page-title">Budget</div>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditTarget(null); setShowModal(true) }}>+ Tambah</button>
      </div>

      <div className="month-nav">
        <button onClick={() => setMonth(prevMonth(month))}>‹</button>
        <span className="month-label">{formatMonth(month)}</span>
        <button onClick={() => setMonth(nextMonth(month))}>›</button>
      </div>

      {totalBudget > 0 && (
        <div className="card">
          <div className="card-title">Ringkasan budget</div>
          <div className="metric-grid">
            <div className="metric">
              <div className="metric-label">Total budget</div>
              <div className="metric-value balance">{formatRupiah(totalBudget)}</div>
            </div>
            <div className="metric">
              <div className="metric-label">Terpakai</div>
              <div className="metric-value expense">{formatRupiah(totalSpent)}</div>
            </div>
            <div className="metric">
              <div className="metric-label">Sisa</div>
              <div className={`metric-value ${totalBudget - totalSpent >= 0 ? 'income' : 'expense'}`}>
                {formatRupiah(totalBudget - totalSpent)}
              </div>
            </div>
          </div>
          <div className="progress-bar" style={{ height: 8 }}>
            <div className={`progress-fill ${
              totalSpent / totalBudget >= 1 ? 'over' : totalSpent / totalBudget >= 0.8 ? 'warn' : 'safe'
            }`} style={{ width: `${Math.min(100, Math.round(totalSpent / totalBudget * 100))}%` }} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 5, textAlign: 'right' }}>
            {Math.round(totalSpent / totalBudget * 100)}% terpakai
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Memuat...</div>
      ) : budgets.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🎯</div>
          <div className="empty-state-text">Belum ada budget bulan ini.<br />Tap "+ Tambah" untuk mulai.</div>
        </div>
      ) : (
        <div className="card">
          {budgets.map(b => {
            const used = spent[b.category] || 0
            const pct = Math.min(100, Math.round(used / b.amount * 100))
            const cls = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'safe'
            return (
              <div key={b.id} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                  <span style={{ fontSize: 14, fontWeight: 500 }}>
                    {CATEGORY_ICONS[b.category] || '📦'} {b.category}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {formatRupiah(used)} / {formatRupiah(b.amount)}
                    </span>
                    {pct >= 100 && <span className="badge badge-red">Over!</span>}
                    {pct >= 80 && pct < 100 && <span className="badge badge-orange">Hampir habis</span>}
                  </div>
                </div>
                <div className="progress-bar">
                  <div className={`progress-fill ${cls}`} style={{ width: `${pct}%` }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{pct}% terpakai</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => { setEditTarget(b); setShowModal(true) }}
                      style={{ fontSize: 12, color: 'var(--blue)', background: 'none', border: 'none', cursor: 'pointer' }}>
                      Edit
                    </button>
                    <button onClick={() => handleDelete(b.id)}
                      style={{ fontSize: 12, color: 'var(--red)', background: 'none', border: 'none', cursor: 'pointer' }}>
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showModal && (
        <BudgetModal
          groupId={group.id}
          month={month}
          existing={editTarget}
          onClose={() => setShowModal(false)}
          onSave={load}
        />
      )}
    </div>
  )
}
