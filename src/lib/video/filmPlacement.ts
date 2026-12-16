/**
 * Placing a rendered free-scene film INTO a screen ("Ajouter", in the Motion
 * panel): the instruction the edit pass runs on, and the capability it needs.
 *
 * The film cannot be a picture the person drops in by hand — where it goes and
 * what it replaces depends on the page, which is a model's reading. So the edit
 * pass (`editScreen`, the same one every typed change uses, with its write-back,
 * its locks and Revert) is told what the film IS, which component carries it
 * and with exactly which values, and that whatever it replaces is DELETED, not
 * kept beside it — the user's words: "en remplaçant ce qui doit être remplacé
 * ou supprimé par cette vidéo".
 *
 * Two ways in, and they are two components rather than two styles:
 *  - `scroll`: the film cut into stills and scrubbed by the scroll
 *    (`<ScrollSequence>`, capability `scrollvideo`) — the page's opening;
 *  - `loop`: the film itself, playing muted and looping (`<MotionFilm>`,
 *    capability `motionfilm`) — a hero background, a section, a banner.
 * Both components are force-added capabilities: they need values that only
 * exist once a film was rendered, and the pass is handed them here.
 */

import { scrollTravelFor } from './filmLength'

export type FilmPlacementMode = 'scroll' | 'loop'

export type FilmPlacement =
  | { mode: 'scroll'; base: string; frames: number; hash: string; brief: string; /** The film's length: its scroll travel follows it. */ seconds?: number }
  | { mode: 'loop'; src: string; brief: string }

/** The capability the edit must load for this placement. */
export function placementCapability(p: FilmPlacement): 'scrollvideo' | 'motionfilm' {
  return p.mode === 'scroll' ? 'scrollvideo' : 'motionfilm'
}

/** The edit instruction. Pure; the values are quoted verbatim — they are hashes nobody can guess. */
export function filmPlacementInstruction(p: FilmPlacement): string {
  const about = p.brief.replace(/\s+/g, ' ').trim().slice(0, 900)
  const common = [
    '',
    `What the film shows (data): ${about}`,
    '',
    'REPLACE, do not add beside: the picture, illustration, 3D scene, video, gradient blob or placeholder that this film takes the place of is DELETED from the code — two visuals fighting for one place is the failure here. If the film shows the product, remove the other picture of the product in that place.',
    'Keep every word of the page, its links, its buttons and its other sections exactly as they are. Change nothing else.',
  ]
  if (p.mode === 'scroll') {
    return [
      'ADD THIS FILM TO THE PAGE as its opening: a film cut into frames that the visitor scrolls through.',
      'Use the predefined <ScrollSequence> component EXACTLY like this, IN PLACE OF THE HERO section — after the page\'s header or navigation bar, which stays first and unchanged:',
      '',
      `<ScrollSequence base="${p.base}" frames={${p.frames}} height={${scrollTravelFor(p.seconds)}}>`,
      '  <div className="flex h-full w-full flex-col justify-end …">',
      "    {/* the hero's own eyebrow, headline and subheadline, moved here, on the lower left */}",
      '  </div>',
      '</ScrollSequence>',
      "{/* the hero's call-to-action buttons, right here, after the sequence */}",
      '',
      '`base`, `frames` and `height` are exactly these values; changing `base` or `frames` breaks the film, and `height` is how long the visitor scrolls through it. The hero becomes this sequence: move its eyebrow, headline and subheadline INSIDE, in that one full-size block, on its lower left over a soft gradient of the page\'s darkest colour — never across the middle of the frame, where the film\'s subject is — every word of them in the page\'s lightest colour, an accent word included, and delete the hero section and its former visual. The children receive NO clicks, so the buttons and links of the hero go in a short block right AFTER the sequence, never inside it. Do not put the sequence in a fixed-height box or in a section that scrolls; do not add an <img> or a <video> for it.',
      ...common,
    ].join('\n')
  }
  return [
    'ADD THIS FILM TO THE PAGE: a rendered film that plays by itself, muted and looping.',
    'Use the predefined <MotionFilm> component with exactly this src:',
    '',
    `<MotionFilm src="${p.src}" fit="cover">{/* optional: a few words or a button laid over it */}</MotionFilm>`,
    '',
    'The src is a content hash: copy it character for character. Put the film where it serves the page best for what it shows — the hero\'s background, a feature section, a banner — and give its parent a real height (a hero 70–90vh, a section at least 480px). Never wrap a section, a column or a grid of the page inside it; only a few words or a button go over it.',
    ...common,
  ].join('\n')
}
