/**
 * The icons a `<Visual>` draws: Phosphor's (MIT, https://phosphoricons.com),
 * 1,512 of them, in five STYLES drawn by one hand — which is how "several
 * styles" stays one look rather than three icon sets side by side (decided with
 * the user, `plans/visuels.md`, lot 1).
 *
 * The path data is not here: it is one script per style under `public/icons/`
 * (`scripts/vendor-icons.mjs`), loaded by the frame the first time a visual
 * needs that style. What is here is what the rest of Mocky reads without the
 * data: the names (to check an icon a model wrote), the styles, the names the
 * model's card offers by theme, and how a direction picks a style.
 *
 * Before Phosphor a visual drew the 76 icons of `snippets/Icons.ts`, by their
 * PascalCase names. Those names stay valid two ways: a screen with no
 * `iconStyle` draws exactly what it drew before (`Icon[name]` first), and every
 * one of them resolves to a Phosphor icon through `ICON_ALIASES` once a style
 * is set — a test holds both.
 */
import list from './iconNames.json'

export const VISUAL_ICON_STYLES = ['line', 'thin', 'bold', 'fill', 'duotone'] as const
export type VisualIconStyle = (typeof VISUAL_ICON_STYLES)[number]
export function isVisualIconStyle(v: unknown): v is VisualIconStyle {
  return typeof v === 'string' && (VISUAL_ICON_STYLES as readonly string[]).includes(v)
}

/** Every Phosphor name, kebab-case, with its categories. */
export const ICON_NAMES: ReadonlySet<string> = new Set((list.names as [string, string[]][]).map(([n]) => n))
export const ICON_CATEGORIES: Readonly<Record<string, readonly string[]>> = Object.fromEntries(list.names as [string, string[]][])
export const PHOSPHOR_VERSION: string = list.version

/**
 * The old `Icon` names that are not Phosphor's own PascalCase name. Lucide's
 * vocabulary, mostly — which is also the vocabulary a model reaches for, so
 * the common ones a model writes (`Utensils`, `Mail`) are listed too.
 */
export const ICON_ALIASES: Readonly<Record<string, string>> = {
  home: 'house',
  search: 'magnifying-glass',
  settings: 'gear',
  'chevron-right': 'caret-right',
  'chevron-left': 'caret-left',
  'chevron-down': 'caret-down',
  'chevron-up': 'caret-up',
  edit: 'pencil-simple',
  mail: 'envelope',
  filter: 'funnel',
  menu: 'list',
  'trending-up': 'trend-up',
  'trending-down': 'trend-down',
  'dollar-sign': 'currency-dollar',
  euro: 'currency-eur',
  'more-horizontal': 'dots-three',
  'eye-off': 'eye-slash',
  twitter: 'x-logo',
  github: 'github-logo',
  'git-hub': 'github-logo',
  'linked-in': 'linkedin-logo',
  'you-tube': 'youtube-logo',
  linkedin: 'linkedin-logo',
  facebook: 'facebook-logo',
  instagram: 'instagram-logo',
  youtube: 'youtube-logo',
  'volume-2': 'speaker-high',
  volume: 'speaker-low',
  music: 'music-note',
  zap: 'lightning',
  send: 'paper-plane-tilt',
  smile: 'smiley',
  'message-circle': 'chat-circle',
  award: 'medal',
  sparkles: 'sparkle',
  cart: 'shopping-cart',
  utensils: 'fork-knife',
  accessibility: 'wheelchair',
  'bar-chart': 'chart-bar',
  'pie-chart': 'chart-pie',
  'line-chart': 'chart-line',
  target: 'target',
  building: 'buildings',
  'map-pin': 'map-pin',
  'check-circle': 'check-circle',
  'alert-triangle': 'warning',
  'help-circle': 'question',
  'refresh-cw': 'arrows-clockwise',
  'shield-check': 'shield-check',
  rocket: 'rocket-launch',
}

/** `MusicNote`, `music_note`, `Music Note` → `music-note`. */
function kebab(name: string): string {
  return name
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Za-z])([0-9])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase()
}

/** The Phosphor name an icon name means, or null when Phosphor has none. */
export function iconKey(name: string | null | undefined): string | null {
  if (typeof name !== 'string' || !name.trim()) return null
  const k = kebab(name)
  if (ICON_NAMES.has(k)) return k
  const alias = ICON_ALIASES[k]
  if (alias && ICON_NAMES.has(alias)) return alias
  // "volume2" written without the hyphen kebab() adds before a digit.
  const joined = k.replace(/-(\d)/g, '$1')
  if (ICON_ALIASES[joined] && ICON_NAMES.has(ICON_ALIASES[joined])) return ICON_ALIASES[joined]
  return null
}

