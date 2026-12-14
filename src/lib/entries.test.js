import { describe, expect, it } from 'vitest'
import {
  STORAGE_KEY,
  balanceBefore,
  filterFrom,
  loadEntries,
  monthRange,
  monthlySeries,
  rangeStart,
  saveEntries,
  sortEntries,
  spendingByCategory,
  totals,
} from './entries.js'

const e = (id, type, amount, date, category = 'Other') => ({ id, type, amount, date, category, note: '' })

const sample = [
  e('a', 'income', 1000, '2026-01-01', 'Salary'),
  e('b', 'expense', 200.1, '2026-01-10', 'Food'),
  e('c', 'expense', 300, '2026-03-05', 'Rent'),
  e('d', 'expense', 50.2, '2026-03-06', 'Food'),
  e('f', 'income', 100, '2026-03-20', 'Gift'),
]

function memoryStorage() {
  const m = new Map()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }
}

describe('totals', () => {
  it('sums income, expense and balance with cent rounding', () => {
    expect(totals(sample)).toEqual({ income: 1100, expense: 550.3, balance: 549.7 })
  })
  it('handles empty', () => {
    expect(totals([])).toEqual({ income: 0, expense: 0, balance: 0 })
  })
})

describe('monthRange', () => {
  it('crosses year boundaries', () => {
    expect(monthRange('2025-11', '2026-02')).toEqual(['2025-11', '2025-12', '2026-01', '2026-02'])
  })
})

describe('monthlySeries', () => {
  it('fills empty months and carries a running balance', () => {
    const s = monthlySeries(sample)
    expect(s.map((r) => r.month)).toEqual(['2026-01', '2026-02', '2026-03'])
    expect(s[0]).toMatchObject({ income: 1000, expense: 200.1, balance: 799.9 })
    expect(s[1]).toMatchObject({ income: 0, expense: 0, balance: 799.9 })
    expect(s[2]).toMatchObject({ income: 100, expense: 350.2, balance: 549.7 })
  })
  it('starts from an opening balance', () => {
    expect(monthlySeries([e('x', 'expense', 10, '2026-05-01')], 100)[0].balance).toBe(90)
  })
})

describe('spendingByCategory', () => {
  it('groups expenses only, largest first', () => {
    expect(spendingByCategory(sample)).toEqual([
      { category: 'Rent', amount: 300 },
      { category: 'Food', amount: 250.3 },
    ])
  })
})

describe('date windows', () => {
  const now = new Date(2026, 2, 15) // 15 Mar 2026
  it('computes preset starts', () => {
    expect(rangeStart('all', now)).toBeNull()
    expect(rangeStart('month', now)).toBe('2026-03-01')
    expect(rangeStart('3m', now)).toBe('2026-01-01')
    expect(rangeStart('12m', now)).toBe('2025-04-01')
    expect(rangeStart('year', now)).toBe('2026-01-01')
  })
  it('filters and computes the carried-in balance', () => {
    expect(filterFrom(sample, '2026-03-01').map((x) => x.id)).toEqual(['c', 'd', 'f'])
    expect(balanceBefore(sample, '2026-03-01')).toBe(799.9)
  })
})

describe('sortEntries', () => {
  it('puts newest first', () => {
    expect(sortEntries(sample).map((x) => x.id)).toEqual(['f', 'd', 'c', 'b', 'a'])
  })
})

describe('storage', () => {
  it('round-trips and drops malformed rows', () => {
    const s = memoryStorage()
    saveEntries(sample, s)
    expect(loadEntries(s)).toHaveLength(5)
    s.setItem(STORAGE_KEY, JSON.stringify([...sample, { id: 'bad', type: 'income', amount: -5, date: 'x' }]))
    expect(loadEntries(s)).toHaveLength(5)
  })
  it('survives corrupt JSON', () => {
    const s = memoryStorage()
    s.setItem(STORAGE_KEY, '{not json')
    expect(loadEntries(s)).toEqual([])
  })
})
