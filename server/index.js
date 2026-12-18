// Minimal self-hosted backend for Mocky: simple accounts + per-user data sync,
// a model-provider proxy (so production works without Vite), and static serving.
// Storage is plain JSON files under server/data — no database, no native deps.
import express from 'express'
import cookieParser from 'cookie-parser'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleProviderProxy, profileFromRequest, assertSafeTargetResolved, readRawBody } from './provider-proxy.js'
import { createMuse } from './muse/index.js'
import { createMuseRouter } from './muse/routes.js'
import { createSiteReader } from './muse/fetch/site-reader.js'
import { BROWSER_USER_AGENT } from './muse/fetch/fetcher.js'
import { createImages } from './images/index.js'
import { createPlaces } from './places/index.js'
import { createPlacesRouter, placeScript, PUBLIC_PLACE_PATH } from './places/routes.js'
import { sampleSourceImage } from './images/providers/init.js'
import { createVideos } from './videos/index.js'
import { PUBLIC_VIDEO_PATH } from './videos/routes.js'
import { VideoConfigStore, ultraSeriesRefusal } from './video/config.js'
import { VideoQueue } from './video/queue.js'
import { createVideoWorker, collectImages, collectImageIds } from './video/worker.js'
import { sceneForWorker } from './video/free.js'
import { VideoExportStore } from './video/store.js'
import { totalDurationMs } from './video/timeline.js'
import { createVideoRouter, createVideoAdminRouter } from './video/routes.js'
import { TextConfigStore, TEXT_PROFILES, looksLikeImageModel, configuredProviders } from './text/config.js'
import { DecisionConfigStore } from './decision/config.js'
import { askSystemOne } from './decision/jev.js'
import { createDecisionRouter } from './decision/routes.js'
import { diagramInputFrom, rankDiagrams } from './decision/diagrams.js'
import { makeDecider } from './decision/decide.js'
import { makeLlm } from './muse/llm.js'
import { runProjectAudit } from './decision/audit.js'
import {
  PLANS,
  TEST_PLANS,
  SPEND_PERIODS,
  planOf,
  setPlanOn,
  freePlanSettings,
  mergeFreePlanSettings,
  spendLimitSettings,
  mergeSpendLimits,
  cleanUserSpendLimits,
  spendLimitsFor,
  spendVerdict,
  spendRefusal,
  FreeQuota,
  COUNTED_PURPOSES,
  quotaRefusal,
  paidRefusal,
  ultraFilmRefusal,
} from './plan.js'
import { cleanOwnText, ownKeysAllowed, ownTextView, usesOwnText } from './own-text.js'
import { cleanLibreAccess, libreAccess, libreAllowed } from './libre.js'
import { accountStorage, allowanceBytes, bodyLimitBytes, checkAccountWrite, cleanAccountStorage, fullMessage } from './account-storage.js'
import { CalendyStore, calendyRouter } from './calendy.js'
import { DestinationStore, destinationsRouter } from './destinations.js'
import { SprixyStore, sprixyRouter, createSprixyClient } from './sprixy.js'
import { cleanProjectId, costOf, createSpendLedger, dayOf, priceKey } from './admin/spend.js'
import { fetchPrices } from './admin/prices.js'
import { createLockout } from './auth-lockout.js'
import { createDiskBudget, quotaError } from './storage-quota.js'
import { collectUsage } from './usage.js'
import { createShareStore } from './share.js'
import { createVersionStore } from './versions.js'
import { createThumbStore } from './thumbs.js'
import { createCreationStore } from './creations.js'
import { createTemplateStore } from './templates.js'
import { createBlockStore } from './blocks.js'
import { createReviewStore, publicScreen } from './reviews.js'
import { mergeStoredFolders, mergeStoredProjects } from './merge.js'
import { createDataEvents } from './data-events.js'
import { createMcpServerRoutes } from './mcp/routes.js'
import { createRunnerAuth } from './mcp/runner-auth.js'
import { createRunner } from './mcp/runner.js'
import { createMcpPictures } from './mcp/images.js'
import { originAllowsMcp } from './mcp/https.js'
import { cleanMaintenanceMessage, maintenanceBlocks, maintenanceBody } from './maintenance.js'
import { createMigrationSource } from './migration/source.js'
import { createMigrationDestination, MigrationError } from './migration/destination.js'
import { comparePreflight } from './migration/preflight.js'
import { secretTag } from './migration/crypto.js'
import { ffmpegStatus } from './videos/frames.js'
import { createPresence } from './admin/presence.js'
import { createActivity, createTracker } from './admin/activity.js'
import { createRunLog } from './admin/runs.js'
import { createSystemMonitor } from './admin/system.js'
import { createGpuProbe } from './admin/gpu.js'
import { createAuditLog } from './admin/audit.js'
import { describeUserAgent, sessionId } from './admin/sessions.js'
import { liveAnnouncement } from './admin/announcement.js'
import { createDashboardRouter } from './admin/routes.js'
import { adminView as kosmyBoardAdminView, createKosmyBoardRoutes, createOidcClient, settingsOf as kosmyBoardSettings } from './kosmy-board.js'
import { BOARD_ADMIN_PATH, createBoardAdmin, createJtiStore as createBoardJtiStore } from './board-admin/index.js'
import { BOARD_USERS_PATH, createBoardUsers } from './board-admin/users.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// ---- .env loader (no dependency) ----
// Reads KEY=VALUE lines from <repo>/.env into process.env (does not override
// existing values). Lets SSO_* be configured locally without adding dotenv.
//
// This runs FIRST, before anything reads process.env. It used to sit below
// DATA_DIR, which made MOCKY_DATA_DIR the one variable a .env could not set:
// state kept going to server/data while the admin backed up the mounted volume
// they thought they had configured.
{
  const envFile = path.join(__dirname, '..', '.env')
  try {
    const raw = fs.readFileSync(envFile, 'utf8')
    for (const line of raw.split(/\r?\n/)) {
      const m = /^([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/.exec(line.trim())
      if (m && process.env[m[1]] === undefined) {
        process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
      }
    }
  } catch {
    /* no .env — fine */
  }
}

// Overridable so a deployment can put state on a mounted volume elsewhere, and
// so tests can run against a throwaway directory instead of real user data.
const DATA_DIR = process.env.MOCKY_DATA_DIR
  ? path.resolve(process.env.MOCKY_DATA_DIR)
  : path.join(__dirname, 'data')
const ROOT_DIR = path.join(__dirname, '..')
/** Built frontend. Declared here because /api/health reports on it. */
const dist = path.join(ROOT_DIR, 'dist')
try {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.accessSync(DATA_DIR, fs.constants.W_OK)
} catch (err) {
  console.error(
    `\nMocky cannot write to its data directory:\n  ${DATA_DIR}\n  ${err.message}\n\n` +
      'Accounts, sessions and projects all live there. Fix the permissions (or the\n' +
      'Docker volume mount) and start again.\n',
  )
  process.exit(1)
}

// ---- admin dashboard: what is happening on the instance ----
// Created before everything that reports to them — the render queue below ends
// its jobs into `activity`. All three are in memory except the audit log; see
// the header of each file under server/admin/ for why.
const presence = createPresence()
const activity = createActivity()
// One generation as a trace (calls, timings, tokens, price), by the run id the
// browser sends beside each of its calls — server/admin/runs.js.
const runLog = createRunLog()
const audit = createAuditLog({ dataDir: DATA_DIR })
/** Last request per session handle; sessions.json's own stamp is written once a day. */
const sessionLastUse = new Map()

// ---- Muse (MCP host + inspiration engine) ----
// Lazy: importing/creating this spawns nothing. Servers start on first use.
const muse = createMuse({ rootDir: ROOT_DIR, dataDir: DATA_DIR })
muse.host.startAutoStart().catch(() => {}) // best-effort; never blocks boot

// ---- disk budget ----
// Shared by everything here that grows without an upper bound from user input:
// the image library, the scroll-sequence library, and the exported films. A
// directory left out of this list is not exempt from filling the volume, only
// from being counted — which makes the ceiling wrong by however much it holds.
// Seeded once at boot rather than measured per request — see
// server/storage-quota.js.
const diskBudget = createDiskBudget({
  dirs: [
    path.join(DATA_DIR, 'image-library'),
    path.join(DATA_DIR, 'video-library'),
    path.join(DATA_DIR, 'video-exports'),
    // Saved versions of projects (server/versions.js): each one is a copy of
    // screens' code, so a person saving versions in a loop fills the same disk.
    path.join(DATA_DIR, 'versions'),
    path.join(DATA_DIR, 'thumbs'),
    path.join(DATA_DIR, 'creations'),
    // Project templates (server/templates.js): a copy of a project's screens.
    path.join(DATA_DIR, 'templates'),
    // Reusable blocks (server/blocks.js): an element of a screen and what it reads.
    path.join(DATA_DIR, 'blocks'),
  ],
})

// ---- Muse image service + global Image Library ----
// Lazy: no provider probe or generation until a request hits /api/images.
const images = createImages({ dataDir: DATA_DIR, budget: diskBudget })
// Neighbourhood scenes read off OpenStreetMap (server/places/index.js). Off
// until an administrator switches them on; every call it makes goes through
// the SSRF guard — its two addresses are settings, not a bypass.
const places = createPlaces({ dataDir: DATA_DIR, guard: assertSafeTargetResolved })

// ---- Scroll-sequence videos ----
// Shares the admin config store with the image service (one Admin screen, one
// file) but nothing else: different provider, different storage shape, and a
// dependency on ffmpeg that the image path does not have. Lazy in the same way
// — nothing is probed until a request arrives.
const videos = createVideos({ dataDir: DATA_DIR, configStore: images.configStore, budget: diskBudget })

// ---- Video export (Remotion worker) ----
//
// Note the singular: `server/video/` is the export pipeline, `server/videos/`
// above is the clip library that feeds scroll sequences into a mockup. Two
// features, one letter apart.
//
// Its own config store rather than the images one: the Remotion licence key and
// the export allowlist have nothing to do with an image provider, and the worker
// is an opt-in Docker service the rest of the app knows nothing about. Nothing
// here probes or spawns at boot — an instance that never turns the feature on
// pays for a file read that fails and a queue holding zero jobs.
const videoConfig = new VideoConfigStore(DATA_DIR)
const videoWorker = createVideoWorker({ config: videoConfig, fetchImpl: fetch })
/*
 * Where a finished render lands — its own store, NOT `videos.library`.
 *
 * The clip library exists to cut scroll sequences: `ingest` runs ffmpeg over
 * whatever it is given to produce up to 150 stills, and everything downstream of
 * its `list()` expects them. An exported film has no frames anybody will ever
 * display, so filing it there would pay for the cutting and then lie to every
 * consumer of that list. See the header of server/video/store.js.
 */
const videoExports = new VideoExportStore(DATA_DIR, { budget: diskBudget })
const videoQueue = new VideoQueue({
  dataDir: DATA_DIR,
  render: async (job, { signal }) => {
    // Reported like any other work: the minutes a film spends in the worker are
    // exactly what "who is using Motion Ultra right now" is asking about, and
    // the request that queued it answered in milliseconds long before.
    const tracked = activity.begin({ userId: job.userId, kind: 'film', action: 'render', provider: 'worker' })
    try {
      /*
       * A FREE SCENE (ADR 002 D6): the model's own page, rendered in the
       * worker's sandbox by HyperFrames alone, through its own route. The
       * pictures it names travel as bytes beside it, like a timeline's — it
       * still reaches no address — and it lands in the same store, owned the
       * same way, as any film.
       */
      if (job.free) {
        const pictures = collectImageIds(images.library, job.free.pictures || [])
        const out = await videoWorker.renderFree(sceneForWorker(job.free), { images: pictures, signal })
        const stored = videoExports.put(out.buffer, {
          owner: job.userId,
          project: job.projectId || undefined,
          format: job.free.outputFormat,
          aspectRatio: job.free.aspectRatio,
          scenes: 1,
          durationMs: job.free.durationMs,
        })
        activity.end(tracked, { status: 200 })
        return { videoHash: stored.hash, checks: out.checks ?? null }
      }
      const payload = collectImages(images.library, job.timeline)
      const out = await videoWorker.render(job.timeline, payload, { signal })
      /*
       * Stored here rather than by the queue, because the queue deliberately does
       * not judge a result: it turns a rejection into a job marked `error`, and
       * `put` throwing on a full volume is exactly that — a render that produced
       * bytes with nowhere to go has not succeeded, and a job saying `done` with
       * no `videoHash` would be a download button pointing at nothing.
       */
      const stored = videoExports.put(out.buffer, {
        owner: job.userId,
        // Carried by the job because nothing downstream could reconstruct it: the
        // store is content-addressed, so the bytes say what the film contains and
        // nothing about where it was cut. Without this the Media tab has no
        // question to ask, and a finished export is a file nobody can find.
        project: job.projectId || undefined,
        format: job.timeline.outputFormat,
        aspectRatio: job.timeline.aspectRatio,
        scenes: job.timeline.scenes.length,
        durationMs: totalDurationMs(job.timeline),
      })
      activity.end(tracked, { status: 200 })
      // The worker's look at the file (worker/video/qc.js), kept on the job so
      // the panel can say before the download what a person would otherwise
      // find after posting it.
      return { videoHash: stored.hash, checks: out.checks ?? null }
    } catch (err) {
      activity.end(tracked, signal?.aborted ? { aborted: true } : { status: 502 })
      throw err
    }
  },
})

// ---- Admin-configured text (LLM) provider ----
// When unset, the proxy keeps using the credentials the browser sends.
const textConfig = new TextConfigStore(DATA_DIR)

// ---- Admin-configured DECISION model (server/decision/, docs/decision-model.md) ----
// Absent, every decision is asked of Muse's text model instead.
const decisionConfig = new DecisionConfigStore(DATA_DIR)

/**
 * The decision model `user` may use, or null. It bills the instance, so it is
 * the instance's paying accounts' only: an account on the free plan reaches
 * nothing that bills (F1), and one on its own key spends nobody's money but its
 * own (F4) — both get their text model to answer the same questions.
 */
function decisionTargetFor(user) {
  if (!user || planOf(user) === 'free' || usesOwnText(user, loadConfig())) return null
  return decisionConfig.target()
}

// ---- the free plan (server/plan.js) ----
const freeQuota = new FreeQuota(DATA_DIR)

/**
 * The model `user` reaches for `profile`. Every route that resolves a text model
 * for somebody goes through here, because the plan is a property of the account
 * and not of the route: an account on the free plan gets the free profile for
 * generation and inspiration alike, or null — its own browser Settings — and
 * never the paid profile it would otherwise have borrowed.
 */
function textTargetFor(user, profile = 'generation') {
  if (usesOwnText(user, loadConfig())) return null
  return instanceTextTarget(user, profile)
}

/**
 * What the instance answers `user` with: the model the account picked among
 * those it is offered, else its plan's — the free model on the free plan, the
 * profile's on a paid one. What an account on its own key (server/own-text.js)
 * is NOT using. Never a route's answer: those go through `textTargetFor`, which
 * honours that choice too.
 *
 * The free plan never falls onto a PROFILE that bills (F1): past its pick, the
 * free profile or nothing, for the inspiration as for the generation.
 */
function instanceTextTarget(user, profile = 'generation') {
  const picked = chosenTextTarget(user, profile)
  if (planOf(user) === 'free') return picked || textConfig.target('free')
  return picked || textConfig.target(profile)
}

/**
 * The model this account PICKED among those an administrator offers it
 * (server/text/config.js, `choices`) — read at every call, so an account taken
 * off a model's list is back on the instance's at its next one.
 *
 * It writes the screens. Muse keeps the inspiration profile when the instance
 * has one — chosen for its eyes, not for its code — and follows the pick where
 * Muse would have borrowed the generation model anyway.
 *
 * On the free plan a pick exists only for a model an administrator TICKED for
 * that plan (`plans` on the choice, since 2026-12-18): a list of accounts
 * never opens one to it (`textChoicesFor`), so F1 holds wherever nobody said
 * otherwise. And the inspiration profile is never a free account's: its Muse
 * follows its pick, or the free model.
 */
function chosenTextTarget(user, profile = 'generation') {
  if (!user) return null
  if (profile === 'inspiration' && planOf(user) !== 'free' && textConfig.hasOwnInspiration()) return null
  return textConfig.choiceFor(user, user.textModel)
}

// ---- share links ----
// Kept next to the other stores: same directory, same atomic-write discipline.
const shares = createShareStore(DATA_DIR)
const versions = createVersionStore(DATA_DIR, { budget: diskBudget })
const thumbs = createThumbStore(DATA_DIR, { budget: diskBudget })
const creations = createCreationStore(DATA_DIR, { budget: diskBudget })
const templates = createTemplateStore(DATA_DIR, { budget: diskBudget })
const blocks = createBlockStore(DATA_DIR, { budget: diskBudget })
const reviews = createReviewStore(DATA_DIR)
// Each account's link to its Calendy (server/calendy.js): the token stays here.
const calendy = new CalendyStore(DATA_DIR)
// The applications each account sends its exports to (server/destinations.js).
const destinations = new DestinationStore(DATA_DIR)
// Each account's link to its own Sprixy (server/sprixy.js): a read-only catalog token, kept here.
const sprixy = new SprixyStore(DATA_DIR)
const sprixyClient = createSprixyClient()
const dataEvents = createDataEvents()
const runnerAuth = createRunnerAuth()

// ---- SSO ("Sign in with Dashy") config ----
// Mocky acts as a client app; Dashy is the identity provider. Disabled unless
// both env vars are set. SSO_SHARED_SECRET is the HS256 secret shared with Dashy
// (it MUST match Dashy's SSO_SHARED_SECRET); SSO_DASHY_URL is Dashy's public
// origin, e.g. https://dashy.example.com. The callback URL Mocky registers in
// Dashy's SSO_ALLOWED_REDIRECTS is `${MOCKY_ORIGIN}/sso/dashy/callback`.
const SSO_SHARED_SECRET = process.env.SSO_SHARED_SECRET || ''
const SSO_DASHY_URL = (process.env.SSO_DASHY_URL || '').replace(/\/+$/, '')
const MOCKY_ORIGIN = (process.env.MOCKY_ORIGIN || '').replace(/\/+$/, '')
// MOCKY_ORIGIN is required, not optional. The token's `aud` claim is the only
// thing stopping a token Dashy minted for ANOTHER client app — one that shares
// the same SSO_SHARED_SECRET — from being replayed here. Without MOCKY_ORIGIN
// the expected audience fell back to the caller's own Origin/Host header, so
// the caller chose the value it was going to be checked against.
const ssoEnabled = Boolean(SSO_SHARED_SECRET && SSO_DASHY_URL && MOCKY_ORIGIN)
if (SSO_SHARED_SECRET && SSO_DASHY_URL && !MOCKY_ORIGIN) {
  console.error(
    '\nMocky: SSO is configured but MOCKY_ORIGIN is not set, so SSO stays OFF.\n' +
      "  Set MOCKY_ORIGIN to this instance's public origin (e.g. https://mocky.example.com).\n",
  )
}

// ---- tiny JSON file store ----
// Reads are plain; writes are atomic (write to a temp file then rename) so a
// crash mid-write never leaves a half-written/corrupt store.
function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'))
  } catch {
    return fallback
  }
}
function writeJson(file, obj) {
  const finalPath = path.join(DATA_DIR, file)
  const tmp = finalPath + '.' + crypto.randomBytes(6).toString('hex') + '.tmp'
  // 0600: these files hold session tokens and password hashes. The default 0644
  // left them readable by every other account on the machine.
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), { mode: 0o600 })
  fs.renameSync(tmp, finalPath)
}

const loadUsers = () => readJson('users.json', [])
const saveUsers = (u) => writeJson('users.json', u)
const loadSessions = () => readJson('sessions.json', {})
const saveSessions = (s) => writeJson('sessions.json', s)
const loadConfig = () => readJson('config.json', { allowRegistration: true })
const saveConfig = (c) => writeJson('config.json', c)
const userDataFile = (id) => `data-${id}.json`

// ---- SSO token verification (HS256, with node:crypto — no deps) ----
// Dashy signs a 60-second JWT with SSO_SHARED_SECRET; we verify the signature,
// iss === 'dashy', aud === our own origin, and exp. We also track consumed jti
// values in a JSON file to enforce single use (a token can be redeemed once).
const SSO_JTI_FILE = 'sso-jti.json'
const loadConsumedJtis = () => readJson(SSO_JTI_FILE, {})
const saveConsumedJtis = (o) => writeJson(SSO_JTI_FILE, o)

function b64urlDecode(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4)
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64')
}

/**
 * Identity claims Dashy asserts in an SSO token (HS256, 60 s lifetime).
 * @typedef {Object} SsoClaims
 * @property {string} sub  - Stable Dashy user id.
 * @property {string} email
 * @property {string} [name] - Display name when available.
 * @property {'admin'|'subadmin'|'user'|'temp'} role
 * @property {string} iss  - Always "dashy".
 * @property {string} aud  - Mocky's origin.
 * @property {number} iat
 * @property {number} exp
 * @property {string} [jti] - Single-use id (we track consumed ones).
 */

/**
 * Verify a Dashy SSO token (HS256). Returns the {@link SsoClaims} on success,
 * throws on any failure (signature, iss, aud, exp, replay). `expectedAudience`
 * is the Mocky origin — the token's `aud` must match exactly.
 */
function verifySsoToken(token, expectedAudience) {
  const parts = token.split('.')
  if (parts.length !== 3) throw new Error('Malformed token')

  // Header check (defense in depth): refuse anything other than HS256.
  let header
  try {
    header = JSON.parse(b64urlDecode(parts[0]).toString('utf8'))
  } catch {
    throw new Error('Malformed token header')
  }
  if (header.alg !== 'HS256') throw new Error('Unexpected token algorithm')

  // Signature check (constant-time).
  const signingInput = Buffer.from(parts[0] + '.' + parts[1])
  const sig = b64urlDecode(parts[2])
  const expected = crypto.createHmac('sha256', SSO_SHARED_SECRET).update(signingInput).digest()
  if (sig.length !== expected.length || !crypto.timingSafeEqual(sig, expected)) {
    throw new Error('Invalid signature')
  }

  const claims = JSON.parse(b64urlDecode(parts[1]).toString('utf8'))
  if (claims.iss !== 'dashy') throw new Error('Wrong issuer')
  if (claims.aud !== expectedAudience) throw new Error('Wrong audience')
  const now = Math.floor(Date.now() / 1000)
  if (typeof claims.exp !== 'number' || claims.exp < now) throw new Error('Token expired')
  if (!claims.sub || !claims.email) throw new Error('Missing identity claims')
  return claims
}

