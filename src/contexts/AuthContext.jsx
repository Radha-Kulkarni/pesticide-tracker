import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = initializing
  const [farmer, setFarmer] = useState(undefined)   // undefined = not yet fetched

  const fetchFarmerProfile = async (userId) => {
    const { data, error } = await supabase
      .from('farmers')
      .select('*')
      .eq('id', userId)
      .single()
    if (error) {
      console.error('Error fetching farmer profile:', error)
      return null
    }
    return data
  }

  useEffect(() => {
    // Get initial session on mount
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session)
      if (session?.user) {
        const profile = await fetchFarmerProfile(session.user.id)
        setFarmer(profile)
      } else {
        setFarmer(null)
      }
    })

    // Listen for auth state changes (login / logout / token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session)
      if (session?.user) {
        const profile = await fetchFarmerProfile(session.user.id)
        setFarmer(profile)
      } else {
        setFarmer(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  // Login: username → fake email behind the scenes
  const login = async (username, password) => {
    const fakeEmail = `${username.trim().toLowerCase()}@pesticide.local`
    const { data, error } = await supabase.auth.signInWithPassword({
      email: fakeEmail,
      password,
    })
    if (error) throw error
    return data
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setFarmer(null)
  }

  // Refresh the farmer profile (e.g. after admin approves an edit)
  const refreshFarmer = async () => {
    if (!session?.user) return
    const profile = await fetchFarmerProfile(session.user.id)
    setFarmer(profile)
  }

  // isLoading is true until BOTH session AND farmer profile have resolved.
  // farmer=undefined means "fetch not yet complete" (distinct from null = "logged out / not found")
  const isLoading = session === undefined || farmer === undefined
  const isAdmin = farmer?.role === 'admin'

  return (
    <AuthContext.Provider value={{ session, farmer, isAdmin, isLoading, login, logout, refreshFarmer }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
