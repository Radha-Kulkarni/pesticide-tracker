import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import EntriesTable from '../../components/EntriesTable'
import ConfirmDialog from '../../components/ConfirmDialog'
import LoadingSpinner from '../../components/LoadingSpinner'
import toast from 'react-hot-toast'

export default function FarmerDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [farmer, setFarmer] = useState(null)
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)

  // Confirm dialogs state
  const [deleteFarmerOpen, setDeleteFarmerOpen] = useState(false)
  const [deleteEntryId, setDeleteEntryId] = useState(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const { data: farmerData, error: fErr } = await supabase
        .from('farmers')
        .select('*')
        .eq('id', id)
        .single()
      if (fErr) throw fErr

      const { data: entriesData, error: eErr } = await supabase
        .from('entries')
        .select('*')
        .eq('farmer_id', id)
        .order('entry_no', { ascending: true })
      if (eErr) throw eErr

      setFarmer(farmerData)
      setEntries(entriesData || [])
    } catch (err) {
      toast.error('Failed to load farmer details.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [id])

  // Delete entire farmer (calls Edge Function to also remove auth user)
  const handleDeleteFarmer = async () => {
    setDeleteFarmerOpen(false)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL

      const response = await fetch(`${supabaseUrl}/functions/v1/bright-worker`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ action: 'delete', farmerId: id }),
      })

      const result = await response.json()
      if (!response.ok || result.error) throw new Error(result.error)

      toast.success('Farmer deleted successfully.')
      navigate('/admin')
    } catch (err) {
      toast.error(err.message || 'Failed to delete farmer.')
      console.error(err)
    }
  }

  // Delete a single entry
  const handleDeleteEntry = async (entryId) => {
    setDeleteEntryId(null)
    try {
      const { error } = await supabase.from('entries').delete().eq('id', entryId)
      if (error) throw error
      toast.success('Entry deleted.')
      fetchData()
    } catch (err) {
      toast.error('Failed to delete entry.')
      console.error(err)
    }
  }

  if (loading) return <LoadingSpinner fullPage />
  if (!farmer) return <div className="page-wrapper"><p style={{padding:'2rem'}}>Farmer not found.</p></div>

  return (
    <div className="page-wrapper">
      <header className="top-nav">
        <div className="nav-brand">
          <span className="nav-logo">🌿</span>
          <span className="nav-title">Farmer Detail</span>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate('/admin')}>← Back to Dashboard</button>
      </header>

      <main className="page-content">
        {/* Profile Card */}
        <div className="detail-card">
          <div className="detail-header">
            <div>
              <h2 className="detail-name">{farmer.name}</h2>
              <span className="farmer-id-tag">{farmer.farmer_id}</span>
            </div>
            <div className="detail-actions">
              <Link to={`/admin/farmer/${id}/edit`} className="btn btn-primary">Edit Profile</Link>
              <button className="btn btn-danger" onClick={() => setDeleteFarmerOpen(true)}>Delete Farmer</button>
            </div>
          </div>

          <div className="profile-grid">
            <div className="profile-field"><span className="field-label">Aadhaar No</span><span className="field-value">{farmer.aadhaar_no || '—'}</span></div>
            <div className="profile-field"><span className="field-label">Mobile</span><span className="field-value">{farmer.mobile_no || '—'}</span></div>
            <div className="profile-field"><span className="field-label">Gender</span><span className="field-value">{farmer.gender || '—'}</span></div>
            <div className="profile-field"><span className="field-label">Username</span><span className="field-value font-mono">{farmer.username}</span></div>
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
            <div className="profile-field">
              <span className="field-label">Registered</span>
              <span className="field-value">{farmer.registered_date ? new Date(farmer.registered_date).toLocaleDateString('en-IN') : '—'}</span>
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
            <h3 className="section-title">Entries ({entries.length})</h3>
          </div>
          <EntriesTable
            entries={entries}
            isAdmin={true}
            onEdit={(entry) => navigate(`/admin/entry/${entry.id}/edit`, { state: { entry, farmerId: id } })}
            onDelete={(entryId) => setDeleteEntryId(entryId)}
          />
        </div>
      </main>

      {/* Confirm: Delete Farmer */}
      <ConfirmDialog
        isOpen={deleteFarmerOpen}
        title="Delete Farmer"
        message={`Are you sure you want to permanently delete "${farmer.name}"? All their entries and pending edits will also be deleted. This cannot be undone.`}
        confirmLabel="Yes, Delete"
        danger
        onConfirm={handleDeleteFarmer}
        onCancel={() => setDeleteFarmerOpen(false)}
      />

      {/* Confirm: Delete Entry */}
      <ConfirmDialog
        isOpen={!!deleteEntryId}
        title="Delete Entry"
        message="Are you sure you want to permanently delete this entry? This cannot be undone."
        confirmLabel="Yes, Delete"
        danger
        onConfirm={() => handleDeleteEntry(deleteEntryId)}
        onCancel={() => setDeleteEntryId(null)}
      />
    </div>
  )
}