/** Mark a jti as consumed; throws if it was already used (replay protection). */
function consumeJti(jti) {
  if (!jti) return
  const consumed = loadConsumedJtis()
  const now = Date.now()
  // Prune entries older than 10 minutes (tokens live 60s, plus margin).
  for (const k of Object.keys(consumed)) if (now - consumed[k] > 10 * 60 * 1000) delete consumed[k]
  if (consumed[jti]) {
    saveConsumedJtis(consumed)
    throw new Error('Token already used')
  }
  consumed[jti] = now
  saveConsumedJtis(consumed)
}

/** Find or create a Mocky user linked to a Dashy identity (by dashySub). */
function findOrCreateSsoUser(claims) {
  const users = loadUsers()
  let user = users.find((u) => u.dashySub === claims.sub)
  if (user) {
    // Keep email/role in sync with Dashy on each sign-in.
    if (user.email !== claims.email) user.email = claims.email
    // Only SSO-only accounts (no password) follow the Dashy display name, so a
    // user who also set a Mocky password keeps their chosen username.
    if (!user.salt && !user.hash && claims.name && user.username !== claims.name) {
      const candidates = users.filter((u) => u.id !== user.id)
      const name = claims.name.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '').slice(0, 24)
      if (name && !candidates.some((u) => u.username === name)) user.username = name
    }
    // Dashy admins map to Mocky admins.
    const role = claims.role === 'admin' ? 'admin' : 'user'
    if (user.role !== role) user.role = role
    // The free-plan test switch belongs to an administrator; promoted again
    // later, they should not find themselves testing something they forgot.
    if (role !== 'admin') delete user.testPlan
    saveUsers(users)
    return user
  }
  // Derive a unique username: prefer name, else the local-part of the email.
  const base = (claims.name || String(claims.email).split('@')[0] || 'dashy-user')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '')
    .slice(0, 24) || 'dashy-user'
  let username = base
  let n = 2
  while (users.some((u) => u.username === username)) username = `${base}${n++}`
  const role = claims.role === 'admin' ? 'admin' : 'user'
  user = {
    id: crypto.randomUUID(),
    username,
    email: claims.email,
    role,
    dashySub: claims.sub,
    // SSO users have no password — they can only sign in via Dashy.
    salt: null,
    hash: null,
    createdAt: Date.now(),
  }
  assignNewcomerPlan(user)
  users.push(user)
  saveUsers(users)
  return user
}

// ---- password hashing (node crypto scrypt) ----

/**
 * Minimum length for a password being set or reset *today*.
 *
 * Accounts created before this existed were allowed 6 characters and still sign
 * in normally: the check lives on the write paths only, never on /api/login, so
 * raising the bar cannot lock anyone out of an account they already have.
 */
const MIN_NEW_PASSWORD = 8

function hashPw(pw, salt) {
  return crypto.scryptSync(pw, salt, 64).toString('hex')
}
function makeUser(username, password, role = 'user', mustChangePassword = false) {
  const salt = crypto.randomBytes(16).toString('hex')
  return {
    id: crypto.randomUUID(),
    username,
    email: null,
    role,
    dashySub: null,
    salt,
    hash: hashPw(password, salt),
    // When an admin hands out the first password, the account is flagged so the
    // app can demand a new one at the first sign-in.
    mustChangePassword: Boolean(mustChangePassword),
    createdAt: Date.now(),
  }
}
/**
 * Put a NEW account on the plan this instance gives newcomers (Admin →
 * Accounts). Set only on creation: changing the default later must not move
 * accounts that already exist, which is also why a missing field reads as
 * Plus (server/plan.js). An administrator is never put on a plan.
 */
function assignNewcomerPlan(user, plan = freePlanSettings(loadConfig()).newAccounts) {
  if ((user.role || 'user') !== 'admin') setPlanOn(user, plan)
  return user
}

/** Replace a user's credentials in place. Clears any pending forced change. */
function setPassword(user, password) {
  user.salt = crypto.randomBytes(16).toString('hex')
  user.hash = hashPw(password, user.salt)
  user.mustChangePassword = false
  user.passwordChangedAt = Date.now()
}
const publicUser = (u) => ({
  // The account's own id, shown to the account itself: the browser marks its
  // copy of the projects with it (src/lib/localOwner.ts).
  id: u.id,
  username: u.username,
  role: u.role || 'user',
  // Which plan the account is on, so the composer can offer only what the
  // server will serve. Presentation: every gate reads the account itself.
  plan: planOf(u),
  mustChangePassword: Boolean(u.mustChangePassword),
  /**
   * Whether this account has a picture, and when it last changed.
   *
   * The timestamp is the cache-buster: the avatar lives at one fixed URL per
   * account, so without it a replaced picture would keep showing the old one
   * until the browser felt like revalidating.
   */
  avatar: Boolean(u.avatarMime),
  avatarAt: u.avatarAt || 0,
  /**
   * Linked to a Kosmy Board account (server/kosmy-board.js), and whether the
   * account has a password of its own — unlinking asks for it, so an account
   * without one cannot unlink (the link is its only way in).
   */
  kosmyBoard: Boolean(u.kosmySub),
  hasPassword: Boolean(u.salt && u.hash),
  // Whether Libre mode is offered to this account (server/libre.js). Read on
  // every call, so taking someone off the list reaches them on their next load.
  libre: libreAllowed(loadConfig(), u),
  /**
   * Whether this account still owes itself the free plan's welcome: what the
   * plan is, and that its model may be slow (POST /api/account/free-notice).
   * On the ACCOUNT and not in the browser — it is said once to a person, not
   * once per device — and it is true again for an account moved to the free
   * plan later, which has just as much to be told.
   */
  freeNotice: planOf(u) === 'free' && !u.freeNoticeAt,
})
function verifyPw(user, password) {
  // SSO-only accounts have no password and cannot log in this way.
  if (!user.salt || !user.hash) return false
  const a = Buffer.from(hashPw(password, user.salt), 'hex')
  const b = Buffer.from(user.hash, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

// ---- app ----
const app = express()
// Advertising the framework and version buys an attacker a version-specific
// exploit list for free.
app.disable('x-powered-by')
// Behind a reverse proxy every request appears to come from 127.0.0.1, which
// collapsed the whole instance into a single rate-limit bucket: nine failed
// logins a minute locked everyone out. Off by default (direct exposure), set
// TRUST_PROXY=1 — or a hop count — when Nginx/Caddy/Traefik sits in front.
if (process.env.TRUST_PROXY) {
  const v = process.env.TRUST_PROXY
  app.set('trust proxy', /^\d+$/.test(v) ? Number(v) : v === 'true' || v === '1' ? 1 : v)
}
app.use(cookieParser())

// ---- security headers ----
//
// Still no Content-Security-Policy, and the reason is measurable rather than
// forgotten: a `srcdoc` iframe INHERITS its parent's policy. Verified in a
// browser — with `script-src 'unsafe-inline'; img-src 'none'` on the parent, a
// srcdoc child could no longer `eval` and could no longer load a remote image.
// Every preview is a srcdoc document that must run Babel at runtime
// (`unsafe-eval`) and must display the photos a mockup references (`img-src`).
// A policy strict enough to be worth having would therefore break every screen
// in the product. Closing that gap means serving previews from a real URL so
// they stop inheriting — a change to make deliberately, not as a side effect.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  // Nothing here needs a camera, a microphone or a location. Saying so costs
  // one header and removes them from anything embedded too.
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()')
  // Only over TLS, and only when the deployment says it is public: sending
  // HSTS from a LAN instance reached over plain HTTP would pin browsers to an
  // https:// URL that does not answer.
  if (isHttps(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains')
  }
  next()
})

// ---- Mocky's admin, from Kosmy Board (server/board-admin/) ----
// Before maintenance, sessions and `express.json` on purpose: the Board's server
// calls it with a signed token, not a cookie, and every action it can take is an
// administrator's — which maintenance lets through anyway. The handler answers
// every path under it, so nothing below (the SPA fallback included) ever does.
// `boardAdmin` is created at the end of this file, once the stores it reads exist.
app.use(BOARD_ADMIN_PATH, (req, res) => boardAdmin.handle(req, res))
// The users the Board manages (server/board-admin/users.js, kosmy.board-users.v1):
// the same token, the same place in the chain, for the same reasons.
app.use(BOARD_USERS_PATH, (req, res) => boardUsers.handle(req, res))

// ---- maintenance mode ----
// Mounted before every route, the provider proxy included, so the rule is one
// default-deny on the METHOD and not a list somebody has to keep complete — see
// server/maintenance.js for why it is read-only rather than "no creating or
// deleting". Held in memory and persisted in config.json, which is also how an
// imported instance boots in maintenance: the file travels with the migration.
let maintenance = normalizeMaintenance(loadConfig().maintenance)
function normalizeMaintenance(m) {
  return {
    on: Boolean(m?.on),
    message: cleanMaintenanceMessage(m?.message),
    since: typeof m?.since === 'number' ? m.since : null,
  }
}
app.use((req, res, next) => {
  if (!maintenance.on) return next()
  const user = currentUser(req)
  if (!maintenanceBlocks(req, maintenance, (user?.role || 'user') === 'admin')) return next()
  res.setHeader('Retry-After', '300')
  res.status(503).json(maintenanceBody(maintenance))
})

/**
 * One line per authentication event, in a shape fail2ban can match.
 *
 * The IP counter alone was never a real defence against guessing: an attacker
 * with a handful of addresses simply spreads the attempts, and nothing on the
 * instance ever noticed. Two things fix that — a per-ACCOUNT lockout below, and
 * this: a log line that names the client address, so fail2ban can ban at the
 * firewall, which is the layer that can actually stop a distributed attempt.
 *
 * Format is fixed and boring on purpose; `deploy/fail2ban/mocky.conf` matches
 * it, so changing the wording here means changing the filter there.
 */
function clientIp(req) {
  return req?.ip || req?.socket?.remoteAddress || null
}

/** The acting account, in the shape the audit log records. */
const auditActor = (user) => (user ? { id: user.id, name: user.username } : null)

function logAuth(event, req, username) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown'
  const name = String(username || '').slice(0, 64).replace(/[\r\n]/g, '')
  console.log(`mocky auth ${event} user=${JSON.stringify(name)} ip=${ip}`)
}

/** Per-account lockout — see server/auth-lockout.js for why it is separate. */
const lockout = createLockout()
const accountLocked = (u) => lockout.lockedFor(u)
const noteAuthFailure = (u) => lockout.fail(u)
const clearAuthFailures = (u) => lockout.succeed(u)

// ---- rate-limit on auth-sensitive routes (in-memory, per IP) ----
// Simple sliding-window counter: max `limit` hits per `windowMs` per IP. No
// dependency, no Redis — fine for a self-hosted single-instance deployment.
//
// The bucket key carries a `name` as well as the IP. Keyed on the IP alone,
// every route shared one counter and only the threshold differed: five wrong
// passwords consumed the video quota, and eight perfectly legitimate image
// generations locked the user out of /api/login for a minute.
const authLimits = new Map() // `${name}|${ip}` → { t, count }
function authRateLimit(limit = 8, windowMs = 60_000, name = 'auth') {
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown'
    const key = `${name}|${ip}`
    const now = Date.now()
    let bucket = authLimits.get(key)
    if (!bucket || now - bucket.t > windowMs) {
      bucket = { t: now, count: 0 }
      authLimits.set(key, bucket)
    }
    bucket.count++
    // Opportunistic cleanup of stale buckets (keep the map small).
    if (authLimits.size > 1000) {
      for (const [k, v] of authLimits) if (now - v.t > windowMs) authLimits.delete(k)
    }
    if (bucket.count > limit) {
      res.setHeader('Retry-After', Math.ceil(windowMs / 1000))
      return res.status(429).json({ error: 'Too many attempts. Please try again in a minute.' })
    }
    next()
  }
}

/**
 * Which provider served a piece of work, for Admin → Providers.
 *
 * An instance-configured provider is named by its id; a browser's own key is
 * named by the HOST it points at and marked `browser`, so the administrator can
 * tell "our OpenRouter account is failing" from "Alice's Ollama is down". The
 * host only: a base URL can carry a path or a token in its query, and neither
 * belongs on this screen.
 */
function hostOf(raw) {
  try {
    return new URL(String(raw || '')).hostname || null
  } catch {
    return null
  }
}
function textProviderFor(req, profile) {
  // `req.user` once a route has run; at the start of the request only the
  // session says who it is, and the panel must name the FREE provider for a
  // free account, not the paid one it never reached.
  const t = textTargetFor(req.user || sessionUser(req), profile)
  if (t) return { provider: t.id, source: 'instance' }
  // No base header either: nothing says which provider, and 'unknown' is what
  // the panel translates rather than inventing a name.
  return { provider: hostOf(req.headers['x-provider-base']) || 'unknown', source: 'browser' }
}
/**
 * What the models cost, per account, project and model (server/admin/spend.js).
 * `meterFor` is the hook a model call reports its tokens to; the project is the
 * one the browser is working in (`x-mocky-project`), which attributes and never
 * authorises — a wrong id files a call under the wrong name, nothing more.
 */
const spend = createSpendLedger(DATA_DIR)
function meterFor(req, profile) {
  const user = req.user || sessionUser(req)
  if (!user) return undefined
  const { provider, source } = textProviderFor(req, profile)
  const projectId = cleanProjectId(req.headers['x-mocky-project'])
  const run = req.headers['x-mocky-run']
  return (u) => {
    spend.record({ userId: user.id, projectId, provider, source, ...u })
    // On the person's own key the ledger keeps no numbers (F4); the trace
    // follows the same rule.
    if (run && source !== 'browser') runLog.usage(user.id, run, u)
  }
}
/** The same ledger for the decision model: always the instance's, priced off its tokens. */
function decisionMeterFor(req) {
  const user = req.user || sessionUser(req)
  if (!user) return undefined
  const projectId = cleanProjectId(req.headers['x-mocky-project'])
  const provider = decisionConfig.target()?.id || 'decision'
  return (u) => spend.record({ userId: user.id, projectId, provider, source: 'instance', ...u })
}

/**
 * The spending limit `user` has reached, or null (server/plan.js).
 *
 * Read off the ledger at every call, like everything about a plan: a limit an
 * administrator raises, or a price they correct, reaches the account at its
 * next request. With no limit set — every instance until someone types one —
 * the ledger is not even read.
 */
function spendLimitReached(user) {
  if (!user) return null
  const limits = spendLimitsFor(user, loadConfig())
  if (!SPEND_PERIODS.some((k) => limits[k] > 0)) return null
  return spendVerdict(limits, spend.spentBy(user.id))
}

function providerFor({ kind, action }, req) {
  switch (kind) {
    case 'mocky':
      return textProviderFor(req, profileFromRequest(req))
    case 'muse':
      return textProviderFor(req, action === 'dossier' || action === 'project-audit' || action === 'composer-auto' || action === 'visual-families' || action === 'project-folders' ? 'inspiration' : 'generation')
    case 'image': {
      const p = req.body?.profile === 'inspiration' || req.body?.profile === 'edit' ? req.body.profile : 'content'
      return { provider: images.configStore.profile(p)?.provider || images.configStore.profile('content')?.provider }
    }
    case 'stock':
      return { provider: typeof req.body?.provider === 'string' ? req.body.provider : 'stock' }
    case 'clip':
      return { provider: images.configStore.videoProfile()?.provider || 'video' }
    case 'film':
      return action === 'variants'
        ? { provider: images.configStore.profile('edit')?.provider || images.configStore.profile('content')?.provider }
        : action === 'compose'
          ? textProviderFor(req, 'generation')
          : { provider: 'queue' }
    default:
      return { provider: 'unknown' }
  }
}

// Watches the requests that are work — a generation, a Muse run, an image, a
// film — and records who, what and how it ended; never a prompt (see
// server/admin/activity.js). Before the proxy, because the proxy answers the
// request itself and nothing after it would see it.
app.use(
  createTracker({
    activity,
    userOf: currentUser,
    providerOf: providerFor,
    onEnd: (user, req, ev) => {
      const run = req.headers['x-mocky-run']
      if (run) runLog.call(user.id, run, ev)
    },
  }),
)

// Model-provider proxy — forwards to `${x-provider-base}<subpath>` (raw body,
// so it must run before express.json()). The logic (incl. the SSRF guard) lives
// in ./provider-proxy.js, shared with the Vite dev middleware.
//
// The subpath allow-list lives in provider-proxy.js so the Vite dev middleware
// enforces it too. What is added here is authentication — but only when an
// admin has configured an instance-wide model. In that mode a request spends
// the *host's* credits, so it must belong to someone. With no admin provider
// the caller supplies its own key, and the original "your key never leaves your
// browser" mode is preserved.
// Authentication is unconditional. It used to apply only when an admin had
// configured an instance model — which is not the default install — leaving an
// unauthenticated outbound relay: anyone who could reach the port made the
// server POST up to 25 MB to any public host, from the owner's home IP.
// Mocky requires an account to do anything anyway, so nothing legitimate loses
// access.
app.use('/__provider', (req, res) => {
  const user = currentUser(req)
  if (!user) {
    return res.status(401).json({ error: 'Sign in to use this instance’s model.' })
  }
  const instanceChat = Boolean(textTargetFor(user)) && req.url.split('?')[0] === '/api/chat'
  // A spending limit (server/plan.js) closes the INSTANCE's model, never the
  // person's own key — that money is theirs. Before the free quota below, so a
  // call refused here does not also cost the account one of its day's
  // generations.
  if (instanceChat) {
    const over = spendLimitReached(user)
    if (over) return res.status(429).json(spendRefusal(req, over))
  }
  // The free plan's daily limit is spent here, on the calls that reach the
  // shared free model — and only those: a free account using its own key from
  // Settings (no free model configured, or its own chosen over it) spends
  // nobody's quota but its own. `/api/tags` lists models and costs nothing.
  if (planOf(user) === 'free' && instanceChat) {
    const purpose = String(req.headers['x-mocky-purpose'] || '')
    const verdict = freeQuota.take(user.id, freePlanSettings(loadConfig()).dailyLimit, {
      generation: COUNTED_PURPOSES.has(purpose),
    })
    if (!verdict.ok) return res.status(429).json(quotaRefusal(req, verdict.limit))
  }
  // Never hand the promise to Express 4: it does not observe rejections, so one
  // provider cutting a stream mid-answer terminated the process.
  handleProviderProxy(req, res, fetch, {
    resolveTarget: (profile) => textTargetFor(user, profile),
    onUsage: meterFor(req, profileFromRequest(req)),
  }).catch(
    (err) => {
      console.error('mocky: provider proxy failed —', err?.message || err)
      if (!res.headersSent) res.status(502).json({ error: 'Proxy request failed' })
      else res.destroy()
    },
  )
})

/*
 * PUT /api/data has its own ceiling: the account's allowance plus a margin
 * (server/account-storage.js). Under the general 25 MB one, an allowance above
 * it would be a wall nobody set, refused as a bare 413 the tab read as a
 * network error. One parser per figure, kept, since the figure rarely moves.
 */
const dataParsers = new Map()
app.put('/api/data', (req, res, next) => {
  const limit = bodyLimitBytes(loadConfig())
  if (!dataParsers.has(limit)) dataParsers.set(limit, express.json({ limit }))
  dataParsers.get(limit)(req, res, next)
})
app.use('/api', express.json({ limit: '25mb' }))

/*
 * The free plan, in front of everything that costs money (server/plan.js).
 *
 * Image generation, generated clips and film variants are paid providers with no
 * free counterpart a profile could point at, so a free account is refused at the
 * door — with a code the client keys on and words a person can act on. The free
 * libraries (`/api/images/stock/*`, `/api/videos/stock/*`) and an upload stay
 * open: they are what the free plan's pictures ARE.
 *
 * Mounted here, before the routers, for the reason the Ultra gate below gives:
 * one place, so a new route under the same path cannot forget it.
 */
app.post(['/api/images/generate', '/api/images/cutout', '/api/videos/generate', '/api/video/variants'], requireUser, (req, res, next) => {
  if (planOf(req.user) !== 'free') return next()
  res.status(403).json(paidRefusal(req))
})

/*
 * Motion Ultra's film is not the free plan's (plan.js, `ultraFilmRefusal`): of
 * the two films a model writes, a free account has Motion. The door is the
 * composition — the one call that is told which film to write (`look`). A
 * scene already written says nothing of what it was asked to be, so
 * /free/render cannot tell them apart and is not asked to. Here with the other
 * gates of the plan, and after `express.json`, which is what gives it a body.
 */
app.post('/api/video/free/compose', requireUser, (req, res, next) => {
  if (planOf(req.user) !== 'free' || req.body?.look !== 'ultra') return next()
  res.status(403).json(ultraFilmRefusal(req))
})

/*
 * What the client reads to decide whether "AI pictures" exist at all. A free
 * account is told the truth — none, for it — so every caller that already
 * draws "no image model on this instance" draws it here too, instead of
 * offering a button whose only outcome is the refusal above.
 */
app.get('/api/images/providers', requireUser, (req, res, next) => {
  if (planOf(req.user) !== 'free') return next()
  res.json({ providers: [] })
})

/*
 * The administrator's list of who may generate pictures (Admin → Images,
 * `generatedImagesAccessFor`). Same two doors as the free plan above, for the
 * same reasons: refused by name at the routes that make a picture — a film's
 * variants are pictures too — and told "no image model" where the client asks
 * whether any exists, so the composer offers the free libraries instead of a
 * button whose only outcome is a 403.
 */
app.post(['/api/images/generate', '/api/images/cutout', '/api/video/variants'], requireUser, (req, res, next) => {
  if (images.configStore.generatedImagesAccessFor(req.user)) return next()
  res.status(403).json({
    code: 'no-access',
    error: "Votre compte n'a pas accès à la génération d'images par IA — un administrateur peut l'ouvrir dans Admin → Images.",
  })
})
app.get('/api/images/providers', requireUser, (req, res, next) => {
  if (images.configStore.generatedImagesAccessFor(req.user)) return next()
  res.json({ providers: [] })
})

