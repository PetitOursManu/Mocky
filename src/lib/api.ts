import { MaintenanceError, noteMaintenance, type MaintenanceState } from './maintenance'
import type { Announcement, AuditEntry, Overview, SessionRow } from './dashboard'
import { getLang, translate } from '../i18n'

/**
 * Who pays for an account's generations (server/plan.js). `free` reaches only
 * the administrator's free model and the free picture libraries; `standard`
 * and `plus` are the two paid plans, told apart by the models each is offered
 * and by what each may spend.
 */
export type Plan = 'free' | 'standard' | 'plus'

/** In the order an administrator reads them, cheapest first. Mirrors PLANS in server/plan.js. */
export const PLANS: readonly Plan[] = ['free', 'standard', 'plus']

/**
 * The plan an account says it is on, read like the server reads it: anything
 * that is not `free` or `standard` — a field absent from an older server
 * included — is Plus, the plan every account had before there were plans.
 */
export function planOfAccount(user: { plan?: string } | null | undefined): Plan {
  return user?.plan === 'free' ? 'free' : user?.plan === 'standard' ? 'standard' : 'plus'
}

/** The three windows a spending limit is counted over (server/plan.js). */
export type SpendPeriod = 'day' | 'week' | 'month'
export const SPEND_PERIODS: readonly SpendPeriod[] = ['day', 'week', 'month']
/** Dollars — the spending ledger's unit — per window; 0 is no limit. */
export type SpendLimits = Record<SpendPeriod, number>

export interface AuthUser {
  /** The account's id — what marks this browser's copy as its own (lib/localOwner.ts). */
  id: string
  username: string
  role: 'admin' | 'user'
  /** Absent from a server older than the free plan: read it as Plus (`planOfAccount`). */
  plan?: Plan
  /** A free account that has not read the free plan's welcome yet (`api.freeNoticeSeen`). */
  freeNotice?: boolean
  /**
   * An admin created (or reset) this account and asked for a new password at
   * the first sign-in. The server only raises the flag — refusing to serve the
   * app until it is cleared is the client's job.
   */
  mustChangePassword?: boolean
  /** This account has a picture. */
  avatar?: boolean
  /** When it last changed — used as a cache-buster in the avatar URL. */
  avatarAt?: number
  /** Linked to a Kosmy Board account (signs in with "Se connecter avec Kosmy Board"). */
  kosmyBoard?: boolean
  /** Has a password of its own. Unlinking Kosmy Board asks for it. */
  hasPassword?: boolean
  /**
   * On the administrator's Libre list (server/libre.js, ADR 002). Absent from an
   * older server, and absent means no: Libre is never offered by default.
   */
  libre?: boolean
}

/** Admin → Users → Kosmy Board. The secret is write-only: only `hasSecret` comes back. */
/** Admin → Text models → Decision model (server/decision/config.js). The key never comes back. */
export interface DecisionModelSettings {
  /** TypeSafe and the gateways that resell Jev, each with its default address and model. */
  providers: Array<{ id: string; label: string; baseUrl: string; model: string }>
  /** The chosen one, or '' (Muse's text model answers). */
  provider: string
  images: boolean
  configured: boolean
  persistError?: boolean
  /** Each provider's own record: switching does not lose a key. */
  [id: string]: unknown
}

/** One provider's record in `DecisionModelSettings`. */
export interface DecisionProviderRecord {
  baseUrl: string
  model: string
  hasApiKey: boolean
}

export interface KosmyBoardSettings {
  issuer: string
  clientId: string
  hasSecret: boolean
  autoCreate: boolean
  /** Issuer, client and secret are all set: the sign-in button shows. */
  enabled: boolean
  /** To copy into the Board (Kosmy convention). */
  redirectUri: string
  initiateLoginUri: string
  /** MOCKY_ORIGIN is set, so the two addresses above do not depend on how Admin was reached. */
  originSet: boolean
}

export interface AdminUser {
  id: string
  username: string
  role: 'admin' | 'user'
  plan?: Plan
  createdAt: number
  /** Still owes a password change (see AuthUser). */
  mustChangePassword?: boolean
  /** Signs in through Dashy and has no local password to reset. */
  sso?: boolean
  /** Linked to a Kosmy Board account. */
  kosmyBoard?: boolean
  hasPassword?: boolean
  /** Access withdrawn from Kosmy Board: signed out, and unable to sign in until the Board gives it back. */
  disabled?: boolean
  /** "API perso": the provider and model this account declared for its own key. Never the key. */
  ownText?: { provider: string; model: string | null } | null
  /** The account's own spending limits, for the windows where it overrides its plan's. */
  spendLimits?: Partial<SpendLimits> | null
}

/** Admin → Accounts: sign-ups, and the plan newcomers start on. */
export interface FreePlanSettings {
  newAccounts: Plan
  /** Generations a day for each free account; 0 is unlimited. */
  dailyLimit: number
  /** Whether Admin → Text model has a free model. Without one, free accounts use their own key. */
  modelConfigured: boolean
}
/** One folded line of the spending ledger (server/admin/spend.js), with names put back. */
export interface SpendEntry {
  day: string
  userId: string
  /** Null once the account was deleted. */
  username: string | null
  projectId: string | null
  /** The project's name now; null when it no longer exists (or never did). */
  project: string | null
  projectDeleted: boolean
  provider: string
  /** `browser`: the person's own key — counted by model and project only. */
  source: 'instance' | 'browser'
  model: string
  calls: number
  input: number
  output: number
  /** Dollars; null when nothing could price it, or on a person's own key. */
  cost: number | null
  /** Calls whose provider reported its own price. */
  reported: number
  /** Some tokens of this line have no price in the table. */
  unpriced: boolean
  /** Calls whose tokens were estimated from characters (no count reported). */
  estimated: number
}
/** Dollars per million tokens, keyed `provider::model`; `source` and `at` when fetched from a provider. */
export type SpendPrices = Record<string, { in: number; out: number; source?: string; at?: number }>
/** What one model's price import came to (server/admin/prices.js). */
export interface PriceImportLine {
  provider: string
  model: string
  status: 'imported' | 'kept-manual' | 'not-listed' | 'no-api' | 'no-key' | 'error'
}

