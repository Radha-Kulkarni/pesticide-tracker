import { Link } from 'react-router-dom'

/**
 * Shared entries table used on Admin FarmerDetail page and Farmer Dashboard.
 * @param {Array}    entries      - array of entry objects from DB
 * @param {boolean}  isAdmin      - if true, shows Edit/Delete action buttons
 * @param {Function} onEdit       - called with entry object when admin clicks Edit
 * @param {Function} onDelete     - called with entry id when admin clicks Delete
 */
export default function EntriesTable({ entries = [], isAdmin = false, onEdit, onDelete }) {
  if (entries.length === 0) {
    return (
      <div className="empty-state">
        <p>No entries yet.</p>
      </div>
    )
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>Entry No</th>
            <th>Crop Type</th>
            <th>Date of First Use</th>
            <th>Method Used</th>
            <th>Vegetative Growth</th>
            <th>Yield Result</th>
            {isAdmin && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td className="text-center">#{entry.entry_no}</td>
              <td>
                {entry.crops_grown && entry.crops_grown.length > 0 ? (
                  <ol className="crop-list">
                    {entry.crops_grown.map((crop, i) => (
                      <li key={i}>{crop}</li>
                    ))}
                  </ol>
                ) : '—'}
              </td>
              <td>{entry.date_of_first_use ? new Date(entry.date_of_first_use).toLocaleDateString('en-IN') : '—'}</td>
              <td>
                <span className={`badge badge-method-${(entry.method_of_use || '').toLowerCase().replace(/\s+/g, '-')}`}>
                  {entry.method_of_use || '—'}
                </span>
              </td>
              <td>
                <span className={`badge badge-growth-${(entry.vegetative_growth || '').toLowerCase().replace(/\s+/g, '-')}`}>
                  {entry.vegetative_growth || '—'}
                </span>
              </td>
              <td>
                <span className={`badge badge-yield-${(entry.yield_result || '').toLowerCase().replace(/\s+/g, '-')}`}>
                  {entry.yield_result || '—'}
                </span>
              </td>
              {isAdmin && (
                <td className="action-cell">
                  <button className="btn btn-sm btn-ghost" onClick={() => onEdit(entry)}>Edit</button>
                  <button className="btn btn-sm btn-danger-ghost" onClick={() => onDelete(entry.id)}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