/*
 * The server-side model routes spend the free model too — a Muse dossier is
 * several calls, a film composition one. They count against the same day as the
 * proxy, as calls rather than generations: they serve a screen, they are not one.
 * Only when the free model is configured, for the reason the proxy gives.
 */
app.post(['/api/muse/dossier', '/api/muse/directions', '/api/muse/quality', '/api/muse/audit', '/api/video/compose', '/api/video/free/compose'], requireUser, (req, res, next) => {
  if (planOf(req.user) !== 'free' || !textTargetFor(req.user)) return next()
  const verdict = freeQuota.take(req.user.id, freePlanSettings(loadConfig()).dailyLimit)
  if (verdict.ok) return next()
  res.status(429).json(quotaRefusal(req, verdict.limit))
})

/*
 * A spending limit reached (server/plan.js) closes everything that bills the
 * instance, not only the text model the ledger measured it on: a picture or a
 * clip made after the limit is money spent past it all the same. Two lists,
 * because they bill two different things:
 *
 *  - the generators are the instance's whatever the account's text source, so
 *    they close for anyone over their limit;
 *  - the model routes spend the account's TEXT model, which may be its own key
 *    (F4) — nobody's limit — so they close only when the instance answers.
 *
 * Here with the plan's other gates and for their reason: one place, so a new
 * paid route under the same path cannot forget it.
 */
app.post(['/api/images/generate', '/api/images/cutout', '/api/videos/generate', '/api/video/variants'], requireUser, (req, res, next) => {
  const over = spendLimitReached(req.user)
  if (!over) return next()
  res.status(429).json(spendRefusal(req, over))
})
app.post(['/api/muse/*', '/api/video/compose', '/api/video/free/compose', '/api/video/cinema/compose', '/api/images/stock/pick'], requireUser, (req, res, next) => {
  if (!textTargetFor(req.user) && !decisionTargetFor(req.user)) return next()
  const over = spendLimitReached(req.user)
  if (!over) return next()
  res.status(429).json(spendRefusal(req, over))
})

/*
 * Motion Ultra's series sizes are a per-account permission (Admin → Motion
 * Ultra), and a series is made of ordinary image requests — so the gate sits
 * in front of the image route, on the one field that says a picture belongs to
 * a series. A request without it is any other image, which Muse can already
 * ask for; what this refuses is the series an account was not given.
 */
// requireUser first: it is what sets req.user, and without it every account
// would read as nobody and an allowlist would refuse them all.
// The same gate in front of the free-photo pick: a series of found photos is a
// series all the same.
app.post(['/api/images/generate', '/api/images/stock/pick', '/api/images/stock/import'], requireUser, (req, res, next) => {
  const refusal = ultraSeriesRefusal(videoConfig.ultraCountsFor(req.user), req.body?.ultra)
  if (!refusal) return next()
  res.status(403).json({ code: 'no-access', error: refusal })
})

// ---- session helpers ----

/** How long a session stays valid. Refreshed on use (sliding expiry). */
const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000

/**
 * The signed-in account, and a note that it was here.
 *
 * The note is the dashboard's "last seen": every authenticated request passes
 * through this, so it costs one Map write and no disk. The two callers that must
 * NOT count as activity — the heartbeat, and the live stream re-checking its
 * own admin — use `sessionUser` directly: a tab left open behind a dozen others
 * beats every minute, and it would otherwise read as somebody working.
 */
function currentUser(req) {
  const user = sessionUser(req)
  if (user && !req.mockyRunner) {
    presence.touch(user.id)
    sessionLastUse.set(sessionId(req.cookies.mocky_sess), Date.now())
  }
  return user
}

function sessionUser(req) {
  const token = req.cookies?.mocky_sess
  // The MCP runner's headless page has no session; its job token stands in for
  // the account on the few routes a generation calls (server/mcp/runner-auth.js).
  // Not a session: no presence, no "last used", nothing the Sessions screen lists.
  if (!token) {
    const run = runnerAuth.resolve(req.headers?.['x-mocky-runner'], req.originalUrl || req.url)
    if (!run) return null
    req.mockyRunner = run
    return activeUser(loadUsers().find((u) => u.id === run.userId))
  }
  const sessions = loadSessions()
  const sess = sessions[token]
  if (!sess) return null

  // `t` was written on every sign-in and read by nobody: sessions never expired
  // server-side, and sessions.json grew without bound. The cookie's maxAge is
  // only a hint to the browser — it is not a server-side control.
  const age = Date.now() - (sess.t || 0)
  if (age > SESSION_TTL_MS) {
    delete sessions[token]
    saveSessions(sessions)
    return null
  }
  // Sliding expiry, but only written once a day so an active session does not
  // rewrite the whole store on every request.
  if (age > 24 * 60 * 60 * 1000) {
    sess.t = Date.now()
    saveSessions(sessions)
  }
  return activeUser(loadUsers().find((u) => u.id === sess.u))
}

/**
 * An account that may act, or null. `disabled` is set when Kosmy Board withdraws
 * the person's access (server/board-admin/users.js): the sessions are revoked at
 * that moment, and this is the second lock — every route asks `sessionUser`, so
 * a session that escaped the revocation (a copy of sessions.json restored, a
 * write that failed) still opens nothing. The account and its projects stay.
 */
function activeUser(user) {
  return user && !user.disabled ? user : null
}

/** Drop expired sessions at boot so the store does not accumulate forever. */
function pruneSessions() {
  const sessions = loadSessions()
  const now = Date.now()
  let removed = 0
  for (const [token, s] of Object.entries(sessions)) {
    if (now - (s?.t || 0) > SESSION_TTL_MS) {
      delete sessions[token]
      removed++
    }
  }
  if (removed) saveSessions(sessions)
  return removed
}

/**
 * Whether this request reached us over TLS, from every signal available.
 * `req.secure` only reflects reality when Express trusts the proxy; the
 * forwarded header covers the untrusted-proxy case, and MOCKY_ORIGIN covers the
 * deployment that declared itself https regardless of either.
 */
