import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltip } from '../components/ChartTooltip'
import { couleurClasse } from '../components/couleurs'
import { grouper, moisDisponibles } from '../domain/calculs'
import { fmtEur, fmtMois, parseNombreFr } from '../domain/format'
import { axeEur, axeMois } from './Synthese'
import type { VueProps } from './props'

export function Historique({ p, mois: moisSel, maj }: VueProps) {
  const mois = moisDisponibles(p)
  const classesActives = p.classes.filter((c) => p.lignes.some((l) => l.classe === c && l.sens === 'actif'))
  const serie = mois.filter((m) => m <= moisSel).map((m) => {
    const g = grouper(p, m, (l) => l.classe)
    return { mois: m, ...Object.fromEntries(classesActives.map((c) => [c, g.find((x) => x.cle === c)?.actif ?? 0])) }
  })

  const ecrire = (id: string, m: string, s: string) => {
    const n = parseNombreFr(s)
    maj((d) => {
      const v = { ...d.valeurs[id] }
      if (n == null) delete v[m]
      else v[m] = n
      d.valeurs[id] = v
      return d
    })
  }

  const lignes = [...p.lignes].sort((a, b) => Number(a.cloture) - Number(b.cloture) || a.classe.localeCompare(b.classe))

  return (
    <div className="pile">
      <div className="carte">
        <h3>Actifs détenus par classe <span className="sous">(empilés, avant dettes)</span></h3>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={serie} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="var(--grid)" vertical={false} />
            <XAxis dataKey="mois" tickFormatter={axeMois} stroke="var(--axis)" tick={{ fill: 'var(--text-2)', fontSize: 12 }} />
            <YAxis tickFormatter={axeEur} stroke="var(--axis)" tick={{ fill: 'var(--text-2)', fontSize: 12 }} width={70} />
            <Tooltip content={<ChartTooltip />} />
            {classesActives.map((c) => (
              <Area isAnimationActive={false} key={c} type="monotone" dataKey={c} stackId="1" stroke="var(--surface)" strokeWidth={2} fill={couleurClasse(p.classes, c)} fillOpacity={0.9} />
            ))}
          </AreaChart>
        </ResponsiveContainer>
        <div className="filtres" style={{ justifyContent: 'center', fontSize: 12, color: 'var(--text-2)' }}>
          {[...classesActives].reverse().map((c) => <span key={c}><span className="pastille" style={{ background: couleurClasse(p.classes, c) }} />{c}</span>)}
        </div>
      </div>
      <div className="carte">
        <h3>Valeurs mensuelles <span className="sous">(à 100 %, avant détention — cliquer pour modifier)</span></h3>
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Ligne</th>{mois.map((m) => <th key={m} className="num">{fmtMois(m, true)}</th>)}</tr>
            </thead>
            <tbody>
              {lignes.map((l) => (
                <tr key={l.id} className={l.cloture ? 'cloture' : ''}>
                  <td><span className="pastille" style={{ background: couleurClasse(p.classes, l.classe) }} />{l.nom}{l.sens === 'passif' && <span className="muted"> (passif)</span>}</td>
                  {mois.map((m) => {
                    const v = p.valeurs[l.id]?.[m]
                    return (
                      <td key={m} className="num" style={{ minWidth: 110 }}>
                        <input
                          key={`${l.id}-${m}-${v}`}
                          className="cell num"
                          defaultValue={v == null ? '' : v.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
                          placeholder="—"
                          title={v == null ? 'non saisi' : fmtEur(v)}
                          onBlur={(e) => { if ((parseNombreFr(e.target.value) ?? undefined) !== v) ecrire(l.id, m, e.target.value) }}
                        />
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
