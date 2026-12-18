// Server-side LLM client for Muse's Distill / Dossier stages.
//
// Today all of Mocky's LLM calls originate in the BROWSER; Muse's inspiration
// stages must run server-side because they process untrusted fetched content.
// Per ADR decision D7, the provider base URL + API key are forwarded PER REQUEST
// (from the same browser settings the /__provider proxy already uses) and are
// used only for the lifetime of the call — never persisted.
//
// Non-streamed + Ollama structured output (`format`), mirroring src/lib/plan.ts.
// Never uses the <<<MOCKY>>> sentinel path (that's for streamed code gen only).
import { assertSafeTarget } from '../provider-proxy.js'
import { buildUpstream, fromOpenAiResponse, KIND_OPENAI, readReasoning, usageOf } from '../text/dialect.js'

/**
 * @typedef {object} ProviderCreds
 * @property {string} baseUrl
 * @property {string} model
 * @property {string} [apiKey]
 * @property {string} [kind]     'openai' routes through the dialect translation.
 * @property {string} [auth]     'key' for fal.ai; anything else means Bearer.
 * @property {boolean} [trusted] Admin-configured target — skips the SSRF guard,
 *   like /__provider does, so a local model (127.0.0.1) stays usable.
 */

/**
 * Room for THINKING, added to a call's budget once its model was seen to be cut.
 *
 * Every Muse stage asks for a short JSON answer and budgets for it — 900 tokens
 * for an inspiration card. A model that thinks first spends those on thinking
 * and answers nothing, or half an object: on a real instance every inspiration
 * site came back "the model could not analyse it", three calls per site. The
 * ceiling costs nothing a call does not use, so it is raised for the model that
 * needed it and remembered until the server restarts.
 */
export const MUSE_THINKING_ROOM = 12_000
const THINKING_TIMEOUT_MS = 120_000
const thinkers = new Set()

/** What an answer stopped by its token budget says, wherever it is reported. */
export const CUT_NOTE = 'cut at its token limit'

/**
 * One chat call. Returns the assistant text. Positive `num_predict` always
 * (invariant I8 — Ollama Cloud rejects -1). Throws on any transport/HTTP error.
 *
 * Mocky speaks the Ollama dialect here too; OpenAI-compatible targets go through
 * the same translation the /__provider gateway uses, so Muse works on OpenAI,
 * OpenRouter, Groq… without a second code path.
 *
 * @param {ProviderCreds} creds
 * @param {{system:string, user:string, schema?:object, options?:object, timeoutMs?:number, signal?:AbortSignal, onCut?:()=>void}} req
 *   `onCut` is called when the model stopped on its budget, whatever it had written.
 */
