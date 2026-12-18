import { describe, it, expect, afterEach } from 'vitest'
import http from 'node:http'
import express from 'express'
import { handleProviderProxy } from './provider-proxy.js'

/**
 * "Stop" must stop the BILL, not only the screen.
 *
 * The proxy has always claimed to hang up on the provider when the browser
 * hangs up on it, and for as long as it listened on `req` it never did: the
 * `close` of an IncomingMessage is the end of the request body, long gone by
 * the time the listener was added. A cancelled generation kept streaming to
 * its last token, on the instance's key. Nothing tested it — every test here
 * read its answer to the end — so the claim lived in a comment.
 *
 * A provider that answers slowly and records when its caller left is the proof.
 */

const closers = []
afterEach(async () => {
  await Promise.all(closers.splice(0).map((close) => close()))
})

const listen = (server) =>
  new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      closers.push(() => new Promise((r) => (server.closeAllConnections?.(), server.close(r))))
      resolve(`http://127.0.0.1:${server.address().port}`)
    })
  })

/** A provider that streams one chunk every 40 ms, up to `chunks`, and notes when its caller hangs up. */
async function slowProvider({ chunks = 50, stream = true } = {}) {
  const state = { sent: 0, hungUpAfter: null, finished: false, url: '' }
  const server = http.createServer((req, res) => {
    req.resume()
    req.on('end', () => {
      res.setHeader('content-type', stream ? 'application/x-ndjson' : 'application/json')
      if (stream) res.flushHeaders()
      const timer = setInterval(() => {
        state.sent++
        if (stream) res.write(JSON.stringify({ model: 'm', message: { role: 'assistant', content: 'x' }, done: false }) + '\n')
        if (state.sent >= chunks) {
          clearInterval(timer)
          state.finished = true
          res.end(stream ? JSON.stringify({ done: true }) + '\n' : JSON.stringify({ message: { role: 'assistant', content: 'done' }, done: true }))
        }
      }, 40)
      res.on('close', () => {
        clearInterval(timer)
        if (!state.finished) state.hungUpAfter = state.sent
      })
    })
  })
  state.url = await listen(server)
  return state
}

async function proxyTo(provider) {
  const app = express()
  app.use('/__provider', (req, res) =>
    handleProviderProxy(req, res, fetch, {
      resolveTarget: () => ({ id: 'ollama', kind: 'ollama', auth: 'bearer', baseUrl: provider.url, apiKey: '', model: 'm' }),
    }).catch(() => {}),
  )
  const server = http.createServer(app)
  return listen(server)
}

const chatBody = (stream) => JSON.stringify({ model: 'whatever', stream, messages: [{ role: 'user', content: 'hi' }] })
const until = async (check, ms = 2000) => {
  const deadline = Date.now() + ms
  while (!check() && Date.now() < deadline) await new Promise((r) => setTimeout(r, 20))
  return check()
}

describe('a cancelled generation stops being paid for', () => {
  it('hangs up on the provider when the browser aborts a stream', async () => {
    const provider = await slowProvider()
    const base = await proxyTo(provider)
    const ac = new AbortController()
    const res = await fetch(`${base}/__provider/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: chatBody(true), signal: ac.signal })
    expect(res.status).toBe(200)
    await res.body.getReader().read() // the answer has begun
    ac.abort()
    // The provider learns its caller is gone — within moments, not at the last token.
    expect(await until(() => provider.hungUpAfter !== null)).toBe(true)
    expect(provider.hungUpAfter).toBeLessThan(15)
    expect(provider.finished).toBe(false)
  })

  it('hangs up while the provider is still thinking, before a single byte came back', async () => {
    // Not a stream: the provider says nothing until it is done, two seconds from now.
    const provider = await slowProvider({ stream: false })
    const base = await proxyTo(provider)
    const ac = new AbortController()
    const pending = fetch(`${base}/__provider/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: chatBody(false), signal: ac.signal }).catch((e) => e)
    expect(await until(() => provider.sent >= 2)).toBe(true)
    ac.abort()
    expect((await pending)?.name).toBe('AbortError')
    expect(await until(() => provider.hungUpAfter !== null)).toBe(true)
    expect(provider.finished).toBe(false)
  })

  // The other half of the same event: an answer delivered whole must not read as a hang-up.
  it('lets an answer that is read to the end finish', async () => {
    const provider = await slowProvider({ chunks: 3 })
    const base = await proxyTo(provider)
    const res = await fetch(`${base}/__provider/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: chatBody(true) })
    const text = await res.text()
    expect(text.trim().split('\n').length).toBeGreaterThanOrEqual(3)
    expect(provider.finished).toBe(true)
    expect(provider.hungUpAfter).toBeNull()
  })
})
