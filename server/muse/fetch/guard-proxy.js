// A forward proxy on loopback that the site reader's browser goes out through
// (site-reader.js), and the only reason it exists is REDIRECTS.
//
// The obvious place for the SSRF guard is Playwright's `context.route`, and it
// is not enough here: a redirect hop is not offered to the route handler, so a
// public address answering `302 → http://169.254.169.254/` would be followed,
// drawn, photographed and described. A proxy sees every connection the browser
// makes — hops, frames, pictures, sockets — and this one resolves the name,
// checks every address, and connects to the address it CHECKED, so a name that
// answers differently the second time (DNS rebinding) gets nothing either.
import http from 'node:http'
import net from 'node:net'
import dns from 'node:dns/promises'
import { assertSafeIp, assertSafeTarget } from '../../provider-proxy.js'

/** A web page is on these; anything else is a port scan with extra steps. */
const PORTS = new Set([80, 443])
const CONNECT_TIMEOUT_MS = 10_000

/** The address to connect to, or a throw. Exported for the tests. */
export async function safeAddress(host, port, lookup = dns.lookup) {
  if (!PORTS.has(Number(port))) throw new Error('Port not allowed')
  const bare = String(host).replace(/^\[|\]$/g, '')
  assertSafeTarget(`http://${bare.includes(':') ? `[${bare}]` : bare}/`)
  if (net.isIP(bare)) return bare
  const found = await lookup(bare, { all: true })
  if (!found.length) throw new Error('Unresolvable')
  for (const { address } of found) assertSafeIp(address)
  return found[0].address
}

/**
 * @param {{ lookup?: Function }} [opts]
 * @returns {Promise<{ url: string, close: () => Promise<void> }>}
 */
export async function startGuardProxy(opts = {}) {
  const sockets = new Set()
  const server = http.createServer(async (req, res) => {
    // Plain http: the browser sends the absolute address.
    let target
    try {
      target = new URL(req.url)
      if (target.protocol !== 'http:') throw new Error('not http')
      const port = Number(target.port) || 80
      const address = await safeAddress(target.hostname, port, opts.lookup)
      const { 'proxy-connection': _pc, 'proxy-authorization': _pa, ...headers } = req.headers
      const up = http.request({ host: address, port, method: req.method, path: target.pathname + target.search, headers: { ...headers, host: target.host }, timeout: CONNECT_TIMEOUT_MS, setHost: false }, (r) => {
        res.writeHead(r.statusCode || 502, r.headers)
        r.pipe(res)
      })
      up.on('error', () => {
        if (!res.headersSent) res.writeHead(502)
        res.end()
      })
      up.on('timeout', () => up.destroy())
      res.on('close', () => up.destroy())
      req.pipe(up)
    } catch {
      res.writeHead(403).end()
    }
  })
  server.on('connect', async (req, client, head) => {
    client.on('error', () => client.destroy())
    try {
      const m = /^(\[[^\]]+\]|[^:]+):(\d+)$/.exec(req.url || '')
      if (!m) throw new Error('Bad target')
      const address = await safeAddress(m[1], Number(m[2]), opts.lookup)
      if (client.destroyed) return
      const up = net.connect({ host: address, port: Number(m[2]), timeout: CONNECT_TIMEOUT_MS })
      sockets.add(up)
      up.on('close', () => {
        sockets.delete(up)
        client.destroy()
      })
      up.on('error', () => client.destroy())
      up.once('timeout', () => up.connecting && up.destroy())
      client.on('close', () => up.destroy())
      up.once('connect', () => {
        up.setTimeout(0)
        client.write('HTTP/1.1 200 Connection Established\r\n\r\n')
        if (head?.length) up.write(head)
        up.pipe(client)
        client.pipe(up)
      })
    } catch {
      client.end('HTTP/1.1 403 Forbidden\r\n\r\n')
    }
  })
  server.on('connection', (s) => {
    sockets.add(s)
    s.on('close', () => sockets.delete(s))
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  server.unref()
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () =>
      new Promise((resolve) => {
        for (const s of sockets) s.destroy()
        server.close(() => resolve())
      }),
  }
}