function isHttps(req) {
  if (req?.secure) return true
  const fwd = String(req?.headers?.['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
  if (fwd === 'https') return true
  return MOCKY_ORIGIN.startsWith('https://')
}

function setSession(res, userId, req) {
  const token = crypto.randomBytes(32).toString('hex')
  const sessions = loadSessions()
  // `c`, `ua` and `ip` are what Admin → Sessions shows to tell one device from
  // another before revoking it. The device is a summary ("Firefox 131 ·
  // Windows"), never the full header; the address is the one the `mocky auth`
  // line already logs for the same sign-in.
  sessions[token] = {
    u: userId,
    t: Date.now(),
    c: Date.now(),
    ua: describeUserAgent(req?.headers?.['user-agent']) || undefined,
    ip: clientIp(req) || undefined,
  }
  saveSessions(sessions)
  res.cookie('mocky_sess', token, {
    httpOnly: true,
    sameSite: 'lax',
    // Derived from the actual connection rather than NODE_ENV: a production
    // instance reached over plain HTTP on a LAN would otherwise set a Secure
    // cookie the browser then refuses to send, and sign-in silently fails.
    //
    // `req.secure` alone was not enough. It only tells the truth when Express
    // trusts the proxy, and TRUST_PROXY is unset by default — so the deployment
    // the README recommends (Caddy/Nginx terminating TLS, plain HTTP to Mocky on
    // loopback) handed out a 90-day session cookie with no Secure flag, while
    // believing it had set one.
    secure: isHttps(req),
    maxAge: SESSION_TTL_MS,
  })
}

/**
 * Drop every session of one user, optionally sparing a single token.
 *
 * A password change that leaves the old cookies working protects nobody: the
 * whole point of changing it is to lock out a device that already holds a valid
 * session. Returns how many were revoked.
 */
function revokeSessions(userId, keepToken = null) {
  const sessions = loadSessions()
  let removed = 0
  for (const [token, s] of Object.entries(sessions)) {
    if (s?.u === userId && token !== keepToken) {
      delete sessions[token]
      removed++
    }
  }
  if (removed) saveSessions(sessions)
  return removed
}

/**
 * Any signed-in user. Routes that spend the instance's model credits, read the
 * shared image library, or delete files were mounted before this existed and
 * were reachable by anyone who could open the port.
 */
function requireUser(req, res, next) {
  const user = currentUser(req)
  if (!user) return res.status(401).json({ error: 'Not signed in.' })
  req.user = user
  next()
}

function requireAdmin(req, res, next) {
  const user = currentUser(req)
  if (!user) return res.status(401).json({ error: 'Not signed in.' })
  if ((user.role || 'user') !== 'admin') return res.status(403).json({ error: 'Admin only.' })
  req.user = user
  next()
}

// Liveness + readiness. The container healthcheck used to hit /api/config, which
// answers 200 from memory and therefore proves nothing: an instance whose data
// directory had gone read-only, or which was started without a build, reported
// itself perfectly healthy. This checks the two things that actually break.
app.get('/api/health', (req, res) => {
  const checks = { dataWritable: false, frontendBuilt: fs.existsSync(dist) }
  try {
    fs.accessSync(DATA_DIR, fs.constants.W_OK)
    checks.dataWritable = true
  } catch {
    /* reported below */
  }
  // Reported, never fatal. A full library stops new media from being stored,
  // but everything else — sign-in, projects, generation — keeps working, so
  // failing the healthcheck would restart a container that is doing its job.
  // The operator needs to SEE it coming, which is what a ratio is for.
  const storage = diskBudget.usage()
  checks.storage = {
    usedBytes: storage.bytes,
    maxBytes: storage.maxBytes,
    percent: storage.ratio == null ? null : Math.round(storage.ratio * 100),
    full: storage.ratio != null && storage.ratio >= 1,
  }
  const ok = checks.dataWritable && checks.frontendBuilt
  res.status(ok ? 200 : 503).json({
    ok,
    checks,
    // Named so an operator reading `docker inspect` output knows what to fix.
    detail: ok
      ? undefined
      : [
          !checks.dataWritable && `cannot write to ${DATA_DIR}`,
          !checks.frontendBuilt && 'dist/ is missing — run `npm run build`',
        ]
          .filter(Boolean)
          .join('; '),
  })
})

// Public config so the sign-in screen knows whether to offer registration
// and "Sign in with Dashy".
app.get('/api/config', (req, res) => {
  res.json({
    allowRegistration: loadConfig().allowRegistration !== false,
    setup: loadUsers().length === 0,
    // Public on purpose: the banner has to reach a signed-out visitor too, and
    // the only thing it says is what every refused write would say anyway.
    maintenance,
    // Public for the same reason, and written by an administrator for exactly
    // this audience. Null once it has expired.
    announcement: liveAnnouncement(loadConfig().announcement),
    sso: {
      enabled: ssoEnabled,
      dashyUrl: SSO_DASHY_URL || null,
    },
    // "Se connecter avec Kosmy Board" (server/kosmy-board.js): only whether the
    // button can work. The issuer, client and secret stay in Admin.
    kosmyBoard: { enabled: kosmyBoardSettings(loadConfig()).ready },
    // Whether an admin configured an instance-wide model (no secret exposed) —
    // lets Settings tell users their own provider fields are being overridden.
    // Per ACCOUNT, not per instance: on the free plan the model that answers is
    // the free one, and with none configured it is the person's own Settings.
    textProvider: (() => {
      const user = sessionUser(req)
      const t = textTargetFor(user)
      const insp = textTargetFor(user, 'inspiration')
      // Without the account's pick: this is what "the instance's model" means.
      const instance = textConfig.target(planOf(user) === 'free' ? 'free' : 'generation')
      const cfg = loadConfig()
      return {
        configured: Boolean(t),
        model: t ? t.model : null,
        provider: t ? t.id : null,
        // Only advertise a distinct inspiration model when it really differs.
        inspirationModel: insp && (!t || insp.model !== t.model) ? insp.model : null,
        // How much longer the browser's own stages wait for this model
        // (server/text/config.js, PATIENCE_FACTORS): 1 on a person's own key.
        patience: t?.patience || 1,
        plan: planOf(user),
        // The account's own key over the instance's model (server/own-text.js):
        // whether it is on, whether the administrator allows it, and what the
        // instance would answer instead — so Settings can offer the way back.
        own: usesOwnText(user, cfg),
        ownAllowed: ownKeysAllowed(cfg),
        // With the name and the short comment an administrator gave it
        // (Admin → Text models), so a menu can say "Sonnet — Standard".
        instance: instance
          ? { model: instance.model, provider: instance.id, ...(instance.label ? { label: instance.label } : {}), ...(instance.note ? { note: instance.note } : {}) }
          : null,
        // The models an administrator offers this account, and the one it
        // picked (null: the instance's own).
        ...(() => {
          const choices = user ? textConfig.choicesFor(user) : []
          return { choices, choice: choices.some((c) => c.id === user?.textModel) ? user.textModel : null }
        })(),
      }
    })(),
  })
})

// ---- auth routes (rate-limited against brute-force) ----
app.post('/api/register', authRateLimit(8, 60_000, 'register'), (req, res) => {
  const username = String(req.body?.username || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  if (username.length < 3) return res.status(400).json({ error: 'Username must be at least 3 characters.' })
  // The public sign-up form is the one path an attacker can reach without a
  // session, and it used to be the most lenient of the three: 6 characters here
  // against MIN_NEW_PASSWORD everywhere else. The account it creates on a fresh
  // instance is the admin.
  if (password.length < MIN_NEW_PASSWORD) {
    return res.status(400).json({ error: `Password must be at least ${MIN_NEW_PASSWORD} characters.` })
  }
  const users = loadUsers()
  const isFirst = users.length === 0
  if (!isFirst && loadConfig().allowRegistration === false) {
    return res.status(403).json({ error: 'Public sign-ups are disabled. Ask an admin to create your account.' })
  }
  if (users.some((u) => u.username === username)) return res.status(409).json({ error: 'Username already taken.' })
  // The very first account becomes the admin. Every other public sign-up is a
  // FREE account, whatever "Plan for new accounts" says (2026-12-18: "les
  // comptes d'inscription avec les inscriptions ouvertes [doivent être] des
  // comptes gratuits"). Open sign-ups are strangers; the setting is for the
  // accounts somebody vouched for — created by an administrator, or arriving
  // through an identity provider the instance trusts (Dashy, Kosmy Board).
  const user = assignNewcomerPlan(makeUser(username, password, isFirst ? 'admin' : 'user'), 'free')
  users.push(user)
  saveUsers(users)
  audit.record({ action: 'auth.register', actor: auditActor(user), detail: { first: isFirst }, ip: clientIp(req) })
  // Close the door behind the first account. Leaving public sign-ups on by
  // default meant anyone who could reach the instance made themselves an
  // account and spent the owner's model credits. The admin re-opens it from the
  // Admin screen if they actually want to invite people.
  if (isFirst) {
    try {
      saveConfig({ ...loadConfig(), allowRegistration: false })
    } catch (err) {
      console.error('mocky: could not close public sign-ups after the first account —', err.message)
    }
  }
  setSession(res, user.id, req)
  res.json({ user: publicUser(user) })
})

/**
 * The refusal of an account whose access Kosmy Board withdrew, in the language
 * the browser asked for: the sign-in box shows `error` as it is.
 */
function disabledRefusal(req) {
  const en = /^en\b/i.test(String(req?.headers?.['accept-language'] || ''))
  return {
    code: 'disabled',
    error: en
      ? 'This account is disabled: its access was withdrawn in Kosmy Board. Ask an administrator.'
      : 'Ce compte est désactivé : son accès a été retiré dans Kosmy Board. Adressez-vous à un administrateur.',
  }
}

app.post('/api/login', authRateLimit(8, 60_000, 'login'), (req, res) => {
  const username = String(req.body?.username || '').trim().toLowerCase()
  const password = String(req.body?.password || '')

  const lockedFor = accountLocked(username)
  if (lockedFor) {
    logAuth('locked', req, username)
    audit.record({ action: 'auth.locked', target: { name: username }, ip: clientIp(req) })
    res.setHeader('Retry-After', String(lockedFor))
    return res.status(429).json({
      error: `Too many failed attempts on this account. Try again in ${Math.ceil(lockedFor / 60)} minute(s).`,
    })
  }

  const user = loadUsers().find((u) => u.username === username)
  if (!user || !verifyPw(user, password)) {
    // Counted against the account even when it does not exist: otherwise the
    // response time and the lockout behaviour together say which usernames are
    // real, which is half of what a guesser is after.
    noteAuthFailure(username)
    logAuth('failure', req, username)
    audit.record({ action: 'auth.login-failed', target: { name: username }, ip: clientIp(req) })
    return res.status(401).json({ error: 'Invalid username or password.' })
  }
  clearAuthFailures(username)
  // Access withdrawn from Kosmy Board. Said only to whoever knows the password —
  // before it, a disabled account answers like any other wrong guess.
  if (user.disabled) {
    logAuth('failure', req, username)
    audit.record({ action: 'auth.login-failed', target: auditActor(user), detail: { disabled: true }, ip: clientIp(req) })
    return res.status(403).json(disabledRefusal(req))
  }
  logAuth('success', req, username)
  audit.record({ action: 'auth.login', actor: auditActor(user), ip: clientIp(req) })
  setSession(res, user.id, req)
  res.json({ user: publicUser(user) })
})

app.post('/api/logout', (req, res) => {
  const token = req.cookies?.mocky_sess
  if (token) {
    const sessions = loadSessions()
    delete sessions[token]
    saveSessions(sessions)
  }
  res.clearCookie('mocky_sess')
  res.json({ ok: true })
})

app.get('/api/me', (req, res) => {
  const user = currentUser(req)
  // 200 with null rather than 401 — the SPA polls this on every load to know
  // whether a session exists; a 401 there just adds noise to the console.
  res.json({ user: user ? publicUser(user) : null })
})

/**
 * A tab says it is open (every 30 s), or that it is closing (`pagehide`, sent
 * as a beacon). Feeds Admin → Activity; see server/admin/presence.js.
 *
 * `sessionUser`, not `currentUser`: a heartbeat is not activity, and counting it
 * as a request would make a forgotten background tab read as somebody working.
 * The limit is per address and generous on purpose — an office behind one NAT
 * is ten people with two tabs each, which is forty beats a minute.
 */
// The trace of one of the account's own generations (server/admin/runs.js).
// sessionUser, not currentUser: reading a trace is not activity (D5).
app.get('/api/runs/:id', (req, res) => {
  const user = sessionUser(req)
  if (!user) return res.status(401).json({ error: 'unauthorized' })
  const trace = runLog.get(user.id, req.params.id)
  if (!trace) return res.status(404).json({ error: 'unknown run' })
  res.json(trace)
})

app.post('/api/presence', authRateLimit(240, 60_000, 'presence'), (req, res) => {
  const user = sessionUser(req)
  if (!user) return res.status(401).end()
  const b = req.body || {}
  const tab = typeof b.tab === 'string' ? b.tab : ''
  if (b.leaving === true) presence.leave(user.id, tab)
  else presence.beat(user.id, { tab, area: b.area, visible: b.visible !== false })
  res.status(204).end()
})

// ---- account: change your own password ----
// Rate-limited like the other credential routes: the current password is a
// secret being guessed here, session or no session.
// ---- account picture ----
//
// The header showed a generic person glyph for everybody, which on a shared
// instance tells you nothing about who you are signed in as. A picture is the
// cheapest possible answer to that.
//
// Stored as a file next to the JSON stores rather than base64 inside users.json:
// that file is read on EVERY authenticated request (currentUser → loadUsers), so
// putting a few hundred kilobytes of image in it would tax every single call.
const AVATAR_DIR = path.join(DATA_DIR, 'avatars')
const ACCEPTED_AVATAR = /^image\/(jpeg|png|webp|gif|avif)$/i
/** Small on purpose: it is rendered at 24px. Anything larger is the user's photo app's problem. */
const MAX_AVATAR_BYTES = 512 * 1024

const avatarPath = (id) => path.join(AVATAR_DIR, String(id).replace(/[^a-zA-Z0-9-]/g, ''))

app.post('/api/account/avatar', requireUser, authRateLimit(20, 60_000, 'avatar'), async (req, res) => {
  const mime = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
  // An allow-list, like the image library: these bytes are served back from
  // Mocky's own origin, and SVG carries script.
  if (!ACCEPTED_AVATAR.test(mime)) {
    return res.status(415).json({ error: `Unsupported image type "${mime || 'unknown'}".` })
  }
  try {
    const buffer = await readRawBody(req, MAX_AVATAR_BYTES)
    fs.mkdirSync(AVATAR_DIR, { recursive: true })
    fs.writeFileSync(avatarPath(req.user.id), buffer, { mode: 0o600 })
    const users = loadUsers()
    const u = users.find((x) => x.id === req.user.id)
    if (!u) return res.status(404).json({ error: 'Compte introuvable.' })
    u.avatarMime = mime
    u.avatarAt = Date.now()
    saveUsers(users)
    res.json({ user: publicUser(u) })
  } catch (err) {
    res.status(err?.statusCode === 413 ? 413 : 400).json({
      error: err instanceof Error ? err.message : String(err),
    })
  }
})

app.get('/api/account/avatar', requireUser, (req, res) => {
  const users = loadUsers()
  const u = users.find((x) => x.id === req.user.id)
  if (!u?.avatarMime) return res.status(404).end()
  let bytes
  try {
    bytes = fs.readFileSync(avatarPath(u.id))
  } catch {
    return res.status(404).end()
  }
  res.setHeader('Content-Type', u.avatarMime)
  // Immutable for a day: the URL carries ?v=<avatarAt>, so a replacement is a
  // different URL and this never serves a stale face.
  res.setHeader('Cache-Control', 'private, max-age=86400')
  res.end(bytes)
})

app.delete('/api/account/avatar', requireUser, (req, res) => {
  const users = loadUsers()
  const u = users.find((x) => x.id === req.user.id)
  if (!u) return res.status(404).json({ error: 'Compte introuvable.' })
  try {
    fs.rmSync(avatarPath(u.id), { force: true })
  } catch {
    /* already gone — the record is what matters */
  }
  delete u.avatarMime
  u.avatarAt = Date.now()
  saveUsers(users)
  res.json({ user: publicUser(u) })
})

app.post('/api/account/password', requireUser, authRateLimit(8, 60_000, 'password'), (req, res) => {
  const current = String(req.body?.current || '')
  const next = String(req.body?.next || '')

  // Re-read from the store: req.user is a snapshot, and we are about to write.
  const users = loadUsers()
  const user = users.find((u) => u.id === req.user.id)
  if (!user) return res.status(404).json({ error: 'Compte introuvable.' })
  if (!user.salt || !user.hash) {
    return res.status(400).json({
      error: user.kosmySub && !user.dashySub
        ? 'Ce compte se connecte avec Kosmy Board : il n’a pas de mot de passe propre à Mocky.'
        : 'Ce compte se connecte via Dashy : le mot de passe se change côté Dashy.',
    })
  }
  if (!verifyPw(user, current)) {
    // The current password is a secret being guessed here too, session or not.
    noteAuthFailure(user.username)
    logAuth('failure', req, user.username)
    return res.status(401).json({ error: 'Mot de passe actuel incorrect.' })
  }
  if (next.length < MIN_NEW_PASSWORD) {
    return res
      .status(400)
      .json({ error: `Le nouveau mot de passe doit faire au moins ${MIN_NEW_PASSWORD} caractères.` })
  }
  if (next === current) {
    return res.status(400).json({ error: 'Le nouveau mot de passe doit être différent de l’actuel.' })
  }

  setPassword(user, next)
  saveUsers(users)
  audit.record({ action: 'account.password', actor: auditActor(user), ip: clientIp(req) })

  // Every other device is signed out, and the current session gets a brand-new
  // token rather than being spared: reusing the old one would leave the exact
  // cookie an attacker may have copied in circulation.
  revokeSessions(user.id)
  setSession(res, user.id, req)

  res.json({ ok: true, user: publicUser(user) })
})

// ---- SSO callback ("Sign in with Dashy") ----
// Dashy redirects here with ?token=<jwt>&state=<opaque>. We verify the token
// server-side (the shared secret never leaves the server), find-or-create the
// Mocky account linked to the Dashy identity, set our session cookie, and
// redirect to the SPA. The `state` is echoed back as a query param so the
// client can check it against what it stored before the redirect.
app.get('/sso/dashy/callback', (req, res, next) => {
  // The disabled check runs BEFORE the limiter. The other way round, nine hits
  // on a route that answers 404 consumed the shared budget and locked sign-in.
  if (!ssoEnabled) return res.status(404).send('SSO is not enabled')
  return authRateLimit(15, 60_000, 'sso')(req, res, next)
}, (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token : ''
  const state = typeof req.query.state === 'string' ? req.query.state : ''
  if (!token) return res.status(400).send('Missing token')

  // Our own public origin, used to validate the token's `aud` claim. SSO does
  // not switch on without it (see ssoEnabled), so there is no fallback here:
  // the previous one read the caller's Origin/Host header, which let the caller
  // pick the audience it would be checked against. In dev (Vite proxy on :8787
  // → SPA on :5173) set it to the SPA origin, e.g. http://localhost:5173.
  const expectedAudience = MOCKY_ORIGIN

  let claims
  try {
    claims = verifySsoToken(token, expectedAudience)
    consumeJti(claims.jti)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    // Send the user back to the app with an error instead of a blank page.
    const target = MOCKY_ORIGIN || '/'
    const u = new URL(target.startsWith('http') ? target : `${expectedAudience}${target}`)
    u.searchParams.set('sso', 'error')
    u.searchParams.set('reason', msg)
    return res.redirect(302, u.toString())
  }

  // Signing in is allowed during maintenance; CREATING an account is not, and
  // this is the one GET that creates one, so the method rule cannot see it.
  if (maintenance.on && !loadUsers().some((u) => u.dashySub === claims.sub)) {
    const u = new URL(MOCKY_ORIGIN)
    u.searchParams.set('sso', 'error')
    u.searchParams.set('reason', 'maintenance')
    return res.redirect(302, u.toString())
  }
  // Access withdrawn from Kosmy Board closes every door, Dashy's included.
  if (loadUsers().some((u) => u.dashySub === claims.sub && u.disabled)) {
    const u = new URL(MOCKY_ORIGIN)
    u.searchParams.set('sso', 'error')
    u.searchParams.set('reason', 'disabled')
    return res.redirect(302, u.toString())
  }
  const user = findOrCreateSsoUser(claims)
  audit.record({ action: 'auth.sso', actor: auditActor(user), ip: clientIp(req) })
  setSession(res, user.id, req)

  // Redirect to the SPA. In production we serve it ourselves; in dev the Vite
  // proxy keeps everything same-origin, so '/' is correct in both cases.
  const dest = new URL(MOCKY_ORIGIN && MOCKY_ORIGIN.startsWith('http') ? MOCKY_ORIGIN : `${expectedAudience}/`)
  dest.pathname = '/'
  dest.searchParams.set('sso', 'ok')
  if (state) dest.searchParams.set('state', state)
  res.redirect(302, dest.toString())
})

// ---- "Se connecter avec Kosmy Board" (OpenID Connect) ----
// /auth/kosmy-board/login and /callback (the Kosmy convention), the account's
// link / unlink, and Admin's settings. See server/kosmy-board.js.
// One OpenID Connect client for sign-in AND the Board's admin: one discovery and
// JWKS cache, cleared by both when the settings change.
const kosmyOidc = createOidcClient()
/** The redirect URI must be exactly the one given to the Board: MOCKY_ORIGIN when set. */
const kosmyBaseUrl = (req) => MOCKY_ORIGIN || `${req.protocol}://${req.get('host')}`
app.use(
  createKosmyBoardRoutes({
    loadConfig,
    saveConfig,
    loadUsers,
    saveUsers,
    sessionUser,
    setSession,
    requireUser,
    requireAdmin,
    verifyPw,
    accountLocked,
    noteAuthFailure,
    clearAuthFailures,
    logAuth,
    audit,
    auditActor,
    clientIp,
    authRateLimit,
    publicUser,
    assignNewcomerPlan,
    isMaintenance: () => maintenance.on,
    isHttps,
    baseUrl: kosmyBaseUrl,
    originSet: () => Boolean(MOCKY_ORIGIN),
    // `kosmy_board_access` in the ID token (server/board-admin/users.js).
    // `boardUsers` is created at the end of this file; sign-in only runs later.
    applyBoardAccess: (claims, req) => boardUsers.provisionAtLogin(claims, req),
    oidc: kosmyOidc,
  }),
)

// ---- admin routes ----
/**
 * What Admin → Accounts edits: sign-ups, the plan newcomers start on, and the
 * reading administrator's own test switch (`testPlan`, server/plan.js).
 */
const adminConfigView = (cfg, admin) => ({
  allowRegistration: cfg.allowRegistration !== false,
  freePlan: { ...freePlanSettings(cfg), modelConfigured: Boolean(textConfig.target('free')) },
  // What each plan may spend a day, a week and a month, in dollars; 0 is no limit.
  spendLimits: spendLimitSettings(cfg),
  testPlan: planOf(admin),
  ownKeys: ownKeysAllowed(cfg),
  libre: { access: libreAccess(cfg) },
  storage: accountStorage(cfg),
})

app.get('/api/admin/config', requireAdmin, (req, res) => {
  res.json(adminConfigView(loadConfig(), req.user))
})

/*
 * Admin's actions, one function each, called by Admin's own route AND by the
 * Board's admin (server/board-admin/): the same checks, the same side effects
 * and the same audit line, whichever screen asked. `by` is who acts and from
 * where — `{ user, ip }`, plus `detail` for what the audit line should add
 * (the Board's `via`). Each answers `{ status, body, code }`: the route sends
 * `body` exactly as it always did, and `code` is what the Board turns into a
 * sentence in the reader's language.
 */
const auditDetail = (by, detail) => (by.detail ? { ...(detail || {}), ...by.detail } : detail)
const byOf = (req) => ({ user: req.user, ip: clientIp(req) })
const sendOp = (res, out) => res.status(out.status || 200).json(out.body)

/** Sign-ups, personal keys, the free plan: Admin → Accounts. */
function updateAdminConfig(by, body) {
  const cfg = loadConfig()
  if (typeof body?.allowRegistration === 'boolean') {
    cfg.allowRegistration = body.allowRegistration
    audit.record({
      action: 'config.registration',
      actor: auditActor(by.user),
      detail: auditDetail(by, { allowRegistration: cfg.allowRegistration }),
      ip: by.ip,
    })
  }
  if (typeof body?.ownKeys === 'boolean') {
    cfg.ownKeys = body.ownKeys
    audit.record({
      action: 'config.ownKeys',
      actor: auditActor(by.user),
      detail: auditDetail(by, { ownKeys: cfg.ownKeys }),
      ip: by.ip,
    })
  }
  if (body?.freePlan && typeof body.freePlan === 'object') {
    cfg.freePlan = mergeFreePlanSettings(cfg.freePlan, body.freePlan)
    const saved = freePlanSettings(cfg)
    audit.record({
      action: 'config.freePlan',
      actor: auditActor(by.user),
      detail: auditDetail(by, { newAccounts: saved.newAccounts, dailyLimit: saved.dailyLimit }),
      ip: by.ip,
    })
  }
  if (body?.spendLimits && typeof body.spendLimits === 'object') {
    cfg.spendLimits = mergeSpendLimits(cfg.spendLimits, body.spendLimits)
    audit.record({
      action: 'config.spendLimits',
      actor: auditActor(by.user),
      // One short string per plan, "day/week/month": the log keeps flat facts
      // (server/admin/audit.js), and three figures read better together.
      detail: auditDetail(
        by,
        Object.fromEntries(PLANS.map((plan) => [plan, SPEND_PERIODS.map((k) => cfg.spendLimits[plan][k]).join('/')])),
      ),
      ip: by.ip,
    })
  }
  const libre = cleanLibreAccess(body?.libre?.access)
  if (libre) {
    cfg.libre = { ...(cfg.libre || {}), access: libre }
    audit.record({
      action: 'config.libre',
      actor: auditActor(by.user),
      // How many, never who: the list is the admin's to read in the page.
      detail: auditDetail(by, { mode: libre.mode, accounts: libre.userIds.length }),
      ip: by.ip,
    })
  }
  const storage = body?.storage === undefined ? null : cleanAccountStorage(body.storage)
  if (body?.storage !== undefined && !storage) {
    return { status: 400, body: { error: 'The allowance is a whole number of megabytes, 0 for no limit.' }, code: 'storage.invalid' }
  }
  if (storage) {
    cfg.storage = { ...(cfg.storage || {}), ...storage }
    audit.record({
      action: 'config.storage',
      actor: auditActor(by.user),
      detail: auditDetail(by, { perAccountMb: storage.perAccountMb }),
      ip: by.ip,
    })
  }
  saveConfig(cfg)
  return { status: 200, body: adminConfigView(cfg, by.user) }
}

app.put('/api/admin/config', requireAdmin, (req, res) => {
  sendOp(res, updateAdminConfig(byOf(req), req.body))
})

/*
 * An administrator tries another plan on THEIR OWN account: the free model,
 * the daily limit, the closed generators and the composer a free account gets
 * — or the models and the spending limits of a Standard one — so a plan can be
 * judged in the conditions it will serve in. Only the caller's own record,
 * never someone else's — moving another account between plans is
 * `/api/admin/users/:id/plan`, and an administrator stays out of it. Admin
 * rights are untouched: the switch is reached from Admin, and Admin is where
 * it is turned back to Plus.
 */
app.put('/api/admin/test-plan', requireAdmin, (req, res) => {
  const plan = req.body?.plan
  if (!PLANS.includes(plan)) return res.status(400).json({ error: 'Unknown plan.' })
  const users = loadUsers()
  const me = users.find((u) => u.id === req.user.id)
  if (!me) return res.status(404).json({ error: 'No such account.' })
  if (TEST_PLANS.includes(plan)) me.testPlan = plan
  else delete me.testPlan
  saveUsers(users)
  audit.record({ action: 'account.testPlan', actor: auditActor(me), detail: { plan }, ip: clientIp(req) })
  res.json({ user: publicUser(me) })
})

/*
 * Move one account between plans. An administrator is on Plus and nothing else
 * (server/plan.js says why), so asking for another is a 400 rather than a
 * write that `planOf` would silently ignore. Takes effect on the account's
 * next request: every gate reads the stored account, nothing is cached in a
 * session.
 */
function setUserPlan(by, id, plan) {
  if (!PLANS.includes(plan)) return { status: 400, code: 'plan', body: { error: 'Unknown plan.' } }
  const users = loadUsers()
  const user = users.find((u) => u.id === id)
  if (!user) return { status: 404, code: 'not_found', body: { error: 'No such account.' } }
  if ((user.role || 'user') === 'admin' && plan !== 'plus') {
    return { status: 400, code: 'admin-free', body: { error: 'An administrator is always on the Plus plan.' } }
  }
  setPlanOn(user, plan)
  saveUsers(users)
  audit.record({ action: 'user.plan', actor: auditActor(by.user), target: auditActor(user), detail: auditDetail(by, { plan }), ip: by.ip })
  return { status: 200, body: { user: { id: user.id, username: user.username, plan: planOf(user) } } }
}

app.put('/api/admin/users/:id/plan', requireAdmin, (req, res) => {
  sendOp(res, setUserPlan(byOf(req), req.params.id, req.body?.plan))
})

/*
 * One account's OWN spending limits, over its plan's (server/plan.js). The body
 * names the periods to change: a number sets one (0: no limit for this
 * account), `null` hands it back to the plan. An administrator's own account
 * can have them too — the keys are theirs, and so is the invoice.
 */
function setUserSpendLimits(by, id, body) {
  const patch = body?.limits
  if (!patch || typeof patch !== 'object') return { status: 400, code: 'limits', body: { error: 'Expected limits.' } }
  const users = loadUsers()
  const user = users.find((u) => u.id === id)
  if (!user) return { status: 404, code: 'not_found', body: { error: 'No such account.' } }
  const next = { ...(cleanUserSpendLimits(user.spendLimits) || {}) }
  for (const k of SPEND_PERIODS) {
    if (!(k in patch)) continue
    if (patch[k] === null || patch[k] === '') {
      delete next[k]
      continue
    }
    const one = cleanUserSpendLimits({ [k]: patch[k] })
    if (!one) return { status: 400, code: 'limits', body: { error: 'A limit is an amount in dollars, 0 for none.' } }
    next[k] = one[k]
  }
  const clean = cleanUserSpendLimits(next)
  if (clean) user.spendLimits = clean
  else delete user.spendLimits
  saveUsers(users)
  audit.record({
    action: 'user.spendLimits',
    actor: auditActor(by.user),
    target: auditActor(user),
    // "-" for a period left to the plan: an absent key would read as "unchanged".
    detail: auditDetail(by, Object.fromEntries(SPEND_PERIODS.map((k) => [k, clean?.[k] ?? '-']))),
    ip: by.ip,
  })
  return { status: 200, body: { user: { id: user.id, username: user.username, spendLimits: clean } } }
}

app.put('/api/admin/users/:id/spend-limits', requireAdmin, (req, res) => {
  sendOp(res, setUserSpendLimits(byOf(req), req.params.id, req.body))
})

/*
 * The galleries Muse reads for inspiration (server/muse/inspire/source-store.js).
 * Shipped as a file in the repository until an administrator edits them; Reset
 * goes back to that file, so improved defaults still reach an instance that
 * never touched the list.
 */
app.get('/api/admin/muse/sources', requireAdmin, (req, res) => {
  res.json(muse.sources.view())
})

app.put('/api/admin/muse/sources', requireAdmin, (req, res) => {
  if (!Array.isArray(req.body?.sources)) return res.status(400).json({ error: 'Expected a list of sources.' })
  try {
    const view = muse.sources.save(req.body.sources)
    audit.record({ action: 'config.museSources', actor: auditActor(req.user), detail: { sources: view.sources.length }, ip: clientIp(req) })
    res.json(view)
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

/*
 * Can Mocky read this site? One address, past the cache, no model call: what
 * the panel's "Check" button asks of each gallery (fetcher.js, `probe`).
 */
app.post('/api/admin/muse/sources/check', requireAdmin, async (req, res) => {
  const url = typeof req.body?.url === 'string' ? req.body.url.trim().slice(0, 2048) : ''
  if (!/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'An http(s) address is required.' })
  res.json(await muse.fetcher.probe(url))
})

app.delete('/api/admin/muse/sources', requireAdmin, (req, res) => {
  const view = muse.sources.reset()
  audit.record({ action: 'config.museSources', actor: auditActor(req.user), detail: { reset: true }, ip: clientIp(req) })
  res.json(view)
})

/**
 * What `user` may spend and has spent, for its own eyes: only the periods that
 * HAVE a limit, so an account with none learns nothing about what it costs —
 * the ledger is the administrator's, and a figure shown here is one the person
 * needs in order to understand a refusal. Null when no period is limited.
 */
function accountSpendView(user) {
  const limits = spendLimitsFor(user, loadConfig())
  const limited = SPEND_PERIODS.filter((k) => limits[k] > 0)
  if (!limited.length) return null
  const spent = spend.spentBy(user.id)
  return Object.fromEntries(limited.map((k) => [k, { limit: limits[k], spent: Math.round(spent[k] * 100) / 100 }]))
}

/**
 * The plan as its account sees it: its name, what it may still spend where an
 * administrator set a limit and — on the free plan — which model answers and
 * how much of the day is left.
 */
app.get('/api/account/plan', requireUser, (req, res) => {
  const plan = planOf(req.user)
  // Only when the instance's model answers: on its own key nothing is counted.
  const spendView = textTargetFor(req.user) || decisionTargetFor(req.user) ? accountSpendView(req.user) : null
  if (plan !== 'free') return res.json({ plan, spend: spendView })
  const target = textTargetFor(req.user)
  const { dailyLimit } = freePlanSettings(loadConfig())
  res.json({
    plan,
    spend: spendView,
    model: target ? target.model : null,
    dailyLimit,
    used: freeQuota.usage(req.user.id).generations,
  })
})

/**
 * The free plan's welcome has been read (see `freeNotice` on the public
 * account). Idempotent, and for the caller's own record only.
 */
app.post('/api/account/free-notice', requireUser, (req, res) => {
  const users = loadUsers()
  const me = users.find((u) => u.id === req.user.id)
  if (!me) return res.status(404).json({ error: 'No such account.' })
  if (!me.freeNoticeAt) {
    me.freeNoticeAt = Date.now()
    saveUsers(users)
  }
  res.json({ ok: true })
})

/**
 * The account's text provider: the instance's model, or its own key
 * (server/own-text.js). `{ own: true, provider, model }` opts in and keeps the
 * declared provider and model current — Settings sends it again whenever they
 * change; `{ own: false }` goes back. The key is never part of it.
 *
 * Not audited: it is a person's own setting, like the MCP engine
 * (server/mcp/prefs.js), and an administrator sees its effect in the accounts
 * list and in the activity rather than in the log of what was administered.
 */
app.put('/api/account/text-source', requireUser, (req, res) => {
  const users = loadUsers()
  const me = users.find((u) => u.id === req.user.id)
  if (!me) return res.status(404).json({ error: 'No such account.' })
  if (req.body?.own === true) {
    if (!ownKeysAllowed(loadConfig())) {
      return res
        .status(403)
        .json({ code: 'own-keys-closed', error: 'The administrator does not allow personal API keys on this instance.' })
    }
    const own = cleanOwnText(req.body)
    if (!own) return res.status(400).json({ error: 'Unknown provider.' })
    me.ownText = own
  } else if (req.body?.own === false) {
    delete me.ownText
  } else {
    return res.status(400).json({ error: 'Expected own: true or false.' })
  }
  saveUsers(users)
  res.json({ own: Boolean(me.ownText) })
})

/**
 * The model this account picks among those it is offered, or null for the
 * instance's own. Picking one leaves the account's own key behind: the three
 * are one choice, drawn as one list in Settings.
 */
app.put('/api/account/text-model', requireUser, (req, res) => {
  const id = req.body?.id
  if (id !== null && typeof id !== 'string') return res.status(400).json({ error: 'Expected a model id, or null.' })
  const users = loadUsers()
  const me = users.find((u) => u.id === req.user.id)
  if (!me) return res.status(404).json({ error: 'No such account.' })
  if (id !== null && !textConfig.choiceFor(me, id)) {
    return res.status(403).json({ code: 'no-access', error: 'This model is not offered to your account.' })
  }
  if (id === null) delete me.textModel
  else me.textModel = id
  delete me.ownText
  saveUsers(users)
  res.json({ choice: id })
})

/** Admin's account list — never a password, a hash or a key. */
function adminUserList() {
  const cfg = loadConfig()
  return loadUsers().map((u) => ({
    id: u.id,
    username: u.username,
    role: u.role || 'user',
    plan: planOf(u),
    createdAt: u.createdAt,
    // Lets the admin list show which accounts still owe a password change.
    mustChangePassword: Boolean(u.mustChangePassword),
    // SSO-only accounts have no local password to reset.
    sso: Boolean(u.dashySub) && !u.salt && !u.hash,
    // Linked to Kosmy Board (server/kosmy-board.js).
    kosmyBoard: Boolean(u.kosmySub),
    hasPassword: Boolean(u.salt && u.hash),
    // Access withdrawn from Kosmy Board: kept, signed out, and unable to sign in.
    disabled: Boolean(u.disabled),
    // "API perso": the provider and model this account declared for its own
    // key — never the key, which the server does not have.
    ownText: ownTextView(u, cfg),
    // The account's own spending limits, where it overrides its plan's.
    spendLimits: cleanUserSpendLimits(u.spendLimits),
  }))
}

app.get('/api/admin/users', requireAdmin, (req, res) => {
  res.json({ users: adminUserList() })
})

/**
 * Who is using the instance, and how much of it.
 *
 * Separate from GET /api/admin/users because it costs something: it parses
 * every user's projects blob — the one thing the server otherwise treats as an
 * opaque string — and walks a directory per scroll sequence. Folding that into
 * the account list would make opening the Admin tab pay for it whether or not
 * anyone looked.
 *
 * The reply is deliberately not a single number per person: see server/usage.js
 * for why deduplicated media is split between its owners and why anything
 * generated before ownership was recorded gets its own line instead of a guess.
 */
/**
 * What the models cost (server/admin/spend.js), as folded lines with names put
 * back on them: the account's, and the project's as it is called NOW — read
 * from the account's own data, so a renamed project shows its new name and a
 * deleted one says so. `days` = 0 is everything. Grouping and sorting are the
 * panel's: the lines are few (one per day × account × project × model).
 */
function spendReport(daysAsked) {
  const days = Math.max(0, Math.min(3660, Math.floor(Number(daysAsked ?? 30)) || 0))
  const since = days ? dayOf(new Date(Date.now() - (days - 1) * 86_400_000)) : ''
  const prices = spend.prices()
  const usernames = new Map(loadUsers().map((u) => [u.id, u.username]))
  const projectsOf = new Map()
  const projectOf = (userId, projectId) => {
    if (!projectsOf.has(userId)) {
      let list = []
      try {
        const raw = readJson(userDataFile(userId), { projects: null }).projects
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
        if (Array.isArray(parsed)) list = parsed
      } catch {
        /* unreadable: names unknown */
      }
      projectsOf.set(userId, new Map(list.map((p) => [p?.id, p])))
    }
    const p = projectsOf.get(userId).get(projectId)
    return p ? { name: String(p.name || ''), deleted: Boolean(p.deletedAt) } : null
  }
  const entries = spend.entries(since).map((e) => {
    const priced = costOf(e, prices)
    const project = e.p ? projectOf(e.u, e.p) : null
    return {
      day: e.d,
      userId: e.u,
      username: usernames.get(e.u) ?? null,
      projectId: e.p || null,
      project: project ? project.name : null,
      projectDeleted: project ? project.deleted : Boolean(e.p),
      provider: e.prov,
      source: e.src,
      model: e.m,
      calls: e.n || 0,
      input: e.in || 0,
      output: e.out || 0,
      cost: priced.cost,
      reported: e.costN || 0,
      unpriced: priced.unpriced,
      estimated: e.estN || 0,
    }
  })
  return { since, entries, prices }
}

app.get('/api/admin/spend', requireAdmin, (req, res) => {
  res.json(spendReport(req.query.days))
})

/** The price table: dollars per million tokens, per model, for calls whose provider reported none. */
app.put('/api/admin/spend/prices', requireAdmin, (req, res) => {
  if (!req.body?.prices || typeof req.body.prices !== 'object') return res.status(400).json({ error: 'Expected prices.' })
  try {
    const prices = spend.setPrices(req.body.prices)
    audit.record({ action: 'config.prices', actor: auditActor(req.user), detail: { models: Object.keys(prices).length }, ip: clientIp(req) })
    res.json({ prices })
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

/**
 * Fill the price table from the providers that publish their prices
 * (server/admin/prices.js): every model the instance has called, and every
 * model a profile names, so a price can be in place before the first call. A
 * price someone TYPED is never overwritten — a negotiated rate is exactly what a
 * public catalogue does not know; a price fetched before is refreshed.
 */
async function importPrices(by) {
  try {
    const { credentials, models } = configuredProviders(textConfig.get())
    const wanted = new Map()
    const want = (provider, model) => {
      if (provider && model && provider !== 'unknown' && model !== 'unknown') wanted.set(priceKey(provider, model), { provider, model })
    }
    for (const e of spend.entries('')) if (e.src === 'instance') want(e.prov, e.m)
    for (const m of models) want(m.provider, m.model)
    const { found, report } = await fetchPrices({ wanted: [...wanted.values()], credentials })
    const prices = spend.prices()
    const at = Date.now()
    let imported = 0
    for (const [key, price] of Object.entries(found)) {
      if (prices[key] && !prices[key].source) {
        const line = report.find((r) => priceKey(r.provider, r.model) === key)
        if (line) line.status = 'kept-manual'
        continue
      }
      prices[key] = { ...price, at }
      imported++
    }
    const saved = spend.setPrices(prices)
    audit.record({
      action: 'config.prices',
      actor: auditActor(by.user),
      detail: auditDetail(by, { models: Object.keys(saved).length, imported }),
      ip: by.ip,
    })
    return { status: 200, body: { prices: saved, report }, imported }
  } catch (err) {
    return { status: 500, code: 'failed', body: { error: err instanceof Error ? err.message : String(err) } }
  }
}

app.post('/api/admin/spend/prices/import', requireAdmin, async (req, res) => {
  sendOp(res, await importPrices(byOf(req)))
})

app.get('/api/admin/usage', requireAdmin, (req, res) => {
  try {
    res.json({
      ...collectUsage({
        dataDir: DATA_DIR,
        users: loadUsers(),
        images: images.library,
        videos: videos.library,
        videoExports,
        instance: diskBudget.usage(),
      }),
      // The figure each account's projects are held to (server/account-storage.js).
      allowance: allowanceBytes(loadConfig()),
    })
  } catch (err) {
    // A report is not worth a 500 on the Admin screen: the account list beside
    // it still works, and the panel degrades to "usage unavailable".
    res.status(200).json({
      users: [],
      unattributed: { bytes: 0, count: 0 },
      instance: null,
      error: err instanceof Error ? err.message : String(err),
    })
  }
})

function createUserAccount(by, body) {
  const username = String(body?.username || '').trim().toLowerCase()
  const password = String(body?.password || '')
  const role = body?.role === 'admin' ? 'admin' : 'user'
  const mustChangePassword = body?.mustChangePassword === true
  if (username.length < 3) {
    return { status: 400, code: 'username', body: { error: 'Le nom d’utilisateur doit faire au moins 3 caractères.' } }
  }
  // Stricter than public sign-up (6) on purpose: this password is chosen by
  // someone other than its owner and travels through a chat or a sticky note.
  if (password.length < MIN_NEW_PASSWORD) {
    return {
      status: 400,
      code: 'password',
      body: { error: `Le mot de passe doit faire au moins ${MIN_NEW_PASSWORD} caractères.` },
    }
  }
  const users = loadUsers()
  if (users.some((u) => u.username === username)) {
    return { status: 409, code: 'taken', body: { error: 'Ce nom d’utilisateur est déjà pris.' } }
  }
  // The form says which plan; without one, the newcomers' default applies.
  const plan = PLANS.includes(body?.plan) ? body.plan : undefined
  const user = assignNewcomerPlan(makeUser(username, password, role, mustChangePassword), plan)
  users.push(user)
  saveUsers(users)
  audit.record({
    action: 'user.create',
    actor: auditActor(by.user),
    target: auditActor(user),
    // `mustChange`, not `mustChangePassword`: the audit log drops any key that
    // contains "pass", and this one is a yes/no, not a secret.
    detail: auditDetail(by, { role, mustChange: mustChangePassword, plan: planOf(user) }),
    ip: by.ip,
  })
  return {
    status: 200,
    body: {
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        plan: planOf(user),
        mustChangePassword: Boolean(user.mustChangePassword),
      },
    },
  }
}

app.post('/api/admin/users', requireAdmin, (req, res) => {
  sendOp(res, createUserAccount(byOf(req), req.body))
})

// ---- admin: reset a user's password ----
// No confirmation by the admin's own password, on purpose: an admin who can
// already DELETE the account and everything in it gains nothing from a second
// prompt here — it only makes helping a locked-out colleague slower.
function resetUserPassword(by, id, body) {
  const password = String(body?.password || '')
  const mustChange = body?.mustChange === true
  if (password.length < MIN_NEW_PASSWORD) {
    return {
      status: 400,
      code: 'password',
      body: { error: `Le mot de passe doit faire au moins ${MIN_NEW_PASSWORD} caractères.` },
    }
  }
  const users = loadUsers()
  const user = users.find((u) => u.id === id)
  if (!user) return { status: 404, code: 'not_found', body: { error: 'Compte introuvable.' } }

  setPassword(user, password)
  if (mustChange) user.mustChangePassword = true
  saveUsers(users)
  audit.record({
    action: 'user.password-reset',
    actor: auditActor(by.user),
    target: auditActor(user),
    detail: auditDetail(by, { mustChange }),
    ip: by.ip,
  })

  // The target is signed out everywhere — a reset exists precisely for accounts
  // that may be compromised. Whether a fresh cookie goes back is the caller's
  // (`self`): Admin hands one to an admin resetting their own password, the
  // Board has no browser to hand it to.
  revokeSessions(user.id)
  return {
    status: 200,
    self: user.id === by.user.id,
    body: {
      ok: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role || 'user',
        mustChangePassword: Boolean(user.mustChangePassword),
      },
    },
  }
}

app.put('/api/admin/users/:id/password', requireAdmin, (req, res) => {
  const out = resetUserPassword(byOf(req), req.params.id, req.body)
  // An admin resetting their own password gets a fresh cookie instead of being
  // bounced to the sign-in screen; the old tokens die either way.
  if (out.self) setSession(res, req.user.id, req)
  sendOp(res, out)
})

// ---- admin: image-generation provider ----
// Lets an admin swap Pollinations for their own provider (OpenAI-compatible,
// Cloudflare Workers AI, or a local Automatic1111/Forge endpoint). Secrets are
// stored server-side and never sent back to the browser (see publicView()).
app.get('/api/admin/images/config', requireAdmin, (req, res) => {
  res.json(images.configStore.publicView())
})

/**
 * The field NAMES a configuration change touched, never their values: the body
 * of these PUTs carries provider keys. One level down as well, because the
 * image config is grouped by profile ("content.apiKey").
 */
function changedFields(body) {
  if (!body || typeof body !== 'object') return []
  const out = []
  for (const [k, v] of Object.entries(body)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) for (const k2 of Object.keys(v)) out.push(`${k}.${k2}`)
    else out.push(k)
  }
  return out.slice(0, 20)
}

app.put('/api/admin/images/config', requireAdmin, (req, res) => {
  images.configStore.update(req.body || {})
  audit.record({
    action: 'config.images',
    actor: auditActor(req.user),
    detail: { fields: changedFields(req.body) },
    ip: clientIp(req),
  })
  images.reload() // swap providers + re-pace the queue immediately
  res.json(images.configStore.publicView())
})

// Neighbourhood plans (server/places/index.js): a switch and the two
// OpenStreetMap services it asks. Nothing in it is a secret, so the view is the
// record itself; the audit still names the fields and never their values.
app.get('/api/admin/places/config', requireAdmin, (req, res) => {
  res.json(places.config())
})
app.put('/api/admin/places/config', requireAdmin, (req, res) => {
  const next = places.setConfig(req.body || {})
  audit.record({
    action: 'config.places',
    actor: auditActor(req.user),
    detail: { fields: changedFields(req.body) },
    ip: clientIp(req),
  })
  res.json(next)
})

// Really generates a small throwaway image (not stored) to prove the provider
// works end-to-end. Can test a provider before selecting it via ?provider=.
app.post('/api/admin/images/test', requireAdmin, async (req, res) => {
  const id = typeof req.body?.provider === 'string' ? req.body.provider : undefined
  const profile = req.body?.profile === 'inspiration' || req.body?.profile === 'edit' ? req.body.profile : 'content'
  res.json(await images.testProvider(id, profile))
})

// Cuts a small throwaway picture out, so an administrator knows the background
// remover answers before anybody counts on it.
app.post('/api/admin/images/cutout-test', requireAdmin, async (req, res) => {
  try {
    const status = await images.cutout.status()
    if (!status.dedicated) return res.json({ ok: false, error: 'Aucun modèle de détourage enregistré.' })
    const out = await images.cutout.run(sampleSourceImage())
    res.json({ ok: true, bytes: out.buffer.length })
  } catch (err) {
    res.json({ ok: false, error: err instanceof Error ? err.message : String(err) })
  }
})

// Proves a stock-footage key works with one real search. Nothing is stored —
// and the answer is the count, so the admin sees the key is not merely
// accepted but actually returning footage.
app.post('/api/admin/videos/stock-test', requireAdmin, async (req, res) => {
  const provider = String(req.body?.provider || '')
  try {
    const out = await videos.stock.search(provider, 'nature')
    res.json({ ok: true, count: out.results.length })
  } catch (err) {
    res.json({ ok: false, error: err instanceof Error ? err.message : String(err) })
  }
})

// ---- vision capability of the active text model ----
// Muse's "image as inspiration" mode only works if the model accepts images.
// Uses the instance provider when configured, else the credentials the browser
// sends (same headers as /__provider). Results are cached per model server-side.
app.post('/api/text/vision', requireUser, authRateLimit(20, 60_000, 'vision'), async (req, res) => {
  const { probeVision, browserVisionTarget } = await import('./text/vision.js')
  // The inspiration IMAGE is attached to the generation request (that's the model
  // that must "see" it), so 'generation' is the profile that matters here. The
  // inspiration profile can be probed explicitly.
  const profile = req.body?.profile === 'inspiration' ? 'inspiration' : 'generation'
  let target = textTargetFor(req.user, profile)
  if (!target) {
    const browser = browserVisionTarget(req)
    if (!browser) return res.json({ vision: false, error: 'Aucun modèle configuré.' })
    // This route takes a base URL straight from a request header and then makes
    // the server fetch it — the same shape as /__provider, but it was the one
    // path that never ran the SSRF guard, and probeVision echoes back up to 400
    // characters of the response body. That made it a readable port scanner.
    try {
      await assertSafeTargetResolved(`${browser.baseUrl}/api/chat`)
    } catch (err) {
      return res.status(400).json({ vision: false, error: err instanceof Error ? err.message : String(err) })
    }
    target = browser
  }
  res.json({ ...(await probeVision(target, { force: req.body?.force === true })), model: target.model })
})

// ---- admin: text (LLM) provider ----
app.get('/api/admin/text/config', requireAdmin, (req, res) => {
  res.json(textConfig.publicView())
})

app.put('/api/admin/text/config', requireAdmin, (req, res) => {
  textConfig.update(req.body || {})
  audit.record({
    action: 'config.text',
    actor: auditActor(req.user),
    detail: { fields: changedFields(req.body) },
    ip: clientIp(req),
  })
  res.json(textConfig.publicView())
})

/** What the administrator's Test and model list are about: a profile, or one of the models on offer. */
const adminTextTarget = (body, profile) => (typeof body?.choice === 'string' ? textConfig.choice(body.choice) : textConfig.target(profile))

// Sends a tiny real prompt through the configured provider (via the same
// dialect translation the app uses) so an admin knows it truly works.
app.post('/api/admin/text/test', requireAdmin, async (req, res) => {
  const profile = TEXT_PROFILES.includes(req.body?.profile) ? req.body.profile : 'generation'
  const target = adminTextTarget(req.body, profile)
  if (!target) return res.json({ ok: false, error: 'Aucun fournisseur configuré.' })
  try {
    const { buildUpstream, fromOpenAiResponse } = await import('./text/dialect.js')
    const body = Buffer.from(
      JSON.stringify({
        model: target.model,
        stream: false,
        messages: [{ role: 'user', content: 'Reply with the single word: ok' }],
        // Generous budget on purpose: reasoning models spend tokens thinking
        // before emitting any visible content, so a tight cap returns an empty
        // string and looks like a success when it is not.
        options: { num_predict: 512, temperature: 0 },
      }),
    )
    const plan = buildUpstream(target, '/api/chat', body)
    const upstream = await fetch(plan.url, { method: 'POST', headers: plan.headers, body: plan.body })
    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => '')
      // The most common misconfiguration by far: an IMAGE model id pasted into
      // the text field (fal sells both under one key). The provider answers a
      // bare "is not a valid model ID", which explains nothing on its own.
      if (looksLikeImageModel(target.model)) {
        return res.json({
          ok: false,
          error: `« ${target.model} » est un modèle d’IMAGES, pas un modèle de texte. Ce champ attend un LLM (ex. openai/gpt-4o-mini, google/gemini-2.5-flash, qwen/qwen3.5-flash-02-23). Pour générer des images, allez dans Admin → Images.`,
        })
      }
      return res.json({ ok: false, error: `HTTP ${upstream.status}${detail ? `: ${detail.slice(0, 200)}` : ''}` })
    }
    const json = await upstream.json()
    const shaped = plan.translate ? fromOpenAiResponse(json) : json
    const reply = String(shaped?.message?.content ?? '').trim()
    const base = { provider: target.id, model: target.model, profile }

    if (reply) return res.json({ ...base, ok: true, reply: reply.slice(0, 120) })

    // HTTP 200 with no visible text is NOT a success: the model would produce
    // empty screens. Explain the two cases we can actually distinguish.
    const choice = json?.choices?.[0]
    const finish = choice?.finish_reason
    const thought = choice?.message?.reasoning_content || choice?.message?.reasoning
    const why = thought
      ? 'ce modèle « réfléchit » avant de répondre et n’a pas produit de texte visible'
      : finish === 'length'
        ? 'la réponse a été coupée par la limite de tokens'
        : 'le modèle a renvoyé un contenu vide'
    res.json({
      ...base,
      ok: false,
      error: `Connexion OK, mais aucune réponse texte (${why}${finish ? `, finish_reason: ${finish}` : ''}). Essayez un modèle non-« reasoning » — les écrans seraient vides avec celui-ci.`,
    })
  } catch (err) {
    res.json({ ok: false, error: err instanceof Error ? err.message : String(err) })
  }
})

/**
 * What models this key can actually reach.
 *
 * The model was a free-text field, so every provider change meant leaving the
 * app to look up an id, and a typo came back as a bare "is not a valid model
 * ID". Every piece needed for this already existed — `buildUpstream` maps
 * /api/tags to /v1/models, `fromOpenAiModels` reshapes the answer — and because
 * it goes through the dialect it works for every provider at once, including
 * one an admin wired up by hand through "OpenAI compatible".
 */
app.post('/api/admin/text/models', requireAdmin, authRateLimit(20, 60_000, 'text-models'), async (req, res) => {
  const profile = TEXT_PROFILES.includes(req.body?.profile) ? req.body.profile : 'generation'
  const target = adminTextTarget(req.body, profile)
  // The listing runs against the SAVED configuration — the key never travels in
  // this request. Say so, or "no provider configured" reads as a bug when the
  // admin has just typed a key and not pressed Save.
  if (!target) {
    return res.json({
      ok: false,
      error: 'Enregistrez d’abord le fournisseur et sa clé : la liste est demandée avec la configuration sauvegardée.',
    })
  }
  try {
    const { buildUpstream, fromOpenAiModels } = await import('./text/dialect.js')
    const plan = buildUpstream(target, '/api/tags', undefined)
    // A listing is a cheap GET; it must not be able to hang the Admin screen.
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 15_000)
    let upstream
    try {
      upstream = await fetch(plan.url, { method: 'GET', headers: plan.headers, signal: ctrl.signal })
    } finally {
      clearTimeout(timer)
    }
    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => '')
      return res.json({
        ok: false,
        error:
          upstream.status === 404
            ? `Ce fournisseur n’expose pas de liste de modèles (HTTP 404 sur ${plan.url}). Saisissez l’identifiant à la main.`
            : `HTTP ${upstream.status}${detail ? `: ${detail.slice(0, 200)}` : ''}`,
      })
    }
    const json = await upstream.json()
    const shaped = plan.translate ? fromOpenAiModels(json, plan.quirks) : json
    // Both dialects land on { models: [{ name }] }; Ollama also sends `model`.
    const models = (Array.isArray(shaped?.models) ? shaped.models : [])
      .map((m) => String(m?.name || m?.model || '').trim())
      .filter(Boolean)
      // Image and video ids share the catalogue on some providers, and pasting
      // one into the text field is the single most common misconfiguration.
      .filter((id) => !looksLikeImageModel(id))
      .sort((a, b) => a.localeCompare(b))
    if (!models.length) {
      return res.json({ ok: false, error: 'Le fournisseur a répondu, mais sans aucun modèle de texte utilisable.' })
    }
    res.json({ ok: true, provider: target.id, profile, models: models.slice(0, 500) })
  } catch (err) {
    const msg = err?.name === 'AbortError' ? 'Le fournisseur n’a pas répondu en 15 s.' : String(err?.message || err)
    res.json({ ok: false, error: msg })
  }
})

