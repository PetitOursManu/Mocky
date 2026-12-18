// Admin-configurable TEXT (LLM) provider, persisted as JSON under server/data.
//
// SECURITY NOTE — this is a deliberate change of trust model. Historically the
// model API key lived only in the browser's localStorage and never reached the
// server. An instance-wide provider means the key is stored server-side and is
// usable by every signed-in user of this Mocky instance. It is only ever
// writable by an admin, and `publicView()` never returns a secret. When no
// provider is configured here, Mocky falls back to the per-browser Settings, so
// the old behaviour (and the frontend-only mode) keeps working.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { scopeAllows } from '../access.js'
import { PLANS, planOf } from '../plan.js'
import { KIND_OLLAMA, KIND_OPENAI, REASONING_LEVELS, readReasoning } from './dialect.js'

/**
 * Selectable providers, in the order shown in the Admin UI.
 *
 * `group` sorts a list that grew to sixteen into what a person is choosing
 * between: a lab's own API (`vendor`), a host or router serving other people's
 * models (`host`), or an address typed by hand (`custom`). The UIs render it as
 * <optgroup>s (src/lib/providerGroups.ts).
 *
 * Mirrored by PROVIDERS in src/lib/settings.ts, minus fal (its `Key` auth
 * cannot ride the browser's Bearer header); tests/text-providers-mirror.test.js
 * holds the two together. Every preset added since Anthropic is `openai` kind
 * with Bearer auth, so each is data and nothing else: where a vendor refuses a
 * corner of the OpenAI shape, that is a row of PROVIDER_QUIRKS in dialect.js,
 * and where its surface is not at `<base>/v1`, `openAiRoot` reads that off the
 * documented base URL. Checked 2026-09-28 against each vendor's documentation
 * (the URL is on each entry). Left out on purpose:
 *  - Cohere: its compatibility API has no model listing, so a preset would
 *    open on a picker that cannot fill. Its older Command models also cap
 *    output under the 16 384 a screen asks for — PROVIDER_QUIRKS clamps those
 *    per model, which is what lets the "Compatible OpenAI" label name it.
 *  - Alibaba Qwen (DashScope): the international base URL now carries the
 *    account's workspace id, so there is no address a preset could hold.
 * Both work through "Compatible OpenAI" with the URL their docs give.
 */
