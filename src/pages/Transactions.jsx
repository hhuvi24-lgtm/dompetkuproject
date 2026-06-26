import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth.jsx'
import { getTransactions, addTransaction, deleteTransaction } from '../lib/api'
import { formatRupiah, formatDate, getCurrentMonth, formatMonth, prevMonth, nextMonth, CATEGORIES, CATEGORY_ICONS } from '../lib/utils'

function TransactionModal({ onClose, onSave, groupId, userId }) {
  const [type, setType] = useState('expense')
  const [form, setForm] = useState({
    description: '', amount: '', category: 'Makan & Minum', date: new Date().toISOString().slice(0, 10)
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSave = async () => {
    if (!form.amount || isNaN(form.amount)) return setError('Jumlah wajib diisi')
    setLoading(true); setError('')
    try {
      await addTransaction({
        group_id: groupId,
        user_id: userId,
        type,
        amount: parseInt(form.amount),
        category: form.category,
        description: form.description || null,
        date: form.date,
      })
      onSave()
      onClose()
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
        <div className="modal-title">Tambah Transaksi</div>

        <div className="type-toggle">
          <button className={`type-btn ${type === 'income' ? 'income' : ''}`} onClick={() => setType('income')}>
            ↓ Pemasukan
          </button>
          <button className={`type-btn ${type === 'expense' ? 'expense' : ''}`} onClick={() => setType('expense')}>
            ↑ Pengeluaran
          </button>
        </div>

        <div className="form-group">
          <label className="form-label">Jumlah (Rp)</label>
          <input className="form-input" type="number" placeholder="0" value={form.amount} onChange={set('amount')}
            style={{ fontSize: 20, fontWeight: 600 }} inputMode="numeric" />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Kategori</label>
            <select className="form-select" value={form.category} onChange={set('category')}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Tanggal</label>
            <input className="form-input" type="date" value={form.date} onChange={set('date')} />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Keterangan (opsional)</label>
          <input className="form-input" placeholder="contoh: Makan siang di warteg" value={form.description} onChange={set('description')} />
        </div>

        {error && <p className="form-error" style={{ marginBottom: 10 }}>{error}</p>}

        <button className="btn btn-primary btn-full" onClick={handleSave} disabled={loading}>
          {loading ? <span className="spinner" /> : 'Simpan Transaksi'}
        </button>
      </div>
    </div>
  )
}

export default function Transactions() {
  const { group, user } = useAuth()
  const [month, setMonth] = useState(getCurrentMonth())
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter] = useState('all') // 'all' | 'income' | 'expense'

  const load = async () => {
    if (!group) return
    setLoading(true)
    try {
      const data = await getTransactions(group.id, month)
      setTransactions(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [group, month])

  const handleDelete = async (id) => {
    if (!confirm('Hapus transaksi ini?')) return
    await deleteTransaction(id)
    load()
  }

  const filtered = transactions.filter(t => filter === 'all' || t.type === filter)
  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div className="page-title">Transaksi</div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ Tambah</button>
      </div>

      <div className="month-nav">
        <button onClick={() => setMonth(prevMonth(month))}>‹</button>
        <span className="month-label">{formatMonth(month)}</span>
        <button onClick={() => setMonth(nextMonth(month))}>›</button>
      </div>

      <div className="metric-grid">
        <div className="metric">
          <div className="metric-label">Pemasukan</div>
          <div className="metric-value income">{formatRupiah(income)}</div>
        </div>
        <div className="metric">
          <div className="metric-label">Pengeluaran</div>
          <div className="metric-value expense">{formatRupiah(expense)}</div>
        </div>
        <div className="metric">
          <div className="metric-label">Selisih</div>
          <div className={`metric-value ${income - expense >= 0 ? 'balance' : 'expense'}`}>
            {formatRupiah(income - expense)}
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="type-toggle" style={{ marginBottom: 12 }}>
        {['all', 'income', 'expense'].map(f => (
          <button key={f} className={`type-btn ${filter === f ? (f === 'expense' ? 'expense' : 'income') : ''}`}
            onClick={() => setFilter(f)}>
            {f === 'all' ? 'Semua' : f === 'income' ? '↓ Pemasukan' : '↑ Pengeluaran'}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Memuat...</div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📭</div>
          <div className="empty-state-text">Belum ada transaksi</div>
        </div>
      ) : (
        <div className="card">
          <div className="tx-list">
            {filtered.map(tx => (
              <div key={tx.id} className="tx-item" onDoubleClick={() => handleDelete(tx.id)}>
                <div className={`tx-icon ${tx.type}`}>{CATEGORY_ICONS[tx.category] || '📦'}</div>
                <div className="tx-info">
                  <div className="tx-name">{tx.description || tx.category}</div>
                  <div className="tx-meta">{tx.category} · {tx.profiles?.name} · {formatDate(tx.date)}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className={`tx-amount ${tx.type}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatRupiah(tx.amount)}
                  </div>
                  <button onClick={() => handleDelete(tx.id)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 16, padding: '2px 4px' }}>
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showModal && (
        <TransactionModal
          groupId={group.id}
          userId={user.id}
          onClose={() => setShowModal(false)}
          onSave={load}
        />
      )}
    </div>
  )
}
