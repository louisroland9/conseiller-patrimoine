import type { Ligne, Mois, Patrimoine } from './types'

/** Valeur brute (100 %) d'une ligne pour un mois, 0 si absente. */
export function valeurBrute(p: Patrimoine, ligneId: string, mois: Mois): number {
  return p.valeurs[ligneId]?.[mois] ?? 0
}

/** Valeur détenue (après % de détention). */
export function valeurDetenue(p: Patrimoine, l: Ligne, mois: Mois): number {
  return valeurBrute(p, l.id, mois) * l.detention
}

/** TRI net net théorique = TRI net × (1 − fiscalité). */
export function triNetNet(l: Ligne): number | null {
  if (l.triNetTheorique == null) return null
  return l.triNetTheorique * (1 - (l.fiscalite ?? 0))
}

/** Tous les mois présents dans l'historique, triés. */
export function moisDisponibles(p: Patrimoine): Mois[] {
  const set = new Set<Mois>()
  for (const parMois of Object.values(p.valeurs)) for (const m of Object.keys(parMois)) set.add(m)
  return [...set].sort()
}

export function moisPrecedent(m: Mois): Mois {
  const [a, mm] = m.split('-').map(Number)
  return mm === 1 ? `${a - 1}-12` : `${a}-${String(mm - 1).padStart(2, '0')}`
}

export function moisSuivant(m: Mois): Mois {
  const [a, mm] = m.split('-').map(Number)
  return mm === 12 ? `${a + 1}-01` : `${a}-${String(mm + 1).padStart(2, '0')}`
}

export interface Totaux {
  brut: number
  passif: number
  net: number
  liquidites: number
  /** Rendement annuel théorique net net en euros (actifs uniquement). */
  rendementAnnuel: number
  /** TRI net net moyen pondéré par la valeur des actifs. */
  triMoyen: number
}

export function totaux(p: Patrimoine, mois: Mois, lignes: Ligne[] = p.lignes): Totaux {
  let brut = 0
  let passif = 0
  let liquidites = 0
  let rendementAnnuel = 0
  for (const l of lignes) {
    const v = valeurDetenue(p, l, mois)
    if (l.sens === 'passif') {
      passif += v
      continue
    }
    brut += v
    if (l.disponible) liquidites += v
    rendementAnnuel += v * (triNetNet(l) ?? 0)
  }
  return {
    brut,
    passif,
    net: brut - passif,
    liquidites,
    rendementAnnuel,
    triMoyen: brut > 0 ? rendementAnnuel / brut : 0,
  }
}

export interface Groupe {
  cle: string
  actif: number
  passif: number
  net: number
  nbLignes: number
  triMoyen: number
}

/** Agrège les lignes non clôturées (ou ayant une valeur) par une clé. */
export function grouper(p: Patrimoine, mois: Mois, cle: (l: Ligne) => string): Groupe[] {
  const map = new Map<string, Ligne[]>()
  for (const l of p.lignes) {
    if (l.cloture && valeurBrute(p, l.id, mois) === 0) continue
    const k = cle(l) || '—'
    map.set(k, [...(map.get(k) ?? []), l])
  }
  return [...map.entries()]
    .map(([k, ls]) => {
      const t = totaux(p, mois, ls)
      return { cle: k, actif: t.brut, passif: t.passif, net: t.net, nbLignes: ls.length, triMoyen: t.triMoyen }
    })
    .sort((a, b) => Math.abs(b.net) - Math.abs(a.net))
}

export function serieTotaux(p: Patrimoine): (Totaux & { mois: Mois })[] {
  return moisDisponibles(p).map((mois) => ({ mois, ...totaux(p, mois) }))
}

/**
 * Projection de remboursement d'un prêt à partir de son historique :
 * amortissement mensuel moyen observé, extrapolé jusqu'à zéro.
 */
export function projectionDette(p: Patrimoine, l: Ligne): { mois: Mois; capital: number }[] {
  const hist = Object.entries(p.valeurs[l.id] ?? {})
    .filter(([, v]) => v > 0)
    .sort(([a], [b]) => a.localeCompare(b))
  if (hist.length === 0) return []
  const premier = hist[0][1]
  const [dernierMois, dernier] = hist[hist.length - 1]
  const pente = hist.length > 1 ? (premier - dernier) / (hist.length - 1) : 0
  const points = hist.map(([mois, v]) => ({ mois, capital: v * l.detention }))
  if (pente <= 0) return points
  let m = dernierMois
  let c = dernier
  while (c > 0 && points.length < 600) {
    m = moisSuivant(m)
    c = Math.max(0, c - pente)
    points.push({ mois: m, capital: c * l.detention })
  }
  return points
}

/** Lignes encore suivies à un mois donné (non clôturées, ou avec une valeur non nulle). */
export function lignesActives(p: Patrimoine, mois: Mois): Ligne[] {
  return p.lignes.filter((l) => !l.cloture || valeurBrute(p, l.id, mois) !== 0)
}

/** Dernier mois où toutes les lignes non clôturées ont une valeur saisie. */
export function dernierMoisComplet(p: Patrimoine): Mois | null {
  const mois = moisDisponibles(p)
  for (let i = mois.length - 1; i >= 0; i--) {
    if (p.lignes.every((l) => l.cloture || p.valeurs[l.id]?.[mois[i]] != null)) return mois[i]
  }
  return mois.at(-1) ?? null
}
