import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import LoadingSpinner from '../../components/LoadingSpinner'
import { CROPS } from '../../constants/crops'
import toast from 'react-hot-toast'

// Side-by-side field comparison row
function CompareRow({ label, oldVal, newVal }) {
  const changed = JSON.stringify(oldVal) !== JSON.stringify(newVal)
  return (
    <div className={`compare-row ${changed ? 'compare-row--changed' : ''}`}>
      <div className="compare-label">{label}</div>
      <div className="compare-old">{Array.isArray(oldVal) ? (oldVal.join(', ') || '—') : (oldVal || '—')}</div>
      <div className={`compare-new ${changed ? 'compare-new--highlight' : ''}`}>
        {Array.isArray(newVal) ? (newVal.join(', ') || '—') : (newVal || '—')}
      </div>
    </div>
  )
}

export default function PendingEditsReview() {
  const navigate = useNavigate()
  const [pendingList, setPendingList] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedEdit, setSelectedEdit] = useState(null) // { pendingEdit, farmer }
  const [editMode, setEditMode] = useState(false)        // "edit-then-approve" mode
  const [editedProposed, setEditedProposed] = useState({})
  const [actionLoading, setActionLoading] = useState(false)

  const fetchPending = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('pending_edits')
        .select(`
          id,
          farmer_id,
          proposed_data,
          submitted_at,
          farmers!inner(id, name, farmer_id, mobile_no, village, tahsil, district, location, soil_type, crops_grown)
        `)
        .eq('status', 'pending')
        .order('submitted_at', { ascending: true })

      if (error) throw error
      setPendingList(data || [])
    } catch (err) {
      toast.error('Failed to load pending edits.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchPending() }, [])

  const openEdit = (item) => {
    setSelectedEdit({ pendingEdit: item, farmer: item.farmers })
    setEditedProposed({ ...item.proposed_data })
    setEditMode(false)
  }

  const closeDetail = () => {
    setSelectedEdit(null)
    setEditMode(false)
    setEditedProposed({})
  }

  // Approve — optionally with admin-tweaked proposed values
  const handleApprove = async (finalValues) => {
    setActionLoading(true)
    const { pendingEdit } = selectedEdit
    try {
      // Update farmers table with finalValues
      const { error: updateErr } = await supabase
        .from('farmers')
        .update(finalValues)
        .eq('id', pendingEdit.farmer_id)
      if (updateErr) throw updateErr

      // Mark pending_edit as approved
      const { error: editErr } = await supabase
        .from('pending_edits')
        .update({ status: 'approved', reviewed_at: new Date().toISOString() })
        .eq('id', pendingEdit.id)
      if (editErr) throw editErr

      toast.success('Edit approved and farmer profile updated.')
      closeDetail()
      fetchPending()
    } catch (err) {
      toast.error(err.message || 'Failed to approve edit.')
      console.error(err)
    } finally {
      setActionLoading(false)
    }
  }

  // Reject — farmers table untouched
  const handleReject = async () => {
    setActionLoading(true)
    const { pendingEdit } = selectedEdit
    try {
      const { error } = await supabase
        .from('pending_edits')
        .update({ status: 'rejected', reviewed_at: new Date().toISOString() })
        .eq('id', pendingEdit.id)
      if (error) throw error

      toast.success('Edit rejected. Farmer profile unchanged.')
      closeDetail()
      fetchPending()
    } catch (err) {
      toast.error(err.message || 'Failed to reject edit.')
      console.error(err)
    } finally {
      setActionLoading(false)
    }
  }

  // Toggle crop in edit-then-approve mode
  const toggleEditCrop = (crop) => {
    setEditedProposed(prev => ({
      ...prev,
      crops_grown: (prev.crops_grown || []).includes(crop)
        ? (prev.crops_grown || []).filter(c => c !== crop)
        : [...(prev.crops_grown || []), crop],
    }))
  }

  const FIELDS = [
    { key: 'mobile_no', label: 'Mobile No' },
    { key: 'village', label: 'Village' },
    { key: 'tahsil', label: 'Tahsil' },
    { key: 'district', label: 'District' },
    { key: 'soil_type', label: 'Soil Type' },
    { key: 'crops_grown', label: 'Crops Grown' },
  ]

  if (loading) return <LoadingSpinner fullPage />

  return (
    <div className="page-wrapper">
      <header className="top-nav">
        <div className="nav-brand">
          <span className="nav-logo">🌿</span>
          <span className="nav-title">Pending Edit Reviews</span>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate('/admin')}>← Back to Dashboard</button>
      </header>

      <main className="page-content">
        {pendingList.length === 0 ? (
          <div className="empty-state large">
            <div className="empty-icon">✅</div>
            <h3>All caught up!</h3>
            <p>No pending edit requests at this time.</p>
          </div>
        ) : (
          <div className="pending-layout">
            {/* List */}
            <div className="pending-list">
              <h2 className="section-title">Pending ({pendingList.length})</h2>
              {pendingList.map(item => (
                <div
                  key={item.id}
                  className={`pending-list-item ${selectedEdit?.pendingEdit.id === item.id ? 'pending-list-item--active' : ''}`}
                  onClick={() => openEdit(item)}
                >
                  <div className="pending-farmer-name">{item.farmers?.name}</div>
                  <div className="pending-farmer-id">{item.farmers?.farmer_id}</div>
                  <div className="pending-submitted">
                    {new Date(item.submitted_at).toLocaleDateString('en-IN')}
                  </div>
                </div>
              ))}
            </div>

            {/* Detail Panel */}
            {selectedEdit ? (
              <div className="pending-detail">
                <div className="pending-detail-header">
                  <div>
                    <h3 className="pending-detail-title">{selectedEdit.farmer.name}</h3>
                    <span className="farmer-id-tag">{selectedEdit.farmer.farmer_id}</span>
                  </div>
                  <button className="btn-close" onClick={closeDetail}>✕</button>
                </div>

                {/* Comparison Table */}
                <div className="compare-table">
                  <div className="compare-header">
                    <div className="compare-label"></div>
                    <div className="compare-col-head">Current (Live)</div>
                    <div className="compare-col-head compare-col-head--proposed">Proposed Change</div>
                  </div>

                  {FIELDS.map(f => (
                    <CompareRow
                      key={f.key}
                      label={f.label}
                      oldVal={selectedEdit.farmer[f.key]}
                      newVal={selectedEdit.pendingEdit.proposed_data[f.key]}
                    />
                  ))}
                </div>

                {/* Edit-then-Approve Mode */}
                {editMode && (
                  <div className="edit-proposed-panel">
                    <h4 className="edit-proposed-title">Adjust Proposed Values Before Approving</h4>

                    {['mobile_no', 'village', 'tahsil', 'district'].map(f => (
                      <div className="form-group" key={f}>
                        <label className="form-label">{f.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</label>
                        <input
                          className="form-input"
                          value={editedProposed[f] || ''}
                          onChange={e => setEditedProposed(prev => ({ ...prev, [f]: e.target.value }))}
                        />
                      </div>
                    ))}

                    <div className="form-group">
                      <label className="form-label">Soil Type</label>
                      <div className="radio-group">
                        {['Light', 'Medium', 'Heavy'].map(s => (
                          <label key={s} className="radio-label">
                            <input
                              type="radio"
                              checked={editedProposed.soil_type === s}
                              onChange={() => setEditedProposed(prev => ({ ...prev, soil_type: s }))}
                            />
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
                            <input
                              type="checkbox"
                              checked={(editedProposed.crops_grown || []).includes(crop)}
                              onChange={() => toggleEditCrop(crop)}
                            />
                            {crop}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="pending-actions">
                  {!editMode ? (
                    <>
                      <button
                        className="btn btn-success"
                        disabled={actionLoading}
                        onClick={() => handleApprove(selectedEdit.pendingEdit.proposed_data)}
                      >
                        ✓ Approve
                      </button>
                      <button
                        className="btn btn-ghost"
                        disabled={actionLoading}
                        onClick={() => { setEditMode(true); setEditedProposed({ ...selectedEdit.pendingEdit.proposed_data }) }}
                      >
                        ✏️ Edit then Approve
                      </button>
                      <button
                        className="btn btn-danger"
                        disabled={actionLoading}
                        onClick={handleReject}
                      >
                        ✕ Reject
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="btn btn-success"
                        disabled={actionLoading}
                        onClick={() => handleApprove(editedProposed)}
                      >
                        {actionLoading ? 'Saving…' : '✓ Approve with Adjustments'}
                      </button>
                      <button
                        className="btn btn-ghost"
                        disabled={actionLoading}
                        onClick={() => setEditMode(false)}
                      >
                        ← Back to Comparison
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="pending-detail pending-detail--empty">
                <p>Select a pending request from the list to review it.</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
