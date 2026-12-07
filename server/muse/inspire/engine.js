// Inspiration Engine orchestrator: Discover → Distill → Dossier. Emits stage
// progress (reused by the streaming UI in Phase 4). Never blocks (M3): missing
// fetcher/LLM just means fewer inputs; the dossier always resolves (LLM or the
// deterministic pattern fallback).
import { discover } from './discover.js'
import { distillAll } from './distill.js'
import { buildDossier, dossierToMarkdown } from './dossier.js'
import { refineDistinctiveness } from './distinctiveness.js'

const sameUrl = (u) => {
  try {
    const x = new URL(String(u).trim())
    x.hash = ''
    return x.toString()
  } catch {
    return String(u)
  }
}

/**
 * @param {object} args  { prompt, urls?, useFetch?, language?, projectName? }
 * @param {object} deps  { fetcher?, llm?|null, patterns, blacklist, onProgress?, onNotice?, onRead?, signal? }
 * @returns {Promise<{dossier, markdown, cards, sources, reads, patterns, notices, source}>}
 */
export async function runInspiration(args, deps) {
  const notices = []
  const onNotice = (m) => {
    notices.push(m)
    deps.onNotice?.(m)
  }
  const onProgress = deps.onProgress || (() => {})

  // What became of each address, as the fetcher and the distiller said it: the
  // last word about a page is the one that counts, in the order they were read.
  const own = new Set((args.urls || []).map(sameUrl))
  const reads = new Map()
  const onRead = (r) => {
    const read = { ...reads.get(r.url), ...r, own: own.has(sameUrl(r.url)) }
    reads.set(r.url, read)
    deps.onRead?.(read)
  }

  const patternHints = deps.patterns.match(args.prompt)
  let cards = []
  let sources = []

  if (args.useFetch !== false && deps.fetcher) {
    onProgress('discovering')
    const disc = await discover(
      { prompt: args.prompt, urls: args.urls, sources: deps.sources?.() },
      { fetcher: deps.fetcher, onNotice, onRead, signal: deps.signal },
    )
    sources = disc.sources
    if (disc.fetched.length && deps.llm) {
      onProgress('distilling')
      cards = await distillAll(deps.llm, disc.fetched, {
        onNotice,
        cache: deps.fetcher.cache,
        onDrop: (url, reason) => onRead({ url, state: 'failed', reason }),
      })
    } else if (disc.fetched.length && !deps.llm) {
      onNotice('Muse: fetched inspiration but no model configured — using patterns only')
    }
  }

  onProgress('dossier')
  let dossier = await buildDossier(
    deps.llm || null,
    {
      prompt: args.prompt,
      cards,
      patternHints,
      blacklist: deps.blacklist,
      language: args.language,
      // The user's own picture or clip, when one is selected — its measured
      // palette, and the bytes themselves if the model has vision.
      userMedia: args.userMedia,
      // A picture linked in Muse's Inspiration field: the look to be inspired
      // by, never placed (./dossier.js, buildReferenceSection).
      reference: args.reference,
      pictureSubject: args.pictureSubject,
      // Whether this screen gets a Motion film is decided in the same answer —
      // see ./film.js. Null when the composer did not ask.
      motion: args.motion ?? null,
      creative: args.creative === true,
    },
    { onNotice },
  )
  // Distinctiveness self-critique (§5.3) — one score + at most one revise.
  // Opt-out via args.distinctiveness === false. Best-effort, never blocks.
  //
  // Not with the user's reference picture. The critic sees a concept and a
  // palette, never the picture, and a direction faithful to a quiet thank-you
  // card reads "generic" to it — so it rewrote the concept at a high
  // temperature and swapped the accent for a "bolder" one, undoing the very
  // fidelity the reference was given for.
  if (deps.llm && args.distinctiveness !== false && !args.reference) {
    onProgress('refining')
    dossier = await refineDistinctiveness(deps.llm, dossier, { prompt: args.prompt, creative: args.creative === true }, { onNotice })
  }
  const markdown = dossierToMarkdown(dossier, { projectName: args.projectName })
  onProgress('done')

  return {
    dossier,
    markdown,
    cards,
    reads: [...reads.values()],
    sources: sources.map((s) => ({ id: s.id, url: s.url })),
    patterns: patternHints.map((p) => ({ id: p.id, name: p.name })),
    notices,
    source: dossier.__source,
  }
}
