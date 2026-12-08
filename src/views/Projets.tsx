import { fmtEur, parseNombreFr } from '../domain/format'
import type { Projet } from '../domain/types'
import type { VueProps } from './props'

export function Projets({ p, maj }: VueProps) {
  const modifier = (id: string, patch: Partial<Projet>) =>
    maj((d) => ({ ...d, projets: d.projets.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
  const supprimer = (id: string) => confirm('Supprimer ce projet ?') && maj((d) => ({ ...d, projets: d.projets.filter((x) => x.id !== id) }))
  const ajouter = () => {
    const produit = prompt('Produit (ex. « Assurance vie »)')
    if (!produit) return
    maj((d) => ({
      ...d,
      projets: [...d.projets, { id: `${Date.now()}`, produit, etablissement: '', disponibilite: '', rendement: '', montantActuel: 0, montantCible: 0, datePlacement: '', commentaire: '' }],
    }))
  }

  const actuel = p.projets.reduce((s, x) => s + x.montantActuel, 0)
  const cible = p.projets.reduce((s, x) => s + x.montantCible, 0)

  return (
    <div className="pile">
      <div className="entete" style={{ marginBottom: 0 }}>
        <div className="muted" style={{ marginRight: 'auto' }}>Total placé {fmtEur(actuel)} · cible {fmtEur(cible)}</div>
        <button className="btn" onClick={ajouter}>+ Nouveau projet</button>
      </div>
      <div className="grille g3">
        {p.projets.map((x) => {
          const ratio = x.montantCible > 0 ? Math.min(x.montantActuel / x.montantCible, 1) : x.montantActuel > 0 ? 1 : 0
          return (
            <div className="carte" key={x.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <h3>{x.produit} <span className="sous">{x.etablissement}</span></h3>
                <button className="btn petit" onClick={() => supprimer(x.id)} aria-label="Supprimer">✕</button>
              </div>
              <div className="progression"><div style={{ width: `${ratio * 100}%` }} /></div>
              <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
                <label className="muted">Actuel<input className="cell num" defaultValue={x.montantActuel} onBlur={(e) => modifier(x.id, { montantActuel: parseNombreFr(e.target.value) ?? 0 })} /></label>
                <label className="muted">Cible<input className="cell num" defaultValue={x.montantCible} onBlur={(e) => modifier(x.id, { montantCible: parseNombreFr(e.target.value) ?? 0 })} /></label>
              </div>
              <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                {[x.rendement && `Rendement ${x.rendement}`, x.disponibilite && `Dispo ${x.disponibilite}`, x.datePlacement].filter(Boolean).join(' · ')}
              </div>
              {x.commentaire && <div style={{ fontSize: 12, marginTop: 4 }}>{x.commentaire}</div>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
