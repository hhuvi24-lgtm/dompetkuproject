export const CATEGORIES = [
  'Makan & Minum',
  'Transportasi',
  'Tagihan',
  'Belanja',
  'Hiburan',
  'Kesehatan',
  'Pendidikan',
  'Gaji',
  'Bisnis',
  'Lainnya',
]

export const CATEGORY_ICONS = {
  'Makan & Minum': '🍽️',
  'Transportasi': '🚗',
  'Tagihan': '💡',
  'Belanja': '🛍️',
  'Hiburan': '🎮',
  'Kesehatan': '❤️',
  'Pendidikan': '📚',
  'Gaji': '💼',
  'Bisnis': '📈',
  'Lainnya': '📦',
}

export const CHART_COLORS = [
  '#185FA5', '#0F6E56', '#BA7517', '#993C1D',
  '#6B3FA0', '#0E7490', '#854F0B', '#1D9E75',
]

export function formatRupiah(amount) {
  if (!amount && amount !== 0) return 'Rp 0'
  if (amount >= 1_000_000_000) return `Rp ${(amount / 1_000_000_000).toFixed(1)} M`
  if (amount >= 1_000_000) return `Rp ${(amount / 1_000_000).toFixed(1)} jt`
  if (amount >= 1_000) return `Rp ${Math.round(amount / 1_000)} rb`
  return `Rp ${amount.toLocaleString('id-ID')}`
}

export function formatRupiahFull(amount) {
  return `Rp ${(amount || 0).toLocaleString('id-ID')}`
}

export function getCurrentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function formatMonth(month) {
  const [year, m] = month.split('-')
  const names = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']
  return `${names[parseInt(m) - 1]} ${year}`
}

export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function prevMonth(month) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 2, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function nextMonth(month) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