/** A gallery Muse reads for inspiration (Admin → Inspiration sources). */
export interface MuseSource {
  id: string
  url: string
  tags: string[]
  enabled: boolean
}
/** Whether Mocky can read a site, tried just now (fetcher.js, `probe`). */
export interface MuseSourceCheck {
  url: string
  state: 'read' | 'seen' | 'failed'
  reason?: string
  chars: number
  screenshot: boolean
  via: 'browser' | 'mcp' | null
  ms: number
}
/** The list as the panel shows it: the administrator's own, or the shipped one. */
export interface MuseSourcesView {
  sources: MuseSource[]
  /** False while the instance uses the shipped list — "Reset" goes back to it. */
  custom: boolean
  /** The tags a request can produce, so the only ones worth giving a source. */
  tags: string[]
}

export interface AdminConfig {
  allowRegistration: boolean
  freePlan: FreePlanSettings
  /** What each plan may spend a day, a week and a month. Absent from an older server. */
  spendLimits?: Record<Plan, SpendLimits>
  /** The plan the reading administrator's OWN account behaves as — their test switch. */
  testPlan: Plan
  /** Whether an account may use its own provider and key over the instance's model. */
  ownKeys: boolean
  /** Who has Libre mode. Read closed: anything but `all` means the list decides. */
  libre?: { access: VideoAccessScope }
  /** The room each account's projects may take on the server (server/account-storage.js). 0 = no limit. */
  storage?: { perAccountMb: number }
}

/** What an account may spend and has spent, for the windows an administrator limited — and only those. */
export type AccountSpend = Partial<Record<SpendPeriod, { limit: number; spent: number }>>

/**
 * GET /api/account/plan. A paid account gets its plan and its spending limits
 * (null when it has none); a free one, also its model and what is left of the
 * day.
 */
export type AccountPlan =
  | { plan: 'standard' | 'plus'; spend?: AccountSpend | null }
  | { plan: 'free'; spend?: AccountSpend | null; model: string | null; dailyLimit: number; used: number }

/** One row of the usage report — see server/usage.js for how it is computed. */
export interface UsageRow {
  id: string
  username: string
  role: 'admin' | 'user'
  createdAt: number | null
  projects: number
  screens: number
  /** Tombstones: deleted projects that still occupy the blob so the deletion can sync. */
  deletedProjects: number
  /** Empty projects still in the file: not shown to the account, not counted in `projects`. Absent from an older server. */
  emptyProjects?: number
  /**
   * False when the projects blob would not parse. The counts above are then 0
   * because they are unknown, not because they are zero — the UI must say so
   * rather than show a confident nought.
   */
  readable: boolean
  /** How many library items name this user as an owner. */
  media: number
  bytes: { data: number; avatar: number; media: number; total: number }
}

export interface UsageReport {
  users: UsageRow[]
  /**
   * Media whose owner is unknown: everything that existed before ownership was
   * recorded, plus anything belonging to a deleted account. Its own line rather
   * than a share of everyone's.
   */
  unattributed: { bytes: number; count: number }
  /** The instance-wide disk budget, or null when the report could not be built. */
  instance: { bytes: number; maxBytes: number; ratio: number | null } | null
  /** What each account's projects may take, in bytes; null = no limit. Absent from an older server. */
  allowance?: number | null
  /** Present only when the report failed; the rest of the Admin screen still works. */
  error?: string
}

