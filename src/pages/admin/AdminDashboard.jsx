import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../contexts/AuthContext'
import LoadingSpinner from '../../components/LoadingSpinner'
import toast from 'react-hot-toast'

export default function AdminDashboard() {
  const { farmer, logout } = useAuth()
  const navigate = useNavigate()
  const [farmers, setFarmers] = useState([])
  const [totalEntries, setTotalEntries] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [pendingFarmerIds, setPendingFarmerIds] = useState(new Set())
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    setLoading(true)
    try {
      // Fetch all farmers (excluding admin)
      const { data: farmersData, error: farmersErr } = await supabase
        .from('farmers')
        .select('id, name, farmer_id, village, district, registered_date')
        .eq('role', 'farmer')
        .order('registered_date', { ascending: false })

      if (farmersErr) throw farmersErr

      // Count total entries
      const { count: entryCount, error: entryErr } = await supabase
        .from('entries')
        .select('*', { count: 'exact', head: true })

      if (entryErr) throw entryErr

      // Get pending edits
      const { data: pendingData, error: pendingErr } = await supabase
        .from('pending_edits')
        .select('id, farmer_id')
        .eq('status', 'pending')

      if (pendingErr) throw pendingErr

      setFarmers(farmersData || [])
      setTotalEntries(entryCount || 0)
      setPendingCount(pendingData?.length || 0)
      setPendingFarmerIds(new Set(pendingData?.map(p => p.farmer_id) || []))
    } catch (err) {
      toast.error('Failed to load dashboard data.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  if (loading) return <LoadingSpinner fullPage />

  return (
    <div className="page-wrapper">
      {/* Top Nav */}
      <header className="top-nav">
        <div className="nav-brand">
          <span className="nav-logo">🌿</span>
          <span className="nav-title">Pesticide Tracker</span>
          <span className="nav-role-badge">Admin</span>
        </div>
        <div className="nav-actions">
          <Link to="/admin/pending-edits" className="btn btn-ghost nav-pending-btn">
            Pending Reviews
            {pendingCount > 0 && (
              <span className="badge-count">{pendingCount}</span>
            )}
          </Link>
          <button className="btn btn-ghost" onClick={handleLogout}>Sign Out</button>
        </div>
      </header>

      <main className="page-content">
        {/* Stats Bar */}
        <section className="stats-bar">
          <div className="stat-card">
            <div className="stat-value">{farmers.length}</div>
            <div className="stat-label">Total Farmers</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{totalEntries}</div>
            <div className="stat-label">Total Entries</div>
          </div>
          <div className="stat-card">
            <div className="stat-value stat-value--pending">{pendingCount}</div>
            <div className="stat-label">Pending Reviews</div>
          </div>
        </section>

        {/* Farmers List */}
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">Farmers</h2>
            <Link to="/admin/add-farmer" className="btn btn-primary">
              + Add Farmer
            </Link>
          </div>

          {farmers.length === 0 ? (
            <div className="empty-state">
              <p>No farmers registered yet. Click "Add Farmer" to get started.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Farmer ID</th>
                    <th>Name</th>
                    <th>Village</th>
                    <th>District</th>
                    <th>Registered</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {farmers.map((f) => (
                    <tr
                      key={f.id}
                      className="clickable-row"
                      onClick={() => navigate(`/admin/farmer/${f.id}`)}
                    >
                      <td className="font-mono">{f.farmer_id}</td>
                      <td className="font-semibold">{f.name}</td>
                      <td>{f.village || '—'}</td>
                      <td>{f.district || '—'}</td>
                      <td>{f.registered_date ? new Date(f.registered_date).toLocaleDateString('en-IN') : '—'}</td>
                      <td>
                        {pendingFarmerIds.has(f.id) ? (
                          <span className="badge badge-pending">⏳ Pending Edit</span>
                        ) : (
                          <span className="badge badge-active">Active</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
