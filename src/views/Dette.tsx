import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltip, legendeTexte } from '../components/ChartTooltip'
import { lignesActives, projectionDette, valeurDetenue } from '../domain/calculs'
import { fmtEur, fmtMois } from '../domain/format'
import { axeEur } from './Synthese'
import type { VueProps } from './props'

const COULEURS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s7)']

export function Dette({ p, mois }: VueProps) {
  const prets = lignesActives(p, mois).filter((l) => l.sens === 'passif')
  if (prets.length === 0) return <div className="carte muted">Aucun passif suivi.</div>

  const projections = prets.map((l) => ({ l, pts: projectionDette(p, l) }))
  const tousMois = [...new Set(projections.flatMap((x) => x.pts.map((pt) => pt.mois)))].sort()
  const serie = tousMois.map((m) => ({
    mois: m,
    ...Object.fromEntries(projections.map(({ l, pts }) => [l.nom, pts.find((pt) => pt.mois === m)?.capital])),
  }))
  const total = prets.reduce((s, l) => s + valeurDetenue(p, l, mois), 0)

  return (
    <div className="pile">
      <div className="grille g4">
        <div className="carte kpi"><div className="label">Capital restant dû (ta part)</div><div className="valeur">{fmtEur(total)}</div></div>
        {projections.map(({ l, pts }) => {
          const fin = pts.at(-1)
          const hist = Object.entries(p.valeurs[l.id] ?? {}).filter(([, v]) => v > 0).sort()
          const amort = hist.length > 1 ? ((hist[0][1] - hist.at(-1)![1]) / (hist.length - 1)) * l.detention : 0
          return (
            <div className="carte kpi" key={l.id}>
              <div className="label">{l.nom}</div>
              <div className="valeur">{fmtEur(valeurDetenue(p, l, mois))}</div>
              <div className="delta muted">
                {amort > 0 ? <>−{fmtEur(amort)} / mois · fin estimée {fin && fmtMois(fin.mois)}</> : 'pas d’amortissement observé'}
              </div>
            </div>
          )
        })}
      </div>
      <div className="carte">
        <h3>Projection de remboursement <span className="sous">(amortissement moyen observé, extrapolé linéairement)</span></h3>
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={serie} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="var(--grid)" vertical={false} />
            <XAxis dataKey="mois" tickFormatter={(m: string) => m.slice(0, 4)} stroke="var(--axis)" tick={{ fill: 'var(--text-2)', fontSize: 12 }} minTickGap={40} />
            <YAxis tickFormatter={axeEur} stroke="var(--axis)" tick={{ fill: 'var(--text-2)', fontSize: 12 }} width={70} />
            <Tooltip content={<ChartTooltip />} />
            {prets.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} formatter={legendeTexte} />}
            {prets.map((l, i) => (
              <Line isAnimationActive={false} key={l.id} type="linear" dataKey={l.nom} stroke={COULEURS[i % COULEURS.length]} strokeWidth={2} dot={false} connectNulls />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
