import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import FarmerForm from '../../components/FarmerForm'
import LoadingSpinner from '../../components/LoadingSpinner'
import toast from 'react-hot-toast'

export default function EditFarmer() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [farmer, setFarmer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase.from('farmers').select('*').eq('id', id).single().then(({ data, error }) => {
      if (error) { toast.error('Failed to load farmer.'); navigate('/admin') }
      else setFarmer(data)
      setLoading(false)
    })
  }, [id])

  const handleSubmit = async (formData) => {
    setSaving(true)
    try {
      const { username, password, ...rest } = formData

      const updates = {
        name: rest.name,
        mobile_no: rest.mobile_no || null,
        gender: rest.gender || null,
        village: rest.village || null,
        tahsil: rest.tahsil || null,
        district: rest.district || null,
        location: (rest.location?.lat && rest.location?.lng)
          ? { lat: parseFloat(rest.location.lat), lng: parseFloat(rest.location.lng) }
          : null,
        soil_type: rest.soil_type || null,
        crops_grown: rest.crops_grown || [],
        // Admin can also update aadhaar on direct edit
        aadhaar_no: rest.aadhaar_no || null,
      }

      const { error } = await supabase.from('farmers').update(updates).eq('id', id)
      if (error) throw error

      toast.success('Farmer profile updated.')
      navigate(`/admin/farmer/${id}`)
    } catch (err) {
      toast.error(err.message || 'Failed to save changes.')
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner fullPage />

  return (
    <div className="page-wrapper">
      <header className="top-nav">
        <div className="nav-brand">
          <span className="nav-logo">🌿</span>
          <span className="nav-title">Edit Farmer — {farmer?.name}</span>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate(`/admin/farmer/${id}`)}>← Back</button>
      </header>

      <main className="page-content">
        <div className="form-page-card">
          <h2 className="form-page-title">Edit Farmer Profile</h2>
          <p className="form-page-subtitle">Changes save directly to the farmers table. No approval needed.</p>
          <FarmerForm
            initialData={farmer}
            isEditMode={true}
            loading={saving}
            onSubmit={handleSubmit}
            onCancel={() => navigate(`/admin/farmer/${id}`)}
          />
        </div>
      </main>
    </div>
  )
}
