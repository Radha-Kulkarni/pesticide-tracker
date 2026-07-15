import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import FarmerForm from '../../components/FarmerForm'
import { useState } from 'react'
import toast from 'react-hot-toast'

export default function AddFarmer() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (formData) => {
    setLoading(true)
    try {
      const { username, password, ...farmerFields } = formData

      // Validate required fields
      if (!username.trim()) { toast.error('Username is required.'); setLoading(false); return }
      if (!password || password.length < 6) { toast.error('Password must be at least 6 characters.'); setLoading(false); return }

      // Build the farmer record (no id — the edge function will assign it from the auth user)
      const farmerRecord = {
        name: farmerFields.name,
        farmer_id: farmerFields.farmer_id,
        aadhaar_no: farmerFields.aadhaar_no || null,
        mobile_no: farmerFields.mobile_no || null,
        gender: farmerFields.gender || null,
        village: farmerFields.village || null,
        tahsil: farmerFields.tahsil || null,
        district: farmerFields.district || null,
        location: (farmerFields.location?.lat && farmerFields.location?.lng)
          ? { lat: parseFloat(farmerFields.location.lat), lng: parseFloat(farmerFields.location.lng) }
          : null,
        soil_type: farmerFields.soil_type || null,
        crops_grown: farmerFields.crops_grown || [],
      }

      // Get the current session JWT to pass to the edge function
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { toast.error('Session expired. Please log in again.'); setLoading(false); return }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL

      const response = await fetch(`${supabaseUrl}/functions/v1/bright-worker`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: 'create',
          username: username.trim().toLowerCase(),
          password,
          farmerData: farmerRecord,
        }),
      })

      const result = await response.json()

      if (!response.ok || result.error) {
        throw new Error(result.error || 'Failed to create farmer account.')
      }

      toast.success(`Farmer "${farmerFields.name}" added successfully!`)
      navigate('/admin')
    } catch (err) {
      console.error(err)
      toast.error(err.message || 'Failed to add farmer. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-wrapper">
      <header className="top-nav">
        <div className="nav-brand">
          <span className="nav-logo">🌿</span>
          <span className="nav-title">Add New Farmer</span>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate('/admin')}>← Back to Dashboard</button>
      </header>

      <main className="page-content">
        <div className="form-page-card">
          <h2 className="form-page-title">Farmer Registration</h2>
          <p className="form-page-subtitle">Fill in all details to create a farmer account.</p>
          <FarmerForm
            isEditMode={false}
            loading={loading}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/admin')}
          />
        </div>
      </main>
    </div>
  )
}