export const TEXT_PROVIDERS = [
  { id: 'ollama-cloud', label: 'Ollama Cloud', group: 'host', kind: KIND_OLLAMA, baseUrl: 'https://ollama.com', model: 'gpt-oss:120b' },
  { id: 'openai', label: 'OpenAI', group: 'vendor', kind: KIND_OPENAI, baseUrl: 'https://api.openai.com', model: 'gpt-4o-mini' },
  // Anthropic publishes an OpenAI-compatible surface at /v1/chat/completions
  // with Bearer auth, so the existing translation covers it and no new dialect
  // code is needed — the entry is purely declarative, like every other preset.
  // Its models from 4.7 on refuse a temperature below 1: that is a row of
  // PROVIDER_QUIRKS (CLAUDE_TEMPERATURE_MODELS), not code here.
  {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    group: 'vendor',
    kind: KIND_OPENAI,
    baseUrl: 'https://api.anthropic.com',
    model: 'claude-sonnet-4-5',
  },
  // https://ai.google.dev/gemini-api/docs/openai — the OpenAI surface is at
  // /v1beta/openai, not /v1 (see `openAiRoot`); model from …/docs/models.
  {
    id: 'gemini',
    label: 'Google Gemini',
    group: 'vendor',
    kind: KIND_OPENAI,
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-3.8-flash',
  },
  // https://docs.mistral.ai/api/ — `-latest` follows the current Medium, which
  // Mistral describes as its frontier model for coding.
  { id: 'mistral', label: 'Mistral AI', group: 'vendor', kind: KIND_OPENAI, baseUrl: 'https://api.mistral.ai/v1', model: 'mistral-medium-latest' },
  // https://api-docs.deepseek.com/ — documented at the bare root, no /v1.
  { id: 'deepseek', label: 'DeepSeek', group: 'vendor', kind: KIND_OPENAI, baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' },
  // https://docs.x.ai/docs/models — chat completions is xAI's "legacy" surface
  // but still served; the Responses API would be a second dialect.
  { id: 'xai', label: 'xAI (Grok)', group: 'vendor', kind: KIND_OPENAI, baseUrl: 'https://api.x.ai/v1', model: 'grok-4.7' },
  // https://platform.kimi.ai/docs/api/chat
  { id: 'moonshot', label: 'Moonshot AI (Kimi)', group: 'vendor', kind: KIND_OPENAI, baseUrl: 'https://api.moonshot.ai/v1', model: 'kimi-k3' },
  { id: 'openrouter', label: 'OpenRouter', group: 'host', kind: KIND_OPENAI, baseUrl: 'https://openrouter.ai/api', model: 'openai/gpt-4o-mini' },
  // https://console.groq.com/docs/openai; gpt-oss-120b allows 65 536 output
  // tokens (https://console.groq.com/docs/models).
  { id: 'groq', label: 'Groq', group: 'host', kind: KIND_OPENAI, baseUrl: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b' },
  // https://docs.together.ai/docs/openai-api-compatibility
  { id: 'together', label: 'Together AI', group: 'host', kind: KIND_OPENAI, baseUrl: 'https://api.together.ai/v1', model: 'openai/gpt-oss-120b' },
  // https://docs.fireworks.ai/tools-sdks/openai-compatibility
  {
    id: 'fireworks',
    label: 'Fireworks AI',
    group: 'host',
    kind: KIND_OPENAI,
    baseUrl: 'https://api.fireworks.ai/inference/v1',
    model: 'accounts/fireworks/models/gpt-oss-120b',
  },
  // https://inference-docs.cerebras.ai/api-reference/chat-completions; 32K of
  // output on the free tier (https://inference-docs.cerebras.ai/models/openai-oss).
  { id: 'cerebras', label: 'Cerebras', group: 'host', kind: KIND_OPENAI, baseUrl: 'https://api.cerebras.ai/v1', model: 'gpt-oss-120b' },
  // https://huggingface.co/docs/inference-providers/index — one HF token, the
  // router picks the backend (`:fastest` by default).
  {
    id: 'huggingface',
    label: 'Hugging Face (Inference Providers)',
    group: 'host',
    kind: KIND_OPENAI,
    baseUrl: 'https://router.huggingface.co/v1',
    model: 'openai/gpt-oss-120b',
  },
  // fal.ai exposes an OpenAI-compatible passthrough (routed via OpenRouter), so
  // the existing translation covers it — only the auth scheme differs: fal wants
  // `Key <id>:<secret>`, and reads a `Bearer` as a JWT ("Invalid token").
  {
    id: 'fal',
    label: 'fal.ai (Claude, GPT, Gemini, Qwen… via OpenRouter)',
    group: 'host',
    kind: KIND_OPENAI,
    auth: 'key',
    baseUrl: 'https://fal.run/openrouter/router/openai',
    model: 'openai/gpt-4o-mini',
  },
  // Last, always: the escape hatch. The names in the label are the ones with no
  // preset of their own; LM Studio is one here because an ADMIN endpoint is
  // trusted past the SSRF guard (a local model is a supported setup).
  { id: 'openai-compatible', label: 'Compatible OpenAI (Qwen, Cohere, LM Studio, vLLM…)', group: 'custom', kind: KIND_OPENAI, baseUrl: '', model: '' },
]
export const TEXT_PROVIDER_IDS = TEXT_PROVIDERS.map((p) => p.id)

const byId = (id) => TEXT_PROVIDERS.find((p) => p.id === id) || null

/**
 * Does this look like an IMAGE/VIDEO model id pasted into a TEXT model field?
 *
 * Easy mistake with fal, which sells both under one key: the image endpoint
 * (`queue.fal.run/<id>`) takes ids like `fal-ai/bytedance/seedream/v4.5/
 * text-to-image`, while the LLM endpoint is an OpenRouter passthrough that only
 * knows `vendor/model` chat ids. Pasting the former into the latter fails with a
 * bare `HTTP 400 … is not a valid model ID`, which explains nothing.
 *
 * Kept deliberately narrow — a false positive would nag about a legitimate
 * model. Mirrored in src/components/TextProviderSettings.tsx for the live hint.
 */
export function looksLikeImageModel(id) {
  return /(?:text|image)-to-(?:image|video)|\bseedream\b|\bflux\b|stable-?diffusion|\bsdxl\b|\bimagen\b|\bdall-?e\b|\bveo\b|\bkling\b/i.test(
    String(id || ''),
  )
}

/**
 * Three independent profiles:
 *  - 'generation'  — writes the screens (the classic path).
 *  - 'inspiration' — Muse's dossier/vision work. Often deserves a different
 *    model: vision-capable, or simply cheaper since it writes no code.
 *  - 'free'        — EVERYTHING an account on the free plan asks of a model,
 *    generation and inspiration alike (server/plan.js). A model that costs
 *    nothing: a free tier, or one running on the server itself.
 * The inspiration profile is OPTIONAL: leaving its provider empty makes Muse
 * reuse the generation model, which is the previous single-model behaviour.
 * The free profile is optional too, and it borrows NOTHING when empty — see
 * `resolveTextTarget`.
 */
export const TEXT_PROFILES = ['generation', 'inspiration', 'free']

/**
 * The level of thinking a profile starts with, before an administrator chooses.
 *
 * `auto` is what every profile did before the level could be chosen
 * (dialect.js) — except `free`, which starts at `off`: a model that costs
 * nothing is a free tier or a model on the server itself, both slow, and a
 * screen that waited minutes for its thinking was the complaint (decided with
 * the user). It is only a STARTING value: an administrator's choice, `auto`
 * included, is stored and kept like any other — which is also why an instance
 * that already saved its free profile keeps the `auto` it saved.
 */
export const DEFAULT_REASONING = { generation: 'auto', inspiration: 'auto', free: 'off' }

/**
 * PATIENCE: how many times longer than usual Mocky waits for this profile's
 * model before it gives a stage up — Muse's dossier, the planner, the
 * storyboard, the photo judge, the decision calls, the vision probe. Every one
 * of those limits was set against a paid model writing hundreds of tokens a
 * second; a free one writes a few dozen, so the same dossier came back after
 * its deadline and the stage fell back to its pattern, every time.
 *
 * A closed list, so a typed value cannot turn a deadline into a day, and `free`
 * starts at ×3 for the reason DEFAULT_REASONING starts it at `off`. Like that
 * one, a STARTING value: a saved profile keeps what it saved. It scales the
 * deadlines Mocky sets, never the provider's own, nor the 300 s that Node's
 * fetch allows between two bytes of an answer.
 */
export const PATIENCE_FACTORS = [1, 2, 3, 5, 10]
export const DEFAULT_PATIENCE = { generation: 1, inspiration: 1, free: 3 }

/** A factor read strictly: one of PATIENCE_FACTORS, or `fallback`. */
export function readPatience(v, fallback = 1) {
  const n = Number(v)
  return PATIENCE_FACTORS.includes(n) ? n : fallback
}

function emptyProfile(name = 'generation') {
  // `reasoning` belongs to the PROFILE — the model it serves.
  // `label` and `note` are what an ACCOUNT reads of it (see MODEL_NOTE_MAX).
  const p = { provider: '', reasoning: DEFAULT_REASONING[name] || 'auto', patience: DEFAULT_PATIENCE[name] || 1, label: '', note: '' } // '' = not configured
  for (const def of TEXT_PROVIDERS) {
    p[def.id] = { baseUrl: def.baseUrl, apiKey: '', model: def.model }
  }
  return p
}

export function defaultTextConfig() {
  return { generation: emptyProfile('generation'), inspiration: emptyProfile('inspiration'), free: emptyProfile('free'), choices: [] }
}

/**
 * ── Models to CHOOSE from ───────────────────────────────────────────────────
 *
 * Up to eight more models an administrator puts on offer, each with who it is
 * offered to. An account picks one (`user.textModel`, see `textTargetFor` in
 * server/index.js) and that model writes its screens instead of the generation
 * profile's. Eight and not four since the plans became three: a cheap model, a
 * usual one and a strong one from two vendors is already six.
 *
 * Not more profiles. A profile is a JOB (write screens, read inspiration, serve
 * the free plan) and has one model; a choice is a model for the same job, and
 * whose it is. It is why the access scope is on each entry, and why it fails
 * CLOSED (`scopeAllows`): a model added and not yet opened to anybody is a model
 * nobody is billed for.
 *
 * WHO a choice is offered to is said twice, on purpose (2026-12-18, "que les
 * modèles puissent être choisis dispo ou non sur les types de compte
 * directement"): `plans` ticks whole account types — Free, Standard, Plus —
 * and `access` names accounts beside them. Either opens it, with one
 * exception that is F1's: the free plan is opened by its TICK and by nothing
 * else. A list of accounts written before plans could be ticked may hold a
 * free account, and `mode: 'all'` meant "everybody who pays"; neither was ever
 * a decision to bill the instance for the free plan, so neither becomes one.
 */
export const MAX_TEXT_CHOICES = 8
const CHOICE_ID_RE = /^[a-z0-9]{6,24}$/

/**
 * How long the short comment beside a model's name may be: "Basique", "Ultra",
 * "Rapide, pour les brouillons". It is read in a menu row and in a chip, so it
 * is a word or three — not the place for a description.
 */
export const MODEL_NOTE_MAX = 40
export const MODEL_LABEL_MAX = 40

/** A name or a comment as shown to accounts: one line, bounded. */
const shown = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')

/** The plans a choice is ticked for: known ones, once each, in the plans' own order. */
const readPlans = (v) => (Array.isArray(v) ? PLANS.filter((plan) => v.includes(plan)) : [])

/** One entry, from what is stored and what the panel sent. Null when it names no provider Mocky knows. */
function mergeChoice(prev, next) {
  const p = next && typeof next === 'object' ? next : {}
  const def = byId(p.provider)
  if (!def) return null
  const same = prev?.provider === def.id
  const scope = p.access && typeof p.access === 'object' ? p.access : prev?.access || {}
  return {
    id: prev?.id || (CHOICE_ID_RE.test(p.id) ? p.id : crypto.randomBytes(6).toString('hex')),
    label: shown(p.label, MODEL_LABEL_MAX),
    // The short comment an account reads beside the name ("Basique", "Ultra").
    note: shown(p.note ?? prev?.note, MODEL_NOTE_MAX),
    provider: def.id,
    baseUrl: str(p.baseUrl) || def.baseUrl,
    model: str(p.model) || def.model,
    // A key belongs to a provider: changing the provider never carries it over.
    apiKey: secret(p.apiKey, same ? prev.apiKey || '' : ''),
    reasoning: readReasoning(p.reasoning ?? prev?.reasoning),
    // The account types it is offered to. A patch without the field keeps
    // what was ticked: the panel sends it, an older client must not untick it.
    plans: readPlans(p.plans ?? prev?.plans),
    access: {
      mode: scope.mode === 'all' ? 'all' : 'allowlist',
      userIds: [...new Set((Array.isArray(scope.userIds) ? scope.userIds : []).map((v) => String(v || '').trim()).filter(Boolean))].slice(0, 1000),
    },
  }
}

/**
 * The list, REPLACED by a patch that carries one — the panel edits a list, and
 * a merge would make removing a model impossible — with each kept entry's key
 * found again by its id.
 */
function mergeChoices(current, patch) {
  const base = Array.isArray(current) ? current : []
  const list = Array.isArray(patch) ? patch : base
  const known = new Map(base.map((c) => [c?.id, c]))
  const seen = new Set()
  const out = []
  for (const raw of list) {
    const c = mergeChoice(known.get(raw?.id), raw)
    if (!c || seen.has(c.id)) continue
    seen.add(c.id)
    out.push(c)
    if (out.length >= MAX_TEXT_CHOICES) break
  }
  return out
}

const choicesOf = (cfg) => (Array.isArray(cfg?.choices) ? cfg.choices : [])

/**
 * The key a choice calls with: its own, or — for a second model of a provider
 * the generation profile already uses — that profile's, so it is not pasted
 * twice. Only at the SAME address: a key is never sent to a host it was not
 * typed for.
 */
function choiceKey(cfg, c) {
  if (c.apiKey) return c.apiKey
  const g = (liftLegacy(cfg) || cfg)?.generation?.[c.provider]
  return g?.apiKey && (g.baseUrl || byId(c.provider)?.baseUrl) === c.baseUrl ? g.apiKey : ''
}

/** A choice as a target, whoever asks — the administrator's own test. Null for an unknown id. */
export function resolveTextChoice(cfg, id) {
  const c = choicesOf(cfg).find((x) => x.id === id)
  const def = c && byId(c.provider)
  if (!def || !c.baseUrl || !c.model) return null
  return {
    id: def.id,
    kind: def.kind,
    auth: def.auth || 'bearer',
    baseUrl: c.baseUrl,
    apiKey: choiceKey(cfg, c),
    model: c.model,
    ...(c.reasoning !== 'auto' ? { reasoning: c.reasoning } : {}),
  }
}

/**
 * Whether a choice is offered to an account on `plan`: its plan is ticked, or
 * — on a PAID plan only — the account is on the list. See the note above the
 * list for why the free plan is opened by its tick alone.
 */
export function choiceOfferedTo(c, user, plan = planOf(user)) {
  if (readPlans(c?.plans).includes(plan)) return true
  return plan !== 'free' && scopeAllows(c?.access, user)
}

/** The models on offer to `user`: a name, a comment and a model, never an address or a key. */
export function textChoicesFor(cfg, user) {
  if (!user) return []
  const plan = planOf(user)
  return choicesOf(cfg)
    .filter((c) => choiceOfferedTo(c, user, plan) && resolveTextChoice(cfg, c.id))
    .map((c) => ({ id: c.id, label: c.label || c.model, model: c.model, provider: c.provider, ...(c.note ? { note: c.note } : {}) }))
}

/**
 * Older configs stored ONE profile at the root. Lift it into `generation` so an
 * existing instance keeps working untouched after the upgrade.
 */
function liftLegacy(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (raw.generation || raw.inspiration || raw.free) return raw // already the new shape
  if (typeof raw.provider !== 'string') return null
  return { generation: raw, inspiration: emptyProfile('inspiration'), free: emptyProfile('free') }
}

const str = (v, fallback = '') => (typeof v === 'string' ? v.trim() : fallback)

/** undefined/'' → keep; null → clear; string → set. */
const secret = (next, prev) => {
  if (next === null) return ''
  if (next === undefined) return prev
  const s = str(next)
  return s === '' ? prev : s
}

/** Merge one profile (the previous single-config logic). */
function mergeProfile(current, patch, name) {
  const base = { ...emptyProfile(name), ...(current || {}) }
  const p = patch && typeof patch === 'object' ? patch : {}
  const out = {
    provider: p.provider === '' || TEXT_PROVIDER_IDS.includes(p.provider) ? p.provider : base.provider,
    reasoning: p.reasoning !== undefined ? readReasoning(p.reasoning) : readReasoning(base.reasoning),
    patience: readPatience(p.patience, readPatience(base.patience, DEFAULT_PATIENCE[name] || 1)),
    // What an account reads of this model: a name of the administrator's and a
    // short comment. '' is a real value here — it clears the field.
    label: shown(p.label !== undefined ? p.label : base.label, MODEL_LABEL_MAX),
    note: shown(p.note !== undefined ? p.note : base.note, MODEL_NOTE_MAX),
  }
  for (const def of TEXT_PROVIDERS) {
    const cur = base[def.id] || {}
    const next = p[def.id] || {}
    out[def.id] = {
      baseUrl: str(next.baseUrl, cur.baseUrl ?? def.baseUrl),
      model: str(next.model, cur.model ?? def.model),
      apiKey: secret(next.apiKey, cur.apiKey || ''),
    }
  }
  return out
}

export function mergeTextConfig(current, patch) {
  const base = liftLegacy(current) || { ...defaultTextConfig(), ...(current || {}) }
  const p = liftLegacy(patch) || (patch && typeof patch === 'object' ? patch : {})
  return {
    generation: mergeProfile(base.generation, p.generation, 'generation'),
    inspiration: mergeProfile(base.inspiration, p.inspiration, 'inspiration'),
    free: mergeProfile(base.free, p.free, 'free'),
    choices: mergeChoices(base.choices, p.choices),
  }
}

function publicProfile(prof, name) {
  const c = { ...emptyProfile(name), ...(prof || {}) }
  const out = {
    provider: c.provider || '',
    reasoning: readReasoning(c.reasoning),
    patience: readPatience(c.patience, DEFAULT_PATIENCE[name] || 1),
    label: shown(c.label, MODEL_LABEL_MAX),
    note: shown(c.note, MODEL_NOTE_MAX),
  }
  for (const def of TEXT_PROVIDERS) {
    const v = c[def.id] || {}
    out[def.id] = { baseUrl: v.baseUrl || '', model: v.model || '', hasApiKey: Boolean(v.apiKey) }
  }
  return out
}

/** Browser-safe projection: secrets replaced by booleans. */
export function publicTextConfig(cfg) {
  const c = liftLegacy(cfg) || { ...defaultTextConfig(), ...(cfg || {}) }
  return {
    providers: TEXT_PROVIDERS.map((p) => ({ id: p.id, label: p.label, group: p.group })),
    profiles: TEXT_PROFILES,
    reasoningLevels: REASONING_LEVELS,
    patienceFactors: PATIENCE_FACTORS,
    generation: publicProfile(c.generation, 'generation'),
    inspiration: publicProfile(c.inspiration, 'inspiration'),
    free: publicProfile(c.free, 'free'),
    maxChoices: MAX_TEXT_CHOICES,
    plans: PLANS,
    noteMax: MODEL_NOTE_MAX,
    // `note` and `plans` are filled in for an entry stored before they existed.
    choices: choicesOf(c).map(({ apiKey, ...x }) => ({
      ...x,
      note: shown(x.note, MODEL_NOTE_MAX),
      plans: readPlans(x.plans),
      hasApiKey: Boolean(apiKey),
      borrowsKey: !apiKey && Boolean(choiceKey(c, { ...x, apiKey: '' })),
    })),
  }
}

function resolveProfile(prof, name = 'generation') {
  const c = { reasoning: DEFAULT_REASONING[name] || 'auto', patience: DEFAULT_PATIENCE[name] || 1, ...(prof || {}) }
  const def = byId(c.provider)
  if (!def) return null
  const v = c[def.id] || {}
  const baseUrl = str(v.baseUrl, def.baseUrl)
  const model = str(v.model, def.model)
  if (!baseUrl || !model) return null // incomplete → don't hijack the request
  const patience = readPatience(c.patience)
  return {
    id: def.id,
    kind: def.kind,
    auth: def.auth || 'bearer',
    baseUrl,
    apiKey: v.apiKey || '',
    model,
    ...(readReasoning(c.reasoning) !== 'auto' ? { reasoning: readReasoning(c.reasoning) } : {}),
    // Absent at ×1, so a target is what it always was (see PATIENCE_FACTORS).
    ...(patience > 1 ? { patience } : {}),
    // Absent when not set, for the same reason. Read by /api/config alone: a
    // name for people, never sent to a provider.
    ...(shown(c.label, MODEL_LABEL_MAX) ? { label: shown(c.label, MODEL_LABEL_MAX) } : {}),
    ...(shown(c.note, MODEL_NOTE_MAX) ? { note: shown(c.note, MODEL_NOTE_MAX) } : {}),
  }
}

/**
 * Resolve the configured target for a profile, or null when the admin hasn't set
 * one (the caller then falls back to the credentials the browser sent).
 *
 * 'inspiration' falls back to 'generation' when left unconfigured, so a single
 * model keeps working exactly as before — the second profile is opt-in.
 *
 * 'free' falls back to NOTHING. Borrowing 'generation' the way 'inspiration'
 * does would send every account on the free plan to the paid model the moment
 * the free one was left empty — the one outcome the free plan exists to rule
 * out (server/plan.js).
 *
 * @returns {{kind:string, baseUrl:string, apiKey:string, model:string}|null}
 */
export function resolveTextTarget(cfg, profile = 'generation') {
  const c = liftLegacy(cfg) || cfg || {}
  if (profile === 'free') return resolveProfile(c.free, 'free')
  if (profile === 'inspiration') {
    return resolveProfile(c.inspiration) || resolveProfile(c.generation)
  }
  return resolveProfile(c.generation)
}

/**
 * Every provider an administrator gave settings for, in any profile, with the
 * model each profile names — what the spending panel's price import asks
 * (server/admin/prices.js). A key typed for a provider stays in its profile's
 * record after the profile moved to another provider, so it is still found.
 * @returns {{credentials: Map<string,{baseUrl:string, apiKey:string}>, models: Array<{provider:string, model:string}>}}
 */
export function configuredProviders(cfg) {
  const c = liftLegacy(cfg) || cfg || {}
  const credentials = new Map()
  const models = []
  for (const profile of TEXT_PROFILES) {
    const prof = c[profile] || {}
    for (const def of TEXT_PROVIDERS) {
      const v = prof[def.id]
      if (!v || typeof v !== 'object') continue
      const apiKey = typeof v.apiKey === 'string' ? v.apiKey : ''
      if (!credentials.has(def.id) || (!credentials.get(def.id).apiKey && apiKey)) {
        credentials.set(def.id, { baseUrl: str(v.baseUrl, def.baseUrl) || def.baseUrl, apiKey })
      }
    }
    const active = resolveProfile(prof, profile)
    if (active) models.push({ provider: active.id, model: active.model })
  }
  for (const ch of choicesOf(c)) {
    const active = resolveTextChoice(c, ch.id)
    if (!active) continue
    if (!credentials.get(active.id)?.apiKey) credentials.set(active.id, { baseUrl: active.baseUrl, apiKey: active.apiKey })
    if (!models.some((m) => m.provider === active.id && m.model === active.model)) models.push({ provider: active.id, model: active.model })
  }
  return { credentials, models }
}

export class TextConfigStore {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'text-config.json')
    this.config = this._load()
  }

  _load() {
    try {
      return mergeTextConfig(defaultTextConfig(), JSON.parse(fs.readFileSync(this.file, 'utf8')))
    } catch {
      return defaultTextConfig()
    }
  }

  /** Re-read from disk — the Vite dev proxy shares the file with the backend. */
  reload() {
    this.config = this._load()
    return this.config
  }

  get() {
    return this.config
  }

  publicView() {
    return publicTextConfig(this.config)
  }

  /** The active target for a profile, or null to fall back to the browser's own credentials. */
  target(profile = 'generation') {
    return resolveTextTarget(this.config, profile)
  }

  /** The models this account may pick between. */
  choicesFor(user) {
    return textChoicesFor(this.config, user)
  }

  /** The choice `id` as a target, or null when `user` may not use it — or no longer may. */
  choiceFor(user, id) {
    return id && this.choicesFor(user).some((c) => c.id === id) ? resolveTextChoice(this.config, id) : null
  }

  /** The choice `id` as a target, for the administrator's test. */
  choice(id) {
    return resolveTextChoice(this.config, id)
  }

  /** Whether the inspiration profile has a model of its own, rather than borrowing generation's. */
  hasOwnInspiration() {
    return Boolean(resolveProfile(this.config?.inspiration, 'inspiration'))
  }

  update(patch) {
    this.config = mergeTextConfig(this.config, patch)
    this.lastPersistError = null
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true })
      const tmp = `${this.file}.${crypto.randomBytes(6).toString('hex')}.tmp`
      // 0600: this file holds provider API keys in clear text. The default 0644
      // left the host's billable credentials readable by every other account on
      // the machine — the same reasoning already applied to users.json.
      fs.writeFileSync(tmp, JSON.stringify(this.config, null, 2), { mode: 0o600 })
      fs.renameSync(tmp, this.file)
    } catch (err) {
      // Still applied in memory — never throw. But say so: silently swallowing
      // this meant an admin pasted a key, saw it confirmed, generated happily,
      // and found it gone after a restart with not one line of log.
      this.lastPersistError = err.message
      console.error(`mocky: could not save text-provider config to ${this.file} — ${err.message}`)
    }
    return this.config
  }
}
