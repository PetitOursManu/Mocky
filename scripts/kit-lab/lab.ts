/**
 * The kit lab's page: one demo screen, in the REAL preview document, alone in
 * the viewport.
 *
 *   /scripts/kit-lab/index.html?demo=<pack-id>/<name>&anim=1&w=1280&h=800[&caps=a,b]
 *
 * Nothing here re-implements the preview. The frame is `previewDocument` from
 * Preview.tsx (the srcDoc the canvas builds, CSP and bridge included), the caps
 * are `capabilitiesFor([], code)` — what a screen whose code names a kit
 * component would get — and the sandbox attribute is Preview's. A demo that
 * works here works on the canvas, and one that breaks here breaks there.
 *
 * The page exposes its state on `window.__lab` for scripts/kit-lab/shoot.mjs:
 *   status   'loading' | 'ready' | 'error' | 'timeout'
 *   error    the text the frame posted (Babel, render, a capability that failed)
 *   errors   every error the frame posted, in order — a click can break a
 *            screen that rendered, and the runner checks this after each step
 *   readyAt  performance.now() when the frame said "ok"
 *   caps     the capability ids the frame was built with
 * and one function, `window.__labCapture(kind)`, which runs the thumbnail path
 * of src/lib/capture.ts on the same code and resolves to a PNG data URL.
 */
import { previewDocument } from '../../src/components/Preview'
import { capabilitiesFor, resolveCapabilities } from '../../src/lib/capabilities/select'
import { captureRegion } from '../../src/lib/capture'
import { THUMB_REGION } from '../../src/lib/thumbnails'

type LabStatus = 'loading' | 'ready' | 'error' | 'timeout'
interface LabState {
  status: LabStatus
  demo: string
  error: string | null
  errors: string[]
  readyAt: number | null
  caps: string[]
  animations: boolean
  width: number | null
  height: number | null
  heightReported: number | null
}

declare global {
  interface Window {
    __lab: LabState
    __labCapture: (kind?: 'full' | 'thumb') => Promise<string>
  }
}

const FRAME_ID = 'kit-lab'
/** The same 20 s Preview waits before it calls a frame dead. */
const READY_TIMEOUT_MS = 20_000

const params = new URLSearchParams(location.search)
const demo = (params.get('demo') || '').replace(/^\/+|\.jsx$/g, '')
const animations = params.get('anim') !== '0'
const width = Number(params.get('w')) || null
const height = Number(params.get('h')) || null
const extraCaps = (params.get('caps') || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const lab: LabState = {
  status: 'loading',
  demo,
  error: null,
  errors: [],
  readyAt: null,
  caps: [],
  animations,
  width,
  height,
  heightReported: null,
}
window.__lab = lab

function setStatus(status: LabStatus, error?: string) {
  lab.status = status
  if (error !== undefined) {
    lab.error = error
    lab.errors.push(error)
    const box = document.getElementById('lab-error')!
    box.textContent = `[${demo}] ${error}`
    box.style.display = 'block'
  }
  document.title = `kit-lab: ${status}`
}

async function loadDemo(name: string): Promise<string> {
  if (!/^[\w.-]+(\/[\w.-]+)*$/.test(name)) throw new Error(`demo "${name}" is not <pack-id>/<name>`)
  // `?raw`: the file as text, exactly as a model would have written it. Vite
  // would otherwise run its own JSX transform over it, which is not what the
  // frame does (classic runtime, in the frame, by the vendored Babel).
  const url = `/scripts/kit-lab/demos/${name}.jsx?raw`
  try {
    const mod = await import(/* @vite-ignore */ url)
    return String(mod.default)
  } catch {
    throw new Error(`demo not found: scripts/kit-lab/demos/${name}.jsx`)
  }
}

let code = ''
let caps: string[] = []

async function main() {
  if (!demo) throw new Error('no ?demo=<pack-id>/<name> in the URL')
  code = await loadDemo(demo)
  caps = [...new Set([...capabilitiesFor([], code), ...extraCaps])]
  lab.caps = caps

  const frame = document.createElement('iframe')
  frame.id = 'lab-frame'
  frame.title = `kit-lab ${demo}`
  // Preview's attribute, verbatim (I2): an opaque origin, no same-origin.
  frame.setAttribute('sandbox', 'allow-scripts')
  frame.style.width = width ? `${width}px` : '100vw'
  frame.style.height = height ? `${height}px` : '100vh'

  const timeout = window.setTimeout(() => {
    if (lab.status === 'loading') setStatus('timeout', `no "ok" or "error" from the frame after ${READY_TIMEOUT_MS / 1000} s`)
  }, READY_TIMEOUT_MS)

  window.addEventListener('message', (e) => {
    // Preview's rule: identity is the window that sent it.
    if (e.source !== frame.contentWindow) return
    const d = e.data
    if (!d || !d.__mocky || d.frameId !== FRAME_ID) return
    if (d.type === 'error') {
      window.clearTimeout(timeout)
      setStatus('error', String(d.message))
    } else if (d.type === 'ok') {
      window.clearTimeout(timeout)
      // A later error wins: "ok" only raises a frame that has not failed.
      if (lab.status !== 'error') {
        lab.readyAt = performance.now()
        setStatus('ready')
      }
      // What Preview posts once a frame is ready. `gl` granted is Preview's
      // default (an undefined prop); the lab has one frame, so it never
      // competes for a context.
      frame.contentWindow?.postMessage({ __mockyCmd: 'pick', on: false }, '*')
      frame.contentWindow?.postMessage({ __mockyCmd: 'gl', on: true }, '*')
      frame.contentWindow?.postMessage({ __mockyCmd: 'film-pending', label: null }, '*')
    } else if (d.type === 'size' && typeof d.height === 'number') {
      lab.heightReported = d.height
    }
  })

  frame.srcdoc = previewDocument(code, caps, { frameId: FRAME_ID, animations })
  document.body.appendChild(frame)
}

/**
 * The still a thumbnail is made of: `captureRegion`, the function
 * src/lib/thumbnails.ts calls, with the frame's caps resolved the same way.
 * `full` is the whole viewport at scale 1; `thumb` is the band the home page
 * shows (THUMB_REGION) at the scale captureThumb picks, before its JPEG shrink.
 */
window.__labCapture = async (kind = 'full') => {
  if (!code) throw new Error('the demo is not loaded')
  const w = width || window.innerWidth
  const h = height || window.innerHeight
  const resolved = resolveCapabilities(caps)
  if (kind === 'thumb') {
    const scale = Math.min(2, Math.max(0.5, (480 * 1.5) / w))
    return captureRegion(code, w, h, THUMB_REGION, resolved, scale)
  }
  return captureRegion(code, w, h, { x: 0, y: 0, w: 1, h: 1 }, resolved, 1)
}

main().catch((err) => setStatus('error', err instanceof Error ? err.message : String(err)))
