import { useCallback, useEffect, useState } from 'react'
import type { Patrimoine } from '../domain/types'

export async function charger(): Promise<{ data: Patrimoine; exemple: boolean }> {
  const r = await fetch('/api/data')
  if (!r.ok) throw new Error(`Chargement impossible (${r.status})`)
  return { data: (await r.json()) as Patrimoine, exemple: r.headers.get('X-Source') === 'exemple' }
}

export async function enregistrer(p: Patrimoine): Promise<void> {
  const r = await fetch('/api/data', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) })
  if (!r.ok) throw new Error(`Enregistrement impossible : ${await r.text()}`)
}

/** État global + sauvegarde immédiate à chaque modification. */
export function usePatrimoine() {
  const [data, setData] = useState<Patrimoine | null>(null)
  const [exemple, setExemple] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [statut, setStatut] = useState<'ok' | 'enregistrement' | 'erreur'>('ok')

  useEffect(() => {
    charger().then((r) => { setData(r.data); setExemple(r.exemple) }, (e) => setErreur(String(e)))
  }, [])

  const maj = useCallback((f: (p: Patrimoine) => Patrimoine) => {
    setData((prev) => {
      if (!prev) return prev
      const next = f(structuredClone(prev))
      setStatut('enregistrement')
      enregistrer(next).then(() => { setStatut('ok'); setExemple(false) }, (e) => { setStatut('erreur'); setErreur(String(e)) })
      return next
    })
  }, [])

  return { data, exemple, erreur, statut, maj }
}
