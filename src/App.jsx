import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'

// Pages
import Login from './pages/Login'
import AuthRedirect from './pages/AuthRedirect'

// Admin
import AdminDashboard from './pages/admin/AdminDashboard'
import AddFarmer from './pages/admin/AddFarmer'
import FarmerDetail from './pages/admin/FarmerDetail'
import EditFarmer from './pages/admin/EditFarmer'
import EditEntry from './pages/admin/EditEntry'
import PendingEditsReview from './pages/admin/PendingEditsReview'

// Farmer
import FarmerDashboard from './pages/farmer/FarmerDashboard'
import AddEntry from './pages/farmer/AddEntry'
import EditProfile from './pages/farmer/EditProfile'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1e293b',
              color: '#f1f5f9',
              border: '1px solid #334155',
              borderRadius: '10px',
            },
          }}
        />
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/auth-redirect" element={<AuthRedirect />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Admin routes */}
          <Route path="/admin" element={
            <ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>
          } />
          <Route path="/admin/add-farmer" element={
            <ProtectedRoute role="admin"><AddFarmer /></ProtectedRoute>
          } />
          <Route path="/admin/farmer/:id" element={
            <ProtectedRoute role="admin"><FarmerDetail /></ProtectedRoute>
          } />
          <Route path="/admin/farmer/:id/edit" element={
            <ProtectedRoute role="admin"><EditFarmer /></ProtectedRoute>
          } />
          <Route path="/admin/entry/:id/edit" element={
            <ProtectedRoute role="admin"><EditEntry /></ProtectedRoute>
          } />
          <Route path="/admin/pending-edits" element={
            <ProtectedRoute role="admin"><PendingEditsReview /></ProtectedRoute>
          } />

          {/* Farmer routes */}
          <Route path="/farmer" element={
            <ProtectedRoute role="farmer"><FarmerDashboard /></ProtectedRoute>
          } />
          <Route path="/farmer/add-entry" element={
            <ProtectedRoute role="farmer"><AddEntry /></ProtectedRoute>
          } />
          <Route path="/farmer/edit-profile" element={
            <ProtectedRoute role="farmer"><EditProfile /></ProtectedRoute>
          } />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
