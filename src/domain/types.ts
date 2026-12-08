/** Mois au format "AAAA-MM". */
export type Mois = string

export type Sens = 'actif' | 'passif'

export interface Ligne {
  id: string
  nom: string
  classe: string
  sens: Sens
  /** Liquidité : disponible rapidement. */
  disponible: boolean
  /** Part détenue, entre 0 et 1. */
  detention: number
  /** TRI net théorique annuel (0.05 = 5 %), null si non renseigné. */
  triNetTheorique: number | null
  /** Taux de fiscalité à la sortie (0.314 = 31,4 %), null si non renseigné. */
  fiscalite: number | null
  fiscaliteCommentaire: string
  cloture: boolean
  etablissement: string
}

export interface Projet {
  id: string
  produit: string
  etablissement: string
  disponibilite: string
  rendement: string
  montantActuel: number
  montantCible: number
  datePlacement: string
  commentaire: string
}

export interface Patrimoine {
  version: 1
  classes: string[]
  lignes: Ligne[]
  /** Valeur à 100 % (avant détention) par ligne puis par mois. */
  valeurs: Record<string, Record<Mois, number>>
  projets: Projet[]
}
