const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const eur2 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 })
const pct = new Intl.NumberFormat('fr-FR', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const fmtEur = (v: number) => eur.format(v)
export const fmtEur2 = (v: number) => eur2.format(v)
export const fmtPct = (v: number | null) => (v == null ? '—' : pct.format(v))

export function fmtMois(m: string, court = false): string {
  const [a, mm] = m.split('-').map(Number)
  const d = new Date(a, mm - 1, 1)
  return d.toLocaleDateString('fr-FR', court ? { month: 'short', year: '2-digit' } : { month: 'long', year: 'numeric' })
}

export function fmtDelta(v: number): string {
  const s = fmtEur(v)
  return v > 0 ? `+${s}` : s
}

/** "1 234,56 €" / "12,5%" / "0,5" → nombre. */
export function parseNombreFr(s: string): number | null {
  const t = s.replace(/[\s  €%]/g, '').replace(',', '.')
  if (t === '' || t === '-') return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}
