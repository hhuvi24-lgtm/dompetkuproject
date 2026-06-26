import { useState } from 'react'
import { signIn, signUp } from '../lib/api'

export default function Login() {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async () => {
    setError('')
    if (!form.email || !form.password) return setError('Email dan password wajib diisi')
    if (mode === 'register' && !form.name) return setError('Nama wajib diisi')
    setLoading(true)
    try {
      if (mode === 'login') {
        await signIn(form.email, form.password)
      } else {
        await signUp(form.email, form.password, form.name)
      }
    } catch (e) {
      setError(e.message || 'Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-logo">💰</div>
      <div className="auth-title">DompetKu</div>
      <div className="auth-subtitle">Keuangan keluarga, satu aplikasi</div>

      <div className="auth-card card">
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
          {mode === 'login' ? 'Masuk ke akun' : 'Buat akun baru'}
        </h2>

        {mode === 'register' && (
          <div className="form-group">
            <label className="form-label">Nama lengkap</label>
            <input className="form-input" placeholder="contoh: Budi Santoso" value={form.name} onChange={set('name')} />
          </div>
        )}
        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="form-input" type="email" placeholder="email@kamu.com" value={form.email} onChange={set('email')} />
        </div>
        <div className="form-group">
          <label className="form-label">Password</label>
          <input className="form-input" type="password" placeholder="minimal 6 karakter" value={form.password} onChange={set('password')}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
        </div>

        {error && <p className="form-error" style={{ marginBottom: 10 }}>{error}</p>}

        <button className="btn btn-primary btn-full" onClick={handleSubmit} disabled={loading}>
          {loading ? <span className="spinner" /> : mode === 'login' ? 'Masuk' : 'Daftar'}
        </button>
      </div>

      <div className="auth-switch">
        {mode === 'login' ? (
          <>Belum punya akun? <button onClick={() => { setMode('register'); setError('') }}>Daftar sekarang</button></>
        ) : (
          <>Sudah punya akun? <button onClick={() => { setMode('login'); setError('') }}>Masuk</button></>
        )}
      </div>
    </div>
  )
}
