import { fmtEur } from '../domain/format'

export const VUES = [
  ['synthese', 'Synthèse'],
  ['lignes', 'Lignes'],
  ['historique', 'Historique'],
  ['etablissements', 'Établissements'],
  ['liquidites', 'Liquidités'],
  ['dette', 'Dette'],
  ['projets', "Projets d'invest"],
] as const

export type Vue = (typeof VUES)[number][0]

interface Props {
  vue: Vue
  setVue: (v: Vue) => void
  net: number
  statut: 'ok' | 'enregistrement' | 'erreur'
  onSaisie: () => void
}

export function Sidebar({ vue, setVue, net, statut, onSaisie }: Props) {
  return (
    <nav className="sidebar">
      <h1>Patrimoine</h1>
      {VUES.map(([id, label]) => (
        <button key={id} className={`nav-item ${vue === id ? 'actif' : ''}`} onClick={() => setVue(id)}>
          {label}
        </button>
      ))}
      <div className="bas">
        <div className="net-label">Patrimoine net</div>
        <div className="net">{fmtEur(net)}</div>
        <button className="btn primaire" onClick={onSaisie}>+ Saisie du mois</button>
        <div className="statut">
          {statut === 'enregistrement' ? 'Enregistrement…' : statut === 'erreur' ? '⚠ Erreur d’enregistrement' : '✓ Enregistré localement'}
        </div>
      </div>
    </nav>
  )
}