// ---- admin: decision model (server/decision/config.js) ----
app.get('/api/admin/decision/config', requireAdmin, (req, res) => {
  res.json(decisionConfig.publicView())
})

app.put('/api/admin/decision/config', requireAdmin, (req, res) => {
  decisionConfig.update(req.body || {})
  audit.record({
    action: 'config.decision',
    actor: auditActor(req.user),
    detail: { fields: changedFields(req.body) },
    ip: clientIp(req),
  })
  res.json({ ...decisionConfig.publicView(), ...(decisionConfig.lastPersistError ? { persistError: true } : {}) })
})

// One real yes/no through the SAVED settings, so an admin knows it answers.
app.post('/api/admin/decision/test', requireAdmin, authRateLimit(20, 60_000, 'decision-test'), async (req, res) => {
  const target = decisionConfig.target()
  if (!target) return res.json({ ok: false, code: 'not-configured' })
  const started = Date.now()
  try {
    const { answers, model } = await askSystemOne(target, {
      state: 'The sky is blue on a clear day.',
      questions: [{ id: 'is_true', type: 'check', instructions: 'Is this statement true?' }],
    })
    if (!answers.is_true) return res.json({ ok: false, code: 'shape' })
    res.json({ ok: true, model, ms: Date.now() - started, value: answers.is_true.value })
  } catch (err) {
    res.json({ ok: false, code: typeof err?.code === 'string' ? err.code : 'error', error: String(err?.message || err).slice(0, 200) })
  }
})