/**
 * The names the model's card OFFERS, by theme. Not the 1,512: a model shown a
 * thousand names picks the first ones it recognises, and a list is how the
 * offer stays readable. Any Phosphor name is still accepted — the card says so
 * — and `icons.test.ts` fails if one of these stops existing.
 */
export const VISUAL_ICON_THEMES: Readonly<Record<string, readonly string[]>> = {
  people: ['user', 'users', 'users-three', 'user-circle', 'student', 'chalkboard-teacher', 'baby', 'person-simple-walk', 'hand-heart', 'handshake'],
  work: ['briefcase', 'buildings', 'storefront', 'factory', 'office-chair', 'presentation-chart', 'clipboard-text', 'kanban', 'strategy', 'lightbulb'],
  goals: ['target', 'flag', 'trophy', 'medal', 'rocket-launch', 'mountains', 'star', 'crown', 'seal-check', 'puzzle-piece'],
  data: ['chart-bar', 'chart-line-up', 'chart-pie', 'trend-up', 'trend-down', 'gauge', 'percent', 'calculator', 'database', 'funnel'],
  money: ['coins', 'wallet', 'piggy-bank', 'bank', 'credit-card', 'receipt', 'currency-eur', 'currency-dollar', 'tag', 'shopping-cart'],
  time: ['calendar', 'calendar-check', 'clock', 'hourglass', 'timer', 'alarm', 'sun', 'moon'],
  communication: ['envelope', 'chat-circle', 'chats', 'phone', 'megaphone', 'bell', 'share-network', 'paper-plane-tilt', 'newspaper', 'microphone'],
  tech: ['laptop', 'device-mobile', 'globe', 'cloud', 'code', 'cpu', 'wifi-high', 'lock', 'shield-check', 'robot'],
  places: ['house', 'map-pin', 'map-trifold', 'compass', 'bus', 'train', 'airplane', 'car', 'bicycle', 'footprints'],
  events: ['ticket', 'music-note', 'music-notes', 'microphone-stage', 'confetti', 'champagne', 'camera', 'film-slate', 'balloon', 'tent'],
  food: ['fork-knife', 'coffee', 'pizza', 'wine', 'cooking-pot', 'carrot', 'bread', 'ice-cream'],
  health: ['heart', 'heartbeat', 'first-aid', 'pill', 'barbell', 'leaf', 'plant', 'tree', 'recycle', 'drop'],
  learning: ['book-open', 'books', 'graduation-cap', 'pencil-simple', 'notebook', 'certificate', 'exam', 'brain'],
  actions: ['check-circle', 'x-circle', 'warning', 'question', 'info', 'plus-circle', 'arrows-clockwise', 'arrow-right', 'magnifying-glass', 'gear'],
}

/**
 * The style a direction implies, when the model left the attribute out —
 * written by `setVisualDirection` like the corners and the headline face.
 * Read off the same two tokens: square corners and a heavy display face read
 * as a bold, graphic page; a light or serif face as a fine one. Everything
 * else gets `duotone`, Phosphor's own signature and the one that reads least
 * like an office template.
 */
export function iconStyleFor(direction: { radius?: string | null; headingFont?: string | null }): VisualIconStyle {
  const font = (direction.headingFont ?? '').toLowerCase()
  const radius = parseFloat(String(direction.radius ?? ''))
  if (/black|heavy|ultra|extra ?bold|archivo|anton|bebas|oswald|impact|grotesk/.test(font)) return Number.isFinite(radius) && radius <= 2 ? 'fill' : 'bold'
  if (/thin|light|hairline|serif|garamond|playfair|didot|bodoni|cormorant|fraunces/.test(font)) return 'thin'
  if (Number.isFinite(radius) && radius <= 2) return 'bold'
  return 'duotone'
}

/** Every icon a piece of code names in a `<Visual>` doc, as Phosphor keys. */
export function iconKeysIn(code: string): string[] {
  const out = new Set<string>()
  for (const m of code.matchAll(/["']?icon["']?\s*:\s*["']([^"']{1,60})["']/g)) {
    const k = iconKey(m[1])
    if (k) out.add(k)
  }
  return [...out]
}
