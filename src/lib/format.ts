const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function formatDate(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T00:00:00Z`))
}

/** "in 4 months", "2 years ago", "today" — coarse, human scale. */
export function relativeDays(days: number): string {
  const abs = Math.abs(days)
  if (abs < 1) return 'today'
  const [value, unit] = abs >= 365 ? [Math.round(abs / 365), 'year'] : abs >= 60 ? [Math.round(abs / 30), 'month'] : [abs, 'day']
  const label = `${value} ${unit}${value === 1 ? '' : 's'}`
  return days > 0 ? `in ${label}` : `${label} ago`
}

export function daysSince(isoDate: string, now = new Date()): number {
  return Math.round((now.getTime() - Date.parse(isoDate)) / 86_400_000)
}

export function formatArea(m2: number): string {
  return `${m2.toLocaleString('en-GB', { maximumFractionDigits: 1 })} m²`
}

export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${n.toLocaleString('en-GB')} ${n === 1 ? singular : pluralForm}`
}
