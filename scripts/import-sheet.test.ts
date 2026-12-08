import { describe, expect, it } from 'vitest'
import { importer, parseCsv, parseMoisFr } from './import-sheet'

describe('import-sheet', () => {
  it('lit les mois en français', () => {
    expect(parseMoisFr('novembre 2026')).toBe('2026-11')
    expect(parseMoisFr('août 2026')).toBe('2026-08')
    expect(parseMoisFr('Nom')).toBeNull()
  })

  it('parse un CSV avec guillemets et retours à la ligne', () => {
    expect(parseCsv('a,"b,c","d\ne"\n1,2,3')).toEqual([['a', 'b,c', 'd\ne'], ['1', '2', '3']])
  })

  it('construit lignes et valeurs', () => {
    const param = [[], ['', '', '', 'Livret A - BP', 'Livrets', 'Actif', 'TRUE', '0,5', '', '1,50%', '', '0,00%', '0,00%', 'FALSE', ' BP']]
    const histo = [['', '', '', 'Nom', 'juin 2026', 'juillet 2026'], ['', '', 'Actif', 'Livret A - BP', '1 000,00 €', '1 234,56 €']]
    const p = importer(param, histo)
    expect(p.lignes[0]).toMatchObject({ id: 'livret-a-bp', detention: 0.5, triNetTheorique: 0.015, etablissement: 'BP', fiscaliteCommentaire: '' })
    expect(p.valeurs['livret-a-bp']).toEqual({ '2026-06': 1000, '2026-07': 1234.56 })
  })
})
