import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../contexts/AuthContext'
import EntryForm from '../../components/EntryForm'
import { useState } from 'react'
import toast from 'react-hot-toast'

export default function AddEntry() {
  const navigate = useNavigate()
  const { farmer } = useAuth()
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (formData) => {
    if (!farmer) return
    setSaving(true)
    try {
      // Calculate entry_no: max existing entry_no for this farmer + 1
      const { data: existing, error: countErr } = await supabase
        .from('entries')
        .select('entry_no')
        .eq('farmer_id', farmer.id)
        .order('entry_no', { ascending: false })
        .limit(1)

      if (countErr) throw countErr

      const nextEntryNo = existing && existing.length > 0 ? existing[0].entry_no + 1 : 1

      const { error } = await supabase.from('entries').insert({
        farmer_id: farmer.id,
        entry_no: nextEntryNo,
        crops_grown: formData.crops_grown,
        soil_type: formData.soil_type,
        date_of_first_use: formData.date_of_first_use,
        method_of_use: formData.method_of_use,
        vegetative_growth: formData.vegetative_growth,
        yield_result: formData.yield_result,
      })

      if (error) throw error

      toast.success(`Entry #${nextEntryNo} submitted successfully!`)
      navigate('/farmer')
    } catch (err) {
      toast.error(err.message || 'Failed to submit entry.')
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
          <span className="nav-title">Add New Entry</span>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate('/farmer')}>← Back to Dashboard</button>
      </header>

      <main className="page-content">
        <div className="form-page-card">
          <h2 className="form-page-title">New Pesticide Feedback Entry</h2>
          <p className="form-page-subtitle">Record your observation for this application cycle.</p>
          <EntryForm
            loading={saving}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/farmer')}
          />
        </div>
      </main>
    </div>
  )
}
