import { useMemo, useState } from 'react'
import { moisPrecedent, totaux } from '../domain/calculs'
import { fmtDelta, fmtEur, fmtMois, parseNombreFr } from '../domain/format'
import type { Ligne, Mois, Patrimoine } from '../domain/types'
import { couleurClasse } from './couleurs'

interface Props {
  p: Patrimoine
  moisInitial: Mois
  onFermer: () => void
  onValider: (mois: Mois, valeurs: Record<string, number>) => void
}

const texte = (v: number | undefined) => (v == null ? '' : v.toLocaleString('fr-FR', { maximumFractionDigits: 2 }))

/** Amortissement mensuel moyen observé d'un prêt (valeur à 100 %). */
function amortissement(p: Patrimoine, l: Ligne, avant: Mois): number {
  const h = Object.entries(p.valeurs[l.id] ?? {}).filter(([m, v]) => m < avant && v > 0).sort()
  return h.length > 1 ? (h[0][1] - h.at(-1)![1]) / (h.length - 1) : 0
}

export function SaisieMois({ p, moisInitial, onFermer, onValider }: Props) {
  const [mois, setMois] = useState(moisInitial)
  const prec = moisPrecedent(mois)
  const lignes = useMemo(() => p.lignes.filter((l) => !l.cloture), [p])
  const init = () => Object.fromEntries(lignes.map((l) => [l.id, texte(p.valeurs[l.id]?.[mois])]))
  const [saisie, setSaisie] = useState<Record<string, string>>(init)

  const changerMois = (m: Mois) => {
    setMois(m)
    setSaisie(Object.fromEntries(lignes.map((l) => [l.id, texte(p.valeurs[l.id]?.[m])])))
  }

  const suggestion = (l: Ligne): number | undefined => {
    const v = p.valeurs[l.id]?.[prec]
    if (v == null) return undefined
    return l.sens === 'passif' ? Math.max(0, Math.round((v - amortissement(p, l, mois)) * 100) / 100) : v
  }

  const remplis = lignes.filter((l) => parseNombreFr(saisie[l.id] ?? '') != null).length
  const toutReprendre = () =>
    setSaisie((s) => Object.fromEntries(lignes.map((l) => [l.id, s[l.id] || texte(suggestion(l))])))

  const valeurs = Object.fromEntries(
    lignes.flatMap((l) => { const n = parseNombreFr(saisie[l.id] ?? ''); return n == null ? [] : [[l.id, n]] }),
  ) as Record<string, number>

  // Net estimé : valeurs saisies, M-1 pour les lignes encore vides.
  const simule: Patrimoine = { ...p, valeurs: { ...p.valeurs } }
  for (const l of lignes) simule.valeurs[l.id] = { ...p.valeurs[l.id], [mois]: valeurs[l.id] ?? p.valeurs[l.id]?.[prec] ?? 0 }
  const net = totaux(simule, mois).net
  const netPrec = totaux(p, prec).net

  const classes = p.classes.filter((c) => lignes.some((l) => l.classe === c))

  return (
    <div className="modal-fond" onClick={onFermer}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Saisie du mois">
        <div className="entete">
          <h2>Mise à jour : <input type="month" value={mois} onChange={(e) => e.target.value && changerMois(e.target.value)} /></h2>
          <span className="muted">{remplis} / {lignes.length} lignes saisies</span>
          <button className="btn" onClick={toutReprendre} title="Remplit les lignes vides avec la valeur de M-1 (prêts : amortissement estimé)">Compléter avec M-1</button>
        </div>
        <div className="progression"><div style={{ width: `${(remplis / lignes.length) * 100}%` }} /></div>
        <table>
          <thead>
            <tr><th>Ligne</th><th className="num">{fmtMois(prec)}</th><th className="num">{fmtMois(mois)}</th><th className="num">Δ</th><th /></tr>
          </thead>
          <tbody>
            {classes.map((c) => (
              <ClasseBloc key={c} classe={c} couleur={couleurClasse(p.classes, c)}>
                {lignes.filter((l) => l.classe === c).map((l) => {
                  const avant = p.valeurs[l.id]?.[prec]
                  const n = parseNombreFr(saisie[l.id] ?? '')
                  const delta = n != null && avant != null ? n - avant : null
                  const sug = suggestion(l)
                  return (
                    <tr key={l.id}>
                      <td>{l.nom}{l.sens === 'passif' && <span className="muted"> (passif)</span>}</td>
                      <td className="num muted">{avant == null ? '—' : fmtEur(avant)}</td>
                      <td className="num">
                        <input
                          className={`saisie ${n != null ? 'rempli' : ''}`}
                          value={saisie[l.id] ?? ''}
                          placeholder={texte(sug)}
                          inputMode="decimal"
                          onChange={(e) => setSaisie((s) => ({ ...s, [l.id]: e.target.value }))}
                        />
                      </td>
                      <td className={`num ${delta == null || delta === 0 ? 'muted' : (delta > 0) === (l.sens === 'actif') ? 'up' : 'down'}`}>
                        {delta == null ? '' : fmtDelta(delta)}
                      </td>
                      <td>
                        {sug != null && n == null && (
                          <button className="btn petit" onClick={() => setSaisie((s) => ({ ...s, [l.id]: texte(sug) }))} title={l.sens === 'passif' ? 'M-1 moins amortissement moyen' : 'Même valeur que M-1'}>
                            {l.sens === 'passif' && sug !== avant ? 'auto' : '= M-1'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </ClasseBloc>
            ))}
          </tbody>
        </table>
        <div className="modal-pied">
          <div>
            Net estimé : <strong>{fmtEur(net)}</strong>{' '}
            <span className={net >= netPrec ? 'up' : 'down'}>({fmtDelta(net - netPrec)})</span>
            {remplis < lignes.length && <div className="muted" style={{ fontSize: 12 }}>Lignes vides comptées à leur valeur M-1 dans l’estimation, mais non enregistrées.</div>}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={onFermer}>Annuler</button>
            <button className="btn primaire" style={{ width: 'auto' }} disabled={remplis === 0} onClick={() => onValider(mois, valeurs)}>Enregistrer ✓</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function ClasseBloc({ classe, couleur, children }: { classe: string; couleur: string; children: React.ReactNode }) {
  return (
    <>
      <tr className="groupe"><td colSpan={5}><span className="pastille" style={{ background: couleur }} />{classe}</td></tr>
      {children}
    </>
  )
}
