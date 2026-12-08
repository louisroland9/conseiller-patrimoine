import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltip, legendeTexte } from '../components/ChartTooltip'
import { Kpi } from '../components/Kpi'
import { lignesActives, moisDisponibles, moisPrecedent, totaux, valeurDetenue } from '../domain/calculs'
import { fmtEur, fmtPct } from '../domain/format'
import { axeEur, axeMois } from './Synthese'
import type { VueProps } from './props'

export function Liquidites({ p, mois }: VueProps) {
  const t = totaux(p, mois)
  const tp = totaux(p, moisPrecedent(mois))
  const serie = moisDisponibles(p).filter((m) => m <= mois).map((m) => {
    const x = totaux(p, m)
    return { mois: m, Disponible: x.liquidites, Bloqué: x.brut - x.liquidites }
  })
  const lignes = lignesActives(p, mois)
    .filter((l) => l.sens === 'actif' && l.disponible)
    .map((l) => ({ l, v: valeurDetenue(p, l, mois) }))
    .filter((x) => x.v !== 0)
    .sort((a, b) => b.v - a.v)

  return (
    <div className="pile">
      <div className="grille g4">
        <Kpi label="Disponible" valeur={t.liquidites} precedent={tp.liquidites} />
        <Kpi label="Bloqué / illiquide" valeur={t.brut - t.liquidites} precedent={tp.brut - tp.liquidites} />
        <div className="carte kpi"><div className="label">Part liquide</div><div className="valeur">{fmtPct(t.brut ? t.liquidites / t.brut : 0)}</div></div>
        <div className="carte kpi"><div className="label">Lignes disponibles</div><div className="valeur">{lignes.length}</div></div>
      </div>
      <div className="grille g2">
        <div className="carte">
          <h3>Disponible vs bloqué</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={serie} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis dataKey="mois" tickFormatter={axeMois} stroke="var(--axis)" tick={{ fill: 'var(--text-2)', fontSize: 12 }} />
              <YAxis tickFormatter={axeEur} stroke="var(--axis)" tick={{ fill: 'var(--text-2)', fontSize: 12 }} width={70} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--grid)', opacity: 0.4 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} formatter={legendeTexte} />
              <Bar isAnimationActive={false} dataKey="Bloqué" stackId="a" fill="var(--s2)" stroke="var(--surface)" strokeWidth={2} />
              <Bar isAnimationActive={false} dataKey="Disponible" stackId="a" fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="carte">
          <h3>Détail des liquidités</h3>
          <table>
            <tbody>
              {lignes.map(({ l, v }) => (
                <tr key={l.id}><td>{l.nom}</td><td className="num">{fmtEur(v)}</td><td className="num muted">{fmtPct(v / t.liquidites)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
