import { useState } from 'react'
import { useAuth } from '../hooks/useAuth.jsx'
import { createFamily, joinFamily, signOut } from '../lib/api'

export default function Setup() {
  const { user, refreshGroup } = useAuth()
  const [tab, setTab] = useState('create') // 'create' | 'join'
  const [familyName, setFamilyName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCreate = async () => {
    if (!familyName.trim()) return setError('Nama keluarga wajib diisi')
    setLoading(true); setError('')
    try {
      await createFamily(familyName.trim(), user.id)
      await refreshGroup()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async () => {
    if (!inviteCode.trim()) return setError('Kode undangan wajib diisi')
    setLoading(true); setError('')
    try {
      await joinFamily(inviteCode.trim().toUpperCase(), user.id)
      await refreshGroup()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-logo">👨‍👩‍👦</div>
      <div className="auth-title">Setup Keluarga</div>
      <div className="auth-subtitle">Buat atau gabung ke grup keluarga</div>

      <div className="auth-card">
        <div className="type-toggle" style={{ marginBottom: 20 }}>
          <button className={`type-btn ${tab === 'create' ? 'income' : ''}`} onClick={() => { setTab('create'); setError('') }}>
            ✨ Buat Grup Baru
          </button>
          <button className={`type-btn ${tab === 'join' ? 'income' : ''}`} onClick={() => { setTab('join'); setError('') }}>
            🔗 Gabung Grup
          </button>
        </div>

        {tab === 'create' ? (
          <div className="card">
            <div className="form-group">
              <label className="form-label">Nama keluarga</label>
              <input className="form-input" placeholder="contoh: Keluarga Budi" value={familyName}
                onChange={e => setFamilyName(e.target.value)} />
            </div>
            {error && <p className="form-error" style={{ marginBottom: 10 }}>{error}</p>}
            <button className="btn btn-primary btn-full" onClick={handleCreate} disabled={loading}>
              {loading ? <span className="spinner" /> : 'Buat Grup Keluarga'}
            </button>
          </div>
        ) : (
          <div className="card">
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
              Minta kode undangan dari anggota keluarga yang sudah punya akun.
            </p>
            <div className="form-group">
              <label className="form-label">Kode undangan (8 karakter)</label>
              <input className="form-input" placeholder="contoh: AB3C7X2Q" value={inviteCode}
                onChange={e => setInviteCode(e.target.value.toUpperCase())}
                style={{ fontFamily: 'monospace', letterSpacing: '0.15em', fontSize: 18 }} />
            </div>
            {error && <p className="form-error" style={{ marginBottom: 10 }}>{error}</p>}
            <button className="btn btn-primary btn-full" onClick={handleJoin} disabled={loading}>
              {loading ? <span className="spinner" /> : 'Gabung Grup'}
            </button>
          </div>
        )}

        <div className="auth-switch" style={{ marginTop: 20 }}>
          <button onClick={signOut} style={{ color: 'var(--text-muted)' }}>Keluar dari akun</button>
        </div>
      </div>
    </div>
  )
}
