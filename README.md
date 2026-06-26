# 💰 DompetKu

Aplikasi keuangan keluarga berbasis web. Dibangun dengan React + Supabase + CallMeBot WhatsApp.

## Fitur
- 📊 Dashboard dengan grafik pemasukan & pengeluaran
- 💸 Catat transaksi pemasukan & pengeluaran
- 🎯 Budget per kategori dengan progress bar
- 💳 Manajemen hutang & cicilan
- 👨‍👩‍👦 Akun grup keluarga (suami & istri dalam satu workspace)
- 📱 Notifikasi WhatsApp otomatis via CallMeBot (gratis)

---

## Setup

### 1. Clone & Install

```bash
git clone https://github.com/username/dompetku.git
cd dompetku
npm install
```

### 2. Buat project di Supabase

- Buka [supabase.com](https://supabase.com)
- Buat project baru
- Catat **Project URL** dan **Anon Key** dari Settings > API

### 3. Jalankan SQL di Supabase

Buka **SQL Editor** di Supabase Dashboard, jalankan file `supabase/schema.sql`.

Lalu aktifkan extension **pg_net**:
- Database > Extensions > cari "pg_net" > Enable

### 4. Konfigurasi environment

```bash
cp .env.example .env
```

Edit file `.env`:
```
VITE_SUPABASE_URL=https://xxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 5. Jalankan aplikasi

```bash
npm run dev
```

Buka [http://localhost:5173](http://localhost:5173)

---

## Setup Notifikasi WhatsApp (CallMeBot)

Setiap anggota keluarga yang ingin menerima notifikasi perlu aktivasi sekali:

1. Simpan nomor **+34 644 59 82 07** di kontak HP
2. Kirim pesan: `I allow callmebot to send me messages`
3. Salin API key dari balasan bot
4. Masukkan nomor WA dan API key di halaman **Pengaturan** aplikasi

---

## Deploy ke Vercel (Gratis)

1. Push ke GitHub
2. Buka [vercel.com](https://vercel.com) → New Project → pilih repo ini
3. Tambahkan Environment Variables (sama seperti `.env`)
4. Deploy!

Setelah deploy, tambahkan URL Vercel ke Supabase:
- Authentication > URL Configuration > Site URL

---

## Tech Stack

| Layer | Teknologi |
|---|---|
| Frontend | React 18 + Vite |
| Routing | React Router v6 |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Charts | Recharts |
| Notif WA | CallMeBot API (gratis) |
| Hosting | Vercel (gratis) |

---

## Roadmap ke Mobile App

1. **PWA** — tambah `manifest.json` → bisa install ke homescreen HP (paling cepat)
2. **React Native + Expo** → publish ke Play Store & App Store
