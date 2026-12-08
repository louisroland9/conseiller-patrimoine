import { useState } from 'react'
import { couleurClasse } from '../components/couleurs'
import { grouper, lignesActives, valeurDetenue } from '../domain/calculs'
import { fmtEur, fmtPct } from '../domain/format'
import type { VueProps } from './props'

export function Etablissements({ p, mois }: VueProps) {
  const groupes = grouper(p, mois, (l) => l.etablissement || 'Sans établissement')
  const [ouvert, setOuvert] = useState<string | null>(null)
  const actives = lignesActives(p, mois)

  return (
    <div className="pile">
      <div className="grille g3">
        {groupes.map((g) => (
          <button key={g.cle} className="carte" style={{ textAlign: 'left', cursor: 'pointer', outline: ouvert === g.cle ? '2px solid var(--accent)' : undefined }} onClick={() => setOuvert(ouvert === g.cle ? null : g.cle)}>
            <h3>{g.cle}</h3>
            <div style={{ fontSize: 22, fontWeight: 600 }} className={g.net < 0 ? 'down' : ''}>{fmtEur(g.net)}</div>
            <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
              {g.nbLignes} ligne{g.nbLignes > 1 ? 's' : ''}
              {g.passif > 0 && <> · dont dette {fmtEur(-g.passif)}</>}
              {g.actif > 0 && <> · TRI nn {fmtPct(g.triMoyen)}</>}
            </div>
          </button>
        ))}
      </div>
      {ouvert && (
        <div className="carte">
          <h3>{ouvert}</h3>
          <table>
            <thead><tr><th>Ligne</th><th>Classe</th><th className="num">Valeur détenue</th></tr></thead>
            <tbody>
              {actives.filter((l) => (l.etablissement || 'Sans établissement') === ouvert).map((l) => (
                <tr key={l.id}>
                  <td>{l.nom}</td>
                  <td><span className="pastille" style={{ background: couleurClasse(p.classes, l.classe) }} />{l.classe}</td>
                  <td className="num">{l.sens === 'passif' ? '−' : ''}{fmtEur(valeurDetenue(p, l, mois))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
