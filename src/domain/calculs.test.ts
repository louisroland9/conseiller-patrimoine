import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { grouper, moisPrecedent, moisSuivant, projectionDette, totaux, triNetNet } from './calculs'
import type { Ligne, Patrimoine } from './types'

const ligne = (o: Partial<Ligne> & Pick<Ligne, 'id'>): Ligne => ({
  nom: o.id, classe: 'Livrets', sens: 'actif', disponible: true, detention: 1,
  triNetTheorique: null, fiscalite: null, fiscaliteCommentaire: '', cloture: false, etablissement: 'X', ...o,
})

const p: Patrimoine = {
  version: 1,
  classes: ['Livrets', 'Immobilier'],
  lignes: [
    ligne({ id: 'livret', triNetTheorique: 0.03, fiscalite: 0.3 }),
    ligne({ id: 'maison', classe: 'Immobilier', disponible: false, detention: 0.5 }),
    ligne({ id: 'pret', classe: 'Immobilier', sens: 'passif', disponible: false, detention: 0.5 }),
  ],
  valeurs: {
    livret: { '2026-01': 1000 },
    maison: { '2026-01': 200000 },
    pret: { '2025-12': 101000, '2026-01': 100000 },
  },
  projets: [],
}

describe('calculs', () => {
  it('applique la détention et sépare actif / passif', () => {
    const t = totaux(p, '2026-01')
    expect(t.brut).toBe(101000)
    expect(t.passif).toBe(50000)
    expect(t.net).toBe(51000)
    expect(t.liquidites).toBe(1000)
  })

  it('calcule le TRI net net et le rendement annuel', () => {
    expect(triNetNet(p.lignes[0])).toBeCloseTo(0.021)
    expect(totaux(p, '2026-01').rendementAnnuel).toBeCloseTo(21)
  })

  it('groupe par classe', () => {
    const g = grouper(p, '2026-01', (l) => l.classe)
    expect(g.find((x) => x.cle === 'Immobilier')?.net).toBe(50000)
  })

  it('navigue entre les mois', () => {
    expect(moisPrecedent('2026-01')).toBe('2025-12')
    expect(moisSuivant('2026-12')).toBe('2027-01')
  })

  it('projette le remboursement de la dette jusqu’à zéro', () => {
    const proj = projectionDette(p, p.lignes[2])
    expect(proj.at(-1)?.capital).toBe(0)
    expect(proj.length).toBe(2 + 100)
  })
})

const reel = 'data/patrimoine.json'
describe.skipIf(!existsSync(reel))('données réelles', () => {
  it('retrouve la Synthèse du sheet pour novembre 2026', () => {
    const d = JSON.parse(readFileSync(reel, 'utf8')) as Patrimoine
    const t = totaux(d, '2026-11')
    expect(Math.round(t.brut)).toBe(785733)
    expect(Math.round(t.passif)).toBe(241390)
    expect(Math.round(t.net)).toBe(544343)
  })
})