export async function museChat(creds, req) {
  const base = String(creds?.baseUrl || '').replace(/\/+$/, '')
  if (!base) throw new Error('Missing provider base URL')
  if (!creds.model) throw new Error('Missing model')
  if (!creds.trusted) assertSafeTarget(`${base}/api/chat`) // same SSRF guard as /__provider

  const num_predict = Math.max(1, Math.floor(req.options?.num_predict ?? 2048)) // I8: must be positive
  // Vision attachments ride on the user message in the Ollama shape; the
  // dialect translates them to OpenAI's `image_url` parts when needed, so this
  // is one field rather than two code paths.
  // Native Ollama takes bare base64; every picture Muse attaches is a data URL
  // (the browser describes it that way, `sanitizeUserMedia` checks it that
  // way), and Ollama answered such a call with a 400 that sent the dossier to
  // its pattern fallback. The OpenAI dialect wants the data URL, and keeps it.
  const native = creds.kind !== KIND_OPENAI
  const images = (Array.isArray(req.images) ? req.images.filter(Boolean) : []).map((im) =>
    native ? String(im).replace(/^data:[^;,]+;base64,/, '') : im,
  )
  const userMessage = images.length
    ? { role: 'user', content: req.user, images }
    : { role: 'user', content: req.user }
  const body = {
    model: creds.model,
    stream: false,
    messages: [{ role: 'system', content: req.system }, userMessage],
    options: { temperature: 0.5, num_ctx: 8192, ...(req.options || {}), num_predict },
  }
  if (req.schema) body.format = req.schema // Ollama structured output

  const upstreamFor = (b) =>
    buildUpstream(
      {
        kind: creds.kind === KIND_OPENAI ? KIND_OPENAI : 'ollama',
        auth: creds.auth, // fal.ai wants "Key", not "Bearer"
        baseUrl: base,
        apiKey: creds.apiKey,
        reasoning: creds.reasoning,
      },
      '/api/chat',
      Buffer.from(JSON.stringify(b)),
    )
  let plan = upstreamFor(body)

  const ctrl = new AbortController()
  // `patience`: the profile's own allowance for a slow model (server/text/config.js).
  const timeoutMs = (req.timeoutMs ?? 40000) * (creds.patience || 1)
  let late = false
  const timer = setTimeout(() => {
    late = true
    ctrl.abort()
  }, timeoutMs)
  const onExternalAbort = () => ctrl.abort()
  req.signal?.addEventListener('abort', onExternalAbort)
  // A signal that fired BEFORE this call has no event left to send: a stage
  // made of several calls (a dossier is four) would otherwise start its next
  // one after the person cancelled, and pay for it to the end.
  if (req.signal?.aborted) ctrl.abort()
  try {
    const send = () =>
      fetch(plan.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...plan.headers },
        body: plan.body,
        signal: ctrl.signal,
      })
    let res = await send()
    // A provider that refuses the translated schema (`response_format`) answers
    // 400 to every structured call, which is every Muse stage. Asked once more
    // without it — the same rule as /__provider (provider-proxy.js); museJson
    // already salvages an object answered in prose.
    if (res.status === 400 && plan.translate && body.format) {
      await res.body?.cancel().catch(() => {})
      const { format: _format, ...plain } = body
      plan = upstreamFor(plain)
      res = await send()
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Provider auth failed (HTTP ${res.status}) — check the API key`)
    }
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`Provider HTTP ${res.status}${text ? `: ${text.slice(0, 200)}` : ''}`)
    }
    const raw = await res.json()
    const data = plan.translate ? fromOpenAiResponse(raw) : raw
    const content = data?.message?.content ?? raw?.choices?.[0]?.message?.content ?? ''
    // The ledger (server/admin/spend.js), when the route gave one: what the
    // provider reported, or the characters' estimate. Paid for even when the
    // answer turns out empty, so counted before that check.
    if (typeof creds.onUsage === 'function') {
      try {
        const u = usageOf(raw)
        creds.onUsage(
          u
            ? { model: creds.model, ...u, estimated: false }
            : {
                model: creds.model,
                input: Math.ceil((String(req.system || '').length + String(req.user || '').length) / 4),
                output: Math.ceil(String(content).length / 4),
                cost: null,
                estimated: true,
              },
        )
      } catch {
        /* counting never fails a call */
      }
    }
    const cut = data?.done_reason === 'length'
    if (cut) req.onCut?.()
    if (!content || !content.trim()) throw new Error(cut ? `Empty model response (${CUT_NOTE})` : 'Empty model response')
    return content
  } catch (err) {
    // "This operation was aborted" says nothing about who gave up, or when.
    if (late) throw new Error(`The model did not answer within ${Math.round(timeoutMs / 1000)}s`)
    throw err
  } finally {
    clearTimeout(timer)
    req.signal?.removeEventListener('abort', onExternalAbort)
  }
}

/**
 * Chat call that expects strict JSON back (structured output). Parses and
 * returns the object. Throws on non-JSON so callers can retry/degrade.
 * @param {ProviderCreds} creds
 * @param {{system:string, user:string, schema:object, options?:object, timeoutMs?:number, signal?:AbortSignal}} req
 */
export async function museJson(creds, req) {
  const model = `${creds?.baseUrl}|${creds?.model}`
  const ask = async (room) => {
    let cut = false
    try {
      const asked = room
        ? {
            ...req,
            options: { ...req.options, num_predict: (req.options?.num_predict ?? 2048) + room },
            timeoutMs: Math.max(req.timeoutMs ?? 0, THINKING_TIMEOUT_MS),
          }
        : req
      return { value: parseObject(await museChat(creds, { ...asked, onCut: () => (cut = true) }), () => cut) }
    } catch (error) {
      return { error, cut }
    }
  }
  const known = thinkers.has(model)
  const first = await ask(known ? MUSE_THINKING_ROOM : 0)
  if (!first.error) return first.value
  if (!first.cut || known) throw first.error
  const second = await ask(MUSE_THINKING_ROOM)
  if (second.error) {
    // A model whose ceiling is under that budget refuses the request itself:
    // what went wrong is still the first answer.
    throw /HTTP 400/.test(second.error.message) ? first.error : second.error
  }
  thinkers.add(model)
  return second.value
}

function parseObject(content, wasCut) {
  try {
    return JSON.parse(content)
  } catch {
    // Some models wrap JSON in prose/fences despite `format`; salvage the object.
    const m = content.match(/\{[\s\S]*\}/)
    if (m) {
      try {
        return JSON.parse(m[0])
      } catch {
        /* fall through */
      }
    }
    throw new Error(wasCut() ? `Model did not return valid JSON (${CUT_NOTE})` : 'Model did not return valid JSON')
  }
}

/**
 * Build an injectable `llm` function bound to a set of credentials, so the
 * inspiration stages depend on a tiny interface (easy to fake in tests).
 * @param {ProviderCreds} creds
 * @returns {(req:object)=>Promise<any>}
 */
export function makeLlm(creds, { signal } = {}) {
  // `signal`: every call this `llm` makes stops with it, unless the call
  // brings its own. A route passes `hangUpSignal(res)`, so a stage it did not
  // thread a signal through still stops being paid for when the browser leaves.
  return (req) => museJson(creds, signal && !req?.signal ? { ...req, signal } : req)
}

/**
 * A signal that fires when `res` closes without its answer having been sent —
 * the browser cancelled, or went away.
 *
 * What a route hands to its model calls so that "Cancel" in the browser cuts
 * them, instead of leaving them to run to their ceiling on somebody's key. On
 * RES and never on req: since Node 16 a request emits `close` once its BODY is
 * read, a tick after `express.json()` — see server/provider-proxy.js, where
 * listening on the wrong one cancelled nothing for as long as it was there.
 *
 * @param {import('express').Response} res
 * @returns {AbortSignal}
 */
export function hangUpSignal(res) {
  const gone = new AbortController()
  res.on('close', () => {
    if (!res.writableFinished) gone.abort()
  })
  return gone.signal
}

/**
 * Extract per-request provider credentials (ADR D7) from the same headers the
 * /__provider proxy uses. Returns null when unset — the caller then runs with no
 * LLM, which every server-side stage is written to survive (M3, Q1).
 * Credentials are used only for this request and never persisted.
 *
 * It lives here rather than in `muse/routes.js`, where it was written, because
 * it is now read by two unrelated routers: a second copy is a second place for
 * the two traps below to be forgotten.
 *
 * @param {import('express').Request} req
 * @returns {ProviderCreds|null}
 */
export function credsFromReq(req) {
  const baseUrl = String(req.headers['x-provider-base'] || '').replace(/\/+$/, '')
  const auth = String(req.headers['authorization'] || '')
  const apiKey = auth.startsWith('Bearer ') ? auth.slice(7) : ''
  // The model name comes from the BODY first. The browser sends it there for
  // every route that takes one, and reading only the header is what made the
  // SEO deep pass return "no model configured" on an instance where the model
  // picker was plainly set — the header is the fallback, not the source.
  const model = String((req.body && req.body.model) || req.headers['x-provider-model'] || '')
  if (!baseUrl || !model) return null
  // Which wire format the endpoint speaks, forwarded by the browser exactly as
  // it is for /__provider (see src/lib/proxy.ts). Without it every
  // browser-configured target was addressed as Ollama, so the four
  // OpenAI-dialect providers in the picker — OpenAI, Anthropic, OpenRouter and
  // "compatible" — silently failed here while working everywhere else.
  const kind = String(req.headers['x-provider-kind'] || '') === 'openai' ? 'openai' : 'ollama'
  // A level of thinking the person chose for their OWN key (src/lib/proxy.ts).
  // Only read here, on the browser's credentials: an instance target carries
  // the administrator's level and never this header.
  const reasoning = readReasoning(req.headers['x-mocky-reasoning'])
  return { baseUrl, apiKey, model, kind, ...(reasoning !== 'auto' ? { reasoning } : {}) }
}
