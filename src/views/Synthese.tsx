import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltip } from '../components/ChartTooltip'
import { couleurClasse } from '../components/couleurs'
import { Kpi } from '../components/Kpi'
import { grouper, moisPrecedent, serieTotaux, totaux } from '../domain/calculs'
import { fmtEur, fmtMois, fmtPct } from '../domain/format'
import type { VueProps } from './props'

export const axeEur = (v: number) => `${Math.round(v / 1000).toLocaleString('fr-FR')} k€`
export const axeMois = (m: string) => fmtMois(m, true)

export function Synthese({ p, mois }: VueProps) {
  const t = totaux(p, mois)
  const prec = p.valeurs && Object.values(p.valeurs).some((v) => v[moisPrecedent(mois)] != null) ? totaux(p, moisPrecedent(mois)) : null
  const serie = serieTotaux(p).filter((s) => s.mois <= mois)
  const classes = grouper(p, mois, (l) => l.classe).filter((g) => g.net !== 0)
  const max = Math.max(...classes.map((c) => Math.abs(c.net)), 1)

  return (
    <div className="pile">
      <div className="grille g4">
        <Kpi label="Patrimoine brut" valeur={t.brut} precedent={prec?.brut} />
        <Kpi label="Passif" valeur={t.passif} precedent={prec?.passif} hausseBonne={false} />
        <Kpi label="Patrimoine net" valeur={t.net} precedent={prec?.net} />
        <Kpi label="Liquidités" valeur={t.liquidites} precedent={prec?.liquidites} />
      </div>
      <div className="grille g2">
        <div className="carte">
          <h3>Évolution du patrimoine net</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={serie} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis dataKey="mois" tickFormatter={axeMois} stroke="var(--axis)" tick={{ fill: 'var(--text-2)', fontSize: 12 }} />
              <YAxis tickFormatter={axeEur} stroke="var(--axis)" tick={{ fill: 'var(--text-2)', fontSize: 12 }} width={70} domain={['auto', 'auto']} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--axis)' }} />
              <Area isAnimationActive={false} type="monotone" dataKey="net" name="Net" stroke="var(--s1)" strokeWidth={2} fill="var(--s1)" fillOpacity={0.12} dot={{ r: 4 }} activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="carte">
          <h3>Répartition par classe <span className="sous">(net de dettes)</span></h3>
          <div className="barre-liste">
            {classes.map((c) => (
              <div className="barre-ligne" key={c.cle} title={`${c.cle} : ${fmtEur(c.net)} — ${fmtPct(c.net / t.net)}`}>
                <span><span className="pastille" style={{ background: couleurClasse(p.classes, c.cle) }} />{c.cle}</span>
                <div className="barre-fond"><div className="barre" style={{ width: `${(Math.abs(c.net) / max) * 100}%`, background: couleurClasse(p.classes, c.cle) }} /></div>
                <span style={{ textAlign: 'right' }}>{fmtEur(c.net)}<br /><span className="muted">{fmtPct(c.net / t.net)}</span></span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="grille g4">
        <div className="carte kpi">
          <div className="label">Rendement théorique net net</div>
          <div className="valeur">{fmtEur(t.rendementAnnuel)}<span className="muted" style={{ fontSize: 14 }}> / an</span></div>
          <div className="delta muted">{fmtEur(t.rendementAnnuel / 12)} / mois · TRI moyen {fmtPct(t.triMoyen)}</div>
        </div>
        <div className="carte kpi">
          <div className="label">Taux d'endettement</div>
          <div className="valeur">{fmtPct(t.brut ? t.passif / t.brut : 0)}</div>
          <div className="delta muted">passif / brut</div>
        </div>
        <div className="carte kpi">
          <div className="label">Part liquide</div>
          <div className="valeur">{fmtPct(t.brut ? t.liquidites / t.brut : 0)}</div>
          <div className="delta muted">du patrimoine brut</div>
        </div>
        <div className="carte kpi">
          <div className="label">Lignes suivies</div>
          <div className="valeur">{p.lignes.filter((l) => !l.cloture).length}</div>
          <div className="delta muted">{p.lignes.filter((l) => l.cloture).length} clôturées</div>
        </div>
      </div>
    </div>
  )
}
