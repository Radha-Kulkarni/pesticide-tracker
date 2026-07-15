import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../contexts/AuthContext'
import { CROPS } from '../../constants/crops'
import { useState } from 'react'
import toast from 'react-hot-toast'

export default function EditProfile() {
  const navigate = useNavigate()
  const { farmer } = useAuth()

  const [form, setForm] = useState({
    mobile_no: farmer?.mobile_no || '',
    village: farmer?.village || '',
    tahsil: farmer?.tahsil || '',
    district: farmer?.district || '',
    location: farmer?.location || { lat: '', lng: '' },
    soil_type: farmer?.soil_type || '',
    crops_grown: farmer?.crops_grown || [],
  })

  const [saving, setSaving] = useState(false)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsError, setGpsError] = useState('')

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  const toggleCrop = (crop) => {
    setForm(prev => ({
      ...prev,
      crops_grown: prev.crops_grown.includes(crop)
        ? prev.crops_grown.filter(c => c !== crop)
        : [...prev.crops_grown, crop],
    }))
  }

  const handleGPS = () => {
    if (!navigator.geolocation) { setGpsError('Geolocation not supported.'); return }
    setGpsLoading(true)
    setGpsError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set('location', { lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) })
        setGpsLoading(false)
      },
      () => { setGpsError('Could not get location. Enter manually.'); setGpsLoading(false) },
      { timeout: 10000 }
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      // Check for existing pending edit — block if one exists (double-safety; RLS also blocks at DB level)
      const { data: existing, error: checkErr } = await supabase
        .from('pending_edits')
        .select('id')
        .eq('farmer_id', farmer.id)
        .eq('status', 'pending')
        .limit(1)

      if (checkErr) throw checkErr
      if (existing && existing.length > 0) {
        toast.error('You already have a pending edit request. Please wait for admin review.')
        setSaving(false)
        return
      }

      const proposed = {
        mobile_no: form.mobile_no || null,
        village: form.village || null,
        tahsil: form.tahsil || null,
        district: form.district || null,
        location: (form.location?.lat && form.location?.lng)
          ? { lat: parseFloat(form.location.lat), lng: parseFloat(form.location.lng) }
          : null,
        soil_type: form.soil_type || null,
        crops_grown: form.crops_grown || [],
      }

      const { error } = await supabase.from('pending_edits').insert({
        farmer_id: farmer.id,
        proposed_data: proposed,
        status: 'pending',
      })

      if (error) throw error

      toast.success('Edit request submitted! Awaiting admin review.')
      navigate('/farmer')
    } catch (err) {
      toast.error(err.message || 'Failed to submit edit request.')
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  if (!farmer) return null

  return (
    <div className="page-wrapper">
      <header className="top-nav">
        <div className="nav-brand">
          <span className="nav-logo">🌿</span>
          <span className="nav-title">Edit My Profile</span>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate('/farmer')}>← Back to Dashboard</button>
      </header>

      <main className="page-content">
        <div className="form-page-card">
          <h2 className="form-page-title">Request Profile Update</h2>
          <div className="info-banner">
            <span>ℹ️</span>
            <p>Your changes will be sent to the admin for review. Your current profile stays active until the admin approves.</p>
          </div>
          <p className="form-page-subtitle">Fields you cannot change here: Name, Farmer ID, Aadhaar No, Username, Password.</p>

          <form onSubmit={handleSubmit} className="farmer-form">
            <fieldset className="form-section">
              <legend className="form-section-title">Personal Info</legend>
              <div className="form-group">
                <label className="form-label">Mobile No</label>
                <input className="form-input" value={form.mobile_no} onChange={e => set('mobile_no', e.target.value)} placeholder="10-digit mobile" />
              </div>
            </fieldset>

            <fieldset className="form-section">
              <legend className="form-section-title">Location</legend>
              <div className="form-grid-3">
                <div className="form-group">
                  <label className="form-label">Village</label>
                  <input className="form-input" value={form.village} onChange={e => set('village', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tahsil</label>
                  <input className="form-input" value={form.tahsil} onChange={e => set('tahsil', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">District</label>
                  <input className="form-input" value={form.district} onChange={e => set('district', e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">GPS Coordinates</label>
                <div className="gps-row">
                  <input className="form-input" type="number" step="any" placeholder="Latitude"
                    value={form.location?.lat || ''} onChange={e => set('location', { ...form.location, lat: e.target.value })} />
                  <input className="form-input" type="number" step="any" placeholder="Longitude"
                    value={form.location?.lng || ''} onChange={e => set('location', { ...form.location, lng: e.target.value })} />
                  <button type="button" className="btn btn-ghost" onClick={handleGPS} disabled={gpsLoading}>
                    {gpsLoading ? '📡 Getting…' : '📡 Use GPS'}
                  </button>
                </div>
                {gpsError && <span className="form-error">{gpsError}</span>}
              </div>
            </fieldset>

            <fieldset className="form-section">
              <legend className="form-section-title">Agricultural Info</legend>
              <div className="form-group">
                <label className="form-label">Soil Type</label>
                <div className="radio-group">
                  {['Light', 'Medium', 'Heavy'].map(s => (
                    <label key={s} className="radio-label">
                      <input type="radio" name="soil_type" value={s} checked={form.soil_type === s} onChange={() => set('soil_type', s)} />
                      {s}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Crops Grown</label>
                <div className="checkbox-grid">
                  {CROPS.map(crop => (
                    <label key={crop} className="checkbox-label">
                      <input type="checkbox" checked={form.crops_grown.includes(crop)} onChange={() => toggleCrop(crop)} />
                      {crop}
                    </label>
                  ))}
                </div>
              </div>
            </fieldset>

            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => navigate('/farmer')}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Submitting…' : 'Submit Edit Request'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}
