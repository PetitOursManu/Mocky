/**
 * "Un thème visuel complètement différent, couleurs comprises" — an edit that
 * asks to LEAVE the art direction, read with no model.
 *
 * Why this exists: such a request went through the ordinary edit, and an
 * ordinary edit is told two things that both forbid it. The direction rides in
 * the system turn as "authoritative, follow its colour tokens exactly", and
 * EDIT_RULES says "keep every colour and class byte-for-byte". A model handed
 * "change everything" against two rules saying "change nothing" obeys the
 * rules: the screen came back in the same palette, more than once, and the
 * person had no way to change the direction of a project in progress from the
 * composer at all.
 *
 * So the intent is read first, and it changes which pass runs
 * (ProjectView's edit, the MCP runner's `edit`):
 *
 * - `new`: the model writes a NEW direction from the request
 *   (`writeNewDirection` in generate.ts), the screen is restyled under it
 *   (`RESTYLE_RULES`, not EDIT_RULES), and it becomes the project's direction,
 *   so the next screens follow — the token offer then proposes the others.
 * - `follow`: no new document; the screen is restyled under the direction in
 *   force ("aligne cet écran sur la direction du projet"), which an ordinary
 *   edit could not do either, for the same two reasons.
 *
 * Deliberately narrow. A false positive repaints a screen the person wanted
 * touched in one place, so a style word alone ("un style plus moderne pour le
 * bouton") is not enough: the request must name the WHOLE look (a direction,
 * an identity, a visual theme) or say that the change is total.
 */
export type RestyleIntent = 'new' | 'follow'

/** Lower-case, accents folded, apostrophes unified: the patterns below are written once. */
function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
}

/**
 * What the WHOLE look is called. "couleurs" is not in it, and "style",
 * "design" or "look" count only with a word that makes the change total and
 * no part of the screen they are narrowed to (`NARROWED`).
 */
const LOOK_FR = "(?:direction artistique|\\bda\\b|identite visuelle|charte graphique|charte|theme(?: visuel| graphique)?|univers (?:visuel|graphique)|ambiance (?:visuelle|graphique)|look|habillage|design|style(?: visuel| graphique)?|palette)"
const LOOK_EN = '(?:art direction|visual identity|visual (?:theme|style|language)|brand (?:look|identity)|theme|look(?: and feel)?|design|style|palette|aesthetic)'
/** The words that make a change total. */
const TOTAL_FR = '(?:completement|totalement|entierement|radicalement|du tout au tout|de zero|de a a z)'
const TOTAL_EN = '(?:completely|totally|entirely|radically|fully|whole|entire|from scratch)'
const OTHER_FR = '(?:different|differente|nouveau|nouvelle|nouvel|autre)'
const OTHER_EN = '(?:different|new|another|fresh)'

const NEW_PATTERNS: RegExp[] = [
  // "un thème visuel complètement différent", "une DA totalement nouvelle"
  new RegExp(`${LOOK_FR}[^.!?\\n]{0,40}?${TOTAL_FR}[^.!?\\n]{0,12}?${OTHER_FR}`),
  // "complètement différent(e) … style / thème" — the adjective first
  new RegExp(`${TOTAL_FR} ${OTHER_FR}[^.!?\\n]{0,30}?${LOOK_FR}`),
  // "une nouvelle direction artistique", "une autre identité visuelle", "un autre thème"
  /\b(?:nouvel(?:le)?|autre|differente?) (?:direction artistique|identite visuelle|charte graphique|theme(?: visuel| graphique)?|univers visuel|da)\b/,
  /\b(?:direction artistique|identite visuelle|charte graphique|theme visuel|univers visuel) (?:nouvelle|differente|autre)\b/,
  // "change complètement le style", "change tout le design", "refais entièrement le look"
  new RegExp(`\\b(?:chang|modifi|refai|refair|revoi|repens|transform|remplac)\\w*(?: moi)?(?: ${TOTAL_FR}| tout| toute)(?: le| la| l'| les| son| sa| ses| de)? ?${LOOK_FR}`),
  new RegExp(`\\b(?:chang|modifi|refai|refair|revoi|repens|transform|remplac)\\w*(?: moi)? (?:le|la|l'|les|son|sa|ses)? ?${LOOK_FR}[^.!?\\n]{0,30}?${TOTAL_FR}`),
  // "repars de zéro sur le design", "un look qui n'a rien à voir"
  new RegExp(`${LOOK_FR}[^.!?\\n]{0,30}?(?:qui n'a rien a voir|sans rapport avec)`),
  // EN — "a completely different theme", "a whole new look", "a new art direction"
  new RegExp(`\\b${TOTAL_EN} (?:${OTHER_EN} )?${LOOK_EN}`),
  new RegExp(`\\b(?:a |an )?(?:new|different|another|fresh) (?:art direction|visual identity|visual theme|visual style|brand identity|look and feel)\\b`),
  new RegExp(`\\b(?:change|redo|rework|replace|rethink|overhaul)\\w* (?:the |its |this )?(?:${TOTAL_EN} )?${LOOK_EN}[^.!?\\n]{0,30}?${TOTAL_EN}`),
  new RegExp(`\\b(?:change|redo|rework|replace|rethink|overhaul)\\w* (?:the |its |this )?${TOTAL_EN} ${LOOK_EN}`),
  /\bredesign\w*\b[^.!?\n]{0,30}?\b(?:completely|from scratch|entirely|totally)\b/,
  /\b(?:completely|totally|entirely) redesign/,
]

