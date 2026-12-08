import type { Mois, Patrimoine } from '../domain/types'

export interface VueProps {
  p: Patrimoine
  mois: Mois
  maj: (f: (p: Patrimoine) => Patrimoine) => void
}
