import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import http from 'node:http'
import net from 'node:net'
import { safeAddress, startGuardProxy } from './guard-proxy.js'

const to = (...addresses) => async () => addresses.map((address) => ({ address }))

describe('safeAddress', () => {
  it('answers the address it checked, so a name cannot answer differently the second time', async () => {
    expect(await safeAddress('example.com', 443, to('93.184.216.34'))).toBe('93.184.216.34')
  })
  it('refuses a public name that resolves inside, and one of several that does', async () => {
    await expect(safeAddress('evil.test', 443, to('127.0.0.1'))).rejects.toThrow()
    await expect(safeAddress('evil.test', 443, to('93.184.216.34', '10.0.0.4'))).rejects.toThrow()
  })
  it('refuses a literal, the metadata address and a port no web page is on', async () => {
    for (const h of ['127.0.0.1', '[::1]', '169.254.169.254', 'localhost', '192.168.1.1']) {
      await expect(safeAddress(h, 80, to('93.184.216.34'))).rejects.toThrow()
    }
    await expect(safeAddress('example.com', 22, to('93.184.216.34'))).rejects.toThrow()
  })
})

describe('the proxy', () => {
  let proxy
  let secret
  let hits = 0
  beforeAll(async () => {
    proxy = await startGuardProxy({ lookup: to('127.0.0.1') })
    secret = http.createServer((_q, r) => {
      hits++
      r.end('secret')
    })
    await new Promise((r) => secret.listen(0, '127.0.0.1', r))
  })
  afterAll(async () => {
    await proxy.close()
    secret.close()
  })
  const port = () => Number(new URL(proxy.url).port)

  it('refuses a tunnel and a plain request to the inside', async () => {
    const connect = await new Promise((resolve) => {
      const s = net.connect(port(), '127.0.0.1', () => s.write('CONNECT inside.test:443 HTTP/1.1\r\nHost: inside.test\r\n\r\n'))
      s.once('data', (d) => {
        resolve(String(d))
        s.destroy()
      })
    })
    expect(connect).toMatch(/^HTTP\/1\.1 403/)
    const plain = await new Promise((resolve) =>
      http.get({ host: '127.0.0.1', port: port(), path: `http://127.0.0.1:${secret.address().port}/` }, (r) => resolve(r.statusCode)),
    )
    expect(plain).toBe(403)
    expect(hits).toBe(0)
  })
})
