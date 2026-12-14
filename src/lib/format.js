export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'NPR', 'AUD', 'CAD', 'JPY']

const cache = new Map()
function fmt(currency, compact) {
  const key = `${currency}|${compact}`
  if (!cache.has(key)) {
    cache.set(
      key,
      new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
        notation: compact ? 'compact' : 'standard',
        maximumFractionDigits: compact ? 1 : 2,
      }),
    )
  }
  return cache.get(key)
}

export function money(n, currency) {
  return fmt(currency, false).format(n)
}

export function moneyCompact(n, currency) {
  return fmt(currency, true).format(n)
}

export function monthLabel(key, long = false) {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: 'short',
    year: long ? 'numeric' : '2-digit',
  })
}

export function dateLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
