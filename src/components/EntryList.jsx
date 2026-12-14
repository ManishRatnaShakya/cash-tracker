import { useMemo, useState } from 'react'
import { dateLabel, money } from '../lib/format.js'

export default function EntryList({ entries, currency, editingId, onEdit, onDelete }) {
  const [type, setType] = useState('all')
  const [query, setQuery] = useState('')

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter(
      (e) =>
        (type === 'all' || e.type === type) &&
        (!q || e.category.toLowerCase().includes(q) || e.note.toLowerCase().includes(q)),
    )
  }, [entries, type, query])

  return (
    <section className="card entry-list" aria-labelledby="entries-title">
      <div className="list-head">
        <h2 className="card-title" id="entries-title">
          Entries <span className="count">{shown.length}</span>
        </h2>
        <div className="list-filters">
          <input
            type="search"
            placeholder="Search entries"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search entries"
          />
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type">
            <option value="all">All</option>
            <option value="income">Money in</option>
            <option value="expense">Money out</option>
          </select>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="empty">{entries.length === 0 ? 'No entries in this period.' : 'No entries match.'}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Category</th>
                <th scope="col">Note</th>
                <th scope="col" className="num">
                  Amount
                </th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.id} className={editingId === e.id ? 'editing' : ''}>
                  <td className="nowrap">{dateLabel(e.date)}</td>
                  <td>
                    <span className={`pill ${e.type}`}>
                      <span className="pill-icon" aria-hidden="true">
                        {e.type === 'income' ? '↓' : '↑'}
                      </span>
                      {e.category}
                    </span>
                  </td>
                  <td className="note">{e.note || <span className="muted">—</span>}</td>
                  <td className={`num amount ${e.type}`}>
                    <span className="sr-only">{e.type === 'income' ? 'In' : 'Out'} </span>
                    {e.type === 'income' ? '+' : '−'}
                    {money(e.amount, currency)}
                  </td>
                  <td className="row-actions">
                    <button type="button" className="icon-btn" onClick={() => onEdit(e)} aria-label={`Edit ${e.category} entry`}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => onDelete(e)}
                      aria-label={`Delete ${e.category} entry`}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
