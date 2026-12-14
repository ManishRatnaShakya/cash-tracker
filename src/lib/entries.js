// Pure helpers for cash entries. An entry looks like:
// { id, type: 'income' | 'expense', amount: number, date: 'YYYY-MM-DD', category: string, note: string }

export const STORAGE_KEY = 'cash-tracker:entries:v1'
export const SETTINGS_KEY = 'cash-tracker:settings:v1'

export const INCOME_CATEGORIES = ['Salary', 'Business', 'Freelance', 'Gift', 'Interest', 'Other']
export const EXPENSE_CATEGORIES = [
  'Food',
  'Rent',
  'Transport',
  'Utilities',
  'Shopping',
  'Health',
  'Entertainment',
  'Education',
  'Other',
]

export function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function todayISO(now = new Date()) {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function isValidEntry(e) {
  return (
    e &&
    typeof e.id === 'string' &&
    (e.type === 'income' || e.type === 'expense') &&
    typeof e.amount === 'number' &&
    Number.isFinite(e.amount) &&
    e.amount > 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(e.date)
  )
}

export function loadEntries(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidEntry).map((e) => ({
      ...e,
      category: e.category || 'Other',
      note: e.note || '',
    }))
  } catch {
    return []
  }
}

export function saveEntries(entries, storage = globalThis.localStorage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // Storage full or unavailable: keep working in memory.
  }
}

/** Newest first; ties broken by type then id so ordering is stable. */
export function sortEntries(entries) {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    return a.id < b.id ? 1 : -1
  })
}

export function totals(entries) {
  let income = 0
  let expense = 0
  for (const e of entries) {
    if (e.type === 'income') income += e.amount
    else expense += e.amount
  }
  return { income: round2(income), expense: round2(expense), balance: round2(income - expense) }
}

export function round2(n) {
  return Math.round(n * 100) / 100
}

export function monthKey(date) {
  return date.slice(0, 7)
}

/** Every 'YYYY-MM' from first to last inclusive. */
export function monthRange(first, last) {
  const out = []
  let [y, m] = first.split('-').map(Number)
  const [ly, lm] = last.split('-').map(Number)
  while (y < ly || (y === ly && m <= lm)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`)
    m += 1
    if (m > 12) {
      m = 1
      y += 1
    }
  }
  return out
}

/**
 * Income, expense and end-of-month running balance per month.
 * `openingBalance` is the balance carried in from entries before the window.
 */
export function monthlySeries(entries, openingBalance = 0) {
  if (entries.length === 0) return []
  const byMonth = new Map()
  let min = entries[0].date
  let max = entries[0].date
  for (const e of entries) {
    if (e.date < min) min = e.date
    if (e.date > max) max = e.date
    const k = monthKey(e.date)
    const row = byMonth.get(k) || { income: 0, expense: 0 }
    row[e.type] += e.amount
    byMonth.set(k, row)
  }
  let running = openingBalance
  return monthRange(monthKey(min), monthKey(max)).map((month) => {
    const row = byMonth.get(month) || { income: 0, expense: 0 }
    running += row.income - row.expense
    return {
      month,
      income: round2(row.income),
      expense: round2(row.expense),
      net: round2(row.income - row.expense),
      balance: round2(running),
    }
  })
}

/** Expense totals by category, largest first. */
export function spendingByCategory(entries) {
  const map = new Map()
  for (const e of entries) {
    if (e.type !== 'expense') continue
    map.set(e.category, (map.get(e.category) || 0) + e.amount)
  }
  return [...map.entries()]
    .map(([category, amount]) => ({ category, amount: round2(amount) }))
    .sort((a, b) => b.amount - a.amount)
}

/** Date-window presets. Returns the inclusive start date, or null for all time. */
export function rangeStart(preset, now = new Date()) {
  const y = now.getFullYear()
  const m = now.getMonth()
  switch (preset) {
    case 'month':
      return todayISO(new Date(y, m, 1))
    case '3m':
      return todayISO(new Date(y, m - 2, 1))
    case '12m':
      return todayISO(new Date(y, m - 11, 1))
    case 'year':
      return todayISO(new Date(y, 0, 1))
    default:
      return null
  }
}

export function filterFrom(entries, start) {
  if (!start) return entries
  return entries.filter((e) => e.date >= start)
}

export function balanceBefore(entries, start) {
  if (!start) return 0
  return totals(entries.filter((e) => e.date < start)).balance
}

export function sampleEntries(now = new Date()) {
  const rows = []
  const add = (monthsAgo, day, type, amount, category, note) => {
    const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, day)
    if (d > now) return
    rows.push({ id: newId(), type, amount, date: todayISO(d), category, note })
  }
  for (let i = 5; i >= 0; i--) {
    add(i, 1, 'income', 4200, 'Salary', 'Monthly salary')
    add(i, 2, 'expense', 1350, 'Rent', 'Apartment')
    add(i, 5, 'expense', 180 + i * 12, 'Utilities', 'Electricity & internet')
    add(i, 8, 'expense', 320 + (i % 3) * 45, 'Food', 'Groceries')
    add(i, 12, 'expense', 95 + (i % 2) * 30, 'Transport', 'Fuel & bus pass')
    add(i, 15, 'expense', 140 + (i % 4) * 60, 'Shopping', '')
    add(i, 20, 'expense', 210 - (i % 3) * 40, 'Food', 'Eating out')
    add(i, 24, 'expense', 60 + (i % 2) * 80, 'Entertainment', '')
    if (i % 2 === 0) add(i, 18, 'income', 650 + i * 50, 'Freelance', 'Side project')
    if (i === 3) add(i, 22, 'expense', 420, 'Health', 'Dental')
  }
  return rows
}
