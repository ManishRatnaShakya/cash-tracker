import { useEffect, useMemo, useRef, useState } from 'react'
import EntryForm from './components/EntryForm.jsx'
import EntryList from './components/EntryList.jsx'
import { BalanceChart, CashFlowChart, CategoryChart } from './components/Charts.jsx'
import {
  SETTINGS_KEY,
  balanceBefore,
  filterFrom,
  monthlySeries,
  rangeStart,
  sampleEntries,
  spendingByCategory,
  totals,
} from './lib/entries.js'
import { CURRENCIES, money } from './lib/format.js'

const RANGES = [
  { id: 'month', label: 'This month' },
  { id: '3m', label: '3 months' },
  { id: '12m', label: '12 months' },
  { id: 'year', label: 'This year' },
  { id: 'all', label: 'All time' },
]

function loadSettings() {
  try {
    return { currency: 'USD', range: '12m', ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }
  } catch {
    return { currency: 'USD', range: '12m' }
  }
}

export default function Dashboard({ store, user, onSignOut }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [settings, setSettings] = useState(loadSettings)
  const [editing, setEditing] = useState(null)
  const [undo, setUndo] = useState(null)
  const [failure, setFailure] = useState('')
  const undoTimer = useRef(null)
  const { currency, range } = settings

  useEffect(() => {
    return store.subscribe(
      (list) => {
        setEntries(list)
        setLoading(false)
      },
      (err) => {
        console.error('Loading entries failed', err)
        setLoading(false)
        setFailure(
          err?.code === 'permission-denied'
            ? 'The database refused access. Publish the rules from firestore.rules in Firebase (Firestore → Rules), then reload.'
            : "Couldn't load your entries. Check your connection and reload.",
        )
      },
    )
  }, [store])
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // ignore
    }
  }, [settings])
  useEffect(() => () => clearTimeout(undoTimer.current), [])

  const start = rangeStart(range)
  const inRange = useMemo(() => filterFrom(entries, start), [entries, start])
  const overall = useMemo(() => totals(entries), [entries])
  const period = useMemo(() => totals(inRange), [inRange])
  const monthly = useMemo(() => monthlySeries(inRange, balanceBefore(entries, start)), [inRange, entries, start])
  const byCategory = useMemo(() => spendingByCategory(inRange), [inRange])
  const rangeLabel = RANGES.find((r) => r.id === range)?.label ?? ''

  // Writes update the list through the store subscription (Firestore applies them locally at once).
  function attempt(promise) {
    promise.catch((err) => {
      console.error('Saving failed', err)
      setFailure(
        err?.code === 'permission-denied'
          ? 'The database refused the change. Check the Firestore rules are published.'
          : "That change couldn't be saved. Check your connection and try again.",
      )
    })
  }

  function showUndo(removed, message, ms) {
    clearTimeout(undoTimer.current)
    setUndo({ entries: removed, message })
    undoTimer.current = setTimeout(() => setUndo(null), ms)
  }

  function save(entry) {
    if (entry.id) {
      attempt(store.update(entry))
      setEditing(null)
    } else {
      attempt(store.add(entry))
    }
  }

  function remove(entry) {
    attempt(store.remove(entry.id))
    if (editing?.id === entry.id) setEditing(null)
    showUndo([entry], `Deleted ${entry.category} entry`, 6000)
  }

  function clearAll() {
    const snapshot = entries
    attempt(store.removeMany(snapshot.map((e) => e.id)))
    setEditing(null)
    showUndo(snapshot, `Cleared ${snapshot.length} entries`, 8000)
  }

  function restore() {
    if (!undo) return
    attempt(store.putMany(undo.entries))
    setUndo(null)
  }

  function edit(entry) {
    setEditing(entry)
    document.getElementById('entry-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const empty = !loading && entries.length === 0

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            ◎
          </span>
          <h1>Cash Tracker</h1>
        </div>
        <div className="topbar-controls">
          <div className="segmented small" role="radiogroup" aria-label="Date range">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={range === r.id}
                className={`segment ${range === r.id ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, range: r.id }))}
              >
                {r.label}
              </button>
            ))}
          </div>
          <select
            className="currency"
            aria-label="Currency"
            value={currency}
            onChange={(e) => setSettings((s) => ({ ...s, currency: e.target.value }))}
          >
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {user && (
            <div className="user-menu">
              <span className="avatar" aria-hidden="true">
                {(user.displayName || user.email || '?').trim()[0].toUpperCase()}
              </span>
              <span className="user-name" title={user.email || ''}>
                {user.displayName || user.email}
              </span>
              <button type="button" className="btn ghost small" onClick={onSignOut}>
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      <main>
        <section className="stats" aria-label="Summary">
          <div className="stat hero">
            <span className="stat-label">Current balance</span>
            <span className={`stat-value ${overall.balance < 0 ? 'negative' : ''}`}>{money(overall.balance, currency)}</span>
            <span className="stat-sub">Across all {entries.length} entries</span>
          </div>
          <div className="stat">
            <span className="stat-label">
              <span className="dot income" aria-hidden="true" />
              Money in
            </span>
            <span className="stat-value">{money(period.income, currency)}</span>
            <span className="stat-sub">{rangeLabel}</span>
          </div>
          <div className="stat">
            <span className="stat-label">
              <span className="dot expense" aria-hidden="true" />
              Money out
            </span>
            <span className="stat-value">{money(period.expense, currency)}</span>
            <span className="stat-sub">{rangeLabel}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Net</span>
            <span className={`stat-value ${period.balance < 0 ? 'negative' : period.balance > 0 ? 'positive' : ''}`}>
              {period.balance > 0 ? '+' : ''}
              {money(period.balance, currency)}
            </span>
            <span className="stat-sub">
              {period.income > 0
                ? `${Math.round((period.balance / period.income) * 100)}% of income saved`
                : rangeLabel}
            </span>
          </div>
        </section>

        {loading ? (
          <section className="card welcome">
            <p>Loading your entries…</p>
          </section>
        ) : empty ? (
          <section className="card welcome">
            <h2>Start tracking your cash</h2>
            <p>Add your first entry below, or load six months of sample data to see how the dashboard looks.</p>
            <button type="button" className="btn primary" onClick={() => attempt(store.putMany(sampleEntries()))}>
              Load sample data
            </button>
          </section>
        ) : (
          <div className="charts">
            <CashFlowChart data={monthly} currency={currency} />
            <BalanceChart data={monthly} currency={currency} />
            <CategoryChart data={byCategory} currency={currency} />
          </div>
        )}

        <div className="workspace">
          <div id="entry-form" className="form-col">
            <EntryForm
              key={editing?.id ?? 'new'}
              editing={editing}
              currency={currency}
              onSave={save}
              onCancel={() => setEditing(null)}
            />
            {!empty && (
              <button type="button" className="btn ghost danger-text clear-all" onClick={clearAll}>
                Clear all entries
              </button>
            )}
          </div>
          <EntryList
            entries={inRange}
            currency={currency}
            editingId={editing?.id}
            onEdit={edit}
            onDelete={remove}
          />
        </div>
      </main>

      <footer className="footer">
        {user ? 'Your entries are saved to your account.' : 'Data is saved in this browser only.'}
      </footer>

      {failure && (
        <div className="toast error" role="alert">
          <span>{failure}</span>
          <button type="button" className="btn link" onClick={() => setFailure('')}>
            Dismiss
          </button>
        </div>
      )}

      {undo && (
        <div className="toast" role="status">
          <span>{undo.message}</span>
          <button type="button" className="btn link" onClick={restore}>
            Undo
          </button>
        </div>
      )}
    </div>
  )
}
