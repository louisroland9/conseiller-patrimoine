import { fmtEur, fmtMois } from '../domain/format'

interface Item { name?: string | number; value?: number | string; color?: string }
interface Props { active?: boolean; payload?: readonly Item[]; label?: string | number }

export function ChartTooltip({ active, payload, label }: Props) {
  if (!active || !payload?.length) return null
  return (
    <div className="tooltip">
      <div className="t">{typeof label === 'string' && /^\d{4}-\d{2}$/.test(label) ? fmtMois(label) : label}</div>
      {[...payload].reverse().map((p) => (
        <div className="r" key={String(p.name)}>
          <span><span className="pastille" style={{ background: p.color }} />{p.name}</span>
          <span>{fmtEur(Number(p.value))}</span>
        </div>
      ))}
    </div>
  )
}

/** Libellé de légende en encre de texte (la pastille porte la couleur). */
export const legendeTexte = (v: string) => <span style={{ color: 'var(--text-2)' }}>{v}</span>
