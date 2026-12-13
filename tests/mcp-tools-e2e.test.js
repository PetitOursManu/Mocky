import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import net from 'node:net'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { findChromium } from '../server/mcp/runner.js'
import { GUIDED_TOOLS, CLIENT_TOOLS } from '../server/mcp/guide.js'
import { PROMPTS } from '../server/mcp/prompts.js'
import { VIEW_URI, VIEW_MIME } from '../server/mcp/view.js'
import { stopProcess, removeDir } from './support/stop.js'

/**
 * The whole promise of the MCP plan, from an assistant's side: connect through
 * OAuth, ask for a design, get a picture of it and a link back — with no Mocky
 * tab open — and see the account marked "MCP" in the admin while it happens.
 *
 * A real server, a real Chromium, a fake model. Skipped where a Chromium or
 * `npm run build` is missing, like tests/mcp-runner-e2e.test.js.
 */

const root = fileURLToPath(new URL('..', import.meta.url))
const chromium = (() => {
  try {
    return findChromium()
  } catch {
    return null
  }
})()
const can = Boolean(chromium && fs.existsSync(path.join(root, 'dist', 'runner.html')))

const REDIRECT = 'http://127.0.0.1:9/callback'
const CODE = '```jsx\nexport default function App() {\n  return <main className="p-8"><h1 className="text-3xl font-bold">Boulangerie</h1></main>\n}\n```'

let proc, base, dataDir, fake, cookie, adminId, token, mcp
/** What the fake model was sent, to check what reached the prompt. */
const modelCalls = []
/** How many pictures the fake image server was asked for. */
let imageCalls = 0
/** The prompt the fake image server was last given. */
let lastImagePrompt = ''
/** A screen with two accessibility faults, and the same screen with them fixed. */
const CODE_BAD = 'export default function App() {\n  return <div className="p-8"><div className="text-3xl font-bold">Boulangerie</div><img src="https://x.test/a.jpg" /><button><svg /></button></div>\n}'
const CODE_FIXED = 'export default function App() {\n  return <div className="p-8"><div className="text-3xl font-bold">Boulangerie</div><img src="https://x.test/a.jpg" alt="La vitrine" /><button aria-label="Menu"><svg /></button></div>\n}'
const CODE_EDITED = CODE_FIXED.replace('text-3xl font-bold', 'text-3xl font-bold text-emerald-700')
const fence = (code) => '```jsx\n' + code + '\n```'
const DOSSIER = {
  productName: 'Elisa30',
  concept: 'Halloween chaleureux',
  tokens: { colors: [{ label: 'Accent', hex: '#d97706' }], radius: 'rounded-md' },
  layoutGrammar: ['photo plein cadre'],
  voice: { headline: 'Halloween', valueProps: ['a', 'b', 'c'], ctaLabels: ['Venir'] },
  imageryPlan: [{ id: 'hero', prompt: 'a haunted house, high quality, no text, no watermark' }],
  forbidden: [],
}
/** How many Muse dossiers the fake model was asked for. */
const dossiers = () => modelCalls.filter((c) => JSON.stringify(c).includes('imageryPlan')).length
/**
 * Statuses worth asking again about. `queued` lasts until Chromium has started
 * and the runner page is ready, which on a loaded CI machine outlasted one 40 s
 * wait: polling on `running` alone gave up on the first design of the file.
 * Not `awaiting_code` — that one waits on the test itself.
 */
const LIVE = new Set(['queued', 'running'])
const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

async function freePort() {
  return new Promise((resolve) => {
    const srv = net.createServer()
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address()
      srv.close(() => resolve(port))
    })
  })
}

