import { useState, useEffect } from 'react'
import { CROPS } from '../constants/crops'

/**
 * Shared form component for Add Farmer and Edit Farmer.
 * @param {Object}   initialData   - pre-filled values for edit mode (null for add mode)
 * @param {boolean}  isEditMode    - if true, hides username/password fields (can't change via this form)
 * @param {boolean}  loading       - submit in progress
 * @param {Function} onSubmit      - called with form data object
 * @param {Function} onCancel      - called when user clicks cancel
 */
export default function FarmerForm({ initialData = null, isEditMode = false, loading = false, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: '',
    farmer_id: '',
    aadhaar_no: '',
    mobile_no: '',
    gender: '',
    village: '',
    tahsil: '',
    district: '',
    location: { lat: '', lng: '' },
    soil_type: '',
    crops_grown: [],
    username: '',
    password: '',
  })

  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsError, setGpsError] = useState('')

  useEffect(() => {
    if (initialData) {
      setForm({
        name: initialData.name || '',
        farmer_id: initialData.farmer_id || '',
        aadhaar_no: initialData.aadhaar_no || '',
        mobile_no: initialData.mobile_no || '',
        gender: initialData.gender || '',
        village: initialData.village || '',
        tahsil: initialData.tahsil || '',
        district: initialData.district || '',
        location: initialData.location || { lat: '', lng: '' },
        soil_type: initialData.soil_type || '',
        crops_grown: initialData.crops_grown || [],
        username: initialData.username || '',
        password: '',
      })
    }
  }, [initialData])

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
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by this browser.')
      return
    }
    setGpsLoading(true)
    setGpsError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm(prev => ({
          ...prev,
          location: {
            lat: pos.coords.latitude.toFixed(6),
            lng: pos.coords.longitude.toFixed(6),
          },
        }))
        setGpsLoading(false)
      },
      (err) => {
        setGpsError('Could not get location. Enter coordinates manually.')
        setGpsLoading(false)
      },
      { timeout: 10000 }
    )
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit(form)
  }

  return (
    <form onSubmit={handleSubmit} className="farmer-form">
      {/* Identity */}
      <fieldset className="form-section">
        <legend className="form-section-title">Identity</legend>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input className="form-input" required value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Ramesh Patil" />
          </div>
          <div className="form-group">
            <label className="form-label">Farmer ID *</label>
            <input className="form-input" required value={form.farmer_id} onChange={e => set('farmer_id', e.target.value)} placeholder="e.g. Yk01" disabled={isEditMode} />
            {isEditMode && <span className="form-hint">Farmer ID cannot be changed.</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Aadhaar No</label>
            <input className="form-input" value={form.aadhaar_no} onChange={e => set('aadhaar_no', e.target.value)} placeholder="12-digit Aadhaar" disabled={isEditMode} />
            {isEditMode && <span className="form-hint">Aadhaar is admin-controlled only.</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Mobile No</label>
            <input className="form-input" value={form.mobile_no} onChange={e => set('mobile_no', e.target.value)} placeholder="10-digit mobile" />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Gender *</label>
          <div className="radio-group">
            {['Male', 'Female'].map(g => (
              <label key={g} className="radio-label">
                <input type="radio" name="gender" value={g} checked={form.gender === g} onChange={() => set('gender', g)} required />
                {g}
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      {/* Location */}
      <fieldset className="form-section">
        <legend className="form-section-title">Location</legend>
        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">Village</label>
            <input className="form-input" value={form.village} onChange={e => set('village', e.target.value)} placeholder="Village name" />
          </div>
          <div className="form-group">
            <label className="form-label">Tahsil</label>
            <input className="form-input" value={form.tahsil} onChange={e => set('tahsil', e.target.value)} placeholder="Tahsil name" />
          </div>
          <div className="form-group">
            <label className="form-label">District</label>
            <input className="form-input" value={form.district} onChange={e => set('district', e.target.value)} placeholder="District name" />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">GPS Coordinates</label>
          <div className="gps-row">
            <input
              className="form-input"
              type="number"
              step="any"
              placeholder="Latitude"
              value={form.location.lat}
              onChange={e => set('location', { ...form.location, lat: e.target.value })}
            />
            <input
              className="form-input"
              type="number"
              step="any"
              placeholder="Longitude"
              value={form.location.lng}
              onChange={e => set('location', { ...form.location, lng: e.target.value })}
            />
            <button type="button" className="btn btn-ghost" onClick={handleGPS} disabled={gpsLoading}>
              {gpsLoading ? '📡 Getting…' : '📡 Use GPS'}
            </button>
          </div>
          {gpsError && <span className="form-error">{gpsError}</span>}
        </div>
      </fieldset>

      {/* Agri Info */}
      <fieldset className="form-section">
        <legend className="form-section-title">Agricultural Info</legend>

        <div className="form-group">
          <label className="form-label">Soil Type *</label>
          <div className="radio-group">
            {['Light', 'Medium', 'Heavy'].map(s => (
              <label key={s} className="radio-label">
                <input type="radio" name="soil_type" value={s} checked={form.soil_type === s} onChange={() => set('soil_type', s)} required />
                {s}
              </label>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Crops Grown (select all that apply)</label>
          <div className="checkbox-grid">
            {CROPS.map(crop => (
              <label key={crop} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={form.crops_grown.includes(crop)}
                  onChange={() => toggleCrop(crop)}
                />
                {crop}
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      {/* Auth Credentials — only for Add mode */}
      {!isEditMode && (
        <fieldset className="form-section">
          <legend className="form-section-title">Login Credentials</legend>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Username *</label>
              <input className="form-input" required value={form.username} onChange={e => set('username', e.target.value)} placeholder="Unique login username" autoComplete="off" />
            </div>
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input className="form-input" required type="password" value={form.password} onChange={e => set('password', e.target.value)} placeholder="Set a password" autoComplete="new-password" minLength={6} />
            </div>
          </div>
        </fieldset>
      )}

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Saving…' : isEditMode ? 'Save Changes' : 'Add Farmer'}
        </button>
      </div>
    </form>
  )
}
