import { useState } from 'react'
import { couleurClasse } from '../components/couleurs'
import { triNetNet, valeurBrute, valeurDetenue } from '../domain/calculs'
import { fmtEur, fmtPct, parseNombreFr } from '../domain/format'
import type { Ligne } from '../domain/types'
import type { VueProps } from './props'

const pctTexte = (v: number | null) => (v == null ? '' : (v * 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 }))

function nouvelId(nom: string, existants: string[]): string {
  const base = nom.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ligne'
  let id = base
  for (let i = 2; existants.includes(id); i++) id = `${base}-${i}`
  return id
}

export function Lignes({ p, mois, maj }: VueProps) {
  const [classe, setClasse] = useState('')
  const [etab, setEtab] = useState('')
  const [clotures, setClotures] = useState(false)

  const etablissements = [...new Set(p.lignes.map((l) => l.etablissement).filter(Boolean))].sort()
  const lignes = p.lignes.filter(
    (l) => (!classe || l.classe === classe) && (!etab || l.etablissement === etab) && (clotures || !l.cloture),
  )

  const modifier = (id: string, patch: Partial<Ligne>) =>
    maj((d) => ({ ...d, lignes: d.lignes.map((l) => (l.id === id ? { ...l, ...patch } : l)) }))

  const ajouter = () => {
    const nom = prompt('Nom de la nouvelle ligne (ex. « PEA - Boursorama »)')
    if (!nom) return
    maj((d) => {
      const l: Ligne = {
        id: nouvelId(nom, d.lignes.map((x) => x.id)), nom, classe: classe || d.classes[0], sens: 'actif', disponible: true,
        detention: 1, triNetTheorique: null, fiscalite: null, fiscaliteCommentaire: '', cloture: false, etablissement: etab,
      }
      return { ...d, lignes: [...d.lignes, l] }
    })
  }

  return (
    <div className="carte">
      <div className="filtres" style={{ marginBottom: 12 }}>
        <select value={classe} onChange={(e) => setClasse(e.target.value)}>
          <option value="">Toutes les classes</option>
          {p.classes.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={etab} onChange={(e) => setEtab(e.target.value)}>
          <option value="">Tous les établissements</option>
          {etablissements.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label><input type="checkbox" checked={clotures} onChange={(e) => setClotures(e.target.checked)} /> afficher les clôturées</label>
        <span style={{ marginLeft: 'auto' }} />
        <button className="btn" onClick={ajouter}>+ Nouvelle ligne</button>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Nom</th><th>Classe</th><th>Sens</th><th>Établissement</th><th>Dispo</th>
              <th className="num">Détention %</th><th className="num">TRI net %</th><th className="num">Fiscalité %</th>
              <th className="num">TRI net net</th><th className="num">Valeur 100 %</th><th className="num">Valeur détenue</th><th>Clôturé</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.id} className={l.cloture ? 'cloture' : ''}>
                <td><input className="cell" style={{ minWidth: 240 }} defaultValue={l.nom} onBlur={(e) => e.target.value !== l.nom && modifier(l.id, { nom: e.target.value })} /></td>
                <td>
                  <span className="pastille" style={{ background: couleurClasse(p.classes, l.classe) }} />
                  <select className="cell" style={{ width: 'auto' }} value={l.classe} onChange={(e) => modifier(l.id, { classe: e.target.value })}>
                    {p.classes.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </td>
                <td>
                  <select className="cell" style={{ minWidth: 80 }} value={l.sens} onChange={(e) => modifier(l.id, { sens: e.target.value as Ligne['sens'] })}>
                    <option value="actif">Actif</option><option value="passif">Passif</option>
                  </select>
                </td>
                <td><input className="cell" defaultValue={l.etablissement} onBlur={(e) => modifier(l.id, { etablissement: e.target.value.trim() })} /></td>
                <td><input type="checkbox" checked={l.disponible} onChange={(e) => modifier(l.id, { disponible: e.target.checked })} /></td>
                <td><input className="cell num" defaultValue={pctTexte(l.detention)} onBlur={(e) => modifier(l.id, { detention: (parseNombreFr(e.target.value) ?? 100) / 100 })} /></td>
                <td><input className="cell num" defaultValue={pctTexte(l.triNetTheorique)} onBlur={(e) => { const n = parseNombreFr(e.target.value); modifier(l.id, { triNetTheorique: n == null ? null : n / 100 }) }} /></td>
                <td title={l.fiscaliteCommentaire}><input className="cell num" defaultValue={pctTexte(l.fiscalite)} onBlur={(e) => { const n = parseNombreFr(e.target.value); modifier(l.id, { fiscalite: n == null ? null : n / 100 }) }} /></td>
                <td className="num">{fmtPct(triNetNet(l))}</td>
                <td className="num">{fmtEur(valeurBrute(p, l.id, mois))}</td>
                <td className="num">{l.sens === 'passif' ? '−' : ''}{fmtEur(valeurDetenue(p, l, mois))}</td>
                <td><input type="checkbox" checked={l.cloture} onChange={(e) => modifier(l.id, { cloture: e.target.checked })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ fontSize: 12 }}>Les valeurs mensuelles se modifient dans « Historique » ou via « + Saisie du mois ». Survole la fiscalité pour voir le commentaire.</p>
    </div>
  )
}
