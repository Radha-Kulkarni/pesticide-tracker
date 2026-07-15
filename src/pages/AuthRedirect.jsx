// AuthRedirect: after login, reads role from AuthContext and routes to correct dashboard.
// This avoids a race between the navigate call and the async farmer profile fetch.
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import LoadingSpinner from '../components/LoadingSpinner'

export default function AuthRedirect() {
  const { farmer, isLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isLoading) return
    if (!farmer) {
      navigate('/login', { replace: true })
    } else if (farmer.role === 'admin') {
      navigate('/admin', { replace: true })
    } else {
      navigate('/farmer', { replace: true })
    }
  }, [farmer, isLoading, navigate])

  return <LoadingSpinner fullPage />
}
