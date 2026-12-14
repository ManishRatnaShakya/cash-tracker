import { useState } from 'react'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, todayISO } from '../lib/entries.js'

function blank(type = 'expense') {
  return { type, amount: '', date: todayISO(), category: type === 'income' ? 'Salary' : 'Food', note: '' }
}

function fromEntry(entry) {
  return { ...entry, amount: String(entry.amount) }
}

/**
 * Add / edit form. Parent passes `editing` (an entry or null) and a `key`
 * that changes with it, so the form re-initialises when editing starts.
 */
export default function EntryForm({ editing, onSave, onCancel, currency }) {
  const [form, setForm] = useState(() => (editing ? fromEntry(editing) : blank()))
  const [error, setError] = useState('')
  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  const categoryOptions = categories.includes(form.category) ? categories : [...categories, form.category]

  const set = (field) => (ev) => setForm((f) => ({ ...f, [field]: ev.target.value }))

  const setType = (type) =>
    setForm((f) => ({
      ...f,
      type,
      category: (type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0],
    }))

  function submit(ev) {
    ev.preventDefault()
    const amount = Number(form.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter an amount greater than zero.')
      return
    }
    if (!form.date) {
      setError('Pick a date.')
      return
    }
    setError('')
    onSave({
      ...form,
      amount: Math.round(amount * 100) / 100,
      note: form.note.trim(),
    })
    if (!editing) setForm((f) => ({ ...blank(f.type), date: f.date }))
  }

  return (
    <form className="card entry-form" onSubmit={submit} noValidate>
      <h2 className="card-title">{editing ? 'Edit entry' : 'Add entry'}</h2>

      <div className="segmented" role="radiogroup" aria-label="Entry type">
        {['income', 'expense'].map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={form.type === t}
            className={`segment ${form.type === t ? `active ${t}` : ''}`}
            onClick={() => setType(t)}
          >
            {t === 'income' ? 'Money in' : 'Money out'}
          </button>
        ))}
      </div>

      <label className="field">
        <span>Amount ({currency})</span>
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={form.amount}
          onChange={set('amount')}
          aria-invalid={!!error && !(Number(form.amount) > 0)}
          autoFocus={!!editing}
        />
      </label>

      <div className="field-row">
        <label className="field">
          <span>Date</span>
          <input type="date" value={form.date} onChange={set('date')} />
        </label>
        <label className="field">
          <span>Category</span>
          <select value={form.category} onChange={set('category')}>
            {categoryOptions.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        <span>Note</span>
        <input type="text" placeholder="Optional" value={form.note} onChange={set('note')} maxLength={120} />
      </label>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn primary">
          {editing ? 'Save changes' : 'Add entry'}
        </button>
        {editing && (
          <button type="button" className="btn ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
