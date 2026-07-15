import { useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import EntryForm from '../../components/EntryForm'
import { useState } from 'react'
import toast from 'react-hot-toast'

export default function EditEntry() {
  const navigate = useNavigate()
  const location = useLocation()
  const { entry, farmerId } = location.state || {}
  const [saving, setSaving] = useState(false)

  if (!entry) {
    navigate('/admin')
    return null
  }

  const handleSubmit = async (formData) => {
    setSaving(true)
    try {
      const { error } = await supabase
        .from('entries')
        .update({
          crops_grown: formData.crops_grown,
          soil_type: formData.soil_type,
          date_of_first_use: formData.date_of_first_use,
          method_of_use: formData.method_of_use,
          vegetative_growth: formData.vegetative_growth,
          yield_result: formData.yield_result,
        })
        .eq('id', entry.id)

      if (error) throw error
      toast.success('Entry updated successfully.')
      navigate(`/admin/farmer/${farmerId}`)
    } catch (err) {
      toast.error(err.message || 'Failed to update entry.')
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-wrapper">
      <header className="top-nav">
        <div className="nav-brand">
          <span className="nav-logo">🌿</span>
          <span className="nav-title">Edit Entry #{entry.entry_no}</span>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate(`/admin/farmer/${farmerId}`)}>← Back</button>
      </header>

      <main className="page-content">
        <div className="form-page-card">
          <h2 className="form-page-title">Edit Entry #{entry.entry_no}</h2>
          <p className="form-page-subtitle">Admin direct edit — changes save immediately.</p>
          <EntryForm
            initialData={entry}
            loading={saving}
            onSubmit={handleSubmit}
            onCancel={() => navigate(`/admin/farmer/${farmerId}`)}
          />
        </div>
      </main>
    </div>
  )
}
