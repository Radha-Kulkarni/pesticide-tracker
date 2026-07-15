import { useState, useEffect } from 'react'
import { CROPS } from '../constants/crops'
import toast from 'react-hot-toast'

/**
 * Shared form component for Add Entry (Farmer) and Edit Entry (Admin).
 * @param {Object}   initialData  - pre-filled values for edit mode
 * @param {boolean}  loading
 * @param {Function} onSubmit     - called with form data
 * @param {Function} onCancel
 */
export default function EntryForm({ initialData = null, loading = false, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    crops_grown: [],
    soil_type: '',
    date_of_first_use: '',
    method_of_use: '',
    vegetative_growth: '',
    yield_result: '',
  })

  useEffect(() => {
    if (initialData) {
      setForm({
        crops_grown: initialData.crops_grown || [],
        soil_type: initialData.soil_type || '',
        date_of_first_use: initialData.date_of_first_use || '',
        method_of_use: initialData.method_of_use || '',
        vegetative_growth: initialData.vegetative_growth || '',
        yield_result: initialData.yield_result || '',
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

  const handleSubmit = (e) => {
    e.preventDefault()
    if (form.crops_grown.length === 0) {
      toast.error('Please select at least one crop.')
      return
    }
    onSubmit(form)
  }

  return (
    <form onSubmit={handleSubmit} className="farmer-form">
      {/* Crops */}
      <fieldset className="form-section">
        <legend className="form-section-title">Crops (for this entry)</legend>
        <div className="form-group">
          <label className="form-label">Select Crops *</label>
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

      {/* Usage Details */}
      <fieldset className="form-section">
        <legend className="form-section-title">Usage Details</legend>

        <div className="form-group">
          <label className="form-label">Date of First Use *</label>
          <input
            className="form-input form-input--date"
            type="date"
            required
            value={form.date_of_first_use}
            onChange={e => set('date_of_first_use', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Soil Type *</label>
          <div className="radio-group">
            {['Light', 'Medium', 'Heavy'].map(s => (
              <label key={s} className="radio-label">
                <input type="radio" name="entry_soil_type" value={s} checked={form.soil_type === s} onChange={() => set('soil_type', s)} required />
                {s}
              </label>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Method of Use *</label>
          <div className="radio-group">
            {['Spray', 'Drenching', 'Both'].map(m => (
              <label key={m} className="radio-label">
                <input type="radio" name="method_of_use" value={m} checked={form.method_of_use === m} onChange={() => set('method_of_use', m)} required />
                {m}
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      {/* Results */}
      <fieldset className="form-section">
        <legend className="form-section-title">Observed Results</legend>

        <div className="form-group">
          <label className="form-label">Vegetative Growth *</label>
          <div className="radio-group">
            {['Increase', 'No Response', 'Decrease'].map(v => (
              <label key={v} className="radio-label">
                <input type="radio" name="vegetative_growth" value={v} checked={form.vegetative_growth === v} onChange={() => set('vegetative_growth', v)} required />
                {v}
              </label>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Yield Result *</label>
          <div className="radio-group">
            {['No Result', 'Increase Yield', 'Lower Yield'].map(y => (
              <label key={y} className="radio-label">
                <input type="radio" name="yield_result" value={y} checked={form.yield_result === y} onChange={() => set('yield_result', y)} required />
                {y}
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Saving…' : initialData ? 'Save Changes' : 'Submit Entry'}
        </button>
      </div>
    </form>
  )
}