function deleteUserAccount(by, id) {
  if (id === by.user.id) return { status: 400, code: 'self', body: { error: 'Vous ne pouvez pas supprimer votre propre compte.' } }
  const users = loadUsers()
  if (!users.some((u) => u.id === id)) return { status: 404, code: 'not_found', body: { error: 'Compte introuvable.' } }
  saveUsers(users.filter((u) => u.id !== id))
  try {
    fs.rmSync(path.join(DATA_DIR, userDataFile(id)), { force: true })
  } catch {
    /* ignore */
  }
  const sessions = loadSessions()
  for (const t of Object.keys(sessions)) if (sessions[t].u === id) delete sessions[t]
  saveSessions(sessions)
  presence.forget(id)
  calendy.forget(id)
  destinations.forget(id)
  sprixy.forget(id)
  const gone = users.find((u) => u.id === id)
  audit.record({ action: 'user.delete', actor: auditActor(by.user), target: auditActor(gone), detail: auditDetail(by, null), ip: by.ip })
  // Their share links go too. A capability URL outlives the account that minted
  // it otherwise — a deleted user's screens would stay readable by anyone
  // holding a link, which is not what "delete this account" means to anybody.
  shares.revokeAllFor(id)
  // And their saved versions: a copy of every project they versioned.
  versions.removeAllFor(id)
  thumbs.removeAllFor(id)
  creations.removeAllFor(id)
  templates.removeAllFor(id)
  blocks.removeAllFor(id)
  // And their review links: a client's page must not outlive the account either.
  reviews.revokeAllFor(id)
  // And the assistants it let in: a token must not outlive its account.
  mcpServer.onUserDeleted(id)
  return { status: 200, body: { ok: true } }
}

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  sendOp(res, deleteUserAccount(byOf(req), req.params.id))
})

