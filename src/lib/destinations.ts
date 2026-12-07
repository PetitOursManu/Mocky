/**
 * Sending an export to another application instead of downloading it: the
 * browser's half of server/destinations.js (a folder, a webhook) and of
 * server/calendy.js (a post to validate).
 *
 * The file is made HERE, by the very exporter the download uses — so what
 * arrives is what "Télécharger" would have saved — and handed to the server,
 * which holds the password and makes the call.
 */
export type DestinationKind = 'webdav' | 'webhook'

export interface Destination {
  id: string
  kind: DestinationKind
  name: string
  host: string
}

export interface NewDestination {
  kind: DestinationKind
  name: string
  url: string
  /** webdav only. */
  user?: string
  /** The app password (webdav), or a token sent as `Authorization: Bearer` (webhook, optional). */
  secret?: string
}

/** Why a send or a connection failed. A closed list: the interface has a sentence for each. */
export const SEND_FAILURES = ['refused', 'not-found', 'too-large', 'redirect', 'not-allowed', 'unreachable', 'bad-url', 'full', 'gone', 'failed'] as const
export type SendFailure = (typeof SEND_FAILURES)[number]

export class SendError extends Error {
  constructor(readonly code: SendFailure) {
    super(code)
    this.name = 'SendError'
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  const body = (await res.json().catch(() => ({}))) as { code?: string }
  if (!res.ok) {
    throw new SendError((SEND_FAILURES as readonly string[]).includes(body.code ?? '') ? (body.code as SendFailure) : res.status === 413 ? 'too-large' : 'failed')
  }
  return body as T
}

export const listDestinations = (signal?: AbortSignal) => call<{ destinations: Destination[]; max: number }>('/api/destinations', { signal })

export const addDestination = (d: NewDestination) =>
  call<{ destinations: Destination[]; id: string }>('/api/destinations', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) })

export const removeDestination = (id: string) => call<{ destinations: Destination[] }>(`/api/destinations/${encodeURIComponent(id)}`, { method: 'DELETE' })

export function sendFile(
  id: string,
  file: { blob: Blob; filename: string },
  about: { title?: string; project?: string },
  signal?: AbortSignal,
): Promise<{ filename: string }> {
  const q = new URLSearchParams({ filename: file.filename, type: file.blob.type.split(';')[0] })
  if (about.title) q.set('title', about.title.slice(0, 200))
  if (about.project) q.set('project', about.project.slice(0, 200))
  return call(`/api/destinations/${encodeURIComponent(id)}/send?${q}`, {
    method: 'POST',
    // Always bytes, whatever the file is: a JSON or a text type would be parsed
    // on the way in. What it IS travels in `type`.
    headers: { 'content-type': 'application/octet-stream' },
    body: file.blob,
    signal,
  })
}

export const CALENDY_NETWORKS = ['Instagram', 'Facebook', 'LinkedIn'] as const
export type CalendyNetwork = (typeof CALENDY_NETWORKS)[number]

/** The network a screen was made for, when its campaign piece or its format says so; Instagram otherwise. */
export function networkFor(screen: { page?: string; campaign?: { format: string } }): CalendyNetwork {
  const f = screen.campaign?.format ?? ''
  if (f === 'linkedin') return 'LinkedIn'
  if (f === 'facebook') return 'Facebook'
  return !f && screen.page === 'social-landscape' ? 'LinkedIn' : 'Instagram'
}

/** Calendy's own limit per picture (PHOTO_MAX in server/calendy.js). */
const CALENDY_PHOTO_MAX = 8 * 1024 * 1024

/**
 * One post in Calendy, as an IDEA: never validated nor published from here. Its
 * pictures go in each visual the networks use — Calendy has one shared by
 * Instagram and Facebook, and one for LinkedIn.
 */
export async function sendToCalendy(
  post: { title: string; date: string; time?: string; networks: CalendyNetwork[] },
  pictures: Blob[],
  signal?: AbortSignal,
): Promise<{ pictures: number }> {
  const slots = [
    ...(post.networks.some((n) => n !== 'LinkedIn') ? ['meta'] : []),
    ...(post.networks.includes('LinkedIn') ? ['linkedin'] : []),
  ]
  if (pictures.some((p) => p.size > CALENDY_PHOTO_MAX)) throw new SendError('too-large')
  const made = await plain<{ id: string }>('/api/calendy/posts', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ date: post.date, time: post.time || undefined, titre: post.title, plateformes: post.networks }),
    signal,
  })
  for (const slot of slots) {
    for (const [i, picture] of pictures.entries()) {
      await plain(`/api/calendy/posts/${encodeURIComponent(made.id)}/photo/${slot}${i === 0 ? '?replace=1' : ''}`, {
        method: 'POST',
        headers: { 'content-type': picture.type === 'image/jpeg' ? 'image/jpeg' : 'image/png' },
        body: picture,
        signal,
      })
    }
  }
  return { pictures: pictures.length }
}

/** Calendy's route answers a sentence, which is what is shown. */
async function plain<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof body?.error === 'string' ? body.error : `HTTP ${res.status}`)
  return body as T
}
