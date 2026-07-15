import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import LoadingSpinner from './LoadingSpinner'

/**
 * Wraps a route so only authenticated users of the correct role can access it.
 * @param {string} role - 'admin' | 'farmer' | null (null = any authenticated user)
 */
export default function ProtectedRoute({ children, role = null }) {
  const { session, farmer, isLoading } = useAuth()

  if (isLoading) return <LoadingSpinner fullPage />

  if (!session || !farmer) {
    return <Navigate to="/login" replace />
  }

  if (role && farmer.role !== role) {
    // Wrong role — send each to their own home
    return <Navigate to={farmer.role === 'admin' ? '/admin' : '/farmer'} replace />
  }

  return children
}
