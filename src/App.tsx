import { useEffect, useMemo, useState } from 'react'
import { usePatrimoine } from './api/store'
import { Sidebar, type Vue } from './components/Sidebar'
import { SaisieMois } from './components/SaisieMois'
import { dernierMoisComplet, moisDisponibles, moisSuivant, totaux } from './domain/calculs'
import { fmtMois } from './domain/format'
import { Synthese } from './views/Synthese'
import { Lignes } from './views/Lignes'
import { Historique } from './views/Historique'
import { Etablissements } from './views/Etablissements'
import { Liquidites } from './views/Liquidites'
import { Dette } from './views/Dette'
import { Projets } from './views/Projets'
import { VUES } from './components/Sidebar'

export default function App() {
  const { data: p, exemple, erreur, statut, maj } = usePatrimoine()
  const [vue, setVue] = useState<Vue>(() => (location.hash.slice(1) as Vue) || 'synthese')
  const [mois, setMois] = useState<string | null>(null)
  const [saisie, setSaisie] = useState(() => new URLSearchParams(location.search).has('saisie'))

  useEffect(() => { location.hash = vue }, [vue])
  useEffect(() => { if (p && !mois) setMois(dernierMoisComplet(p)) }, [p, mois])

  const listeMois = useMemo(() => (p ? moisDisponibles(p) : []), [p])
  if (erreur && !p) return <main><p className="down">{erreur}</p></main>
  if (!p || !mois) return <main><p className="muted">Chargement…</p></main>

  const complet = dernierMoisComplet(p)
  const moisSaisie = complet ? moisSuivant(complet) : listeMois.at(-1) ?? new Date().toISOString().slice(0, 7)
  const props = { p, mois, maj }
  const titre = VUES.find(([id]) => id === vue)?.[1]

  return (
    <div className="app">
      <Sidebar vue={vue} setVue={setVue} net={totaux(p, mois).net} statut={statut} onSaisie={() => setSaisie(true)} />
      <main>
        {exemple && <div className="bandeau">Données d’exemple : lance l’import (voir README) ou commence à saisir, tes données seront enregistrées dans data/patrimoine.json.</div>}
        {erreur && <div className="bandeau">{erreur}</div>}
        <div className="entete">
          <h2>{titre}</h2>
          <select value={mois} onChange={(e) => setMois(e.target.value)} aria-label="Mois affiché">
            {[...listeMois].reverse().map((m) => (
              <option key={m} value={m}>{fmtMois(m)}{m !== complet && m > (complet ?? '') ? ' (incomplet)' : ''}</option>
            ))}
          </select>
        </div>
        {vue === 'synthese' && <Synthese {...props} />}
        {vue === 'lignes' && <Lignes {...props} />}
        {vue === 'historique' && <Historique {...props} />}
        {vue === 'etablissements' && <Etablissements {...props} />}
        {vue === 'liquidites' && <Liquidites {...props} />}
        {vue === 'dette' && <Dette {...props} />}
        {vue === 'projets' && <Projets {...props} />}
      </main>
      {saisie && (
        <SaisieMois
          p={p}
          moisInitial={moisSaisie}
          onFermer={() => setSaisie(false)}
          onValider={(m, valeurs) => {
            maj((d) => {
              for (const [id, v] of Object.entries(valeurs)) d.valeurs[id] = { ...d.valeurs[id], [m]: v }
              return d
            })
            setMois(m)
            setSaisie(false)
          }}
        />
      )}
    </div>
  )
}
