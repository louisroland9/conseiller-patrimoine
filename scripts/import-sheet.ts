/**
 * Importe le Google Sheet « Suivi Patrimoine » vers data/patrimoine.json.
 *
 * Usage :
 *   npx tsx scripts/import-sheet.ts <param-actifs-passifs> <historique> [invest-durable] [--out data/patrimoine.json]
 *
 * Chaque fichier est soit un export CSV de l'onglet (Fichier > Télécharger > CSV),
 * soit un JSON au format de l'API Sheets ({ "values": [[...]] } ou [[...]]).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { parseNombreFr } from '../src/domain/format.ts'
import type { Ligne, Patrimoine, Projet } from '../src/domain/types.ts'

const MOIS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const CLASSES = ['Actions', 'Immobilier', 'Assurance Vie', 'Crowdfunding', 'Comptes courants', 'Terres', 'Livrets', 'PER']

export function parseCsv(txt: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i]
    if (quoted) {
      if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && txt[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  return rows
}

function lire(path: string): string[][] {
  const txt = readFileSync(path, 'utf8')
  if (path.endsWith('.json')) {
    const j = JSON.parse(txt)
    return (Array.isArray(j) ? j : j.values) as string[][]
  }
  return parseCsv(txt)
}

export function slug(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

const cel = (r: string[], i: number) => (r[i] ?? '').trim()
const bool = (s: string) => s.trim().toUpperCase() === 'TRUE'
const pct = (s: string) => { const n = parseNombreFr(s); return n == null ? null : n / 100 }

/** "novembre 2026" → "2026-11" */
export function parseMoisFr(s: string): string | null {
  const m = s.trim().toLowerCase().match(/^(\p{L}+)\s+(\d{4})$/u)
  if (!m) return null
  const idx = MOIS_FR.indexOf(m[1])
  return idx < 0 ? null : `${m[2]}-${String(idx + 1).padStart(2, '0')}`
}

export function importer(param: string[][], historique: string[][], invest?: string[][]): Patrimoine {
  const lignes: Ligne[] = []
  const parNom = new Map<string, Ligne>()
  for (const r of param.slice(1)) {
    const nom = cel(r, 3)
    if (!nom) continue
    const commentaire = cel(r, 12)
    const l: Ligne = {
      id: slug(nom),
      nom: nom.replace(/\s+/g, ' '),
      classe: cel(r, 4),
      sens: cel(r, 5).toLowerCase() === 'passif' ? 'passif' : 'actif',
      disponible: bool(cel(r, 6)),
      detention: parseNombreFr(cel(r, 7)) ?? 1,
      triNetTheorique: pct(cel(r, 9)),
      fiscalite: pct(cel(r, 11)),
      fiscaliteCommentaire: /^[\d,.\s]*%?$/.test(commentaire) ? '' : commentaire,
      cloture: bool(cel(r, 13)),
      etablissement: cel(r, 14),
    }
    lignes.push(l)
    parNom.set(nom, l)
  }

  const valeurs: Patrimoine['valeurs'] = {}
  const entete = historique[0] ?? []
  const colonnes = entete.map((h, i) => ({ i, mois: parseMoisFr(h ?? '') })).filter((c) => c.mois)
  for (const r of historique.slice(1)) {
    const l = parNom.get(cel(r, 3))
    if (!l) continue
    const v: Record<string, number> = {}
    for (const { i, mois } of colonnes) {
      const n = parseNombreFr(cel(r, i))
      if (n != null) v[mois!] = n
    }
    valeurs[l.id] = v
  }

  const projets: Projet[] = []
  for (const r of (invest ?? []).slice(1)) {
    const produit = cel(r, 0)
    if (!produit) break
    projets.push({
      id: `${slug(produit)}-${slug(cel(r, 1))}`,
      produit,
      etablissement: cel(r, 1),
      disponibilite: cel(r, 2),
      rendement: cel(r, 3),
      montantActuel: parseNombreFr(cel(r, 4)) ?? 0,
      montantCible: parseNombreFr(cel(r, 5)) ?? 0,
      datePlacement: cel(r, 6),
      commentaire: cel(r, 7),
    })
  }

  const classes = [...CLASSES]
  for (const l of lignes) if (l.classe && !classes.includes(l.classe)) classes.push(l.classe)
  return { version: 1, classes, lignes, valeurs, projets }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const iOut = args.indexOf('--out')
  const out = iOut >= 0 ? args.splice(iOut, 2)[1] : 'data/patrimoine.json'
  const [fParam, fHisto, fInvest] = args
  if (!fParam || !fHisto) {
    console.error('Usage : import-sheet.ts <param-actifs-passifs> <historique> [invest-durable] [--out fichier]')
    process.exit(1)
  }
  const p = importer(lire(fParam), lire(fHisto), fInvest ? lire(fInvest) : undefined)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, JSON.stringify(p, null, 2) + '\n')
  console.log(`${p.lignes.length} lignes, ${Object.keys(p.valeurs).length} historiques, ${p.projets.length} projets → ${out}`)
}
