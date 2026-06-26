import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getProfile, getMyGroup } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [group, setGroup] = useState(null)
  const [loading, setLoading] = useState(true)

  async function loadUserData(u) {
    if (!u) { setUser(null); setProfile(null); setGroup(null); return }
    setUser(u)
    try {
      const [prof, grp] = await Promise.all([getProfile(u.id), getMyGroup(u.id)])
      setProfile(prof)
      setGroup(grp)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      loadUserData(data.session?.user ?? null).finally(() => setLoading(false))
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      loadUserData(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const refreshGroup = async () => {
    if (user) {
      const grp = await getMyGroup(user.id)
      setGroup(grp)
    }
  }

  const refreshProfile = async () => {
    if (user) {
      const prof = await getProfile(user.id)
      setProfile(prof)
    }
  }

  return (
    <AuthContext.Provider value={{ user, profile, group, loading, refreshGroup, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