async function req(path: string, options?: RequestInit): Promise<any> {
  const res = await fetch(path, {
    ...options,
    headers: { 'content-type': 'application/json', ...(options?.headers || {}) },
    credentials: 'same-origin',
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    // Every write refused for maintenance goes through here, so this is where
    // the tab learns of it — before the next poll of /api/config.
    if (res.status === 503 && data.code === 'maintenance') {
      noteMaintenance(typeof data.message === 'string' ? data.message : undefined)
      throw new MaintenanceError(translate(getLang(), 'migration.maintenance.refused'))
    }
    const err = new Error(data.error || `HTTP ${res.status}`) as Error & { code?: string; status?: number }
    // The migration panel keys its messages on the code, not on the sentence.
    if (typeof data.code === 'string') err.code = data.code
    // And a refusal with no code — the shared rate limiter's 429 — on its status.
    err.status = res.status
    // An account over its room says by how much (server/account-storage.js).
    if (typeof data.used === 'number') Object.assign(err, { used: data.used, limit: data.limit ?? null })
    throw err
  }
  return data
}

export interface ServerData {
  projects: string | null
  design: string | null
  /** The account the session answered for (lib/localOwner.ts). Absent from an older server. */
  account?: string
  /** The account's folders (lib/folderTree.ts). */
  folders?: string | null
  /**
   * When the server last accepted a write. The server has always stamped it
   * (PUT /api/data); the client simply never declared it, so every reconcile
   * had to guess which side was fresher — and guessed "server", which is how
   * local work got overwritten.
   */
  updatedAt?: number
  /** How full the account is (server/account-storage.js); limit null = no limit. */
  storage?: { used: number; limit: number | null }
}

/**
 * Three image profiles, because the jobs differ: 'content' makes the pictures
 * embedded in the screen (hero, produits — fast and cheap, several per screen),
 * 'inspiration' makes the single art-direction reference the model looks at
 * (must render a convincing layout — worth a stronger, slower model), and 'edit'
 * derives a new picture from an existing one.
 *
 * An empty 'inspiration' provider reuses 'content'. An empty 'edit' provider
 * does NOT: it means image-to-image is off on this instance. A text-to-image
 * model handed a source image cannot derive anything from it, so borrowing one
 * would produce a picture made from the prompt alone while claiming to be a
 * derivative of the user's own image.
 */
export type ImageProfile = 'content' | 'inspiration' | 'edit'

/** Admin view of one profile. Secrets are never sent back — only `has…`
 *  booleans, so the UI can show "key set" without exposing it. */
export interface ImagesProfileConfig {
  provider: string
  pollinations: { hasToken: boolean }
  fal: { model: string; hasApiKey: boolean; timeoutSec: number }
  openai: { baseUrl: string; model: string; hasApiKey: boolean }
  cloudflare: { accountId: string; model: string; hasApiToken: boolean }
  sdWebui: { baseUrl: string; steps: number }
}
/**
 * Scroll-sequence video. Its own shape rather than a third profile: one
 * provider instead of six, a timeout in minutes rather than seconds, and the
 * frame-cutting settings, which have no image equivalent.
 */
export interface ImagesVideoConfig {
  provider: string
  fal: { model: string; hasApiKey: boolean; timeoutSec: number }
  frames: { fps: number; width: number; max: number }
  /** Free stock-footage libraries. A stored key is what turns one on. */
  stock: { pexels: { hasApiKey: boolean }; pixabay: { hasApiKey: boolean } }
  /** Who may use generated clips, and who may use free ones. */
  accessModes: VideoAccessMode[]
  access: { generated: VideoAccessScope; stock: VideoAccessScope }
}

/** One scope: everyone, or the accounts a list names. */
export interface VideoAccessScope {
  mode: VideoAccessMode
  userIds: string[]
}

export interface ImagesConfig {
  providers: string[]
  profiles: ImageProfile[]
  content: ImagesProfileConfig
  inspiration: ImagesProfileConfig
  /** Shorter than `providers`: only those that can take an input image. */
  editProviders: string[]
  edit: ImagesProfileConfig
  /** The background remover (server/images/cutout.js). Absent from a server older than it. */
  cutoutProviders?: string[]
  cutout?: {
    provider: string
    fal: { model: string; hasApiKey: boolean; borrowsKey: boolean; timeoutSec: number }
    rembg: { baseUrl: string }
  }
  videoProviders: string[]
  video: ImagesVideoConfig
  /**
   * Free stock PHOTOS: who may use them. No keys of its own — the footage keys
   * under `video.stock` serve both. Absent from a server older than the feature.
   */
  stockImages?: { access: VideoAccessScope }
  /** Generated pictures: who may ask for one. Absent from a server older than the list. */
  generatedImages?: { access: VideoAccessScope }
}

/** Partial update. Omit (or send '') a secret to keep it; send null to clear. */
export interface ImagesProfilePatch {
  provider?: string
  pollinations?: { token?: string | null }
  fal?: { model?: string; apiKey?: string | null; timeoutSec?: number }
  openai?: { baseUrl?: string; model?: string; apiKey?: string | null }
  cloudflare?: { accountId?: string; model?: string; apiToken?: string | null }
  sdWebui?: { baseUrl?: string; steps?: number }
}
export interface ImagesVideoPatch {
  provider?: string
  fal?: { model?: string; apiKey?: string | null; timeoutSec?: number }
  frames?: { fps?: number; width?: number; max?: number }
  stock?: { pexels?: { apiKey?: string | null }; pixabay?: { apiKey?: string | null } }
  access?: { generated?: Partial<VideoAccessScope>; stock?: Partial<VideoAccessScope> }
}
export interface ImagesConfigPatch {
  content?: ImagesProfilePatch
  inspiration?: ImagesProfilePatch
  edit?: ImagesProfilePatch
  cutout?: { provider?: string; fal?: { model?: string; apiKey?: string | null }; rembg?: { baseUrl?: string } }
  video?: ImagesVideoPatch
  stockImages?: { access?: Partial<VideoAccessScope> }
  generatedImages?: { access?: Partial<VideoAccessScope> }
}

/** Admin view of the text (LLM) provider. Secrets are never sent back. */
export interface TextProviderEntry {
  baseUrl: string
  model: string
  hasApiKey: boolean
}
/**
 * Two independent profiles: 'generation' writes the screens, 'inspiration'
 * powers Muse (dossier + vision). Leaving 'inspiration' empty makes it reuse the
 * generation model — the previous single-model behaviour.
 */
export type TextProfile = 'generation' | 'inspiration' | 'free'
export interface TextProfileConfig {
  /** '' = not configured → each browser uses its own Settings. */
  provider: string
  /** The name accounts read for this model, and a short comment beside it ("Basique"). */
  label?: string
  note?: string
  [providerId: string]: unknown
}
/** A model on offer beside the instance's own (server/text/config.js, `choices`). The key never comes back. */
export interface TextChoice {
  id: string
  label: string
  /** A short comment shown beside the name: "Basique", "Ultra". */
  note: string
  /** The account types it is offered to, beside the accounts `access` names. */
  plans: Plan[]
  provider: string
  baseUrl: string
  model: string
  reasoning: string
  access: VideoAccessScope
  hasApiKey: boolean
  /** No key of its own, and the generation profile's is used: same provider, same address. */
  borrowsKey: boolean
}
export type TextChoicePatch = Omit<TextChoice, 'hasApiKey' | 'borrowsKey'> & { apiKey?: string | null }
export interface TextConfig {
  choices?: TextChoice[]
  maxChoices?: number
  /** How long a model's short comment may be. */
  noteMax?: number
  providers: { id: string; label: string; group?: string }[]
  profiles: TextProfile[]
  generation: TextProfileConfig
  inspiration: TextProfileConfig
  free: TextProfileConfig
}
export interface TextProfilePatch {
  provider?: string
  [providerId: string]: unknown
}
export interface TextConfigPatch {
  choices?: TextChoicePatch[]
  generation?: TextProfilePatch
  inspiration?: TextProfilePatch
  free?: TextProfilePatch
}
export interface TextTestResult {
  ok: boolean
  provider?: string
  profile?: TextProfile
  model?: string
  reply?: string
  error?: string
}

/** What `POST /api/admin/text/models` answers: the ids this key can reach. */
export interface TextModelsResult {
  ok: boolean
  provider?: string
  profile?: TextProfile
  models?: string[]
  error?: string
}

/** Neighbourhood plans (server/places/index.js): a switch and the two OpenStreetMap services the server asks. */
export interface PlacesConfig {
  enabled: boolean
  nominatim: string
  overpass: string
}

/** A neighbourhood read off the map: `hash` is what `<PlaceScene place>` names. */
export interface ResolvedPlace {
  hash: string
  name: string
  lat: number
  lon: number
  size: number
  counts: { buildings: number; guessedHeights: number; roads: number; trees: number; water: number; green: number }
  fromCache: boolean
}

export interface ImagesTestResult {
  ok: boolean
  provider: string
  bytes?: number
  skipped?: boolean
  error?: string
}

/** Who the video export is open to. Mirrors ACCESS_MODES in server/video/config.js. */
export type VideoAccessMode = 'all' | 'allowlist'

/** server/mcp/config.js — Mocky as an MCP server. */
export interface McpConfig {
  enabled: boolean
  access: { mode: 'all' | 'allowlist'; userIds: string[] }
  clients: 'known' | 'any'
  tokenTtl: { accessMin: number; refreshDays: number }
  concurrency: number
  dailyQuota: number | null
  /** Who may write a design's code: Mocky's model, the assistant's, or both (phase 4). */
  engines: McpEngines
  /** Whether accounts may create assistant keys (server/mcp/keys.js, X8). Off by default. */
  keys: boolean
}

export type McpEngine = 'mocky' | 'client'
export interface McpEngines {
  mocky: boolean
  client: boolean
}

/** server/mcp/https.js — what has to hold before the section unlocks. */
export interface McpReadiness {
  origin: string | null
  mcpUrl: string | null
  originHttps: boolean
  requestHttps: boolean
  hostMatches: boolean
  insecureLoopback: boolean
  reachableFromInternet: 'unknown'
  ok: boolean
}

/** One assistant one person let in. Never a token. */
export interface McpConnection {
  id: string
  userId: string
  clientId: string
  clientName: string
  createdAt: number
  lastUsedAt: number
  username?: string | null
}

/** What an assistant key reaches (server/mcp/levels.js, X9). */
export type McpKeyLevel = 'read' | 'write'

/**
 * One assistant key, as listed. Never the key, never its hash: the key exists
 * once, in the answer to `createKey`, and this page forgets it when the
 * dialog closes.
 */
export interface McpKey {
  id: string
  userId: string
  name: string
  level: McpKeyLevel
  createdAt: number
  lastUsedAt: number | null
  expiresAt: number | null
  expired: boolean
  username?: string | null
}

/** server/mcp/runner.js — whether this machine can generate headlessly. */
export interface RunnerStatus {
  available: boolean
  /** 'no-origin' | 'no-chromium' | 'no-build' */
  reason?: string
  running: number
  queued: number
  browser: boolean
}

export interface RunnerJobView {
  id: string
  status: 'queued' | 'running' | 'done' | 'failed'
  progress?: string
  lang?: 'fr' | 'en'
  createdAt: number
  startedAt?: number
  endedAt?: number
  error?: string
  result?: {
    projectId: string
    screenId: string
    w: number
    h: number
    notices: string[]
    warning?: string
    shot?: string
    shotHeight?: number
  }
}

export interface AdminMcpView {
  config: McpConfig
  readiness: McpReadiness
  active: boolean
  connections: McpConnection[]
  keys: McpKey[]
  users: AdminUser[]
  runner: RunnerStatus
}

export interface AccountMcpView {
  active: boolean
  allowed: boolean
  mcpUrl: string | null
  /** What the administrator allows, and this account's default within it. */
  engines?: McpEngines
  engine?: McpEngine
  connections: McpConnection[]
  /** Assistant keys: whether the administrator allows them, and this account's. */
  keysEnabled: boolean
  keys: McpKey[]
  keysMax: number
  keyLevels: McpKeyLevel[]
  keyExpiryDays: number[]
  keyNameMax: number
  keyNeedsPassword: boolean
}

export interface ConnectRequest {
  clientName: string
  redirectHost: string
  allowed: boolean
  username: string
}

/**
 * Admin view of the video-export settings.
 *
 * `hasLicenseKey` rather than the key: `publicVideoConfig()` is the only shape
 * the config is allowed to leave the server in, and it turns the Remotion
 * licence key into a boolean exactly like every provider secret above.
 */
export interface VideoExportConfig {
  accessModes: VideoAccessMode[]
  enabled: boolean
  hasLicenseKey: boolean
  access: VideoAccessMode
  allowedUserIds: string[]
  /**
   * Who, among the accounts above, may put a 3D block in a film.
   *
   * The same two modes and the same shape, deliberately — a second permission
   * with a vocabulary of its own is a second thing to learn. It NARROWS the pair
   * above and never widens it: `videoThreeDEnabledFor` asks `videoEnabledFor`
   * first, so an account absent from `allowedUserIds` is refused whatever this
   * list says. That is also why its default is 'all' where Motion's is
   * 'allowlist' — the closed door is the one above.
   *
   * Admin-only, like everything else in this projection: an ordinary account
   * reads a single boolean off `GET /api/video/status`.
   */
  threeDAccess: VideoAccessMode
  threeDAllowedUserIds: string[]
  /** Who may use Motion Ultra's ×3 series, and who its ×6 — independently. */
  ultraX3Access: VideoAccessMode
  ultraX3AllowedUserIds: string[]
  ultraX6Access: VideoAccessMode
  ultraX6AllowedUserIds: string[]
  workerUrl: string | null
  /** How much rendering this SERVER carries — see RENDER_TIERS in server/video/config.js. */
  renderTiers: VideoRenderTier[]
  renderTier: VideoRenderTier
  /** The last "Tester ce serveur" result, or null before the first. */
  benchmark: VideoBenchmark | null
}

export type VideoRenderTier = 'flat' | 'limited' | 'full'

/** One tier's line of a server test, as `benchmarkEstimates` computes it. */
export interface VideoBenchmarkTier {
  renderMs: number
  perSecond: number
  typicalMs: number
  filmsPerHour: number
  simultaneousUsers: number
}

/** What "Tester ce serveur" answers (server/video/benchmark.js). */
export interface VideoBenchmark {
  at: number
  filmMs: number
  typicalFilmMs: number
  tiers: Record<VideoRenderTier, VideoBenchmarkTier>
  recommended: VideoRenderTier
}

/**
 * Partial update. Same secret rule as the image keys — omit (or send '') the
 * licence key to keep the stored one, send null to clear it.
 *
 * `allowedUserIds` is the exception to "partial": the server REPLACES the list
 * rather than merging it, because sending the list without an account is the
 * only way to express a removal.
 */
export interface VideoExportConfigPatch {
  enabled?: boolean
  licenseKey?: string | null
  access?: VideoAccessMode
  allowedUserIds?: string[]
  /** Replaced rather than merged, exactly like `allowedUserIds` above. */
  threeDAccess?: VideoAccessMode
  threeDAllowedUserIds?: string[]
  ultraX3Access?: VideoAccessMode
  ultraX3AllowedUserIds?: string[]
  ultraX6Access?: VideoAccessMode
  ultraX6AllowedUserIds?: string[]
  workerUrl?: string | null
  renderTier?: VideoRenderTier
}

/** What the worker probe answers. Never an error: "I could not tell" is a state. */
export interface VideoWorkerHealth {
  available: boolean
  /** 'not-configured' | 'blocked-target' | 'unreachable' | 'http-error' */
  reason?: string
  detail?: string
  version?: string
}

export const api = {
  me: () => req('/api/me').then((d) => (d.user ? (d.user as AuthUser) : null)),
  /** The plan as the account sees it: its limits, and on the free plan its model and what is left of the day. */
  plan: () => req('/api/account/plan') as Promise<AccountPlan>,
  /** The free plan's welcome has been read: it is not shown to this account again. */
  freeNoticeSeen: () => req('/api/account/free-notice', { method: 'POST' }) as Promise<{ ok: boolean }>,
  /**
   * Use this account's own provider and key over the instance's model, or go
   * back. Only the provider's id and the model's name are sent — the key stays
   * in this browser's Settings.
   */
  setTextSource: (choice: { own: true; provider: string; model: string } | { own: false }) =>
    req('/api/account/text-source', { method: 'PUT', body: JSON.stringify(choice) }) as Promise<{ own: boolean }>,
  /** The model this account picks among those it is offered; null: the instance's own. */
  setTextModel: (id: string | null) =>
    req('/api/account/text-model', { method: 'PUT', body: JSON.stringify({ id }) }) as Promise<{ choice: string | null }>,
  register: (username: string, password: string) =>
    req('/api/register', { method: 'POST', body: JSON.stringify({ username, password }) }).then((d) => d.user as AuthUser),
  login: (username: string, password: string) =>
    req('/api/login', { method: 'POST', body: JSON.stringify({ username, password }) }).then((d) => d.user as AuthUser),
  logout: () => req('/api/logout', { method: 'POST' }),

  /**
   * Change your own password. The server signs every other device out and
   * re-issues this one's cookie, so the caller stays signed in.
   */
  changePassword: (current: string, next: string) =>
    req('/api/account/password', { method: 'POST', body: JSON.stringify({ current, next }) }).then(
      (d) => d.user as AuthUser,
    ),

  /** Kosmy Board: link this account (returns the Board's address to go to), or unlink it (password). */
  kosmyBoard: {
    link: () => req('/api/account/kosmy-board/link', { method: 'POST' }) as Promise<{ url: string }>,
    unlink: (password: string) =>
      req('/api/account/kosmy-board/unlink', { method: 'POST', body: JSON.stringify({ password }) }).then(
        (d) => d.user as AuthUser,
      ),
  },

  /**
   * Upload an account picture. The File is sent as the raw body, exactly like
   * the image library does — no multipart, no parser dependency, and the
   * browser already sets the right content type from the File itself.
   */
  setAvatar: async (file: File) => {
    const res = await fetch('/api/account/avatar', {
      method: 'POST',
      headers: { 'content-type': file.type },
      body: file,
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(body.error || 'Upload failed.')
    return body.user as AuthUser
  },

  removeAvatar: async () => {
    const res = await fetch('/api/account/avatar', { method: 'DELETE' })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(body.error || 'Could not remove the picture.')
    return body.user as AuthUser
  },

  /** Where a signed-in account's own picture lives. Versioned, so it refreshes. */
  avatarUrl: (u: AuthUser | null) => (u?.avatar ? `/api/account/avatar?v=${u.avatarAt || 0}` : null),

  getData: () => req('/api/data') as Promise<ServerData>,
  /**
   * `merged` is true when the server held something this copy did not — a
   * project another device or the MCP runner wrote — and kept it: the caller
   * reads the data back (sync.ts). `tab` keeps the write's own tab from being
   * told about it.
   */
  putData: (projects: string | null, design: string | null, tab?: string, folders?: string | null, account?: string | null) =>
    req('/api/data', {
      method: 'PUT',
      body: JSON.stringify({ projects, design, folders: folders ?? undefined }),
      // `x-mocky-account`: whose copy this is — the server refuses it on another
      // account's session (lib/localOwner.ts).
      headers: { ...(tab ? { 'x-mocky-tab': tab } : {}), ...(account ? { 'x-mocky-account': account } : {}) },
    }) as Promise<{ ok: boolean; merged?: boolean; storage?: { used: number; limit: number | null } }>,

  /** Public config for the sign-in screen. */
  config: () =>
    req('/api/config') as Promise<{
      allowRegistration: boolean
      setup: boolean
      sso: { enabled: boolean; dashyUrl: string | null }
      /** "Se connecter avec Kosmy Board" is configured. Absent from an older server. */
      kosmyBoard?: { enabled: boolean }
      maintenance?: MaintenanceState
      /** Admin → Dashboard → Announcement; null when none, or once it expired. */
      announcement?: Announcement | null
      textProvider?: {
        configured: boolean
        model: string | null
        provider: string | null
        /** Set only when Muse runs on a different model than generation. */
        inspirationModel?: string | null
        /** How many times longer the browser's stages wait for that model (lib/patience.ts). */
        patience?: number
        /** The plan of the account asking: on `free`, the model above is the free one. */
        plan?: Plan
        /** This account answers with its own key, over the instance's model. */
        own?: boolean
        /** Whether the administrator allows that. */
        ownAllowed?: boolean
        /** What the instance would answer this account with — the way back from `own`. */
        instance?: { model: string; provider: string; label?: string; note?: string } | null
        /** The models an administrator offers this account, and the one it picked. */
        choices?: { id: string; label: string; model: string; provider: string; note?: string }[]
        choice?: string | null
      }
    }>,

  /** The consent page of an assistant asking to connect (server/mcp/provider.js). */
  connect: {
    get: (id: string) => req(`/api/connect/${encodeURIComponent(id)}`) as Promise<ConnectRequest>,
    decide: (id: string, approve: boolean) =>
      req(`/api/connect/${encodeURIComponent(id)}`, { method: 'POST', body: JSON.stringify({ approve }) }) as Promise<{
        redirect: string
        notAllowed?: boolean
      }>,
  },

  /** The assistants this account let in. */
  mcpConnections: {
    list: () => req('/api/account/mcp-connections') as Promise<AccountMcpView>,
    revoke: (id: string) => req(`/api/account/mcp-connections/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    setEngine: (engine: McpEngine) =>
      req('/api/account/mcp-prefs', { method: 'PUT', body: JSON.stringify({ engine }) }) as Promise<{ engine: McpEngine }>,
    /** The one answer that carries a key. Keep it in memory, show it, forget it. */
    createKey: (body: { name: string; level: McpKeyLevel; expiresInDays: number | null; password?: string }) =>
      req('/api/account/mcp-keys', { method: 'POST', body: JSON.stringify(body) }) as Promise<{ key: McpKey; token: string }>,
    revokeKey: (id: string) => req(`/api/account/mcp-keys/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },

  /** Neighbourhood scenes: whether this instance draws them, and the scene of an address. */
  places: {
    status: () => req('/api/places/status') as Promise<{ enabled: boolean }>,
    resolve: (body: { query?: string; lat?: number; lon?: number; size?: number }, signal?: AbortSignal) =>
      req('/api/places/resolve', { method: 'POST', body: JSON.stringify(body), signal }) as Promise<ResolvedPlace>,
    /** The scene itself, for an export that has to carry it. */
    scene: (hash: string) => req(`/api/places/${hash}`) as Promise<Record<string, unknown>>,
  },

  admin: {
    mcp: {
      get: () => req('/api/admin/mcp') as Promise<AdminMcpView>,
      setConfig: (patch: Partial<McpConfig>) =>
        req('/api/admin/mcp/config', { method: 'PUT', body: JSON.stringify(patch) }) as Promise<{
          config: McpConfig
          active: boolean
          revoked: number
          keysRevoked?: number
        }>,
      revoke: (id: string) => req(`/api/admin/mcp/connections/${encodeURIComponent(id)}`, { method: 'DELETE' }),
      revokeKey: (id: string) => req(`/api/admin/mcp/keys/${encodeURIComponent(id)}`, { method: 'DELETE' }),
      runnerCheck: () => req('/api/admin/mcp/runner/check', { method: 'POST' }) as Promise<{ ok: boolean; image?: string; error?: string }>,
      runnerTry: (brief: string, device: 'desktop' | 'mobile' | 'tablet' = 'desktop') =>
        req('/api/admin/mcp/runner/try', { method: 'POST', body: JSON.stringify({ brief, device }) }) as Promise<{
          job: RunnerJobView
          existing: boolean
        }>,
      runnerJob: (id: string) =>
        req(`/api/admin/mcp/runner/jobs/${encodeURIComponent(id)}`) as Promise<{ job: RunnerJobView; link: string | null }>,
      shotUrl: (hash: string) => `/api/admin/mcp/runner/shots/${encodeURIComponent(hash)}`,
    },
    getConfig: () => req('/api/admin/config') as Promise<AdminConfig>,
    decision: {
      get: () => req('/api/admin/decision/config') as Promise<DecisionModelSettings>,
      /** Per provider: an empty `apiKey` keeps the stored one; null clears it. */
      set: (patch: { provider?: string; images?: boolean } & Record<string, unknown>) =>
        req('/api/admin/decision/config', { method: 'PUT', body: JSON.stringify(patch) }) as Promise<DecisionModelSettings>,
      test: () =>
        req('/api/admin/decision/test', { method: 'POST' }) as Promise<{ ok: boolean; model?: string; ms?: number; code?: string; error?: string }>,
    },
    kosmyBoard: {
      get: () => req('/api/admin/kosmy-board') as Promise<KosmyBoardSettings>,
      /** An empty `clientSecret` keeps the stored one. */
      set: (patch: { issuer?: string; clientId?: string; clientSecret?: string; autoCreate?: boolean }) =>
        req('/api/admin/kosmy-board', { method: 'PUT', body: JSON.stringify(patch) }) as Promise<KosmyBoardSettings>,
      remove: () => req('/api/admin/kosmy-board', { method: 'DELETE' }) as Promise<KosmyBoardSettings>,
    },
    setAllowRegistration: (allowRegistration: boolean) =>
      req('/api/admin/config', { method: 'PUT', body: JSON.stringify({ allowRegistration }) }) as Promise<AdminConfig>,
    setOwnKeys: (ownKeys: boolean) =>
      req('/api/admin/config', { method: 'PUT', body: JSON.stringify({ ownKeys }) }) as Promise<AdminConfig>,
    setAccountStorage: (perAccountMb: number) =>
      req('/api/admin/config', { method: 'PUT', body: JSON.stringify({ storage: { perAccountMb } }) }) as Promise<AdminConfig>,
    setLibreAccess: (access: VideoAccessScope) =>
      req('/api/admin/config', { method: 'PUT', body: JSON.stringify({ libre: { access } }) }) as Promise<AdminConfig>,
    setFreePlan: (patch: Partial<Pick<FreePlanSettings, 'newAccounts' | 'dailyLimit'>>) =>
      req('/api/admin/config', { method: 'PUT', body: JSON.stringify({ freePlan: patch }) }) as Promise<AdminConfig>,
    /** What each plan may spend: only the figures named change. */
    setSpendLimits: (patch: Partial<Record<Plan, Partial<SpendLimits>>>) =>
      req('/api/admin/config', { method: 'PUT', body: JSON.stringify({ spendLimits: patch }) }) as Promise<AdminConfig>,
    /** One account's own limits over its plan's: a number sets a window, null hands it back to the plan. */
    setUserSpendLimits: (id: string, limits: Partial<Record<SpendPeriod, number | null>>) =>
      req(`/api/admin/users/${id}/spend-limits`, { method: 'PUT', body: JSON.stringify({ limits }) }) as Promise<{
        user: { id: string; username: string; spendLimits: Partial<SpendLimits> | null }
      }>,
    /** Make the administrator's own account behave as `plan` — to try a plan as it serves. */
    setTestPlan: (plan: Plan) =>
      req('/api/admin/test-plan', { method: 'PUT', body: JSON.stringify({ plan }) }) as Promise<{ user: AuthUser }>,
    setUserPlan: (id: string, plan: Plan) =>
      req(`/api/admin/users/${id}/plan`, { method: 'PUT', body: JSON.stringify({ plan }) }) as Promise<{
        user: { id: string; username: string; plan: Plan }
      }>,
    listUsers: () => req('/api/admin/users').then((d) => d.users as AdminUser[]),
    usage: () => req('/api/admin/usage') as Promise<UsageReport>,
    addUser: (
      username: string,
      password: string,
      role: 'admin' | 'user',
      mustChangePassword = false,
      plan?: Plan,
    ) =>
      req('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ username, password, role, mustChangePassword, plan }),
      }),
    /**
     * Reset someone's password. No admin re-authentication — an admin can
     * already delete the account outright. Signs the target out everywhere.
     */
    setUserPassword: (id: string, password: string, mustChange: boolean) =>
      req(`/api/admin/users/${id}/password`, {
        method: 'PUT',
        body: JSON.stringify({ password, mustChange }),
      }),
    deleteUser: (id: string) => req(`/api/admin/users/${id}`, { method: 'DELETE' }),

    /** What the models cost, over the last `days` (0 = everything). */
    spend: (days: number) =>
      req(`/api/admin/spend?days=${encodeURIComponent(days)}`) as Promise<{ since: string; entries: SpendEntry[]; prices: SpendPrices }>,
    setPrices: (prices: SpendPrices) =>
      req('/api/admin/spend/prices', { method: 'PUT', body: JSON.stringify({ prices }) }) as Promise<{ prices: SpendPrices }>,
    /** Fill the table from the providers that publish their prices. */
    importPrices: () =>
      req('/api/admin/spend/prices/import', { method: 'POST' }) as Promise<{ prices: SpendPrices; report: PriceImportLine[] }>,

    /** The galleries Muse reads for inspiration. */
    museSources: () => req('/api/admin/muse/sources') as Promise<MuseSourcesView>,
    saveMuseSources: (sources: Array<Pick<MuseSource, 'url' | 'tags' | 'enabled'>>) =>
      req('/api/admin/muse/sources', { method: 'PUT', body: JSON.stringify({ sources }) }) as Promise<MuseSourcesView>,
    /** Visit one address and say whether Mocky can read it. */
    checkMuseSource: (url: string) => req('/api/admin/muse/sources/check', { method: 'POST', body: JSON.stringify({ url }) }) as Promise<MuseSourceCheck>,
    resetMuseSources: () => req('/api/admin/muse/sources', { method: 'DELETE' }) as Promise<MuseSourcesView>,

    /** Neighbourhood plans read off OpenStreetMap (server/places/index.js): nothing in it is a secret. */
    getPlacesConfig: () => req('/api/admin/places/config') as Promise<PlacesConfig>,
    setPlacesConfig: (patch: Partial<PlacesConfig>) =>
      req('/api/admin/places/config', { method: 'PUT', body: JSON.stringify(patch) }) as Promise<PlacesConfig>,

    /** Image-generation provider (Muse). */
    getImagesConfig: () => req('/api/admin/images/config') as Promise<ImagesConfig>,
    setImagesConfig: (patch: ImagesConfigPatch) =>
      req('/api/admin/images/config', { method: 'PUT', body: JSON.stringify(patch) }) as Promise<ImagesConfig>,
    testImagesProvider: (provider?: string, profile: ImageProfile = 'content') =>
      req('/api/admin/images/test', {
        method: 'POST',
        body: JSON.stringify({ provider, profile }),
      }) as Promise<ImagesTestResult>,

    testCutout: () => req('/api/admin/images/cutout-test', { method: 'POST' }) as Promise<{ ok: boolean; bytes?: number; error?: string }>,

    /** Text (LLM) provider. */
    getTextConfig: () => req('/api/admin/text/config') as Promise<TextConfig>,
    setTextConfig: (patch: TextConfigPatch) =>
      req('/api/admin/text/config', { method: 'PUT', body: JSON.stringify(patch) }) as Promise<TextConfig>,
    testTextProvider: (profile: TextProfile = 'generation') =>
      req('/api/admin/text/test', { method: 'POST', body: JSON.stringify({ profile }) }) as Promise<TextTestResult>,
    testTextChoice: (id: string) =>
      req('/api/admin/text/test', { method: 'POST', body: JSON.stringify({ choice: id }) }) as Promise<TextTestResult>,
    listTextModels: (profile: TextProfile = 'generation') =>
      req('/api/admin/text/models', { method: 'POST', body: JSON.stringify({ profile }) }) as Promise<TextModelsResult>,

    /** Video export (the Remotion worker). Off by default on every instance. */
    getVideoConfig: () => req('/api/admin/video/config') as Promise<VideoExportConfig>,
    setVideoConfig: (patch: VideoExportConfigPatch) =>
      req('/api/admin/video/config', { method: 'PUT', body: JSON.stringify(patch) }) as Promise<VideoExportConfig>,
    /**
     * Probe the worker as an administrator.
     *
     * Not `GET /api/video/status`: that route reports the worker only to an
     * account the feature is enabled FOR, and `videoEnabledFor()` deliberately
     * grants an admin no implicit access. An admin who has not put themselves on
     * the allowlist would have read "no-access" and concluded the worker was
     * down — while looking at the very panel where its URL is typed.
     */
    videoWorkerHealth: () => req('/api/admin/video/health') as Promise<VideoWorkerHealth>,
    /** Render the three reference films and measure them. About a minute; 409 while a render runs. */
    runVideoBenchmark: () => req('/api/admin/video/benchmark', { method: 'POST' }) as Promise<VideoBenchmark>,

    /** Maintenance mode: read-only for everyone but admins. */
    getMaintenance: () => req('/api/admin/maintenance') as Promise<MaintenanceState>,
    setMaintenance: (on: boolean, message: string) =>
      req('/api/admin/maintenance', { method: 'PUT', body: JSON.stringify({ on, message }) }) as Promise<MaintenanceState>,

    /** Migration, old-server side: the pairing code. */
    migrationSource: () => req('/api/admin/migration/source') as Promise<MigrationSourceStatus>,
    createMigrationCode: (password: string) =>
      req('/api/admin/migration/source', { method: 'POST', body: JSON.stringify({ password }) }) as Promise<
        MigrationSourceStatus & { code: string }
      >,
    revokeMigrationCode: () =>
      req('/api/admin/migration/source', { method: 'DELETE' }) as Promise<MigrationSourceStatus>,

    /** Migration, new-server side: pull, check, swap. */
    migrationImport: () => req('/api/admin/migration/import') as Promise<MigrationImportStatus>,
    connectMigration: (url: string, code: string) =>
      req('/api/admin/migration/import/connect', { method: 'POST', body: JSON.stringify({ url, code }) }) as Promise<
        MigrationImportStatus
      >,
    startMigrationPass: () =>
      req('/api/admin/migration/import/pass', { method: 'POST' }) as Promise<MigrationImportStatus>,
    cancelMigrationPass: () =>
      req('/api/admin/migration/import/cancel', { method: 'POST' }) as Promise<MigrationImportStatus>,
    disconnectMigration: () =>
      req('/api/admin/migration/import/disconnect', { method: 'POST' }) as Promise<MigrationImportStatus>,
    finalizeMigration: (password: string) =>
      req('/api/admin/migration/import/finalize', { method: 'POST', body: JSON.stringify({ password }) }) as Promise<{
        ok: boolean
        restarting: boolean
      }>,
    verifyMigration: () =>
      req('/api/admin/migration/import/verify', { method: 'POST' }) as Promise<MigrationVerifyResult>,

    /** Admin → Dashboard. The live half is an EventSource on `dashboardLiveUrl`. */
    dashboard: {
      overview: () => req('/api/admin/dashboard/overview') as Promise<Overview>,
      sessions: () => req('/api/admin/dashboard/sessions').then((d) => d.sessions as SessionRow[]),
      revokeSession: (id: string) =>
        req(`/api/admin/dashboard/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
      signOutEverywhere: (userId: string) =>
        req(`/api/admin/dashboard/users/${encodeURIComponent(userId)}/signout`, { method: 'POST' }) as Promise<{
          ok: boolean
          revoked: number
        }>,
      audit: (opts: { group?: string | null; before?: string | null; limit?: number } = {}) => {
        const q = new URLSearchParams()
        if (opts.group) q.set('group', opts.group)
        if (opts.before) q.set('before', opts.before)
        if (opts.limit) q.set('limit', String(opts.limit))
        const qs = q.toString()
        return req(`/api/admin/dashboard/audit${qs ? `?${qs}` : ''}`).then((d) => d.entries as AuditEntry[])
      },
      /** `startsAt` is an ISO instant, or null to start now; the duration runs from it. */
      setAnnouncement: (message: string, tone: 'info' | 'warn', expiresInHours: number | null, startsAt: string | null) =>
        req('/api/admin/dashboard/announcement', {
          method: 'PUT',
          body: JSON.stringify({ message, tone, expiresInHours, startsAt }),
        }).then((d) => d.announcement as Announcement | null),
      clearAnnouncement: () => req('/api/admin/dashboard/announcement', { method: 'DELETE' }),
    },
  },
}

/** Where the dashboard's event stream lives; `since` resumes the activity feed. */
export const dashboardLiveUrl = (since: number) => `/api/admin/dashboard/live?since=${Math.max(0, since | 0)}`

export interface MigrationSourceStatus {
  active: boolean
  createdAt?: number
  expiresAt?: number
  lastSeen?: number | null
  lastIp?: string | null
  requests?: number
  bytes?: number
}

/** What the instance holds — see `summarize` in server/migration/manifest.js. */
export interface MigrationSummary {
  users: number
  projectFiles: number
  images: number
  clips: number
  films: number
  avatars: number
  files: number
  bytes: number
}

export interface MigrationCheck {
  id: string
  status: 'ok' | 'warn' | 'fail'
  params?: Record<string, string | number>
}

export interface MigrationImportStatus {
  connected: boolean
  source: string | null
  summary: MigrationSummary | null
  preflight: { checks: MigrationCheck[]; blocking: boolean } | null
  pass: {
    running: boolean
    startedAt: number
    finishedAt: number | null
    filesTotal: number
    filesDone: number
    bytesTotal: number
    bytesDone: number
    current: string | null
    failed: { path: string; code: string }[]
    failedCount: number
    /** Ran against a source in maintenance with no render in flight. */
    final: boolean
    error: string | null
  } | null
  staged: number
  ready: boolean
  report: { finishedAt: number; source: string; summary: MigrationSummary; files: number } | null
}

export interface MigrationVerifyResult {
  total: number
  same: number
  changed: string[]
  missing: string[]
  changedCount: number
  missingCount: number
}