const FOLLOW_PATTERNS: RegExp[] = [
  // "aligne cet écran sur la direction du projet", "applique la DA du projet"
  /\b(?:appliqu|align|remet|mets?|adapt|conform|harmonis)\w*\b[^.!?\n]{0,40}?\b(?:direction artistique|\bda\b|charte(?: graphique)?|identite visuelle|design system|theme)\b[^.!?\n]{0,25}?\b(?:du projet|actuelle?|en vigueur|courante?|des autres ecrans)\b/,
  // EN — "apply the project's art direction to this screen"
  /\b(?:apply|align|match|conform|bring)\w*\b[^.!?\n]{0,40}?\b(?:the )?(?:project'?s?|current) (?:art direction|design system|visual identity|theme|direction)\b/,
]

/**
 * What a composer edit asks of the look, or null for an ordinary edit.
 * `new` wins over `follow`: "une nouvelle DA, pas celle du projet" names both.
 */
export function restyleIntent(text: string): RestyleIntent | null {
  const t = fold(text || '')
  if (!t.trim()) return null
  if (NEW_PATTERNS.some((re) => wholeLook(t, re))) return 'new'
  if (FOLLOW_PATTERNS.some((re) => wholeLook(t, re))) return 'follow'
  return null
}

/**
 * The parts of a screen a look word can be narrowed to. "Change complètement
 * le style DU BOUTON" is a request about one button, and repainting the screen
 * for it is the false positive this module must not have.
 */
const PART = '(?:bouton|boutons|titre|titres|carte|cartes|en-tete|header|footer|pied de page|menu|nav|navigation|logo|icone|icones|image|images|photo|photos|lien|liens|formulaire|champ|champs|section|bloc|encart|tableau|badge|texte|paragraphe|hero|banniere|button|buttons|card|cards|title|heading|link|links|form|field|icon|icons|banner|table)'
const OF_PART = `\\b(?:du|de la|de l'|des|de ce|de cette|de mon|de ma|pour (?:le|la|l'|les|ce|cette)|sur (?:le|la|l'|les)|of (?:the|this|my)|for (?:the|this|my)|on (?:the|this|my)) ?${PART}\\b`
/** Right after the match ("le style | du bouton"), or inside it ("the style of the button completely"). */
const NARROWED_AFTER = new RegExp(`^[^.!?\\n]{0,12}?${OF_PART}`)
const NARROWED_WITHIN = new RegExp(OF_PART)

function wholeLook(t: string, re: RegExp): boolean {
  const m = re.exec(t)
  if (!m) return false
  return !NARROWED_WITHIN.test(m[0]) && !NARROWED_AFTER.test(t.slice(m.index + m[0].length))
}

/** The hex colours a document or a screen uses, six digits, lower case. */
export function hexesIn(text: string | null | undefined): Set<string> {
  const out = new Set<string>()
  for (const m of (text || '').matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
    const h = m[1].toLowerCase()
    out.add(h.length === 3 ? h.split('').map((c) => c + c).join('') : h)
  }
  return out
}

/**
 * Whether a new direction actually LEFT the old one, measured rather than
 * trusted to the prompt (the Three directions' lesson: asked for something
 * different, a model returns the same beige). Half the new palette or more
 * already in the old one is the same direction with a word changed.
 */
export function paletteLeft(before: string | null | undefined, after: string | null | undefined): boolean {
  const next = hexesIn(after)
  if (!next.size) return false
  const old = hexesIn(before)
  if (!old.size) return true
  let shared = 0
  for (const h of next) if (old.has(h)) shared++
  return shared / next.size < 0.5
}
