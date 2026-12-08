import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

/**
 * API locale : GET/PUT /api/data sur data/patrimoine.json.
 * Si le fichier n'existe pas, sert data/exemple.json.
 * Avant chaque écriture, copie l'état précédent dans data/backups/AAAA-MM-JJ.json.
 */
export function storagePlugin(dir = 'data'): Plugin {
  const fichier = join(dir, 'patrimoine.json')
  const exemple = join(dir, 'exemple.json')
  const backups = join(dir, 'backups')

  return {
    name: 'patrimoine-storage',
    configureServer(server) {
      server.middlewares.use('/api/data', (req, res) => {
        try {
          if (req.method === 'GET') {
            const src = existsSync(fichier) ? fichier : exemple
            res.setHeader('Content-Type', 'application/json')
            res.setHeader('X-Source', src === fichier ? 'patrimoine' : 'exemple')
            res.end(readFileSync(src))
            return
          }
          if (req.method === 'PUT') {
            let body = ''
            req.on('data', (c) => (body += c))
            req.on('end', () => {
              try {
                const data = JSON.parse(body)
                if (data?.version !== 1 || !Array.isArray(data.lignes)) throw new Error('format invalide')
                if (existsSync(fichier)) {
                  mkdirSync(backups, { recursive: true })
                  copyFileSync(fichier, join(backups, `${new Date().toISOString().slice(0, 10)}.json`))
                }
                const tmp = `${fichier}.tmp`
                writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n')
                renameSync(tmp, fichier)
                res.statusCode = 204
                res.end()
              } catch (e) {
                res.statusCode = 400
                res.end(String(e))
              }
            })
            return
          }
          res.statusCode = 405
          res.end()
        } catch (e) {
          res.statusCode = 500
          res.end(String(e))
        }
      })
    },
  }
}
