import { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth.jsx'
import { updateProfile, getGroupMembers, signOut } from '../lib/api'

export default function Settings() {
  const { user, profile, group, refreshProfile } = useAuth()
  const [members, setMembers] = useState([])
  const [form, setForm] = useState({ name: '', wa_number: '', wa_apikey: '' })
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (profile) {
      setForm({
        name: profile.name || '',
        wa_number: profile.wa_number || '',
        wa_apikey: profile.wa_apikey || '',
      })
    }
  }, [profile])

  useEffect(() => {
    if (group) {
      getGroupMembers(group.id).then(setMembers)
    }
  }, [group])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSave = async () => {
    setLoading(true)
    try {
      await updateProfile(user.id, form)
      await refreshProfile()
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (e) {
      alert(e.message)
    } finally {
      setLoading(false)
    }
  }

  const copyInviteCode = () => {
    navigator.clipboard.writeText(group?.invite_code || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const testWA = async () => {
    if (!form.wa_number || !form.wa_apikey) {
      return alert('Isi nomor WA dan API key CallMeBot dulu')
    }
    const msg = encodeURIComponent('✅ DompetKu: Notifikasi WhatsApp berhasil terhubung!')
    const url = `https://api.callmebot.com/whatsapp.php?phone=${form.wa_number}&text=${msg}&apikey=${form.wa_apikey}`
    window.open(url, '_blank')
  }

  return (
    <div>
      <div className="page-title" style={{ marginBottom: 16 }}>Pengaturan</div>

      {/* Grup keluarga */}
      <div className="card">
        <div className="card-title">Grup keluarga</div>
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Nama grup</div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>{group?.name}</div>
        </div>
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 6 }}>Kode undangan</div>
          <div className="invite-code">{group?.invite_code}</div>
          <button className="btn btn-ghost btn-full btn-sm" style={{ marginTop: 8 }} onClick={copyInviteCode}>
            {copied ? '✅ Tersalin!' : '📋 Salin kode undangan'}
          </button>
        </div>

        <div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>Anggota ({members.length})</div>
          {members.map(m => (
            <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div style={{
                width: 34, height: 34, borderRadius: '50%', background: 'var(--blue-light)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 14, fontWeight: 600, color: 'var(--blue)',
              }}>
                {m.name?.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{m.name} {m.id === user.id ? '(Kamu)' : ''}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {m.wa_number ? `📱 ${m.wa_number}` : 'WA belum diatur'}
                </div>
              </div>
              <span className={`badge ${m.role === 'admin' ? 'badge-blue' : 'badge-green'}`}>
                {m.role === 'admin' ? 'Admin' : 'Member'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Profil */}
      <div className="card">
        <div className="card-title">Profil kamu</div>
        <div className="form-group">
          <label className="form-label">Nama</label>
          <input className="form-input" value={form.name} onChange={set('name')} />
        </div>
      </div>

      {/* WhatsApp CallMeBot */}
      <div className="card">
        <div className="card-title">Notifikasi WhatsApp</div>
        <div style={{
          background: 'var(--blue-light)', border: '0.5px solid var(--blue)',
          borderRadius: 'var(--radius-sm)', padding: '10px 12px', marginBottom: 14, fontSize: 13,
        }}>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Cara aktivasi CallMeBot (gratis):</div>
          <ol style={{ paddingLeft: 16, color: 'var(--text-muted)', lineHeight: 1.7 }}>
            <li>Simpan nomor <strong>+34 644 59 82 07</strong> di kontakmu</li>
            <li>Kirim pesan: <strong>I allow callmebot to send me messages</strong></li>
            <li>Salin API key dari balasan bot ke kolom di bawah</li>
          </ol>
        </div>

        <div className="form-group">
          <label className="form-label">Nomor WhatsApp kamu (format internasional)</label>
          <input className="form-input" placeholder="contoh: 628123456789" value={form.wa_number} onChange={set('wa_number')} />
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
            Awali dengan 62 (tanpa + dan spasi)
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">API Key CallMeBot</label>
          <input className="form-input" placeholder="contoh: 1234567" value={form.wa_apikey} onChange={set('wa_apikey')} />
        </div>

        <button className="btn btn-ghost btn-full btn-sm" style={{ marginBottom: 10 }} onClick={testWA}>
          📲 Test kirim pesan WA
        </button>
      </div>

      <button className="btn btn-primary btn-full" onClick={handleSave} disabled={loading}>
        {loading ? <span className="spinner" /> : saved ? '✅ Tersimpan!' : 'Simpan Perubahan'}
      </button>

      <div className="divider" style={{ margin: '20px 0' }} />

      <button className="btn btn-ghost btn-full" onClick={() => { if (confirm('Yakin keluar?')) signOut() }}
        style={{ color: 'var(--red)', borderColor: 'var(--red)' }}>
        Keluar dari akun
      </button>
    </div>
  )
}
