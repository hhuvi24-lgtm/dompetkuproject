import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth.jsx'
import { getDebts, addDebt, updateDebt, deleteDebt } from '../lib/api'
import { formatRupiah, formatRupiahFull } from '../lib/utils'

function DebtModal({ onClose, onSave, groupId, existing }) {
  const [form, setForm] = useState({
    name: existing?.name || '',
    total_amount: existing?.total_amount || '',
    remaining: existing?.remaining || '',
    monthly_payment: existing?.monthly_payment || '',
    due_date: existing?.due_date || '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSave = async () => {
    if (!form.name || !form.total_amount || !form.monthly_payment) {
      return setError('Nama, total hutang, dan cicilan wajib diisi')
    }
    setLoading(true); setError('')
    try {
      const payload = {
        group_id: groupId,
        name: form.name,
        total_amount: parseInt(form.total_amount),
        remaining: parseInt(form.remaining || form.total_amount),
        monthly_payment: parseInt(form.monthly_payment),
        due_date: form.due_date || null,
      }
      if (existing) {
        await updateDebt(existing.id, payload)
      } else {
        await addDebt(payload)
      }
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
        <div className="modal-title">{existing ? 'Edit' : 'Tambah'} Hutang / Cicilan</div>

        <div className="form-group">
          <label className="form-label">Nama hutang</label>
          <input className="form-input" placeholder="contoh: KPR Rumah, Cicilan HP" value={form.name} onChange={set('name')} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Total hutang (Rp)</label>
            <input className="form-input" type="number" placeholder="0" value={form.total_amount} onChange={set('total_amount')} inputMode="numeric" />
          </div>
          <div className="form-group">
            <label className="form-label">Sisa hutang (Rp)</label>
            <input className="form-input" type="number" placeholder="0" value={form.remaining} onChange={set('remaining')} inputMode="numeric" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Cicilan/bulan (Rp)</label>
            <input className="form-input" type="number" placeholder="0" value={form.monthly_payment} onChange={set('monthly_payment')} inputMode="numeric" />
          </div>
          <div className="form-group">
            <label className="form-label">Perkiraan lunas</label>
            <input className="form-input" type="month" value={form.due_date} onChange={set('due_date')} />
          </div>
        </div>

        {error && <p className="form-error" style={{ marginBottom: 10 }}>{error}</p>}
        <button className="btn btn-primary btn-full" onClick={handleSave} disabled={loading}>
          {loading ? <span className="spinner" /> : 'Simpan'}
        </button>
      </div>
    </div>
  )
}

export default function Debts() {
  const { group } = useAuth()
  const [debts, setDebts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editTarget, setEditTarget] = useState(null)

  const load = async () => {
    if (!group) return
    setLoading(true)
    try {
      setDebts(await getDebts(group.id))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [group])

  const handleDelete = async (id) => {
    if (!confirm('Tandai hutang ini sebagai lunas?')) return
    await deleteDebt(id)
    load()
  }

  const totalRemaining = debts.reduce((s, d) => s + d.remaining, 0)
  const totalMonthly = debts.reduce((s, d) => s + d.monthly_payment, 0)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div className="page-title">Hutang & Cicilan</div>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditTarget(null); setShowModal(true) }}>+ Tambah</button>
      </div>

      {debts.length > 0 && (
        <div className="metric-grid-2">
          <div className="metric">
            <div className="metric-label">Total sisa hutang</div>
            <div className="metric-value expense">{formatRupiah(totalRemaining)}</div>
          </div>
          <div className="metric">
            <div className="metric-label">Cicilan/bulan</div>
            <div className="metric-value warn">{formatRupiah(totalMonthly)}</div>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Memuat...</div>
      ) : debts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🎉</div>
          <div className="empty-state-text">Tidak ada hutang aktif.<br />Kalau ada, tap "+ Tambah" untuk mencatat.</div>
        </div>
      ) : (
        <div className="card">
          {debts.map(d => {
            const pct = Math.min(100, Math.round((1 - d.remaining / d.total_amount) * 100))
            return (
              <div key={d.id} className="debt-item">
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{d.name}</span>
                    <span className="badge badge-red">{formatRupiah(d.remaining)} sisa</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                    Cicilan: {formatRupiah(d.monthly_payment)}/bln
                    {d.due_date && ` · Lunas: ${d.due_date}`}
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill safe" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    {pct}% terbayar · Total: {formatRupiah(d.total_amount)}
                  </div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                    <button onClick={() => { setEditTarget(d); setShowModal(true) }}
                      style={{ fontSize: 12, color: 'var(--blue)', background: 'none', border: 'none', cursor: 'pointer' }}>
                      ✏️ Edit
                    </button>
                    <button onClick={() => handleDelete(d.id)}
                      style={{ fontSize: 12, color: 'var(--green)', background: 'none', border: 'none', cursor: 'pointer' }}>
                      ✅ Tandai Lunas
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showModal && (
        <DebtModal
          groupId={group.id}
          existing={editTarget}
          onClose={() => setShowModal(false)}
          onSave={load}
        />
      )}
    </div>
  )
}
