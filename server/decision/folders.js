// Filing a project in the right folder: the decision model reads what a
// project is and says which of the account's folders it belongs in, or none
// (docs/decision-model.md, "Filing projects").
//
// Asked for on 2026-12-18: "utiliser les modèles de décision pour ranger les
// projets dans les bons dossiers directement". It is the question a decision
// model is for — one choice among a few options, with a probability — and the
// probability is what keeps it honest: a project that does not clearly belong
// anywhere stays at the top, where its owner will see it, rather than being
// put somewhere on a coin toss and looked for later.
//
// Three rules:
// - "none" is always an option, and it wins every doubt (`FILING_THRESHOLD`).
//   A project filed wrongly is worse than one not filed: it has left the page
//   its owner was looking at.
// - Only the folder's NAME, where it sits and — for a default folder — what it
//   is for travel. Never a project's code: its name, the request it was made
//   from and its screens' types say what it is.
// - Invariant Q5: what a person typed is DATA. The project is the decision's
//   `state`; a folder's name reaches an option only through a closed charset
//   (`cleanName`), so it can name a folder and say nothing else.
import { langOf } from './grid.js'

/**
 * The folders every account starts with, and what each is FOR — said to the
 * model, because "Perso" alone is a word and not a rule. A MIRROR of
 * FOLDER_PRESETS in src/lib/folderTree.ts (the server cannot import TypeScript
 * at the 22.12 floor); folders.test.js holds the two lists together.
 */
export const FOLDER_PRESET_USES = {
  social: 'content made to be posted on social networks: Instagram, Facebook, LinkedIn or TikTok posts, stories, carousels, covers, a social media campaign',
  work: 'professional work: a company or client website, a business application or dashboard, a report, a presentation, an invoice, documentation, a job-related document',
  personal: 'private life: family, friends and hobbies — a birthday or wedding invitation, a personal CV, a personal blog, a club, a trip, a gift',
}
export const FOLDER_PRESET_IDS = Object.keys(FOLDER_PRESET_USES)

/** The probability the chosen folder needs. Under it the project stays where it is. */
export const FILING_THRESHOLD = 0.6

/** One call per project: a request files a handful, not a library. */
export const FILING_MAX_PROJECTS = 12
/** Past this the options stop being a choice a model reads; the first ones, in the order sent. */
export const FILING_MAX_FOLDERS = 30

const QUESTION = 'folder'

const clip = (s, n) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '')

/**
 * A folder's name as an option may carry it: letters, digits, spaces and the
 * punctuation a name is made of. No quote, colon, bracket or line break — the
 * characters an instruction is built from.
 */
export function cleanName(s) {
  return clip(String(s ?? '').replace(/[^\p{L}\p{N} '&+\-_.,/()]/gu, ' '), 60)
}

/** What travels from the browser, bounded and nothing else. */
export function filingInputFrom(body) {
  const b = body && typeof body === 'object' ? body : {}
  const folders = (Array.isArray(b.folders) ? b.folders : [])
    .filter((f) => f && typeof f.id === 'string' && f.id.length <= 80)
    .map((f) => ({
      id: f.id,
      name: cleanName(f.name),
      inside: cleanName(f.inside),
      preset: FOLDER_PRESET_IDS.includes(f.preset) ? f.preset : null,
    }))
    .filter((f) => f.name)
    .slice(0, FILING_MAX_FOLDERS)
  const projects = (Array.isArray(b.projects) ? b.projects : [])
    .filter((p) => p && typeof p.id === 'string' && p.id.length <= 80)
    .map((p) => ({
      id: p.id,
      name: clip(p.name, 200),
      request: clip(p.request, 1200),
      types: (Array.isArray(p.types) ? p.types : []).map((t) => clip(t, 40)).filter(Boolean).slice(0, 8),
    }))
    .filter((p) => p.name || p.request)
    .slice(0, FILING_MAX_PROJECTS)
  return { lang: langOf(b.lang), auto: b.auto === true, folders, projects }
}

/** The one question: which folder, over keys that are positions and never a folder's own id. */
export function filingQuestion(folders) {
  const options = {}
  folders.forEach((f, i) => {
    const where = f.inside ? `the folder ${f.name} inside ${f.inside}` : `the folder ${f.name}`
    options[`f${i}`] = f.preset ? `${where}, for ${FOLDER_PRESET_USES[f.preset]}` : where
  })
  options.none = 'none of these folders clearly fits this project'
  return {
    id: QUESTION,
    type: 'choice',
    instructions:
      'Which of these folders does this project belong in? Judge by what the project IS — its name, the request it was made from, the kind of screens it holds — against what each folder is for or is named. Choose "none" unless one folder clearly fits: a project left unfiled is easy to file, a project filed wrongly is lost.',
    options,
  }
}

/** The content a decision reads: one project. */
export function filingState(project) {
  return {
    project: {
      name: project.name || undefined,
      request: project.request || undefined,
      screenTypes: project.types.length ? project.types : undefined,
    },
  }
}

/**
 * One answer read into a folder id, or null. With probabilities, the chosen
 * folder needs `FILING_THRESHOLD`; a text model standing in has none, and its
 * choice is taken as given — it was offered "none" like any other.
 */
export function filedFolder(answer, folders) {
  if (answer?.type !== 'choice' || answer.value === 'none') return null
  const m = /^f(\d+)$/.exec(String(answer.value))
  const folder = m ? folders[Number(m[1])] : null
  if (!folder) return null
  const p = answer.probabilities?.[answer.value] ?? answer.confidence ?? null
  if (typeof p === 'number' && p < FILING_THRESHOLD) return null
  return { folder: folder.id, p: typeof p === 'number' ? p : null }
}

/**
 * Ask, one project at a time, and return those that found a folder. A project
 * the engine did not answer for is simply absent — it stays where it is.
 *
 * @param {{decide:Function, engines:()=>string[], available:string|null}} decider  decide.js
 * @returns {Promise<{filed:{project:string, folder:string, p:number|null}[], asked:number, engines:string[]}>}
 */
export async function fileProjects(input, { decider, signal }) {
  if (!input.folders.length || !input.projects.length || !decider?.available) return { filed: [], asked: 0, engines: [] }
  const question = filingQuestion(input.folders)
  const filed = []
  for (const project of input.projects) {
    if (signal?.aborted) break
    const answers = await decider.decide({ state: filingState(project), questions: [question], signal })
    const hit = filedFolder(answers[QUESTION], input.folders)
    if (hit) filed.push({ project: project.id, ...hit })
  }
  return { filed, asked: input.projects.length, engines: decider.engines() }
}
