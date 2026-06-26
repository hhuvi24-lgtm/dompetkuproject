import { supabase } from './supabase'

// ── Auth ──────────────────────────────────────────────────
export const signUp = async (email, password, name) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  })
  if (error) throw error
  // Buat profil setelah register
  if (data.user) {
    await supabase.from('profiles').insert({
      id: data.user.id,
      name,
    })
  }
  return data
}

export const signIn = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data
}

export const signOut = () => supabase.auth.signOut()

export const getSession = () => supabase.auth.getSession()

// ── Profil ────────────────────────────────────────────────
export const getProfile = async (userId) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  if (error) throw error
  return data
}

export const updateProfile = async (userId, updates) => {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
  if (error) throw error
}

// ── Grup Keluarga ─────────────────────────────────────────
export const createFamily = async (name, userId) => {
  const { data, error } = await supabase
    .from('family_groups')
    .insert({ name, created_by: userId })
    .select()
    .single()
  if (error) throw error

  await supabase.from('group_members').insert({
    group_id: data.id,
    user_id: userId,
    role: 'admin',
  })
  return data
}

export const joinFamily = async (inviteCode, userId) => {
  const { data: group, error: findErr } = await supabase
    .from('family_groups')
    .select('id, name')
    .eq('invite_code', inviteCode)
    .single()
  if (findErr || !group) throw new Error('Kode undangan tidak ditemukan')

  const { error } = await supabase.from('group_members').insert({
    group_id: group.id,
    user_id: userId,
    role: 'member',
  })
  if (error) throw error
  return group
}

export const getMyGroup = async (userId) => {
  const { data, error } = await supabase
    .from('group_members')
    .select('role, family_groups(id, name, invite_code, created_by)')
    .eq('user_id', userId)
    .single()
  if (error) return null
  return { ...data.family_groups, role: data.role }
}

export const getGroupMembers = async (groupId) => {
  const { data, error } = await supabase
    .from('group_members')
    .select('role, profiles(id, name, wa_number)')
    .eq('group_id', groupId)
  if (error) throw error
  return data.map(d => ({ ...d.profiles, role: d.role }))
}

// ── Transaksi ─────────────────────────────────────────────
export const getTransactions = async (groupId, month) => {
  const start = `${month}-01`
  const end = `${month}-31`
  const { data, error } = await supabase
    .from('transactions')
    .select('*, profiles(name)')
    .eq('group_id', groupId)
    .gte('date', start)
    .lte('date', end)
    .order('date', { ascending: false })
  if (error) throw error
  return data
}

export const addTransaction = async (tx) => {
  const { data, error } = await supabase
    .from('transactions')
    .insert(tx)
    .select()
    .single()
  if (error) throw error
  return data
}

export const deleteTransaction = async (id) => {
  const { error } = await supabase.from('transactions').delete().eq('id', id)
  if (error) throw error
}

export const getSummary = async (groupId, month) => {
  const txs = await getTransactions(groupId, month)
  const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return { income, expense, balance: income - expense, transactions: txs }
}

// ── Budget ────────────────────────────────────────────────
export const getBudgets = async (groupId, month) => {
  const { data, error } = await supabase
    .from('budgets')
    .select('*')
    .eq('group_id', groupId)
    .eq('month', month)
  if (error) throw error
  return data
}

export const upsertBudget = async (budget) => {
  const { error } = await supabase
    .from('budgets')
    .upsert(budget, { onConflict: 'group_id,category,month' })
  if (error) throw error
}

export const deleteBudget = async (id) => {
  const { error } = await supabase.from('budgets').delete().eq('id', id)
  if (error) throw error
}

// ── Hutang ────────────────────────────────────────────────
export const getDebts = async (groupId) => {
  const { data, error } = await supabase
    .from('debts')
    .select('*')
    .eq('group_id', groupId)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export const addDebt = async (debt) => {
  const { error } = await supabase.from('debts').insert(debt)
  if (error) throw error
}

export const updateDebt = async (id, updates) => {
  const { error } = await supabase.from('debts').update(updates).eq('id', id)
  if (error) throw error
}

export const deleteDebt = async (id) => {
  const { error } = await supabase
    .from('debts')
    .update({ is_active: false })
    .eq('id', id)
  if (error) throw error
}
