import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../contexts/AuthContext'
import EntriesTable from '../../components/EntriesTable'
import LoadingSpinner from '../../components/LoadingSpinner'
import toast from 'react-hot-toast'

export default function FarmerDashboard() {
  const { farmer, logout, refreshFarmer } = useAuth()
  const navigate = useNavigate()
  const [entries, setEntries] = useState([])
  const [hasPendingEdit, setHasPendingEdit] = useState(false)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    if (!farmer) return
    setLoading(true)
    try {
      const { data: entriesData, error: eErr } = await supabase
        .from('entries')
        .select('*')
        .eq('farmer_id', farmer.id)
        .order('entry_no', { ascending: true })
      if (eErr) throw eErr

      const { data: pendingData, error: pErr } = await supabase
        .from('pending_edits')
        .select('id')
        .eq('farmer_id', farmer.id)
        .eq('status', 'pending')
        .limit(1)
      if (pErr) throw pErr

      setEntries(entriesData || [])
      setHasPendingEdit((pendingData?.length || 0) > 0)
    } catch (err) {
      toast.error('Failed to load your data.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [farmer?.id])

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  if (!farmer || loading) return <LoadingSpinner fullPage />

  return (
    <div className="page-wrapper">
      <header className="top-nav">
        <div className="nav-brand">
          <span className="nav-logo">🌿</span>
          <span className="nav-title">My Dashboard</span>
        </div>
        <div className="nav-actions">
          <span className="nav-username">Hello, {farmer.name}</span>
          <button className="btn btn-ghost" onClick={handleLogout}>Sign Out</button>
        </div>
      </header>

      <main className="page-content">
        {/* Pending Edit Banner */}
        {hasPendingEdit && (
          <div className="pending-banner">
            <span className="pending-banner-icon">⏳</span>
            <div>
              <strong>Profile edit pending approval</strong>
              <p>Your edit request has been submitted and is awaiting review by the admin. Your current profile is shown below.</p>
            </div>
          </div>
        )}

        {/* Profile Card */}
        <div className="detail-card">
          <div className="detail-header">
            <div>
              <h2 className="detail-name">{farmer.name}</h2>
              <span className="farmer-id-tag">{farmer.farmer_id}</span>
            </div>
            <Link
              to="/farmer/edit-profile"
              className={`btn btn-primary ${hasPendingEdit ? 'btn-disabled' : ''}`}
              onClick={e => { if (hasPendingEdit) { e.preventDefault(); toast('You already have a pending edit request.') } }}
            >
              Edit Profile
            </Link>
          </div>

          <div className="profile-grid">
            <div className="profile-field"><span className="field-label">Mobile</span><span className="field-value">{farmer.mobile_no || '—'}</span></div>
            <div className="profile-field"><span className="field-label">Gender</span><span className="field-value">{farmer.gender || '—'}</span></div>
            <div className="profile-field"><span className="field-label">Village</span><span className="field-value">{farmer.village || '—'}</span></div>
            <div className="profile-field"><span className="field-label">Tahsil</span><span className="field-value">{farmer.tahsil || '—'}</span></div>
            <div className="profile-field"><span className="field-label">District</span><span className="field-value">{farmer.district || '—'}</span></div>
            <div className="profile-field"><span className="field-label">Soil Type</span><span className="field-value">{farmer.soil_type || '—'}</span></div>
            <div className="profile-field">
              <span className="field-label">Location</span>
              <span className="field-value">
                {farmer.location ? `${farmer.location.lat}, ${farmer.location.lng}` : '—'}
              </span>
            </div>
            <div className="profile-field profile-field--full">
              <span className="field-label">Crops Grown</span>
              <span className="field-value">{farmer.crops_grown?.length ? farmer.crops_grown.join(', ') : '—'}</span>
            </div>
          </div>
        </div>

        {/* Entries */}
        <div className="section">
          <div className="section-header">
            <h3 className="section-title">My Entries ({entries.length})</h3>
            <Link to="/farmer/add-entry" className="btn btn-primary">+ Add New Entry</Link>
          </div>
          <EntriesTable entries={entries} isAdmin={false} />
        </div>
      </main>
    </div>
  )
}
