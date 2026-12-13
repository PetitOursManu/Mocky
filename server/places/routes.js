/**
 * The routes of the neighbourhood scenes (index.js).
 *
 *   GET  /api/places/status      whether this instance draws them
 *   POST /api/places/resolve     { query | lat, lon, size? } → { hash, name, … }
 *   GET  /api/places/<hash>      the scene, as JSON, for the app (the export)
 *   GET  /api/places/<hash>.js   the scene, as a script, for the FRAME
 *
 * The last one is the only one the frame reaches, and it is open: a preview's
 * origin is opaque, so its requests carry no session. The hash is the
 * capability, as it is for `/api/images/<hash>` — `placeScript` is mounted in
 * front of the session gate for exactly that path and no other.
 */
import express from 'express'
import { HASH_RE, PlaceError } from './index.js'

/** `GET /<64 hex>.js`, and nothing else: the one path that needs no session. */
export const PUBLIC_PLACE_PATH = /^\/[a-f0-9]{64}\.js$/

export function placeScript(places) {
  return (req, res) => {
    const hash = req.path.slice(1, -3)
    const script = HASH_RE.test(hash) ? places.script(hash) : null
    if (script == null) return res.status(404).type('application/javascript').send('/* no such place */')
    res.set({
      'content-type': 'application/javascript; charset=utf-8',
      // Content-addressed: the bytes behind a hash never change.
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    })
    res.send(script)
  }
}

export function createPlacesRouter({ places }) {
  const router = express.Router()

  router.get('/status', (req, res) => {
    res.json({ enabled: places.enabled() })
  })

  router.post('/resolve', async (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {}
    try {
      res.json(await places.resolve({ query: b.query, lat: b.lat, lon: b.lon, size: b.size }))
    } catch (err) {
      if (err instanceof PlaceError) return res.status(err.statusCode).json({ error: err.message, code: err.code })
      // The guard's refusal (a private address, a scheme it does not take): the
      // administrator's address is wrong, which is theirs to hear.
      res.status(502).json({ error: err instanceof Error ? err.message : String(err), code: 'upstream' })
    }
  })

  router.get('/:hash', (req, res) => {
    const text = HASH_RE.test(req.params.hash) ? places.read(req.params.hash) : null
    if (text == null) return res.status(404).json({ error: 'Unknown place.' })
    res.set({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, max-age=31536000, immutable' })
    res.send(text)
  })

  return router
}