const call = (method, p, body) =>
  fetch(base + p, {
    method,
    headers: { 'content-type': 'application/json', cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  })

/** OAuth, the way an assistant does it: register, consent in Mocky, exchange. */
async function connect() {
  const client = await (await call('POST', '/register', { client_name: 'Claude', redirect_uris: [REDIRECT], token_endpoint_auth_method: 'none' })).json()
  const verifier = crypto.randomBytes(32).toString('base64url')
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url')
  const q = new URLSearchParams({ response_type: 'code', client_id: client.client_id, redirect_uri: REDIRECT, code_challenge: challenge, code_challenge_method: 'S256', resource: `${base}/mcp` })
  const id = (await fetch(`${base}/authorize?${q}`, { redirect: 'manual' })).headers.get('location').split('/').pop()
  const { redirect } = await (await call('POST', `/api/connect/${id}`, { approve: true })).json()
  const code = new URL(redirect).searchParams.get('code')
  const tok = await fetch(`${base}/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, code_verifier: verifier, client_id: client.client_id, redirect_uri: REDIRECT, resource: `${base}/mcp` }),
  })
  return (await tok.json()).access_token
}

describe.skipIf(!can)('an assistant designs a screen through Mocky', () => {
  beforeAll(async () => {
    const fakePort = await freePort()
    fake = http.createServer((req, res) => {
      let raw = ''
      req.on('data', (c) => (raw += c))
      req.on('end', () => {
        // The same fake also plays an sd-webui image server, so "a generated
        // picture" can be tested without calling anyone.
        if (req.url.startsWith('/sdapi/v1/options')) return res.end('{}')
        if (req.url.startsWith('/sdapi/v1/txt2img')) {
          imageCalls++
          try {
            lastImagePrompt = JSON.parse(raw).prompt || ''
          } catch {
            /* not JSON */
          }
          res.setHeader('content-type', 'application/json')
          return res.end(JSON.stringify({ images: [PNG_1PX] }))
        }
        const body = raw ? JSON.parse(raw) : null
        modelCalls.push(body)
        // Muse's dossier is asked for by its schema; everything else JSON is the
        // planner. A pass on an existing screen is told apart by its prompt.
        const said = JSON.stringify(body)
        // A translation answers every id it was given, marked so the test can
        // find the words in the copy; the pack answers its JSON object.
        const asked = body?.messages?.at?.(-1)?.content || ''
        const texts = said.includes('You translate the visible text') ? JSON.parse(asked.slice(asked.indexOf('<<<TEXTS') + 8, asked.indexOf('TEXTS>>>'))) : null
        const content = texts
          ? JSON.stringify(Object.fromEntries(texts.map((t) => [String(t.id), `EN ${t.text}`])))
          : said.includes('You write what goes UNDER')
            ? JSON.stringify({ instagram: { caption: 'Samedi, la fête du quartier !', hashtags: ['#quartier', '#fete'] }, alt: { P1: 'Affiche de la fête du quartier, samedi.' } })
            : said.includes('correcting named accessibility and SEO problems')
          ? fence(CODE_FIXED)
          : said.includes('You are EDITING an existing screen')
            ? fence(CODE_EDITED)
            : said.includes('imageryPlan')
          ? JSON.stringify(DOSSIER)
          : body?.format
            ? JSON.stringify({ capabilities: [], layout: 'hero', sections: ['Hero'], contentNotes: '' })
            : CODE
        res.setHeader('content-type', body?.stream ? 'application/x-ndjson' : 'application/json')
        res.end(body?.stream ? JSON.stringify({ message: { content } }) + '\n' + JSON.stringify({ done: true }) + '\n' : JSON.stringify({ message: { content }, done: true }))
      })
    })
    await new Promise((r) => fake.listen(fakePort, '127.0.0.1', r))
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocky-tools-'))
    fs.writeFileSync(
      path.join(dataDir, 'text-config.json'),
      JSON.stringify({ generation: { provider: 'ollama-cloud', 'ollama-cloud': { baseUrl: `http://127.0.0.1:${fakePort}`, model: 'fake', apiKey: '' } } }),
    )
    fs.writeFileSync(
      path.join(dataDir, 'images-config.json'),
      JSON.stringify({ content: { provider: 'sd-webui', sdWebui: { baseUrl: `http://127.0.0.1:${fakePort}`, steps: 1 } } }),
    )
    const port = await freePort()
    base = `http://127.0.0.1:${port}`
    proc = spawn(process.execPath, [path.join(root, 'server/index.js')], {
      env: { ...process.env, MOCKY_DATA_DIR: dataDir, MOCKY_PORT: String(port), MOCKY_ORIGIN: base, MOCKY_MCP_INSECURE_LOOPBACK: '1', MOCKY_RUNNER_CHROMIUM: chromium, NODE_ENV: 'test' },
      stdio: 'ignore',
    })
    const deadline = Date.now() + 15_000
    for (;;) {
      try {
        await fetch(`${base}/api/config`)
        break
      } catch {
        if (Date.now() > deadline) throw new Error('server did not start')
        await new Promise((r) => setTimeout(r, 100))
      }
    }
    const reg = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'boulanger', password: 'correct-horse-battery' }),
    })
    cookie = (reg.headers.get('set-cookie') || '').split(';')[0]
    adminId = (await (await call('GET', '/api/admin/mcp')).json()).users[0].id
    await call('PUT', '/api/admin/mcp/config', { enabled: true, access: { mode: 'allowlist', userIds: [adminId] } })
    token = await connect()
    mcp = new Client({ name: 'test-assistant', version: '1.0.0' })
    await mcp.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { authorization: `Bearer ${token}` } } }))
  }, 60_000)

  afterAll(async () => {
    await mcp?.close().catch(() => {})
    await stopProcess(proc)
    await new Promise((r) => fake?.close(r))
    removeDir(dataDir)
  })

  it('offers the tools and the interview prompt', async () => {
    const tools = (await mcp.listTools()).tools.map((t) => t.name).sort()
    // The guide explains exactly the tools the server offers — no more, no fewer.
    expect(tools).toEqual([...GUIDED_TOOLS].sort())
    const prompts = (await mcp.listPrompts()).prompts.map((p) => p.name)
    expect(prompts.sort()).toEqual(Object.keys(PROMPTS).sort())
    const post = await mcp.getPrompt({ name: 'social-post', arguments: { subject: 'Semaine du goût' } })
    expect(post.messages[0].content.text).toContain('Semaine du goût')
  })

  it('hands this person a skill that names this instance’s connector, and nobody else', async () => {
    const r = await fetch(`${base}/api/account/mcp-skill.zip`, { headers: { cookie } })
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('application/zip')
    const zip = Buffer.from(await r.arrayBuffer())
    expect(zip.includes(Buffer.from('mocky/SKILL.md'))).toBe(true)
    expect(zip.includes(Buffer.from(`${base}/mcp`))).toBe(true)
    expect((await fetch(`${base}/api/account/mcp-skill.zip`)).status).toBe(401)
  })

  it('hands this person a Codex plugin that connects to this instance, with no secret in it', async () => {
    const r = await fetch(`${base}/api/account/mcp-codex-plugin.zip`, { headers: { cookie } })
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('application/zip')
    const zip = Buffer.from(await r.arrayBuffer())
    for (const path of ['mocky-codex/.agents/plugins/marketplace.json', 'mocky-codex/plugins/mocky/plugin.json', 'mocky-codex/plugins/mocky/mcp.json', 'mocky-codex/plugins/mocky/skills/mocky/SKILL.md']) {
      expect(zip.includes(Buffer.from(path)), path).toBe(true)
    }
    expect(zip.includes(Buffer.from(`${base}/mcp`))).toBe(true)
    expect(zip.includes(Buffer.from('mocky_ak_'))).toBe(false)
    expect((await fetch(`${base}/api/account/mcp-codex-plugin.zip`)).status).toBe(401)
  })

  it('hands the assistant its guide, as a tool and as a resource', async () => {
    const asTool = await mcp.callTool({ name: 'mocky_guide', arguments: {} })
    expect(asTool.content[0].text).toMatch(/^# Using Mocky/)
    const asResource = await mcp.readResource({ uri: 'mocky://guide' })
    expect(asResource.contents[0].text).toBe(asTool.content[0].text)
  })

  it('asks before generating from a brief that says nothing', async () => {
    const out = await mcp.callTool({ name: 'create_design', arguments: { brief: 'un site' } })
    expect(out.structuredContent.status).toBe('needs_clarification')
    expect(out.content[0].text).toMatch(/De quel écran/)
  })

  it('makes the design, and hands back its picture and its link', async () => {
    let out = await mcp.callTool({
      name: 'create_design',
      arguments: { brief: 'Une page d’accueil pour une boulangerie de quartier', style: 'chaleureux', project_name: 'Boulangerie' },
    })
    // The fake model is instant, but a slow machine may still need a second call.
    for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
      out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
    }
    expect(out.structuredContent.status, JSON.stringify(out.content)).toBe('done')
    const image = out.content.find((c) => c.type === 'image')
    expect(image.mimeType).toBe('image/jpeg')
    expect(Buffer.from(image.data, 'base64').subarray(0, 2).toString('hex')).toBe('ffd8')
    const { link, picture, projectId, screenId } = out.structuredContent
    expect(link).toBe(`${base}/p/${projectId}?screen=${screenId}`)

    // The picture link works for a day, signed; touched, it does not.
    expect((await fetch(picture)).headers.get('content-type')).toBe('image/jpeg')
    expect((await fetch(picture.replace(/s=[^&]+/, 's=forged'))).status).toBe(404)

    // It is in the account, in the project it named.
    const projects = JSON.parse((await (await call('GET', '/api/data')).json()).projects)
    expect(projects.find((p) => p.id === projectId).name).toBe('Boulangerie')
  }, 120_000)

  it('shows the design alive in a host that speaks MCP Apps (phase 5)', async () => {
    // The resource: the right type, and one domain it may frame — Mocky's.
    const res = await mcp.readResource({ uri: VIEW_URI })
    expect(res.contents[0].mimeType).toBe(VIEW_MIME)
    expect(res.contents[0]._meta.ui.csp.frameDomains).toEqual([base])
    const tools = (await mcp.listTools()).tools
    for (const name of ['create_design', 'get_design', 'get_screenshot', 'edit_design']) {
      expect(tools.find((t) => t.name === name)._meta?.ui?.resourceUri, name).toBe(VIEW_URI)
    }
    expect(tools.find((t) => t.name === 'audit_design')._meta?.ui).toBeUndefined()

    // The screen of the first design, as get_screenshot hands it back.
    const projects = (await mcp.callTool({ name: 'list_projects', arguments: {} })).structuredContent.projects
    const project = projects.find((p) => p.name === 'Boulangerie')
    const screens = (await mcp.callTool({ name: 'get_project', arguments: { project_id: project.id } })).structuredContent.screens
    const shot = await mcp.callTool({ name: 'get_screenshot', arguments: { project_id: project.id, screen_id: screens[0].id } })
    const view = shot.structuredContent.view
    expect(view.url).toMatch(new RegExp('^' + base + '/mcp-view/[a-f0-9]{64}\\.html\\?e='))

    // Served sandboxed, framable, and only with its signature.
    const page = await fetch(view.url)
    expect(page.status).toBe(200)
    expect(page.headers.get('content-security-policy')).toContain('sandbox allow-scripts')
    expect(page.headers.get('x-frame-options')).toBeNull()
    expect(await page.text()).toContain('Content-Security-Policy')
    expect((await fetch(view.url.replace(/s=[^&]+/, 's=forged'))).status).toBe(404)

    // A host, played by Chromium: frame the view, answer its handshake, hand it
    // the tool result — and the screen must render inside, from Mocky's origin.
    const { chromium: pw } = await import('playwright-core')
    // Chromium refuses a loopback frame inside an about:blank page (Local Network
    // Access); a real host is https framing https, where that rule never fires.
    const browser = await pw.launch({
      executablePath: chromium,
      args: ['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights,PrivateNetworkAccessRespectPreflightResults'],
    })
    try {
      const host = await browser.newPage()
      const html = res.contents[0].text
      await host.setContent('<iframe id="app" style="width:900px;height:800px;border:0"></iframe>')
      await host.evaluate(
        ({ html, result }) =>
          new Promise((resolve) => {
            const frame = document.getElementById('app')
            window.__events = []
            window.addEventListener('message', (e) => {
              const m = e.data
              if (!m || m.jsonrpc !== '2.0') return
              window.__events.push(m.method || 'response')
              if (m.method === 'ui/initialize') frame.contentWindow.postMessage({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: '2026-01-26', hostCapabilities: {}, hostInfo: { name: 'test', version: '1' }, hostContext: {} } }, '*')
              if (m.method === 'ui/notifications/initialized') {
                frame.contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/tool-result', params: result }, '*')
                resolve(true)
              }
            })
            frame.srcdoc = html
          }),
        { html, result: { content: shot.content.filter((c) => c.type === 'text'), structuredContent: shot.structuredContent } },
      )
      const deadline = Date.now() + 30_000
      let screen = null
      while (!screen && Date.now() < deadline) {
        screen = host.frames().find((fr) => fr.url().includes('/mcp-view/'))
        if (!screen) await new Promise((r) => setTimeout(r, 200))
      }
      expect(screen, 'the view framed the screen').toBeTruthy()
      await screen.waitForSelector('text=Boulangerie', { timeout: 30_000 })
      expect(await host.evaluate(() => window.__events)).toContain('ui/notifications/size-changed')
    } finally {
      await browser.close()
    }
  }, 120_000)

  it('shows the picture where the host refuses the frame, as Claude does for now', async () => {
    const res = await mcp.readResource({ uri: VIEW_URI })
    // The picture's origin is declared, or img-src would refuse it as well.
    expect(res.contents[0]._meta.ui.csp.resourceDomains).toEqual([base])
    const projects = (await mcp.callTool({ name: 'list_projects', arguments: {} })).structuredContent.projects
    const project = projects.find((p) => p.name === 'Boulangerie')
    const screens = (await mcp.callTool({ name: 'get_project', arguments: { project_id: project.id } })).structuredContent.screens
    const shot = await mcp.callTool({ name: 'get_screenshot', arguments: { project_id: project.id, screen_id: screens[0].id } })
    expect(shot.structuredContent.view.picture).toMatch(new RegExp('^' + base + '/mcp-shot/[a-f0-9]{64}\\.jpg\\?e='))

    const { chromium: pw } = await import('playwright-core')
    const browser = await pw.launch({
      executablePath: chromium,
      args: ['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights,PrivateNetworkAccessRespectPreflightResults'],
    })
    try {
      // Two hosts: one whose POLICY refuses the frame (the event decides), and
      // one that names itself Claude and sets no policy (the hint decides).
      for (const { policy, hostName } of [
        { policy: `frame-src 'none'; img-src ${base}`, hostName: 'test' },
        { policy: null, hostName: 'Claude' },
      ]) {
        const host = await browser.newPage()
        const view = policy
          ? res.contents[0].text.replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="${policy}">`)
          : res.contents[0].text
        await host.setContent('<iframe id="app" style="width:900px;height:800px;border:0"></iframe>')
        await host.evaluate(
          ({ html, result, hostName }) =>
            new Promise((resolve) => {
              const frame = document.getElementById('app')
              window.addEventListener('message', (e) => {
                const m = e.data
                if (!m || m.jsonrpc !== '2.0') return
                if (m.method === 'ui/initialize') frame.contentWindow.postMessage({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: '2026-01-26', hostCapabilities: {}, hostInfo: { name: hostName, version: '1' }, hostContext: {} } }, '*')
                if (m.method === 'ui/notifications/initialized') {
                  frame.contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/tool-result', params: result }, '*')
                  resolve(true)
                }
              })
              frame.srcdoc = html
            }),
          { html: view, result: { content: [], structuredContent: shot.structuredContent }, hostName },
        )
        const app = host.frames().find((fr) => fr.parentFrame() === host.mainFrame())
        const img = await app.waitForSelector('.stage.still img', { timeout: 30_000 })
        await app.waitForFunction((el) => el.complete && el.naturalWidth > 0, img, { timeout: 30_000 })
        expect(await app.locator('.still-note').count(), hostName).toBe(1)
        expect(await app.locator('.stage iframe').count(), hostName).toBe(0)
        await host.close()
      }
    } finally {
      await browser.close()
    }
  }, 120_000)

  it('shows a project and photographs an existing screen', async () => {
    const list = await mcp.callTool({ name: 'list_projects', arguments: {} })
    const projectId = list.structuredContent.projects[0].id
    const project = await mcp.callTool({ name: 'get_project', arguments: { project_id: projectId } })
    const screenId = project.structuredContent.screens[0].id
    const shot = await mcp.callTool({ name: 'get_screenshot', arguments: { project_id: projectId, screen_id: screenId } })
    expect(shot.content.some((c) => c.type === 'image')).toBe(true)
  }, 60_000)

  it('answers someone else’s project like a missing one (X4)', async () => {
    const out = await mcp.callTool({ name: 'get_project', arguments: { project_id: 'not-mine-01' } })
    expect(out.isError).toBe(true)
    const add = await mcp.callTool({ name: 'add_screen', arguments: { brief: 'Un tableau de bord pour suivre les ventes du jour', project_id: 'not-mine-01' } })
    expect(add.isError).toBe(true)
  })

  it('uses the pictures the assistant chose, by URL, in the prompt', async () => {
    // A picture already in this account's library (as add_image would leave it).
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
    const up = await fetch(`${base}/api/images/upload?name=storefront`, { method: 'POST', headers: { 'content-type': 'image/png', cookie }, body: png })
    const { hash } = await up.json()
    const before = modelCalls.length
    let out = await mcp.callTool({
      name: 'create_design',
      arguments: { brief: 'La page d’accueil de la boulangerie Dupont, chaleureuse', images: [{ image_id: hash, use: 'hero: la devanture' }] },
    })
    for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
      out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
    }
    expect(out.structuredContent.status, JSON.stringify(out.content)).toBe('done')
    const sent = modelCalls.slice(before).map((c) => JSON.stringify(c)).join('\n')
    expect(sent).toContain('PICTURES — the person supplied one picture')
    expect(sent).toContain(`hero: la devanture → ${base}/api/images/${hash}`)
  }, 120_000)

  it('with Muse, designs AROUND the assistant’s picture instead of painting another', async () => {
    // A real run: the pumpkin photo ChatGPT chose went into the page while
    // Muse, which never saw it, wrote its dossier blind and generated a hero
    // of its own for it.
    const png = Buffer.from(PNG_1PX, 'base64')
    const up = await fetch(`${base}/api/images/upload?name=pumpkins`, { method: 'POST', headers: { 'content-type': 'image/png', cookie }, body: png })
    const { hash } = await up.json()
    const before = modelCalls.length
    const pictures = imageCalls
    let out = await mcp.callTool({
      name: 'create_design',
      arguments: { brief: 'La page d’accueil de la soirée Halloween du restaurant Elisa30, le 31 octobre', muse: true, images: [{ image_id: hash, use: 'hero: citrouilles et bougies' }] },
    })
    for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
      out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
    }
    expect(out.structuredContent.status, JSON.stringify(out.content)).toBe('done')
    const sent = modelCalls.slice(before).map((c) => JSON.stringify(c))
    // Muse ran: its dossier was asked for, and its direction reached the page.
    expect(sent.some((c) => c.includes('imageryPlan'))).toBe(true)
    expect(sent.at(-1)).toContain('Halloween chaleureux')
    // ...with the assistant's picture in its slot, and nothing painted beside it.
    expect(imageCalls).toBe(pictures)
    expect(sent.at(-1)).toContain(`${base}/api/images/${hash}`)
    expect(sent.at(-1)).not.toContain('haunted house')
  }, 120_000)

  it('gives a post a picture of its own when the assistant brought none', async () => {
    // The third real test: "un post Instagram … utilise une image" came back
    // with no picture, because the runner hard-wired the "Images" choice off.
    const design = async (args) => {
      let out = await mcp.callTool({ name: 'create_design', arguments: args })
      for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
        out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
      }
      return out
    }
    const before = imageCalls
    const auto = await design({ brief: 'Un post Instagram pour la semaine du goût, avec une image' })
    expect(auto.structuredContent.status, JSON.stringify(auto.content)).toBe('done')
    expect(auto.structuredContent.pictureSource).toBe('generated')
    expect(imageCalls).toBeGreaterThan(before)
    expect(auto.content.find((c) => c.type === 'text').text).toContain('Image : générée par Mocky')

    const none = await design({ brief: 'Un post Instagram pour la semaine du goût, sans image', picture_source: 'none' })
    expect(none.structuredContent.pictureSource).toBe('none')

    // The fourth real test: the brief was written as an instruction, and the
    // picture was searched for from its first words. picture_subject says what
    // to show; screen_name replaces "Créer directement dans Mocky le…".
    const dossiersBefore = dossiers()
    const told = await design({
      brief: 'Créer directement dans Mocky le visuel final d’un post Instagram sur la semaine du goût',
      screen_type: 'instagram',
      screen_name: 'Post Semaine du goût',
      picture_subject: 'colorful fresh seasonal vegetables and french cheese on a rustic wooden table',
    })
    expect(told.structuredContent.status).toBe('done')
    // Muse is on by default in a new project, and the subject reached its
    // dossier: the fake's "haunted house" was anchored back on it.
    expect(dossiers()).toBe(dossiersBefore + 1)
    expect(lastImagePrompt).toContain('colorful fresh seasonal vegetables and french cheese')
    expect(lastImagePrompt).not.toMatch(/créer|mocky/i)
    const project = await mcp.callTool({ name: 'get_project', arguments: { project_id: told.structuredContent.projectId } })
    expect(project.structuredContent.screens[0].name).toBe('Post Semaine du goût')
  }, 240_000)

  it('refuses a picture that is not in this account’s library, and one at an internal address', async () => {
    const foreign = await mcp.callTool({
      name: 'create_design',
      arguments: { brief: 'Une page de contact pour la boulangerie Dupont', images: [{ image_id: 'e'.repeat(64), use: 'hero' }] },
    })
    expect(foreign.isError).toBe(true)
    const internal = await mcp.callTool({ name: 'add_image', arguments: { use: 'x', image_url: `${base}/api/images/x.png` } })
    expect(internal.isError).toBe(true)
    expect(internal.content[0].text).toMatch(/could not be added/)
    const none = await mcp.callTool({ name: 'search_free_images', arguments: { query: 'bakery' } })
    // No Pexels/Pixabay key in this test: said, not a crash.
    expect(none.isError).toBe(true)
    // No Sprixy connected either: the answer says where to connect one.
    const sprixy = await mcp.callTool({ name: 'search_sprixy_assets', arguments: { query: 'goblin' } })
    expect(sprixy.isError).toBe(true)
    expect(sprixy.content[0].text).toMatch(/Settings → Sprixy/)
    const sprite = await mcp.callTool({ name: 'add_image', arguments: { use: 'x', sprixy_asset_id: 'sprixy:ast_goblin' } })
    expect(sprite.isError).toBe(true)
    expect(sprite.content[0].text).toMatch(/not connected/)
  })

  it('never puts a new design into an old project on its own', async () => {
    // What ChatGPT did on the first real test: list the projects, then pass one
    // of them to create_design. The field no longer exists there; whatever a
    // model sends, create_design makes a NEW project.
    const before = (await mcp.callTool({ name: 'list_projects', arguments: {} })).structuredContent.projects
    const old = before[0]
    let out = await mcp.callTool({
      name: 'create_design',
      arguments: { brief: 'Une page de connexion pour une appli de covoiturage', project_id: old.id },
    })
    for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
      out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
    }
    expect(out.structuredContent.status).toBe('done')
    expect(out.structuredContent.projectId).not.toBe(old.id)
    const after = (await mcp.callTool({ name: 'list_projects', arguments: {} })).structuredContent.projects
    expect(after.find((p) => p.id === old.id).screens).toBe(old.screens)
  }, 120_000)

  it('gives a screen the type the request names — a flyer is an A4 page', async () => {
    // The second real test: the type was asked for in words and the result was
    // a generic web page, because the pipeline's own type was never set.
    let out = await mcp.callTool({ name: 'create_design', arguments: { brief: 'Un flyer pour la fête du quartier samedi soir' } })
    for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
      out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
    }
    expect(out.structuredContent.status, JSON.stringify(out.content)).toBe('done')
    expect(out.content.find((c) => c.type === 'text').text).toContain('Type d’écran : flyer')
    const project = await mcp.callTool({ name: 'get_project', arguments: { project_id: out.structuredContent.projectId } })
    const screen = project.structuredContent.screens[0]
    expect(screen.height).toBeGreaterThan(screen.width)
  }, 120_000)

  it('makes a post the size the request names — "en 1:1" is a square page, not a square in a 4:5 one', async () => {
    let out = await mcp.callTool({
      name: 'create_design',
      arguments: { brief: 'Un post Instagram en 1:1 pour la fête de la science', muse: false, picture_source: 'none' },
    })
    for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
      out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
    }
    expect(out.structuredContent.status, JSON.stringify(out.content)).toBe('done')
    const saved = JSON.parse((await (await call('GET', '/api/data')).json()).projects)
      .find((p) => p.id === out.structuredContent.projectId)
      .screens.find((x) => x.id === out.structuredContent.screenId)
    expect(saved.page).toBe('social-square')
    expect(saved.theme).toBe('instagram')
  }, 120_000)

  it('adds to an existing project only through add_screen, and says which one', async () => {
    const projects = (await mcp.callTool({ name: 'list_projects', arguments: {} })).structuredContent.projects
    const target = projects.find((p) => p.name === 'Boulangerie')
    const dossiersBefore = dossiers()
    let out = await mcp.callTool({
      name: 'add_screen',
      arguments: { project_id: target.id, brief: 'Une page de contact pour la boulangerie, avec horaires et plan' },
    })
    for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
      out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
    }
    expect(out.structuredContent.projectId).toBe(target.id)
    expect(out.content[0].text).toContain('« Boulangerie »')
    // An existing project keeps its direction: no Muse unless asked for.
    expect(dossiers()).toBe(dossiersBefore)
  }, 120_000)

  it('reports, fixes, edits and polishes a screen that exists — each with its own pass', async () => {
    const now = Date.now()
    const seeded = {
      id: 'p-passes',
      name: 'Passes',
      createdAt: now,
      updatedAt: now,
      screens: [{ id: 's-bad', name: 'Accueil', code: CODE_BAD, w: 1440, h: 900, x: 0, y: 0, device: 'desktop', prompt: 'La page d’accueil de la boulangerie Dupont', createdAt: now }],
    }
    expect((await call('PUT', '/api/data', { projects: JSON.stringify([seeded]) })).ok).toBe(true)
    const stored = async () => JSON.parse((await (await call('GET', '/api/data')).json()).projects).find((p) => p.id === 'p-passes').screens[0]
    const pass = async (name, args) => {
      let out = await mcp.callTool({ name, arguments: { project_id: 'p-passes', screen_id: 's-bad', ...args } })
      for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
        out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
      }
      expect(out.structuredContent?.status, JSON.stringify(out.content)).toBe('done')
      return out
    }

    // The report changes nothing, names what it found, and points at the fix.
    const audit = await pass('audit_design', {})
    expect(audit.structuredContent.changed).toBe(false)
    expect(audit.structuredContent.audit.findings.filter((x) => x.fixable).map((x) => x.rule).sort()).toEqual(['control-no-name', 'img-alt'])
    expect(audit.content.find((c) => c.type === 'text').text).toContain('fix_accessibility')
    expect((await stored()).code).toBe(CODE_BAD)

    // The correction runs AUDIT_FIX_PROMPT and nothing else, and is revertible.
    let before = modelCalls.length
    const fixed = await pass('fix_accessibility', {})
    expect(fixed.structuredContent.changed).toBe(true)
    expect(fixed.structuredContent.auditFix.fixed).toHaveLength(2)
    const fixCalls = modelCalls.slice(before).map((c) => JSON.stringify(c))
    expect(fixCalls.some((c) => c.includes('correcting named accessibility and SEO problems'))).toBe(true)
    expect(fixCalls.some((c) => c.includes('You are EDITING') || c.includes('correcting specific, named design problems'))).toBe(false)
    expect(await stored()).toMatchObject({ code: CODE_FIXED, previousCode: CODE_BAD })

    // The edit carries the person's words, comes back photographed, and is revertible.
    before = modelCalls.length
    const edited = await pass('edit_design', { instruction: 'Mets le titre en vert émeraude' })
    expect(edited.structuredContent.changed).toBe(true)
    expect(edited.content.some((c) => c.type === 'image')).toBe(true)
    expect(JSON.stringify(modelCalls.slice(before))).toContain('Mets le titre en vert émeraude')
    expect(await stored()).toMatchObject({ code: CODE_EDITED, previousCode: CODE_FIXED })

    // The quality pass answers with a score whatever it found.
    const polished = await pass('polish_design', {})
    expect(typeof polished.structuredContent.polish.score).toBe('number')

    // Someone else's screen, or no screen, reads as missing (X4).
    const missing = await mcp.callTool({ name: 'edit_design', arguments: { project_id: 'p-passes', screen_id: 'nope', instruction: 'x' } })
    expect(missing.isError).toBe(true)
  }, 240_000)

  it('translates into a copy, fills fields, checks a document and writes a campaign’s pack — without laying anything out again', async () => {
    const now = Date.now()
    const FLYER = 'export default function App() {\n  return <Doc><Page className="p-12"><h1 className="text-5xl font-bold">Fête du quartier</h1><p className="text-2xl">Samedi : grillades</p></Page></Doc>\n}'
    const seeded = {
      id: 'p-rewrites',
      name: 'Fête',
      createdAt: now,
      updatedAt: now,
      campaign: { brief: 'La fête du quartier, samedi 14 juin, place du marché', facts: [{ id: 'date', label: 'Date', value: 'samedi 14 juin' }], formats: ['flyer'] },
      screens: [
        {
          id: 's-flyer',
          name: 'Flyer',
          code: FLYER,
          w: 794,
          h: 1123,
          x: 0,
          y: 0,
          device: 'none',
          page: 'a4',
          caps: ['document'],
          prompt: 'Un flyer pour la fête du quartier',
          createdAt: now,
          campaign: { format: 'flyer', facts: { date: 'samedi 14 juin' } },
          fill: [{ id: 'f-plat', label: 'Plat', kind: 'text', value: 'Samedi : grillades', nth: 0 }],
        },
      ],
    }
    expect((await call('PUT', '/api/data', { projects: JSON.stringify([seeded]) })).ok).toBe(true)
    const stored = async () => JSON.parse((await (await call('GET', '/api/data')).json()).projects).find((p) => p.id === 'p-rewrites')
    const run = async (name, args) => {
      let out = await mcp.callTool({ name, arguments: { project_id: 'p-rewrites', ...args } })
      for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
        out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
      }
      expect(out.isError, JSON.stringify(out.content)).toBeFalsy()
      return out
    }
    const said = (out) => out.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n')

    // get_project shows the fields to fill and says it is a document of a campaign.
    const listed = said(await mcp.callTool({ name: 'get_project', arguments: { project_id: 'p-rewrites' } }))
    expect(listed).toContain('field "Plat" (text): Samedi : grillades')
    expect(listed).toMatch(/document a4, campaign flyer/)

    // A translated copy beside the flyer; the flyer itself untouched.
    const translated = await run('translate_screen', { screen_id: 's-flyer', language: 'en' })
    expect(translated.structuredContent.translate).toMatchObject({ lang: 'en', written: 2, total: 2 })
    let project = await stored()
    expect(project.screens).toHaveLength(2)
    const copy = project.screens.find((s) => s.id === translated.structuredContent.screenId)
    expect(copy).toMatchObject({ name: 'Flyer · EN', page: 'a4' })
    expect(copy.code).toContain('EN Fête du quartier')
    expect(copy.x).toBeGreaterThan(794)
    expect(copy).not.toHaveProperty('campaign')
    expect(project.screens.find((s) => s.id === 's-flyer').code).toBe(FLYER)

    // A series: one copy per row, from the original, no model call.
    const before = modelCalls.length
    const series = await run('fill_fields', { screen_id: 's-flyer', rows: [{ label: 'Lyon', values: { plat: 'Samedi : paella' } }, { label: 'Nîmes', values: { Plat: 'Samedi : brasucade' } }] })
    expect(modelCalls.length).toBe(before)
    expect(series.structuredContent.collection).toBe('series')
    project = await stored()
    expect(project.screens).toHaveLength(4)
    const names = project.screens.map((s) => s.name)
    expect(names).toEqual(expect.arrayContaining(['Flyer · Lyon', 'Flyer · Nîmes']))
    expect(project.screens.find((s) => s.name === 'Flyer · Nîmes').code).toContain('Samedi : brasucade')
    expect(project.screens.find((s) => s.id === 's-flyer').code).toBe(FLYER)

    // Into the screen itself, revertible.
    await run('fill_fields', { screen_id: 's-flyer', rows: [{ values: { Plat: 'Samedi : couscous' } }], into: 'here' })
    const flyer = (await stored()).screens.find((s) => s.id === 's-flyer')
    expect(flyer.code).toContain('Samedi : couscous')
    expect(flyer.previousCode).toBe(FLYER)
    expect(flyer.fill[0].value).toBe('Samedi : couscous')

    // The pre-export check: measured in the runner, worded, nothing written.
    const checked = await run('check_document', { screen_id: 's-flyer' })
    expect(checked.structuredContent.pages).toBe(1)
    expect(checked.structuredContent.checks.map((c) => c.id)).toEqual(['pictures', 'margins', 'bleed', 'text', 'qr', 'canva', 'live'])
    expect(said(checked)).toMatch(/Fonds perdus/)

    // The pack: the captions handed back, kept in the campaign, the alt on the piece.
    const pack = await run('write_publication_pack', {})
    expect(said(pack)).toContain('Samedi, la fête du quartier !')
    project = await stored()
    expect(project.campaign.pack.captions.instagram.hashtags).toEqual(['#quartier', '#fete'])
    expect(project.campaign.pack.facts).toEqual({ date: 'samedi 14 juin' })
    expect(project.screens.find((s) => s.id === 's-flyer').campaign.alt.text).toBe('Affiche de la fête du quartier, samedi.')
  }, 240_000)

  it('lets the assistant write the code itself, and holds it to what Mocky’s would be held to (phase 4)', async () => {
    // Off by default: no submit_screen, and no engine field to fill on a hunch.
    const offered = (await mcp.listTools()).tools
    expect(offered.map((t) => t.name)).not.toContain('submit_screen')
    expect(Object.keys(offered.find((t) => t.name === 'create_design').inputSchema.properties)).not.toContain('engine')
    expect((await call('PUT', '/api/admin/mcp/config', { engines: { mocky: true, client: true } })).ok).toBe(true)
    expect((await mcp.listTools()).tools.map((t) => t.name).sort()).toEqual([...GUIDED_TOOLS, ...CLIENT_TOOLS].sort())

    const generations = () => modelCalls.filter((c) => JSON.stringify(c).includes('You are an expert React + Tailwind CSS UI engineer')).length
    const before = generations()
    let out = await mcp.callTool({
      name: 'create_design',
      arguments: { brief: 'Une page de contact pour la boulangerie Dupont, avec ses horaires et un plan', engine: 'client', muse: false },
    })
    for (let i = 0; i < 5 && LIVE.has(out.structuredContent?.status); i++) {
      out = await mcp.callTool({ name: 'get_design', arguments: { job_id: out.structuredContent.jobId } })
    }
    // The assistant gets the rules Mocky's own model gets, and the request — and
    // Mocky's model was never asked to write this screen.
    expect(out.structuredContent.status, JSON.stringify(out.content)).toBe('awaiting_code')
    const contract = out.content[0].text
    expect(contract).toContain('## RÈGLES')
    expect(contract).toContain('You are an expert React + Tailwind CSS UI engineer')
    expect(contract).toContain('boulangerie Dupont, avec ses horaires et un plan')
    expect(contract).toContain('submit_screen')
    expect(generations()).toBe(before)
    const jobId = out.structuredContent.jobId

    // Code that does not render comes back with its render error, to fix.
    const broken = await mcp.callTool({ name: 'submit_screen', arguments: { job_id: jobId, code: 'export default function App() {\n  return <div>{missingThing.name}</div>\n}' } })
    expect(broken.structuredContent.status, JSON.stringify(broken.content)).toBe('awaiting_code')
    expect(broken.structuredContent.renderError).toMatch(/missingThing/)

    // Code that renders is finished like any screen: through the same extraction,
    // saved, photographed, and the quality pass offered.
    let done = await mcp.callTool({ name: 'submit_screen', arguments: { job_id: jobId, code: fence(CODE_FIXED) } })
    for (let i = 0; i < 5 && LIVE.has(done.structuredContent?.status); i++) {
      done = await mcp.callTool({ name: 'get_design', arguments: { job_id: jobId } })
    }
    expect(done.structuredContent.status, JSON.stringify(done.content)).toBe('done')
    expect(done.content.some((c) => c.type === 'image')).toBe(true)
    expect(done.content.find((c) => c.type === 'text').text).toContain('polish_design')
    const saved = JSON.parse((await (await call('GET', '/api/data')).json()).projects)
      .find((p) => p.id === done.structuredContent.projectId)
      .screens.find((x) => x.id === done.structuredContent.screenId)
    expect(saved.code).toBe(CODE_FIXED)
    expect(generations()).toBe(before)

    // A job that is not waiting answers with its own state, never a second write.
    const again = await mcp.callTool({ name: 'submit_screen', arguments: { job_id: jobId, code: 'x' } })
    expect(again.structuredContent.status).toBe('done')

    // The person's own default, within what the administrator allows.
    expect((await (await call('PUT', '/api/account/mcp-prefs', { engine: 'client' })).json()).engine).toBe('client')
    expect((await (await call('GET', '/api/account/mcp-connections')).json()).engine).toBe('client')
    expect((await call('PUT', '/api/account/mcp-prefs', { engine: 'mocky' })).ok).toBe(true)
    expect((await call('PUT', '/api/admin/mcp/config', { engines: { mocky: true, client: false } })).ok).toBe(true)
    expect((await call('PUT', '/api/account/mcp-prefs', { engine: 'client' })).status).toBe(409)
  }, 240_000)

  it('marks the account "MCP" in the admin while it uses Mocky through an assistant', async () => {
    const overview = await (await call('GET', '/api/admin/dashboard/overview')).json()
    const me = overview.people.find((p) => p.id === adminId)
    expect(me.mcp).toBe(true)
    expect(me.state).toBe('active')
  })

  it('refuses to write during maintenance, and still reads', async () => {
    await call('PUT', '/api/admin/maintenance', { on: true })
    const create = await mcp.callTool({ name: 'create_design', arguments: { brief: 'Une page de contact pour la boulangerie du quartier' } })
    expect(create.isError).toBe(true)
    const list = await mcp.callTool({ name: 'list_projects', arguments: {} })
    expect(list.isError).toBeFalsy()
    await call('PUT', '/api/admin/maintenance', { on: false })
  })
})

describe.skipIf(can)('an assistant designs a screen through Mocky (skipped)', () => {
  it('needs a Chromium and `npm run build`', () => {
    expect(can).toBe(false)
  })
})