// ---- share links (one screen, no account, expires) ----
//
// GET /api/share/:token is the one route here that is deliberately public: the
// token IS the authority, exactly like the content-addressed image bytes above.
// Everything that MINTS or LISTS a link needs a session, because those are the
// operations that decide what becomes readable.
app.post('/api/share', requireUser, authRateLimit(20, 60_000, 'share'), (req, res) => {
  try {
    const out = shares.create(req.user.id, req.body || {}, req.body?.ttl)
    res.json({
      token: out.token,
      expiresAt: out.expiresAt,
      // Built from MOCKY_ORIGIN when set, so a link scanned on a phone points at
      // the instance's real address rather than at whatever host header the
      // browser happened to use.
      url: `${MOCKY_ORIGIN || `${req.protocol}://${req.get('host')}`}/s/${out.token}`,
    })
  } catch (err) {
    res.status(err?.statusCode || 400).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

app.get('/api/share', requireUser, (req, res) => {
  res.json({ shares: shares.list(req.user.id) })
})

app.delete('/api/share/:token', requireUser, (req, res) => {
  res.json({ revoked: shares.revoke(req.user.id, req.params.token) })
})

app.get('/api/share/:token', (req, res) => {
  const snap = shares.get(req.params.token)
  // Same answer for "never existed", "expired" and "revoked". Telling them
  // apart would confirm that a token was once real, which is the only thing
  // someone probing this route could hope to learn.
  if (!snap) return res.status(404).json({ error: 'This link has expired or was revoked.' })
  // Never cached: the whole point is that it stops working on time.
  res.setHeader('Cache-Control', 'no-store')
  res.json(snap)
})

// ---- versions and branches (server/versions.js) ----
//
// All of it behind a session and all of it scoped to the caller: a version is
// a copy of someone's project, and the id alone must never be enough to read
// another account's. The store looks versions up in the caller's own index, so
// a guessed id answers 404 exactly like an unknown one.
app.get('/api/versions', requireUser, (req, res) => {
  res.json({ versions: versions.list(req.user.id, String(req.query.projectId || '')) })
})

app.post('/api/versions', requireUser, authRateLimit(60, 60_000, 'versions'), (req, res) => {
  try {
    res.json(versions.create(req.user.id, req.body || {}))
  } catch (err) {
    res.status(err?.statusCode || 400).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

app.get('/api/versions/:id', requireUser, (req, res) => {
  const v = versions.get(req.user.id, req.params.id)
  if (!v) return res.status(404).json({ error: 'Version not found.' })
  res.json(v)
})

app.patch('/api/versions/:id', requireUser, (req, res) => {
  const v = versions.rename(req.user.id, req.params.id, req.body?.label)
  if (!v) return res.status(404).json({ error: 'Version not found.' })
  res.json({ version: v })
})

app.delete('/api/versions/:id', requireUser, (req, res) => {
  // A version a live review link shows is what a client is reading right now.
  if (reviews.lockedVersions(req.user.id).has(req.params.id)) {
    return res.status(409).json({ error: 'A review link shows this version. Revoke the link first.', code: 'review-locked' })
  }
  res.json({ removed: versions.remove(req.user.id, req.params.id) })
})

/** A whole branch: every version of it, which is what makes it stop existing. */
app.delete('/api/versions', requireUser, (req, res) => {
  const projectId = String(req.query.projectId || '')
  const keep = reviews.lockedVersions(req.user.id)
  res.json({ removed: versions.removeBranch(req.user.id, projectId, String(req.query.branch || ''), keep) })
})

// ---- what a model made for this account (server/creations.js) ----
app.get('/api/creations', requireUser, (req, res) => {
  res.json({ creations: creations.list(req.user.id) })
})

app.post('/api/creations', requireUser, authRateLimit(30, 60_000, 'creations'), (req, res) => {
  try {
    res.json({ creation: creations.add(req.user.id, req.body || {}) })
  } catch (err) {
    res.status(err?.statusCode || 400).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

app.delete('/api/creations/:id', requireUser, (req, res) => {
  const removed = creations.remove(req.user.id, req.params.id)
  if (!removed) return res.status(404).json({ error: 'Creation not found.' })
  res.json({ removed })
})

// ---- project templates (server/templates.js) ----
//
// Not gated by plan: keeping a copy of one's own work bills nothing, and a
// template becomes a project without a model call. Writes fall under
// maintenance's method rule like every other route.
const templateError = (res, err) =>
  res.status(err?.statusCode || 400).json({ error: err instanceof Error ? err.message : String(err) })

app.get('/api/templates', requireUser, (req, res) => {
  res.json({ templates: templates.list(req.user.id) })
})

app.get('/api/templates/:id', requireUser, (req, res) => {
  const template = templates.get(req.user.id, req.params.id)
  if (!template) return res.status(404).json({ error: 'Template not found.' })
  res.json({ template })
})

app.post('/api/templates', requireUser, authRateLimit(30, 60_000, 'templates'), (req, res) => {
  try {
    res.json({ template: templates.add(req.user.id, req.body || {}) })
  } catch (err) {
    templateError(res, err)
  }
})

// The CONTENT of a template rewritten from the project that edited it (name and
// section stay): Media → Design → Edit, then "Update the template".
app.put('/api/templates/:id', requireUser, authRateLimit(30, 60_000, 'templates'), (req, res) => {
  try {
    const template = templates.replace(req.user.id, req.params.id, req.body || {})
    if (!template) return res.status(404).json({ error: 'Template not found.' })
    res.json({ template })
  } catch (err) {
    templateError(res, err)
  }
})

// A section is renamed (or dissolved, `to: ''`) on every template that carries it.
app.post('/api/templates/sections/rename', requireUser, (req, res) => {
  try {
    res.json({ moved: templates.renameSection(req.user.id, req.body?.from, req.body?.to) })
  } catch (err) {
    templateError(res, err)
  }
})

app.patch('/api/templates/:id', requireUser, (req, res) => {
  try {
    const patch = {}
    if (req.body && 'name' in req.body) patch.name = req.body.name
    if (req.body && 'section' in req.body) patch.section = req.body.section
    const template = templates.update(req.user.id, req.params.id, patch)
    if (!template) return res.status(404).json({ error: 'Template not found.' })
    res.json({ template })
  } catch (err) {
    templateError(res, err)
  }
})

// The pictures of a template's screens, taken in the browser like every
// thumbnail (server/thumbs.js says why) and kept beside the template.
app.put('/api/templates/:id/thumbs', requireUser, authRateLimit(60, 60_000, 'templates'), (req, res) => {
  try {
    const template = templates.putThumbs(req.user.id, req.params.id, req.body?.thumbs)
    if (!template) return res.status(404).json({ error: 'Template not found.' })
    res.json({ template })
  } catch (err) {
    templateError(res, err)
  }
})

// `sessionUser`: a page showing its pictures is not somebody working (D5).
app.get('/api/templates/:id/thumbs/:screenId', (req, res) => {
  const user = sessionUser(req)
  if (!user) return res.status(401).json({ error: 'Not signed in.' })
  const bytes = templates.readThumb(user.id, req.params.id, req.params.screenId)
  if (!bytes) return res.status(404).end()
  res.setHeader('Content-Type', 'image/jpeg')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  // The address does not change when the picture does (a re-save), so short.
  res.setHeader('Cache-Control', 'private, max-age=300')
  res.end(bytes)
})

app.delete('/api/templates/:id', requireUser, (req, res) => {
  const removed = templates.remove(req.user.id, req.params.id)
  if (!removed) return res.status(404).json({ error: 'Template not found.' })
  res.json({ removed })
})

// ---- reusable blocks (server/blocks.js) ----
//
// Not gated by plan, like templates: keeping and reinserting a piece of one's
// own work bills nothing — a block goes into a screen without a model call.
// Writes fall under maintenance's method rule like every other route.
app.get('/api/blocks', requireUser, (req, res) => {
  res.json({ blocks: blocks.list(req.user.id) })
})

app.post('/api/blocks', requireUser, authRateLimit(60, 60_000, 'blocks'), (req, res) => {
  try {
    res.json({ block: blocks.add(req.user.id, req.body || {}) })
  } catch (err) {
    templateError(res, err)
  }
})

app.patch('/api/blocks/:id', requireUser, (req, res) => {
  try {
    const block = blocks.update(req.user.id, req.params.id, req.body || {})
    if (!block) return res.status(404).json({ error: 'Block not found.' })
    res.json({ block })
  } catch (err) {
    templateError(res, err)
  }
})

app.delete('/api/blocks/:id', requireUser, (req, res) => {
  const removed = blocks.remove(req.user.id, req.params.id)
  if (!removed) return res.status(404).json({ error: 'Block not found.' })
  res.json({ removed })
})

// ---- thumbnails, between devices (server/thumbs.js) ----
//
// `sessionUser` for the two reads: a home page filling in its pictures is not
// somebody working (D5). The write is the end of a capture the person's own
// session just ran.
app.post('/api/thumbs/known', (req, res) => {
  const user = sessionUser(req)
  if (!user) return res.status(401).json({ error: 'Not signed in.' })
  res.json({ known: thumbs.known(user.id, req.body?.items) })
})

app.get('/api/thumbs/:screenId', (req, res) => {
  const user = sessionUser(req)
  if (!user) return res.status(401).json({ error: 'Not signed in.' })
  const hash = String(req.query.h || '')
  const bytes = thumbs.read(user.id, req.params.screenId, hash)
  if (!bytes) return res.status(404).end()
  res.setHeader('Content-Type', 'image/jpeg')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  // The checksum is in the address, so these bytes can never go stale; and
  // `private` because the picture is one person's work.
  res.setHeader('Cache-Control', 'private, max-age=604800, immutable')
  res.end(bytes)
})

app.put('/api/thumbs/:screenId', requireUser, authRateLimit(240, 60_000, 'thumbs'), (req, res) => {
  try {
    const bytes = Buffer.from(String(req.body?.data || ''), 'base64')
    thumbs.put(req.user.id, req.params.screenId, String(req.body?.hash || ''), bytes)
    res.json({ ok: true })
  } catch (err) {
    res.status(err?.statusCode || 400).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

// ---- review links: a project sent for approval (server/reviews.js) ----
//
// The three routes under /api/review/:token are deliberately public: the token
// IS the authority, as for a share link. They read ONE frozen version and write
// comments and a decision to ONE round. Everything under /api/reviews is the
// owner's, behind a session.
function reviewOrigin(req) {
  return MOCKY_ORIGIN || `${req.protocol}://${req.get('host')}`
}

/** The round and its frozen screens, or an answer already sent. */
function reviewWithScreens(req, res) {
  const r = reviews.get(req.params.token)
  // Same answer for unknown, expired and revoked — see the share routes.
  if (!r) {
    res.status(404).json({ error: 'This link has expired or was revoked.' })
    return null
  }
  const v = versions.get(r.userId, r.versionId)
  if (!v) {
    res.status(410).json({ error: 'The version sent for review no longer exists.' })
    return null
  }
  return { r, v }
}

app.get('/api/review/:token', (req, res) => {
  const found = reviewWithScreens(req, res)
  if (!found) return
  res.setHeader('Cache-Control', 'no-store')
  res.json({ ...reviews.publicView(found.r), screens: found.v.screens.map(publicScreen) })
})

/** A comment needs a screen of THIS version, or none (a remark on the whole project). */
function screenIn(v, screenId) {
  return !screenId || v.screens.some((s) => s.id === screenId)
}

app.post('/api/review/:token/comments', authRateLimit(30, 60_000, 'review-comment'), (req, res) => {
  const found = reviewWithScreens(req, res)
  if (!found) return
  if (!screenIn(found.v, req.body?.screenId)) return res.status(400).json({ error: 'Unknown screen.' })
  try {
    res.json({ comment: reviews.addComment(req.params.token, req.body || {}, { from: 'reviewer' }) })
  } catch (err) {
    res.status(err?.statusCode || 400).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

app.post('/api/review/:token/decision', authRateLimit(10, 60_000, 'review-decision'), (req, res) => {
  if (!reviewWithScreens(req, res)) return
  try {
    res.json(reviews.decide(req.params.token, req.body || {}))
  } catch (err) {
    res.status(err?.statusCode || 400).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

app.post('/api/reviews', requireUser, authRateLimit(20, 60_000, 'review-create'), (req, res) => {
  const projectId = String(req.body?.projectId || '')
  const v = versions.get(req.user.id, String(req.body?.versionId || ''))
  // The version must be the caller's AND of this project: a link minted on
  // somebody else's version id would publish it.
  if (!v || v.projectId !== projectId || v.scope !== 'project') {
    return res.status(404).json({ error: 'Version not found.' })
  }
  try {
    const out = reviews.create(req.user.id, {
      projectId,
      projectName: req.body?.projectName || v.projectName,
      versionId: v.id,
      ttl: req.body?.ttl,
    })
    res.json({ ...out, url: `${reviewOrigin(req)}/r/${out.token}` })
  } catch (err) {
    res.status(err?.statusCode || 400).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

app.get('/api/reviews/status', requireUser, (req, res) => {
  res.json({ projects: reviews.statusFor(req.user.id) })
})

app.get('/api/reviews', requireUser, (req, res) => {
  const origin = reviewOrigin(req)
  const rounds = reviews.list(req.user.id, String(req.query.projectId || ''))
  res.json({ rounds: rounds.map((r) => ({ ...r, url: `${origin}/r/${r.token}` })) })
})

app.post('/api/reviews/:token/comments', requireUser, (req, res) => {
  const r = reviews.get(req.params.token)
  if (!r || r.userId !== req.user.id) return res.status(404).json({ error: 'Review not found.' })
  const v = versions.get(r.userId, r.versionId)
  if (v && !screenIn(v, req.body?.screenId)) return res.status(400).json({ error: 'Unknown screen.' })
  try {
    const comment = reviews.addComment(
      req.params.token,
      { ...(req.body || {}), author: req.user.username },
      { from: 'owner', userId: req.user.id },
    )
    res.json({ comment })
  } catch (err) {
    res.status(err?.statusCode || 400).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

app.patch('/api/reviews/:token/comments/:id', requireUser, (req, res) => {
  const c = reviews.setResolved(req.user.id, req.params.token, req.params.id, Boolean(req.body?.resolved))
  if (!c) return res.status(404).json({ error: 'Comment not found.' })
  res.json({ comment: c })
})

app.post('/api/reviews/:token/seen', requireUser, (req, res) => {
  res.json({ ok: reviews.markSeen(req.user.id, req.params.token) })
})

app.post('/api/reviews/:token/close', requireUser, (req, res) => {
  res.json({ ok: reviews.close(req.user.id, req.params.token) })
})

app.delete('/api/reviews/:token', requireUser, (req, res) => {
  res.json({ revoked: reviews.revoke(req.user.id, req.params.token) })
})

// ---- per-user data (projects + design) ----
app.get('/api/data', (req, res) => {
  const user = currentUser(req)
  if (!user) return res.status(401).json({ error: 'Not signed in.' })
  // `account`: which account answered — a tab checks it against the one whose
  // copy it holds, because the session cookie is shared by every tab and may be
  // somebody else's by now (src/lib/localOwner.ts).
  const data = readJson(userDataFile(user.id), { projects: null, design: null })
  res.json({ ...data, account: user.id, storage: storageOf(data) })
})

/** How full an account is: what its data weighs, and what it may (server/account-storage.js). */
function storageOf(data) {
  const { used, limit } = checkAccountWrite({ before: data, after: data, limit: allowanceBytes(loadConfig()) })
  return { used, limit }
}

/*
 * Merged, not overwritten. The browser used to be the only writer, so its copy
 * could replace the file; with a second device open — and the MCP runner writing
 * screens — a push from a tab that had not heard of a project erased it. The
 * rule is the one the browser applies at sign-in (server/merge.js), and the
 * answer says when the sender is missing something, so it reads it back.
 *
 * DESIGN.md is still replaced: it has no per-record date to merge on, and its
 * reconciliation rides on the blob's `updatedAt` at sign-in as before.
 */
app.put('/api/data', (req, res) => {
  const user = currentUser(req)
  if (!user) return res.status(401).json({ error: 'Not signed in.' })
  // A copy written for ANOTHER account: a tab left open while somebody else
  // signed in on the same browser. Merging it is how one person's projects
  // reached another's account (src/lib/localOwner.ts). Absent = an older tab.
  const claimed = req.get('x-mocky-account')
  if (claimed && claimed !== user.id) return res.status(409).json({ error: 'This copy belongs to another account.' })
  const body = req.body || {}
  const file = userDataFile(user.id)
  const stored = readJson(file, { projects: null, design: null })
  const next = mergeStoredProjects(typeof body.projects === 'string' ? body.projects : null, stored.projects ?? null)
  const folderMerge = mergeStoredFolders(typeof body.folders === 'string' ? body.folders : null, stored.folders ?? null)
  const folders = folderMerge.folders
  // A writer that does not SEND the global DESIGN.md leaves it alone: the MCP
  // runner writes one project and has never seen the person's DESIGN.md, and
  // "absent" meaning "clear it" would wipe it on every generation. A browser
  // always sends the field — null included, which still clears.
  const design = 'design' in body ? (body.design ?? null) : (stored.design ?? null)
  const written = { projects: next.projects, design, folders, updatedAt: Date.now() }
  // The account's allowance (server/account-storage.js): the server is where
  // projects live now, so this is the only ceiling they meet. Refused whole and
  // said with a code — the tab keeps its copy and tells the person why.
  const room = checkAccountWrite({ before: stored, after: written, limit: allowanceBytes(loadConfig()) })
  if (!room.ok) {
    return res.status(413).json({ error: fullMessage(room), code: 'account-storage-full', used: room.used, limit: room.limit })
  }
  writeJson(file, written)
  // Only a write that changed something is news: a tab re-pushing what the
  // server already holds would otherwise send every other tab to read it again.
  if (next.projects !== (stored.projects ?? null) || design !== (stored.design ?? null) || folders !== (stored.folders ?? null)) {
    dataEvents.notify(user.id, req.get('x-mocky-tab'))
  }
  res.json({ ok: true, merged: next.merged || (typeof body.folders === 'string' && folderMerge.merged), storage: { used: room.used, limit: room.limit } })
})

/**
 * One project written into an account, by the same merge as PUT /api/data —
 * what the MCP tools that change a project without the runner use
 * (server/mcp/project-edits.js). The account's other tabs are told, like
 * after any write that changed something.
 */
function writeOneProject(userId, project) {
  const file = userDataFile(userId)
  const stored = readJson(file, { projects: null, design: null })
  const next = mergeStoredProjects(JSON.stringify([project]), stored.projects ?? null)
  const written = { ...stored, projects: next.projects, updatedAt: Date.now() }
  // An assistant's screen counts against the same allowance as a tab's.
  const room = checkAccountWrite({ before: stored, after: written, limit: allowanceBytes(loadConfig()) })
  if (!room.ok) throw Object.assign(new Error(fullMessage(room)), { code: 'account-storage-full', statusCode: 413 })
  writeJson(file, written)
  if (next.projects !== (stored.projects ?? null)) dataEvents.notify(userId)
}

/*
 * The account's other writers, as they happen (server/data-events.js). Watching
 * is not working: `sessionUser`, so an open tab does not keep its owner
 * "active" in Admin → Activity (D5).
 */
app.get('/api/data/events', (req, res) => {
  const user = sessionUser(req)
  if (!user) return res.status(401).json({ error: 'Not signed in.' })
  dataEvents.subscribe(user.id, req.query.tab, res, { stillValid: () => sessionUser(req)?.id === user.id })
})

// ---- Muse routes (MCP status + inspiration engine) ----
// A dossier run spends model tokens and, with useFetch, launches Chromium; both
// were reachable by anyone who could open the port.
//
// The guard is attached to the two subpaths the router actually serves rather
// than to the router's '/api' mount: mounting it on '/api' made it run for every
// later /api/* route too, which silently put the public image bytes behind auth.
// Campaign pieces sent to Calendy as ideas (server/calendy.js). Server-side
// because Calendy refuses a browser's foreign Origin, and the token stays here.
app.use('/api/calendy', calendyRouter({ store: calendy, requireUser }))
// Exports sent to a folder or a webhook. Throttled: each is up to 80 MB out of this server.
app.use('/api/destinations', (req, res, next) => (req.method === 'POST' ? authRateLimit(20, 60_000, 'destinations')(req, res, next) : next()))
app.use('/api/destinations', destinationsRouter({ store: destinations, requireUser }))
// The person's Sprixy game assets (server/sprixy.js): connected in Settings, used by the MCP tools.
app.use('/api/sprixy', sprixyRouter({ store: sprixy, requireUser, client: sprixyClient }))
app.use('/api/mcp', requireUser)
app.use('/api/muse', requireUser)
// A dossier is the most expensive verb in the app — up to six page fetches, a
// Chromium instance, and a handful of model round-trips. It was the only
// expensive route with no ceiling at all, while image generation had one.
app.use('/api/muse/dossier', authRateLimit(10, 60_000, 'muse-dossier'))
// Three directions are one model call, asked again by a click: the dossier's ceiling.
app.use('/api/muse/directions', authRateLimit(10, 60_000, 'muse-directions'))
// One GET of a remote picture per call, on a link the person typed. Generous for
// a field edited by hand, and still a ceiling on a server fetching for a browser.
app.use('/api/muse/linked-image', authRateLimit(30, 60_000, 'muse-linked-image'))
app.use(
  '/api',
  createMuseRouter({
    host: muse.host,
    fetcher: muse.fetcher,
    patterns: muse.patterns,
    blacklist: muse.blacklist,
    resolveTarget: (profile, req) => textTargetFor(req?.user, profile),
    sources: muse.sources,
    meter: meterFor,
    // Polish's judged rules and the SEO deep pass ask the decision model first.
    decisionTarget: (req) => decisionTargetFor(req.user),
    decisionMeter: decisionMeterFor,
  }),
)
// The audit of a project (server/decision/): a grid, one decision per page, a
// synthesis. Ten a minute — each is up to thirty pages' worth of calls.
app.use('/api/muse/project-audit', authRateLimit(10, 60_000, 'muse-project-audit'))
// The composer's Auto mode: one decision before each new screen, typed by hand.
app.use('/api/muse/composer-auto', authRateLimit(30, 60_000, 'muse-composer-auto'))
// The diagrams a request could be drawn as, ranked for the person to pick (G6).
app.use('/api/muse/visual-families', authRateLimit(30, 60_000, 'muse-visual-families'))
// Filing projects in folders (server/decision/folders.js): one per new project, or a click.
app.use('/api/muse/project-folders', authRateLimit(20, 60_000, 'muse-project-folders'))
app.use(
  '/api',
  createDecisionRouter({
    resolveTarget: (profile, req) => textTargetFor(req?.user, profile),
    decisionTarget: (req) => decisionTargetFor(req.user),
    meter: meterFor,
    decisionMeter: decisionMeterFor,
  }),
)

// ---- Image service + Image Library (Phase 2) ----
//
// The library is instance-wide and its prompts are the briefs people typed.
// `GET /library` listed every one of them — along with the hashes needed to call
// `DELETE /:hash`, which really unlinks the file. Anonymous reading *and*
// anonymous destruction, both reachable from a single unauthenticated listing.
//
// Everything is therefore behind requireUser EXCEPT fetching the bytes of one
// known image. That exception is deliberate and load-bearing:
//   • preview iframes are sandboxed without allow-same-origin, so their origin
//     is opaque and their subresource requests carry no SameSite cookie — an
//     authenticated /:hash would blank out every image in every mockup;
//   • an exported ZIP references these URLs from a machine with no session.
// The URL is the capability: a 64-hex SHA-256 of the content, which cannot be
// guessed and is only ever handed out by the (authenticated) listing.
const PUBLIC_IMAGE_PATH = /^\/[a-f0-9]{64}$/

app.use(
  '/api/images',
  (req, res, next) => {
    if (req.method === 'GET' && PUBLIC_IMAGE_PATH.test(req.path)) return next()
    return requireUser(req, res, next)
  },
  // Generation is the expensive verb; browsing is not, so only the former is
  // throttled — 30/min is far above any human pace and far below what a runaway
  // loop or a stuck retry produces.
  (req, res, next) => {
    // A stock pick or import costs a download and a slice of a free quota
    // (Pexels: 200 requests an hour), so it is throttled with them.
    if (
      req.method === 'POST' &&
      (req.path.startsWith('/generate') || req.path === '/cutout' || req.path.startsWith('/upload') || req.path.startsWith('/stock/'))
    ) {
      return authRateLimit(30, 60_000, 'images')(req, res, next)
    }
    next()
  },
  images.router,
)

/*
 * Neighbourhood scenes (server/places/routes.js). ONE path is open, for the
 * reason `PUBLIC_IMAGE_PATH` is: the frame that draws a scene has an opaque
 * origin and carries no session, so it is handed the scene as a script whose
 * address is its 64-hex hash — the capability. Everything else is an
 * account's, and asking for a new plot is throttled: each one is a question to
 * two services run by volunteers.
 */
app.use(
  '/api/places',
  (req, res, next) => {
    if (req.method === 'GET' && PUBLIC_PLACE_PATH.test(req.path)) return placeScript(places)(req, res)
    return requireUser(req, res, next)
  },
  (req, res, next) => (req.method === 'POST' && req.path === '/resolve' ? authRateLimit(12, 60_000, 'places')(req, res, next) : next()),
  createPlacesRouter({ places }),
)

/*
 * POST /api/videos/from-film — a Motion film this account rendered, cut into a
 * scroll sequence like a clip (the composer's Vidéo · Motion).
 *
 * The one door from the film store to the clip library, and it is an explicit
 * one: rule 5 of the video export keeps films OUT of server/videos because a
 * film has no stills and filing it would lie to every reader of that list. A
 * film asked for AS a scroll sequence is the exception that rule was not about:
 * it is cut here, gets its stills, and stays in its own store besides. Owner
 * only — the hash of somebody else's film is not a way into it.
 */
/** The most stills a Motion film is cut into for the scroll. */
const MOTION_SEQUENCE_FRAMES = 180

app.post('/api/videos/from-film', requireUser, authRateLimit(20, 60_000, 'video-from-film'), async (req, res) => {
  const hash = String(req.body?.hash || '')
  if (!/^[a-f0-9]{64}$/.test(hash)) return res.status(400).json({ error: 'Bad hash' })
  if (!videoExports.meta(hash)) return res.status(404).json({ error: 'No such film.' })
  if (!videoExports.ownedBy(hash, req.user.id)) return res.status(403).json({ error: 'Not your film.' })
  try {
    const state = await videos.availability()
    if (!state.ffmpeg.available) {
      return res.status(503).json({ code: 'no-ffmpeg', error: "ffmpeg n'est pas disponible dans ce conteneur — le film ne peut pas être découpé." })
    }
    const buffer = fs.readFileSync(videoExports.filePath(hash))
    if (diskBudget.wouldExceed(buffer.length * 3)) return res.status(507).json({ error: quotaError(diskBudget.usage()) })
    const out = await videos.library.ingest(
      buffer,
      {
        prompt: 'Motion film',
        provider: 'motion',
        model: '',
        project: typeof req.body?.project === 'string' ? req.body.project.slice(0, 64) : '',
        slot: 'hero',
        owner: req.user.id,
      },
      // Capped below a clip's own ceiling: a film runs longer than a generated
      // clip, and 478 stills — one real film — were 478 requests a page made at
      // once. A scroll scrubs through 180 as smoothly.
      { ...(images.configStore.videoProfile().frames || {}), max: Math.min(Number(images.configStore.videoProfile().frames?.max) || MOTION_SEQUENCE_FRAMES, MOTION_SEQUENCE_FRAMES) },
    )
    res.json({
      hash: out.hash,
      frames: out.meta.frames,
      fromCache: Boolean(out.fromCache),
      base: `/api/videos/${out.hash}`,
      poster: `/api/videos/${out.hash}/poster.jpg`,
    })
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

// Same posture as /api/images: the picture bytes of a known sequence are public
// so a null-origin preview can fetch them; everything else needs a session, and
// generation — the expensive verb, minutes of provider time per call — is
// throttled harder than image generation because each call costs far more.
app.use(
  '/api/videos',
  (req, res, next) => {
    if (req.method === 'GET' && PUBLIC_VIDEO_PATH.test(req.path)) return next()
    return requireUser(req, res, next)
  },
  (req, res, next) => {
    // Generating is metered because it costs money; uploading is metered
    // because it costs disk and a few seconds of ffmpeg. Different ceilings.
    if (req.method === 'POST' && req.path.startsWith('/generate'))
      return authRateLimit(6, 60_000, 'video-generate')(req, res, next)
    if (req.method === 'POST' && req.path.startsWith('/upload'))
      return authRateLimit(20, 60_000, 'video-upload')(req, res, next)
    next()
  },
  videos.router,
)

// ---- Video export (/api/video, singular) ----
//
// No public path at all, unlike its two neighbours: this router serves status,
// a queue and job documents, and a job carries the timeline somebody composed.
// There is nothing here a null-origin preview needs, so the exception those two
// make does not apply.
//
// The rate limit is the only bound on how deep the queue can go — VideoQueue
// never evicts a job that has not finished, on purpose, so nothing else stops a
// loop from filling it. Six a minute is far above composing a timeline by hand
// and far below what a stuck retry produces; the queue runs one at a time
// anyway, so a burst only costs memory, never CPU.
app.use(
  '/api/video',
  /*
   * The BYTES of a finished film are public; everything else needs a session.
   *
   * Third time this instance makes that trade, and the argument is the one
   * written above `PUBLIC_IMAGE_PATH` and repeated for the clip library: the URL
   * IS the capability. A 64-hex SHA-256 of the content cannot be guessed, and it
   * is only ever handed out by a listing that does require a session — the
   * export list, the job, the panel.
   *
   * It exists because a film has to be watchable inside a generated screen, and
   * that screen renders in an iframe with `sandbox="allow-scripts"` and no
   * `allow-same-origin` (I2, I3). Its document has an opaque origin, so nothing
   * it fetches can be authenticated by anything the page knows. Either the bytes
   * are reachable without a session or a film cannot appear in a mockup at all —
   * which is the state this route was in, and the reason a hero came back empty.
   *
   * What does NOT open, and the narrowness is the point:
   *  - the path shape is exactly one hash, so `/exports`, `/jobs/:id`, `/status`
   *    and every POST stay behind `requireUser`;
   *  - GET only, so `DELETE /api/video/:hash` still proves ownership before it
   *    removes anything;
   *  - the route below still answers 404 for a hash this instance never stored,
   *    so this is not a probe for what other people have rendered — it is a
   *    lookup for a string you were already given.
   */
  (req, res, next) => {
    if (req.method === 'GET' && PUBLIC_IMAGE_PATH.test(req.path)) return next()
    return requireUser(req, res, next)
  },
  (req, res, next) => {
    if (req.method === 'POST' && req.path.startsWith('/render')) {
      return authRateLimit(6, 60_000, 'video-render')(req, res, next)
    }
    // Composing costs a model call rather than minutes of CPU, so the ceiling is
    // its own: high enough to iterate on a brief — "shorter", "calmer", "start
    // with the packshot" — and low enough that a retry loop cannot bill an
    // account's provider key in a tight circle.
    if (req.method === 'POST' && req.path.startsWith('/compose')) {
      return authRateLimit(12, 60_000, 'video-compose')(req, res, next)
    }
    // One request here is up to six provider calls and six files on the volume,
    // so it is metered like /api/videos/generate rather than like /compose:
    // the per-image limiter on /api/images is no help, because these calls never
    // pass through that router.
    if (req.method === 'POST' && req.path.startsWith('/variants')) {
      return authRateLimit(6, 60_000, 'video-variants')(req, res, next)
    }
    next()
  },
  createVideoRouter({
    config: videoConfig,
    queue: videoQueue,
    worker: videoWorker,
    imageLibrary: images.library,
    store: videoExports,
    budget: diskBudget,
    resolveTarget: (profile, req) => textTargetFor(req?.user, profile),
    // `registryFor` is a live closure over the registries, so an admin switching
    // the edit provider takes effect on the next request; capturing
    // `registries.edit` here instead would pin whatever was configured at boot,
    // and reload() would appear to do nothing.
    imageRegistryFor: images.registryFor,
    meter: meterFor,
    // Free film scenes (ADR 002 D6) ride on the Libre list: read on every call.
    libreFor: (user) => libreAllowed(loadConfig(), user),
    // What /status tells the panel about Motion Ultra's film; the gate is above, with the plan's.
    ultraFilmFor: (user) => planOf(user) !== 'free',
  }),
)

// The worker is handed to the admin router too, so the panel that owns the URL
// field can probe it: an admin is not implicitly on the allowlist, so the
// per-account /api/video/status would answer them "no-access" instead.
app.use(
  '/api/admin/video',
  requireAdmin,
  // Audited here rather than inside the router: it is the one admin router
  // mounted whole, and a successful PUT /config is the only write it serves.
  (req, res, next) => {
    if (req.method === 'PUT' && req.path === '/config') {
      res.once('finish', () => {
        if (res.statusCode < 400) {
          audit.record({
            action: 'config.video',
            actor: auditActor(req.user),
            detail: { fields: changedFields(req.body) },
            ip: clientIp(req),
          })
        }
      })
    }
    next()
  },
  createVideoAdminRouter({ config: videoConfig, worker: videoWorker, queue: videoQueue }),
)

// ---- admin: maintenance mode ----
app.get('/api/admin/maintenance', requireAdmin, (req, res) => res.json(maintenance))
function setMaintenance(by, body) {
  const on = Boolean(body?.on)
  const next = {
    on,
    message: cleanMaintenanceMessage(body?.message ?? maintenance.message),
    // Kept across a message edit: "since" answers "how long have users been
    // locked out", which rewording the notice does not change.
    since: on ? (maintenance.on ? maintenance.since : Date.now()) : null,
  }
  const was = maintenance
  saveConfig({ ...loadConfig(), maintenance: next })
  maintenance = next
  console.log(`mocky maintenance ${on ? 'on' : 'off'} by=${JSON.stringify(by.user.username)}`)
  audit.record({
    action: on === was.on ? 'maintenance.message' : on ? 'maintenance.on' : 'maintenance.off',
    actor: auditActor(by.user),
    detail: auditDetail(by, null),
    ip: by.ip,
  })
  return { status: 200, body: maintenance }
}

app.put('/api/admin/maintenance', requireAdmin, (req, res) => {
  sendOp(res, setMaintenance(byOf(req), req.body))
})

// ---- server-to-server migration ----
// Both halves live in every instance: any server can be the old one or the new
// one. See server/migration/ and docs/migration.md; the design choices (pull
// rather than push, sessions left behind, end-to-end encryption under the
// pairing code) are argued at the top of each file.
const MOCKY_VERSION = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')).version || '0.0.0'
  } catch {
    return '0.0.0'
  }
})()

/** One line per migration event, in the same fixed shape as `mocky auth`. */
function logMigration(event, detail) {
  const fields = Object.entries(detail || {})
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
    .join(' ')
  console.log(`mocky migration ${event}${fields ? ' ' + fields : ''}`)
}

/** Renders queued or running: a final pass taken while one is in flight misses its film. */
const activeRenders = () => videoQueue.jobs.filter((j) => j.status === 'queued' || j.status === 'running').length

const migrationSource = createMigrationSource({
  dataDir: DATA_DIR,
  log: logMigration,
  facts: (keys) => {
    const vc = videoConfig.get() || {}
    return {
      mocky: MOCKY_VERSION,
      node: process.version,
      now: Date.now(),
      origin: MOCKY_ORIGIN,
      trustProxy: Boolean(process.env.TRUST_PROXY),
      sso: {
        enabled: ssoEnabled,
        dashyUrl: SSO_DASHY_URL,
        secretTag: secretTag(keys, 'sso', SSO_SHARED_SECRET),
      },
      needs: {
        // Clips already cut keep working without ffmpeg; cutting a new one or
        // re-cutting does not. Reported only when there is something to cut for.
        ffmpeg: videos.library.list().length > 0,
        videoWorker: vc.enabled && vc.workerUrl ? String(vc.workerUrl) : null,
      },
      maintenance: maintenance.on,
      queue: { active: activeRenders() },
    }
  },
})

/** What this server finds about itself, compared against the source's facts. */
async function migrationLocalFacts({ keys, manifest }) {
  let free = null
  try {
    const st = fs.statfsSync(DATA_DIR)
    free = st.bavail * st.bsize
  } catch {
    /* reported as unknown */
  }
  let writable = false
  try {
    fs.accessSync(DATA_DIR, fs.constants.W_OK)
    writable = true
  } catch {
    /* reported */
  }
  const users = loadUsers()
  // A project blob that holds projects. The admin doing the import has a file
  // too as soon as the app has loaded once — with `projects: "[]"` — and that is
  // not data anybody would miss.
  const hasData = fs
    .readdirSync(DATA_DIR)
    .filter((n) => /^data-.+\.json$/.test(n))
    .some((n) => {
      try {
        const blob = JSON.parse(fs.readFileSync(path.join(DATA_DIR, n), 'utf8'))
        const list = typeof blob?.projects === 'string' ? JSON.parse(blob.projects) : blob?.projects
        return Array.isArray(list) ? list.length > 0 : Boolean(list)
      } catch {
        return true
      }
    })
  const needs = manifest?.facts?.needs || {}
  let ffmpeg = null
  if (needs.ffmpeg) ffmpeg = (await ffmpegStatus().catch(() => ({ available: false }))).available
  let worker = null
  if (needs.videoWorker) {
    // The URL the imported config will use, probed now: the worker usually has
    // the same compose name on both machines, and "it will be tested after the
    // import" is the answer the admin asked not to get.
    worker = await createVideoWorker({ config: { get: () => ({ workerUrl: needs.videoWorker }) } }).health()
  }
  return {
    mocky: MOCKY_VERSION,
    node: process.version,
    now: Date.now(),
    origin: MOCKY_ORIGIN,
    trustProxy: Boolean(process.env.TRUST_PROXY),
    sso: { enabled: ssoEnabled, dashyUrl: SSO_DASHY_URL, secretTag: secretTag(keys, 'sso', SSO_SHARED_SECRET) },
    disk: { free },
    writable,
    users: users.length,
    // One account — the admin doing the import — and nothing else is empty.
    empty: users.length <= 1 && !hasData && images.library.list({ includePending: true }).length === 0,
    ffmpeg,
    worker,
  }
}

const migrationDestination = createMigrationDestination({
  dataDir: DATA_DIR,
  localFacts: migrationLocalFacts,
  compare: comparePreflight,
  log: logMigration,
})

/**
 * Step-up for the actions that hand over something outliving the session: the
 * two that hand over or replace the whole instance, and a new assistant key
 * (server/mcp/routes.js, X8). A session is not enough: an unlocked laptop is a
 * session. It asks the SIGNED-IN account's own password, whatever its role.
 * SSO-only accounts have no local password; Dashy vouched for them at sign-in
 * and nothing here can ask again, so they pass on the session alone — said in
 * docs/migration.md and docs/mcp.md.
 */
function confirmPassword(req, res) {
  const user = loadUsers().find((u) => u.id === req.user.id)
  if (!user) {
    res.status(401).json({ error: 'Not signed in.' })
    return false
  }
  if (!user.salt || !user.hash) return true
  if (accountLocked(user.username)) {
    res.status(429).json({ code: 'locked', error: 'Too many failed attempts on this account.' })
    return false
  }
  if (!verifyPw(user, String(req.body?.password || ''))) {
    noteAuthFailure(user.username)
    logAuth('failure', req, user.username)
    res.status(401).json({ code: 'password', error: 'Mot de passe incorrect.' })
    return false
  }
  clearAuthFailures(user.username)
  return true
}

function migrationFailure(res, err) {
  if (err instanceof MigrationError) return res.status(400).json({ code: err.code, error: err.message })
  console.error('mocky: migration failed —', err?.message || err)
  res.status(500).json({ code: 'io', error: 'Migration failed.' })
}

// The source's two read routes. Authenticated by the pairing, not by a session:
// the caller is another server. Off (401) whenever no code is active.
app.use('/api/migration', migrationSource.router)

app.get('/api/admin/migration/source', requireAdmin, (req, res) => res.json(migrationSource.status()))
app.post('/api/admin/migration/source', requireAdmin, authRateLimit(8, 60_000, 'migration'), (req, res) => {
  if (!confirmPassword(req, res)) return
  audit.record({ action: 'migration.code', actor: auditActor(req.user), ip: clientIp(req) })
  res.json(migrationSource.create(req.user.username))
})
app.delete('/api/admin/migration/source', requireAdmin, (req, res) => {
  migrationSource.revoke(req.user.username)
  audit.record({ action: 'migration.revoke', actor: auditActor(req.user), ip: clientIp(req) })
  res.json(migrationSource.status())
})

app.get('/api/admin/migration/import', requireAdmin, (req, res) => res.json(migrationDestination.status()))
app.post('/api/admin/migration/import/connect', requireAdmin, authRateLimit(10, 60_000, 'migration'), async (req, res) => {
  try {
    res.json(await migrationDestination.connect(req.body?.url, req.body?.code))
  } catch (err) {
    migrationFailure(res, err)
  }
})
app.post('/api/admin/migration/import/pass', requireAdmin, (req, res) => {
  try {
    res.json(migrationDestination.startPass())
  } catch (err) {
    migrationFailure(res, err)
  }
})
app.post('/api/admin/migration/import/cancel', requireAdmin, (req, res) => {
  migrationDestination.cancel()
  res.json(migrationDestination.status())
})
app.post('/api/admin/migration/import/disconnect', requireAdmin, (req, res) => {
  migrationDestination.disconnect()
  res.json(migrationDestination.status())
})
app.post('/api/admin/migration/import/verify', requireAdmin, async (req, res) => {
  try {
    res.json(await migrationDestination.verifyImport())
  } catch (err) {
    migrationFailure(res, err)
  }
})
app.post('/api/admin/migration/import/finalize', requireAdmin, authRateLimit(8, 60_000, 'migration'), (req, res) => {
  if (!confirmPassword(req, res)) return
  let out
  try {
    out = migrationDestination.finalize()
  } catch (err) {
    return migrationFailure(res, err)
  }
  // After the swap, so it is appended to the IMPORTED log (audit.jsonl travels
  // like every other file): the source's history, then the line saying when and
  // by whom it arrived here.
  audit.record({ action: 'migration.finalize', actor: auditActor(req.user), ip: clientIp(req) })
  // Restart so every store re-reads the files it caches. Under Docker the
  // `restart: unless-stopped` policy brings it back; a source install has to be
  // started again by hand, and the panel says so.
  res.json({ ...out, restarting: true })
  res.on('finish', () => setTimeout(() => gracefulShutdown('migration'), 300))
})

// ---- admin dashboard ----
// One screen, reading the stores created at the top of this file. The GPU is
// asked every sample only while somebody watches the dashboard (see
// server/admin/system.js); the sampler itself runs from boot, so the charts
// show the hour BEFORE the screen was opened, which is usually the hour that
// prompted opening it.
const gpu = createGpuProbe()
const system = createSystemMonitor({ dataDir: DATA_DIR, gpu, watched: () => dashboard.watched() })
const dashboard = createDashboardRouter({
  presence,
  // The admin's "MCP" mark stays on while the runner makes a design for someone.
  mcpBusy: (userId) => mcpRunner.isBusy(userId),
  activity,
  system,
  audit,
  users: loadUsers,
  sessions: {
    load: loadSessions,
    save: saveSessions,
    lastUse: sessionLastUse,
    revokeUser: revokeSessions,
  },
  tokenOf: (req) => req.cookies?.mocky_sess || null,
  stillAdmin: (req) => (sessionUser(req)?.role || 'user') === 'admin',
  announcement: {
    get: () => loadConfig().announcement || null,
    set: (a) => {
      const cfg = loadConfig()
      if (a) cfg.announcement = a
      else delete cfg.announcement
      saveConfig(cfg)
    },
  },
  maintenance: () => maintenance,
  queue: videoQueue,
  workerHealth: () => {
    const vc = videoConfig.get() || {}
    // Not configured is an answer, not a probe: a stack without the worker
    // must not spend a timeout every 30 s finding out again.
    return vc.enabled && vc.workerUrl ? videoWorker.health() : Promise.resolve({ available: false, reason: 'not-configured' })
  },
  storage: () => {
    let disk = null
    try {
      const st = fs.statfsSync(DATA_DIR)
      disk = { free: st.bavail * st.bsize, total: st.blocks * st.bsize }
    } catch {
      /* reported as unknown */
    }
    return { budget: diskBudget.usage(), disk }
  },
  actor: (req) => auditActor(req.user),
})
app.use('/api/admin/dashboard', requireAdmin, dashboard.router)

// ---- Mocky as an MCP server (plans/mcp-serveur.md) ----
// Mounted before the frontend so its paths are never answered by the SPA, and
// after `express.json` on /api so the consent page's POST has a body. Off — and
// absent — until an administrator switches it on over HTTPS (server/mcp/routes.js).
// The headless runner (server/mcp/runner.js): Chromium opens this build's
// runner.html at the public origin, and every request it makes there is
// answered by this process over loopback.
const mcpRunner = createRunner({
  dataDir: DATA_DIR,
  distDir: dist,
  appDir: ROOT_DIR,
  publicOrigin: originAllowsMcp(MOCKY_ORIGIN) ? new URL(MOCKY_ORIGIN).origin : null,
  localBase: () => {
    const h = ['0.0.0.0', '::', ''].includes(HOST) ? '127.0.0.1' : HOST.includes(':') ? `[${HOST}]` : HOST
    return `http://${h}:${PORT}`
  },
  auth: runnerAuth,
  // Anything the page asks for beyond Mocky itself goes through the SSRF guard.
  guard: assertSafeTargetResolved,
  config: () => ({ concurrency: 1 }),
  filmFile: (hash) => videoExports.filePath(hash),
})
// Muse reads its sites with the runner's Chromium (server/muse/fetch/site-reader.js).
muse.fetcher.reader = createSiteReader({ browser: mcpRunner.browser, done: mcpRunner.browserDone, userAgent: BROWSER_USER_AGENT })
/*
 * The picture of a LIBRE screen, taken by a real browser (ADR 002, D4).
 *
 * html2canvas cannot paint what a Libre page may use — WebGL, filters, blend
 * modes — so its thumbnail came out approximate. The runner's Chromium already
 * renders model-written code on this server, under its own network rule (X6),
 * for `get_screenshot`; this asks it for the same photograph of a screen the
 * person is looking at. Bounded three ways, because each call is a page of a
 * browser on the server: an account on the Libre list only, a screen that IS
 * Libre only (the capability says so), and one capture per account at a time.
 * No runner (no HTTPS origin, no Chromium, no build): 503 with the reason, and
 * the browser falls back to html2canvas, as it always did.
 */
const nativeCaptures = new Set()
app.post('/api/capture/native', requireUser, async (req, res) => {
  if (!libreAllowed(loadConfig(), req.user)) return res.status(403).json({ error: 'Libre mode is not enabled for this account.' })
  const { code, caps, w, h } = req.body || {}
  if (typeof code !== 'string' || !code.trim() || code.length > 2_000_000) return res.status(400).json({ error: 'No code.' })
  if (!Array.isArray(caps) || !caps.includes('libre') || caps.some((c) => typeof c !== 'string')) {
    return res.status(400).json({ error: 'Only a Libre screen is captured natively.' })
  }
  const width = Math.round(Number(w))
  const height = Math.round(Number(h))
  if (!(width >= 200 && width <= 2400) || !(height >= 200 && height <= 6000)) return res.status(400).json({ error: 'Bad size.' })
  const why = mcpRunner.availability()
  if (!why.available) return res.status(503).json({ error: 'No runner.', reason: why.reason })
  if (nativeCaptures.has(req.user.id)) return res.status(429).json({ error: 'A capture is already running.' })
  nativeCaptures.add(req.user.id)
  try {
    const hash = await mcpRunner.photographCode({ code, w: width, h: height, caps: caps.slice(0, 40) })
    const jpeg = mcpRunner.readShot(hash, 'jpg')
    if (!jpeg) return res.status(500).json({ error: 'The capture produced no picture.' })
    res.set('content-type', 'image/jpeg').set('cache-control', 'no-store').send(jpeg)
  } catch (err) {
    res.status(err?.code === 'no-chromium' ? 503 : 500).json({ error: 'The capture failed.', reason: err?.code || null })
  } finally {
    nativeCaptures.delete(req.user.id)
  }
})

/*
 * A screen visited from top to bottom, for Polish to look at (server/mcp/visit.js,
 * src/lib/visit.ts): its pictures at each stop of the scroll, so a clip that
 * advances with the wheel is seen advancing.
 *
 * One visit per account at a time — each is half a minute of a browser on the
 * server. Leaving the request ends it. No runner: 503, and the browser looks at
 * a still render instead. The MCP runner's page calls it too, with its job's
 * token (runner-auth.js).
 */
const visits = new Set()
app.post('/api/capture/visit', requireUser, async (req, res) => {
  const { code, caps, w, h, page, animations } = req.body || {}
  if (typeof code !== 'string' || !code.trim() || code.length > 2_000_000) return res.status(400).json({ error: 'No code.' })
  if (caps !== undefined && (!Array.isArray(caps) || caps.some((c) => typeof c !== 'string'))) return res.status(400).json({ error: 'Bad capabilities.' })
  const width = Math.round(Number(w))
  const height = Math.round(Number(h))
  if (!(width >= 200 && width <= 2400) || !(height >= 200 && height <= 20_000)) return res.status(400).json({ error: 'Bad size.' })
  const why = mcpRunner.availability()
  if (!why.available) return res.status(503).json({ error: 'No runner.', reason: why.reason })
  if (visits.has(req.user.id)) return res.status(429).json({ error: 'A visit is already running.' })
  visits.add(req.user.id)
  const gone = new AbortController()
  res.on('close', () => gone.abort())
  try {
    const out = await mcpRunner.visitCode(
      { code, caps: (caps || []).slice(0, 40), w: width, h: height, page: page === true, animations: animations !== false },
      { signal: gone.signal },
    )
    if (gone.signal.aborted) return
    res.set('cache-control', 'no-store').json({
      height: out.height,
      viewport: out.viewport,
      shots: out.shots.map((s) => ({ ...s, jpeg: s.jpeg.toString('base64') })),
    })
  } catch (err) {
    if (!gone.signal.aborted) res.status(err?.code === 'no-chromium' ? 503 : 500).json({ error: 'The visit failed.', reason: err?.code || null })
  } finally {
    visits.delete(req.user.id)
  }
})

/**
 * A project audit for an assistant (audit_project): the Audit panel's engine,
 * run on the project as the server stores it. It reuses the grid and the last
 * run the project keeps, so the answer compares with the person's own history,
 * and writes nothing back — the history is the panel's.
 */
/*
 * The diagrams an assistant's request could be drawn as, ranked, so the
 * assistant can ASK its person which one (G6, the same ranking the composer
 * shows). Charged like the audit: the decision model where the account may use
 * it, the text model else.
 */
async function rankVisualFamiliesFor(user, { text, lang, support }) {
  const textTarget = textTargetFor(user, 'inspiration')
  const charge = (provider) => (u) => spend.record({ userId: user.id, projectId: null, provider, source: 'instance', ...u })
  const llm = textTarget ? makeLlm({ ...textTarget, trusted: true, onUsage: charge(textTarget.id) }) : null
  const target = decisionTargetFor(user)
  const decider = makeDecider({ target, llm, onUsage: target ? charge(target.id) : undefined })
  return rankDiagrams(diagramInputFrom({ text, lang, support }), { decider })
}

async function auditStoredProject(user, project, { lang, goal, expected, newGrid } = {}) {
  const text = textTargetFor(user, 'inspiration')
  const charge = (provider) => (u) => spend.record({ userId: user.id, projectId: cleanProjectId(project.id), provider, source: 'instance', ...u })
  const llm = text ? makeLlm({ ...text, trusted: true, onUsage: charge(text.id) }) : null
  const target = decisionTargetFor(user)
  const notices = []
  const decider = makeDecider({ target, llm, onUsage: target ? charge(target.id) : undefined, onNotice: (m) => notices.push(m) })
  const kept = project.analysis && typeof project.analysis === 'object' ? project.analysis : null
  const fresh = newGrid === true || !kept?.grid
  const own = typeof project.design === 'string' && project.design.trim() ? project.design : ''
  const run = await runProjectAudit(
    {
      lang,
      project: {
        name: String(project.name || ''),
        goal: goal || kept?.grid?.goal || '',
        direction: own || '',
        rules: typeof project.rules === 'string' ? project.rules : '',
      },
      pages: (project.screens || []).filter((s) => s && typeof s.code === 'string'),
      grid: fresh ? null : kept.grid,
      previous: fresh ? null : Array.isArray(kept.runs) ? kept.runs[0] : null,
      expected: fresh
        ? [
            ...(Array.isArray(project.campaign?.facts) ? project.campaign.facts.filter((f) => f?.label).map((f) => ({ label: String(f.label), detail: String(f.value || '') })) : []),
            ...(expected || []),
          ]
        : undefined,
    },
    { decider, llm },
  )
  return { ...run, notices: [...new Set([...notices, ...run.notices])] }
}

const mcpServer = createMcpServerRoutes({
  runner: mcpRunner,
  // Per account: on the free plan, Mocky's own engine is the free model.
  hasTextProvider: (user) => Boolean(textTargetFor(user, 'generation')),
  // An account on its own key has a provider — in its browser, which the
  // headless runner is not: the refusal says that rather than blaming the admin.
  usesOwnText: (user) => usesOwnText(user, loadConfig()),
  touchMcp: (userId) => presence.touchMcp(userId),
  // Free photos and pictures an assistant brings, through the library's own doors.
  pictures: createMcpPictures({
    library: images.library,
    stock: images.stock,
    budget: diskBudget,
    stockAccessFor: (user) => images.configStore.stockImagesAccessFor(user),
    guard: assertSafeTargetResolved,
    sprixy: { store: sprixy, client: sprixyClient },
  }),
  dataDir: DATA_DIR,
  origin: MOCKY_ORIGIN,
  // An assistant lists the account's templates, starts a new project from one,
  // and rewrites one's CONTENT from the project that edits it (update_template).
  // It never saves a new one, renames or deletes one.
  templates: {
    list: (userId) => templates.list(userId),
    get: (userId, id) => templates.get(userId, id),
    replace: (userId, id, content) => templates.replace(userId, id, content),
  },
  // A disabled account (access withdrawn from Kosmy Board) is nobody to the MCP
  // server: its connections and keys are revoked when it is disabled, and one
  // that slipped through is refused — and revoked — at its next call.
  findUser: (id) => activeUser(loadUsers().find((u) => u.id === id)),
  listUsers: () => loadUsers(),
  sessionUser,
  requireUser,
  requireAdmin,
  readProjects: (userId) => readJson(userDataFile(userId), { projects: null }).projects ?? null,
  // The account's DESIGN.md blob: what a project without a direction of its own
  // follows, so a template written back from one keeps meaning the same thing.
  readGlobalDesign: (userId) => readJson(userDataFile(userId), { design: null }).design ?? null,
  writeProject: (userId, project) => writeOneProject(userId, project),
  // audit_project (server/decision/): the Audit panel's engine, on the stored project.
  auditProject: (user, project, opts) => auditStoredProject(user, project, opts),
  rankVisualFamilies: (user, opts) => rankVisualFamiliesFor(user, opts),
  maintenance: () => maintenance.on,
  audit,
  auditActor,
  clientIp,
  // Assistant keys (server/mcp/keys.js, X8): the account's freeze applies to its
  // keys, a failed key is a fail2ban line, and creating one asks the password.
  accountLocked,
  logAuth,
  confirmPassword,
  rateLimit: authRateLimit,
})
mcpServer.mount(app)

// ---- Mocky's admin, from Kosmy Board: what it reads and calls ----
// Functions only — the same ones Admin's routes call (see server/board-admin/
// sections.js) — so an action taken from the Board is checked, applied and
// audited exactly as the same click in Admin.
// One jti store for the admin and the users APIs: a Board token is spent once, wherever.
const boardJtis = createBoardJtiStore()
const boardAdmin = createBoardAdmin({
  loadConfig,
  loadUsers,
  oidc: kosmyOidc,
  jtis: boardJtis,
  clientIp,
  auditActor,
  audit,
  activity,
  version: () => MOCKY_VERSION,
  // The Board calls the address it was given; what this instance calls itself.
  baseUrl: () => MOCKY_ORIGIN || null,
  users: adminUserList,
  configView: adminConfigView,
  freePlan: freePlanSettings,
  maintenance: () => maintenance,
  spendReport,
  ops: {
    createUser: createUserAccount,
    resetPassword: resetUserPassword,
    setPlan: setUserPlan,
    deleteUser: deleteUserAccount,
    updateConfig: updateAdminConfig,
    setMaintenance,
    importPrices,
  },
  dashboard: () => dashboard,
  mcp: () => mcpServer,
  // `base`: the address the Board called, when MOCKY_ORIGIN does not say it.
  kosmyBoard: (base) => kosmyBoardAdminView(loadConfig(), MOCKY_ORIGIN || base || ''),
  // Names only — a provider and a model — never a key or a base URL's query.
  providers: () => {
    const text = Object.fromEntries(
      TEXT_PROFILES.map((p) => {
        const t = textConfig.target(p)
        return [p, t ? { provider: t.id, model: t.model } : null]
      }),
    )
    const image = (p) => {
      const x = images.configStore.profile(p)
      return x?.provider ? { provider: x.provider, model: x.model } : null
    }
    const video = images.configStore.videoProfile()
    const vc = videoConfig.get() || {}
    return {
      text,
      images: { content: image('content'), inspiration: image('inspiration'), edit: image('edit') },
      video: video?.provider ? { provider: video.provider, model: video.model } : null,
      worker: Boolean(vc.enabled && vc.workerUrl),
    }
  },
})

// ---- the users Kosmy Board manages (server/board-admin/users.js) ----
// Created here because it reaches the MCP server's access list; mounted at the
// top of the file, next to the Board's admin, and called by sign-in.
const boardUsers = createBoardUsers({
  loadConfig,
  loadUsers,
  saveUsers,
  oidc: kosmyOidc,
  jtis: boardJtis,
  assignNewcomerPlan,
  revokeSessions,
  forgetPresence: (id) => presence.forget(id),
  mcpAccess: () => mcpServer.accessList(),
  setMcpAccess: (userId, allowed, by) => mcpServer.setUserAccess(userId, allowed, by),
  mcpDisabled: (userId) => mcpServer.onUserDisabled(userId),
  isMaintenance: () => maintenance.on,
  audit,
  auditActor,
  clientIp,
})

// ---- the typefaces generated screens are set in (src/lib/fonts) ----
//
// Mounted on its own, before the frontend, for three reasons the generic
// static mount cannot serve:
//  - A font is always fetched in CORS mode, and every preview is a sandboxed
//    frame with an OPAQUE origin, so the request says `Origin: null`. Without
//    `Access-Control-Allow-Origin` the browser refuses the face and the screen
//    falls back in silence — the same failure as not shipping the file. `*` is
//    safe here for the reason /vendor needs no session: these are public,
//    licence-redistributable files, identical for everyone.
//  - Every file name carries a hash of its bytes (scripts/vendor-fonts.mjs), so
//    unlike /vendor they can be cached as immutable.
//  - A missing face must be a 404. The SPA fallback below answers any unknown
//    path with index.html and a 200, which a browser then fails to parse as a
//    font, slowly.
// dist/fonts after a build; public/fonts when the server runs beside `vite`.
{
  const fontsDir = [path.join(dist, 'fonts'), path.join(ROOT_DIR, 'public', 'fonts')].find((d) => fs.existsSync(d))
  if (fontsDir) {
    app.use(
      '/fonts',
      express.static(fontsDir, {
        fallthrough: false,
        index: false,
        setHeaders(res, filePath) {
          res.setHeader('Access-Control-Allow-Origin', '*')
          res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
          res.setHeader(
            'Cache-Control',
            filePath.endsWith('.woff2') ? 'public, max-age=31536000, immutable' : 'no-cache',
          )
        },
      }),
    )
  }
}

// ---- serve the built frontend (production) ----
if (fs.existsSync(dist)) {
  app.use(
    express.static(dist, {
      // Vite fingerprints everything under /assets (index-CNtvTjn8.js), so those
      // names change whenever the contents do and can be cached permanently.
      // With no cache headers at all, every reload revalidated the lot — 3 MB of
      // Babel included — which on a home server over a slow link is the whole
      // start-up cost, paid again each time for bytes that had not changed.
      // Everything else (index.html, the favicon, public/vendor) keeps its name
      // across releases, so it must be revalidated or an update never lands.
      setHeaders(res, filePath) {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
        } else {
          res.setHeader('Cache-Control', 'no-cache')
        }
      },
    }),
  )
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/__provider') ||
      req.path.startsWith('/sso') ||
      req.path.startsWith('/auth/kosmy-board')
    )
      return next()
    // Never cached: this is the document that names the fingerprinted bundles,
    // so a stale copy pins the browser to the previous release forever.
    res.setHeader('Cache-Control', 'no-cache')
    res.sendFile(path.join(dist, 'index.html'))
  })
} else {
  // Without this warning the server starts happily and every page is a bare
  // 404 — the single most confusing way to run `npm start` before `npm run build`.
  console.warn(
    `\n  dist/ not found (${dist}).\n` +
      '  The API is up but there is no frontend to serve. Run `npm run build` first,\n' +
      '  or use `npm run dev:all` for development.\n',
  )
}

// MOCKY_PORT wins over the generic PORT so a dev harness that injects PORT (to
// tell Vite which port to use) can't accidentally push the backend onto the
// Vite port and collide with it. Production hosts that set PORT still work.
const PORT = process.env.MOCKY_PORT || process.env.PORT || 8787
// Which interface to listen on. Loopback by default: `app.listen(PORT)` with no
// host binds every interface, so `npm start` put an instance with open sign-ups
// — whose first account is the admin — on the LAN for anyone to claim.
//
// Distinct from MOCKY_BIND, which is the HOST-side publish address in
// docker-compose. Inside a container the server must listen on 0.0.0.0 or the
// published port reaches nothing, so the image sets MOCKY_HOST=0.0.0.0 and the
// loopback default protects source installs, which have no such indirection.
const HOST = process.env.MOCKY_HOST || '127.0.0.1'

/**
 * Whether we are running inside a container, so the boot message can tell the
 * truth about what 0.0.0.0 means here. Both markers are the standard ones:
 * Docker creates /.dockerenv, and Podman/OCI runtimes set container=.
 */
function inContainer() {
  if (process.env.container) return true
  try {
    return fs.existsSync('/.dockerenv')
  } catch {
    return false
  }
}

const server = app.listen(PORT, HOST, () => {
  console.log(`Mocky backend on http://localhost:${PORT}`)
  if (HOST === '127.0.0.1' || HOST === 'localhost') {
    console.log('Listening on loopback only. Set MOCKY_HOST=0.0.0.0 to reach it from another machine.')
  } else if (inContainer()) {
    // Do NOT warn here. 0.0.0.0 is the only value that works inside a
    // container — the published port reaches nothing otherwise — so a scary
    // line at every boot would be both wrong and unactionable. What actually
    // limits access is the host side of the port mapping.
    console.log(`Listening on ${HOST} (normal in Docker — access is limited by MOCKY_BIND on the host side).`)
  } else {
    console.log(
      `Listening on ${HOST} — reachable from your network.\n` +
        '  Anyone who can reach this port can spend the model credits this instance pays for.\n' +
        '  Put it behind a reverse proxy, or set MOCKY_HOST=127.0.0.1 to close it again.',
    )
  }
  const pruned = pruneSessions()
  if (pruned) console.log(`Sessions: pruned ${pruned} expired`)
  system.start()
  console.log(
    ssoEnabled
      ? `SSO: enabled (Dashy at ${SSO_DASHY_URL})`
      : 'SSO: disabled (set SSO_SHARED_SECRET, SSO_DASHY_URL and MOCKY_ORIGIN in .env to enable)',
  )
})

// Without this, a busy port kills the process with a raw stack trace — and under
// `npm run dev:all` concurrently takes Vite down with it, so the visible symptom
// is "the dev server won't start" with no mention of the port.
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `\nPort ${PORT} is already in use.\n` +
        '  Another Mocky (or another app) is running there. Stop it, or start Mocky on\n' +
        `  a different port:  MOCKY_PORT=8788 npm start\n`,
    )
  } else if (err.code === 'EACCES') {
    console.error(`\nNot allowed to listen on port ${PORT}. Ports below 1024 need elevated rights.\n`)
  } else {
    console.error(`\nMocky could not start: ${err.message}\n`)
  }
  process.exit(1)
})

// Graceful shutdown: close MCP servers (kill spawned children) before exiting.
let shuttingDown = false
async function gracefulShutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  // First: an open live stream is a request that never ends, and it would hold
  // `server.close()` until the three-second fallback below.
  system.stop()
  dashboard.closeAll()
  dataEvents.closeAll()
  mcpServer.flush()
  void mcpRunner.shutdown()
  console.log(`\n${signal} received — shutting down Muse MCP servers…`)
  try {
    await muse.host.shutdown()
  } catch {
    /* ignore */
  }
  server.close(() => process.exit(0))
  // Don't hang forever if a socket is stuck.
  setTimeout(() => process.exit(0), 3000).unref()
}
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => gracefulShutdown(sig))
}
