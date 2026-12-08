import { fmtDelta, fmtEur } from '../domain/format'

interface Props {
  label: string
  valeur: number
  precedent?: number
  /** Une hausse est-elle une bonne nouvelle ? (false pour le passif) */
  hausseBonne?: boolean
  detail?: string
}

export function Kpi({ label, valeur, precedent, hausseBonne = true, detail }: Props) {
  const delta = precedent == null ? null : valeur - precedent
  const pct = delta != null && precedent ? delta / Math.abs(precedent) : null
  const bon = delta != null && (hausseBonne ? delta >= 0 : delta <= 0)
  return (
    <div className="carte kpi">
      <div className="label">{label}</div>
      <div className="valeur">{fmtEur(valeur)}</div>
      {delta != null && Math.round(delta) !== 0 ? (
        <div className={`delta ${bon ? 'up' : 'down'}`}>
          {delta > 0 ? '▲' : '▼'} {fmtDelta(delta)}
          {pct != null && ` (${(pct * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %)`}
          <span className="muted"> vs M-1</span>
        </div>
      ) : (
        <div className="delta muted">{detail ?? 'stable vs M-1'}</div>
      )}
    </div>
  )
}
