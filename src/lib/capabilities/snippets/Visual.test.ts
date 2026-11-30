import { afterEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { VisualSource } from './Visual'
import { VISUAL_BOUNDS, VISUAL_FAMILIES, VISUAL_LAYOUTS, VISUAL_LOOKS, type VisualDoc, type VisualFamily } from '../../visuals/families'

/**
 * `<Visual>` and its layout, run from the very string the preview prepends.
 * The layout is pure arithmetic, so the suite asks it what a browser would
 * take an afternoon to try: every family, at three frame shapes, on the
 * smallest and the largest document it accepts, with long words.
 */

type Node = { kind: string; x: number; y: number; w: number; h: number; g: string; t: Record<string, unknown>; star?: boolean; starText?: boolean; note?: boolean }
type Layout = { nodes: Node[]; links: { points: number[][] }[]; type: Record<string, { s: { L: number; D: number; V: number }; detail: boolean; fits: boolean }>; header: { h: number } }

const lib = new Function(
  'React',
  `${VisualSource}\nreturn { Visual: Visual, layout: mockyVisualLayout, timeline: mockyVisualTimeline, contrast: mockyVisualContrast, mark: mockyVisualMark, inkOn: mockyVisualInkOn, lines: mockyVisualLines, bounds: MOCKY_VISUAL_BOUNDS, families: MOCKY_VISUAL_FAMILIES };`,
)(React) as {
  Visual: React.FC<Record<string, unknown>>
  layout: (family: string, doc: unknown, W: number, H: number, opts?: Record<string, unknown>) => Layout
  timeline: (lay: Layout) => { header: number; nodes: number[]; links: number[]; footer: number; total: number }
  contrast: (a: string, b: string) => number
  mark: (c: string, bg: string, ink: string, floor: number) => string
  inkOn: (bg: string, prefs: string[], floor?: number) => string
  lines: (text: string, size: number, width: number) => number
  bounds: unknown
  families: unknown
}

const FRAMES: [number, number][] = [
  [1180, 620], // a 16:9 slide inside its margin
  [980, 980], // square
  [980, 1250], // 4:5 portrait
]

const WORDS = ['Écouter', 'Cadrer le besoin', 'Prototyper vite', 'Tester avec dix utilisateurs', 'Livrer', 'Mesurer', 'Ajuster', 'Recommencer', 'Partager', 'Documenter']

function docFor(family: VisualFamily, count: number, long = false): VisualDoc {
  const b = VISUAL_BOUNDS[family]
  const items = Array.from({ length: count }, (_, i) => ({
    label: long ? `${WORDS[i % WORDS.length]} anticonstitutionnellement` : WORDS[i % WORDS.length],
    detail: long
      ? 'Une phrase de détail assez longue pour remplir deux lignes au moins dans une carte de taille ordinaire.'
      : 'Une phrase courte de détail.',
    ...(b.values ? { value: (count - i) * 12.5, unit: '%' } : {}),
    ...(b.children || ['mindmap', 'tree', 'before-after', 'fishbone', 'layers'].includes(family) ? { children: ['Premier point', 'Deuxième point', 'Troisième'].slice(0, 1 + (i % 3)) } : {}),
    // Positions spread over the plane, spans that overlap like a real plan.
    x: (i * 7) % 11,
    y: family === 'user-journey' ? ((i * 3) % 5) - 2 : family === 'swimlane' ? (i * 2) % 3 : (i * 4) % 11,
    start: i * 2,
    end: i * 2 + 3,
    total: 10,
    ...(family === 'slope' ? { from: (i + 1) * 9 } : {}),
  }))
  return {
    title: 'Notre méthode en quelques étapes',
    subtitle: 'Ce que nous faisons pour chaque projet, du premier appel à la mise en ligne.',
    items,
    ...(family === 'matrix' || family === 'quadrant-chart' ? { axes: { x: 'Effort', y: 'Impact' } } : {}),
    ...(family === 'quadrant-chart' ? { quadrants: ['À planifier', 'Priorités', 'À oublier', 'Gains rapides'] } : {}),
    ...(family === 'comparison-table' ? { criteria: ['Prix', 'Délai', 'Support'] } : {}),
    ...(family === 'decision-tree' ? { relations: Array.from({ length: count - 1 }, (_, i) => ({ from: Math.floor(i / 2), to: i + 1, label: i % 2 ? 'Non' : 'Oui' })) } : {}),
    ...(family === 'concept-map' ? { relations: Array.from({ length: count - 1 }, (_, i) => ({ from: i, to: i + 1, label: 'mène à' })) } : {}),
    // A Sankey as a tree of flows, two to four columns deep, as real ones are.
    ...(family === 'swimlane' ? { criteria: ['Client', 'Accueil', 'Équipe technique'] } : {}),
    ...(family === 'sankey' ? { relations: Array.from({ length: count - 1 }, (_, i) => ({ from: Math.floor(i / 2), to: i + 1, value: 10 + i })) } : {}),
    ...(family === 'flow' ? { relations: [{ from: 0, to: 1 }, ...(count > 2 ? [{ from: 0, to: 2, label: 'non' }, { from: count - 1, to: 0, label: 'retour' }] : [])] } : {}),
    source: 'Source : étude interne, 2025',
  }
}

const BOXES = new Set(['card', 'band', 'centre', 'dot', 'text', 'swatch', 'donut'])

function overlaps(a: Node, b: Node) {
  // Two discs (packed bubbles) overlap when their centres are closer than their radii,
  // not when their bounding squares meet.
  if ((a as any).shape === 'circle' && (b as any).shape === 'circle') return Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2) < (a.w + b.w) / 2 - 0.5
  return a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5
}

describe('<Visual> layout', () => {
  it('is built from the catalogue, not from a copy of it', () => {
    expect(lib.bounds).toEqual(VISUAL_BOUNDS)
    expect(lib.families).toEqual([...VISUAL_FAMILIES])
  })

  for (const family of VISUAL_FAMILIES) {
    const b = VISUAL_BOUNDS[family]
    for (const [W, H] of FRAMES) {
      for (const count of b.exact ? [b.min] : [b.min, b.max]) {
        for (const long of [false, true]) {
          it(`${family} — ${count} items${long ? ', long words' : ''}, ${W}×${H}: inside the frame, nothing on top of anything`, () => {
            const lay = lib.layout(family, docFor(family, count, long), W, H)
            const boxes = lay.nodes.filter((n) => BOXES.has(n.kind))
            expect(boxes.length).toBeGreaterThan(0)
            for (const n of lay.nodes) {
              for (const v of [n.x, n.y, n.w, n.h]) expect(Number.isFinite(v), `${n.kind} ${JSON.stringify(n)}`).toBe(true)
              expect(n.x, n.kind).toBeGreaterThanOrEqual(-0.5)
              expect(n.y, n.kind).toBeGreaterThanOrEqual(lay.header.h - 0.5)
              expect(n.x + n.w, n.kind).toBeLessThanOrEqual(W + 0.5)
              expect(n.y + n.h, n.kind).toBeLessThanOrEqual(H + 0.5)
            }
            for (let i = 0; i < boxes.length; i++)
              for (let j = i + 1; j < boxes.length; j++)
                expect(overlaps(boxes[i], boxes[j]), `${boxes[i].kind} ${i} over ${boxes[j].kind} ${j}`).toBe(false)
            for (const l of lay.links) for (const p of l.points) for (const v of p) expect(Number.isFinite(v)).toBe(true)
          })
        }
      }
    }
  }

  it('sizes type per role: one label size for every card, the detail always smaller', () => {
    for (const family of VISUAL_FAMILIES) {
      const b = VISUAL_BOUNDS[family]
      const lay = lib.layout(family, docFor(family, b.exact ? b.min : Math.min(b.max, 5)), 1180, 620)
      for (const [role, fit] of Object.entries(lay.type)) {
        expect(fit.s.D, `${family}/${role}`).toBeLessThan(fit.s.L)
        expect(fit.s.L, `${family}/${role}`).toBeGreaterThanOrEqual(11)
      }
    }
  })

  it('fits an ordinary document on a slide with its details', () => {
    for (const family of VISUAL_FAMILIES) {
      const b = VISUAL_BOUNDS[family]
      const lay = lib.layout(family, docFor(family, b.exact ? b.min : Math.min(b.max, 4)), 1180, 620)
      for (const [role, fit] of Object.entries(lay.type)) expect(fit.fits, `${family}/${role}`).toBe(true)
    }
  })

  it('never cuts a word: a word longer than the line is refused, so the size comes down', () => {
    expect(lib.lines('anticonstitutionnellement', 40, 200)).toBe(Infinity)
    expect(lib.lines('anticonstitutionnellement', 12, 200)).toBe(1)
    expect(lib.lines('un deux trois quatre cinq six sept', 20, 120)).toBeGreaterThan(1)
  })

  it('degrades on an empty, a malformed or an unknown document instead of throwing', () => {
    for (const doc of [null, undefined, {}, { items: 'x' }, { items: [null, 3, { detail: 'no label' }] }]) {
      expect(() => lib.layout('cycle', doc, 800, 450)).not.toThrow()
    }
    expect(() => lib.layout('not-a-family', docFor('steps', 3), 800, 450)).not.toThrow()
    expect(() => lib.layout('flow', { items: [{ label: 'a' }, { label: 'b' }], relations: [{ from: 0, to: 9 }, { from: 1, to: 1 }, { from: 1, to: 0 }] }, 800, 450)).not.toThrow()
  })

  it('draws the items past a family’s maximum no more', () => {
    const doc = docFor('steps', 12)
    const lay = lib.layout('steps', doc, 1180, 620)
    expect(lay.nodes.filter((n) => n.kind === 'card')).toHaveLength(VISUAL_BOUNDS.steps.max)
  })
})

describe('<Visual> colour', () => {
  it('keeps a palette colour used as ink above the floor, on any ground', () => {
    for (const c of ['#fde047', '#22d3ee', '#1e3a8a', '#9ca3af', '#ffffff', '#000000']) {
      for (const bg of ['#ffffff', '#0b1020', '#f5f0e6', '#6b7280']) {
        const ink = lib.contrast('#111827', bg) > lib.contrast('#ffffff', bg) ? '#111827' : '#ffffff'
        expect(lib.contrast(lib.mark(c, bg, ink, 3), bg), `${c} on ${bg}`).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('chooses the page’s own colours for text first, black or white only when they fail', () => {
    expect(lib.inkOn('#ffffff', ['#0f766e'])).toBe('#0f766e')
    expect(lib.inkOn('#0f766e', ['#ffffff', '#111827'])).toBe('#ffffff')
    expect(lib.inkOn('#777777', ['#888888'])).toMatch(/^#(000000|ffffff)$/)
  })
})

describe('<Visual> looks', () => {
  const html = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(lib.Visual, props))
  const LOOKS = [...VISUAL_LOOKS]

  it('renders every family in every look, with nothing undefined', () => {
    for (const family of VISUAL_FAMILIES) {
      const b = VISUAL_BOUNDS[family]
      for (const look of LOOKS) {
        const out = html({ family, look, doc: docFor(family, b.exact ? b.min : Math.min(b.max, 4)), colors: ['#0f766e', '#f59e0b'], ink: '#f8fafc', ground: '#0f172a', width: 1180, height: 620 })
        expect(out, `${family}/${look}`).not.toMatch(/NaN|undefined|Infinity/)
      }
    }
  })

  it('moves no box: a look only repaints the rectangles the layout gave', () => {
    // Atlas is the one look that composes a plate, on the families that are a place.
    const PLATES = new Set(['hub', 'cycle', 'converging', 'iceberg', 'onion', 'target', 'mountain', 'decision-tree', 'puzzle', 'winding-road', 'switchback'])
    for (const family of ['steps', 'staircase', 'comparison-table', 'hub', 'columns'] as VisualFamily[]) {
      const flat = lib.layout(family, docFor(family, 4), 1180, 620)
      for (const look of LOOKS.filter((l) => l !== 'atlas' || !PLATES.has(family))) {
        const other = (lib.layout as unknown as (f: string, d: unknown, w: number, h: number, o: unknown) => Layout)(family, docFor(family, 4), 1180, 620, { look })
        expect(other.nodes.map((n) => [n.kind, n.x, n.y, n.w, n.h]), `${family}/${look}`).toEqual(flat.nodes.map((n) => [n.kind, n.x, n.y, n.w, n.h]))
      }
    }
  })

  it('draws the atlas plates: a land under a road, a sea under a berg, a peak, leaders ending on dots', () => {
    const at = (family: VisualFamily) => html({ family, look: 'atlas', doc: docFor(family, 4), colors: ['#2647a7', '#f04624', '#28945b'], ink: '#111827', ground: '#ffffff', width: 1180, height: 620 })
    expect(at('winding-road')).toContain('data-mocky-visual-plate="land"')
    expect(at('iceberg')).toContain('data-mocky-visual-plate="iceberg"')
    expect(at('mountain')).toContain('data-mocky-visual-plate="peak"')
    expect(at('hub')).toContain('data-mocky-visual-plate="orbit"')
    // The caption leaders of an onion are laid over its rings and end on a dot.
    expect(at('onion')).toMatch(/<circle cx="[\d.]+" cy="[\d.]+" r="[\d.]+" fill="#[0-9a-f]{6}" stroke="#[0-9a-f]{6}" stroke-width="1.4"/)
    // A family that is not a place keeps the rectangles and gets the paper and the serif.
    expect(at('pyramid')).not.toContain('data-mocky-visual-plate')
    expect(at('pyramid')).toContain('Georgia')
  })

  it('draws the seven looks that change the line, not only the fill', () => {
    const at = (look: string, family: VisualFamily = 'steps') => html({ family, look, doc: docFor(family, 3), colors: ['#0f766e', '#f59e0b'], ink: '#111827', ground: '#ffffff', width: 1180, height: 620 })
    // Drawn by hand: wobbling outlines and connectors, hatched fills — the same on every render.
    expect(at('sketch')).toContain('data-mocky-visual-hand')
    expect(at('sketch')).toContain('data:image/svg+xml')
    const same = (s: string) => s.replace(/mocky-visual-\d+/g, 'mocky-visual-N')
    expect(same(at('sketch'))).toBe(same(at('sketch')))
    expect(at('chalk', 'cycle')).toContain('data-mocky-visual-hand')
    // No box: a rule above the words.
    expect(at('editorial')).toMatch(/border-top:[\d.]+px solid/)
    // Thick edges and a hard shadow.
    expect(at('brutal')).toMatch(/box-shadow:[\d.]+px [\d.]+px 0 #0a0a0a/)
    // A halftone screen and a second ink off register.
    expect(at('riso')).toMatch(/mix-blend-mode:multiply/)
    // A sheet behind, askew.
    expect(at('paper')).toContain('rotate(')
  })

  it('brings its own ground for a blueprint and a chalkboard, and sets the words for it', () => {
    for (const [look, ground, ink] of [['blueprint', '#173e6b', '#f2f7ff'], ['chalk', '#2b3833', '#f4f0e6']]) {
      const out = html({ family: 'steps', look, doc: docFor('steps', 3), colors: ['#0f766e'], ink: '#111827', ground: '#ffffff', width: 1180, height: 620 })
      expect(out, look).toContain(`background-color:${ground}`)
      expect(out, look).toContain(`color:${ink}`)
      expect(out, look).not.toContain('color:#111827')
    }
  })

  it('keeps every word of every new look above 4.5:1 on the box it is painted in', () => {
    // Read back from the markup: a box's flat background and the colour of the words in it.
    let seen = 0
    for (const look of ['editorial', 'sketch', 'brutal', 'riso', 'blueprint', 'paper', 'chalk']) {
      for (const [ink, ground] of [['#111827', '#ffffff'], ['#f8fafc', '#0f172a']]) {
        const out = html({ family: 'card-grid', look, doc: docFor('card-grid', 3), colors: ['#0f766e', '#f59e0b', '#e11d48'], ink, ground, width: 1180, height: 620 })
        for (const m of out.matchAll(/background:(#[0-9a-f]{6});[^>]*color:(#[0-9a-f]{6})/g)) {
          seen++
          expect(lib.contrast(m[2], m[1]), `${look} on ${ground}: ${m[2]} on ${m[1]}`).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
    expect(seen).toBeGreaterThan(20)
  })

  it('draws the illustrated finish: badges beside the words, lit panes, filled shapes in gradients', async () => {
    const { VISUAL_OFFERED } = await import('../../visuals/families')
    ;(globalThis as any).window = { MockyPhosphor: { line: { ticket: '<path d="M10 10h20v20z"/>' } } }
    const withIcons = (family: VisualFamily) => { const d = docFor(family, VISUAL_BOUNDS[family].exact ? VISUAL_BOUNDS[family].min : 4); return { ...d, items: d.items.map((it) => ({ ...it, icon: 'ticket' })) } }
    const at = (family: VisualFamily, ground = '#ffffff', ink = '#111827') => html({ family, look: 'illustrated', iconStyle: 'line', doc: withIcons(family), colors: ['#2647a7', '#f04624', '#28945b'], ink, ground, width: 1180, height: 620 })
    for (const family of ['onion', 'iceberg', 'target', 'pyramid', 'puzzle', 'spiral'] as VisualFamily[]) expect(at(family), family).toContain('data-mocky-visual-badge')
    expect(at('mountain')).toMatch(/<linearGradient/)
    expect(at('iceberg')).toMatch(/<linearGradient/)
    expect(at('onion')).toMatch(/radial-gradient/)
    // Every offered family, on a light and a dark ground, with nothing undefined.
    for (const family of VISUAL_OFFERED) for (const [g, i] of [['#ffffff', '#111827'], ['#0f172a', '#f8fafc']]) expect(at(family, g, i), `${family} on ${g}`).not.toMatch(/NaN|undefined|Infinity/)
    delete (globalThis as any).window
  })

  it('fits the words of an illustrated box beside its badge, at every frame', async () => {
    const { VISUAL_OFFERED } = await import('../../visuals/families')
    let seen = 0
    for (const family of VISUAL_OFFERED) {
      for (const [W, H] of FRAMES) {
        const base = docFor(family, VISUAL_BOUNDS[family].exact ? VISUAL_BOUNDS[family].min : 4)
        const doc = { ...base, items: base.items.map((it) => ({ ...it, icon: 'ticket' })) }
        const lay = lib.layout(family, doc, W, H, { look: 'illustrated' })
        const sided = lay.nodes.filter((n) => (n as Node & { iconSide?: boolean }).iconSide)
        for (const n of sided) {
          const fit = lay.type[n.g]
          // The badge is never wider than a third of its box, or the words have no room.
          expect(fit.s.L * 2.4, `${family} ${W}×${H} ${n.g}`).toBeLessThan(n.w / 3)
          seen++
        }
      }
    }
    expect(seen).toBeGreaterThan(40)
  })

  it('places every word of a cloud, the heavier never smaller, none over another', () => {
    const words = ['Ambiance', 'Musique', 'Gratuit', 'Famille', 'Le parc', 'Bénévoles', 'Navettes', 'Food trucks', 'Électro', 'Jazz', 'Soleil', 'Enfants', 'Village', 'Gobelets', 'Quartier', 'Découvertes', 'Prix', 'Ombre', 'Danse', 'Rencontres', 'Vélo', 'Pique-nique', 'Scène', 'Lumières', 'Été', 'Amis', 'Bière', 'Atelier', 'Dimanche', 'Retour']
    for (const [W, H] of FRAMES) {
      const lay = lib.layout('wordcloud', { items: words.map((label, i) => ({ label, value: 60 - i * 2 })) }, W, H)
      const placed = lay.nodes.filter((nd) => nd.g.startsWith('cloud'))
      expect(placed.length, `${W}×${H}`).toBe(words.length)
      for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) expect(overlaps(placed[i], placed[j])).toBe(false)
      const size = (label: string) => lay.type[placed.find((nd) => nd.t.label === label)!.g].s.L
      expect(size('Ambiance')).toBeGreaterThanOrEqual(size('Retour'))
    }
  })

  it('draws 3D as faces, cylinders, spheres and a road with pins', () => {
    expect(html({ family: 'steps', look: 'block', doc: docFor('steps', 3), width: 1180, height: 620 })).toMatch(/skewX\(-45deg\)/)
    expect(html({ family: 'columns', look: 'block', doc: docFor('columns', 3), width: 1180, height: 620 })).toMatch(/border-radius:50%/)
    expect(html({ family: 'steps', look: 'raised', doc: docFor('steps', 3), width: 1180, height: 620 })).toMatch(/radial-gradient/)
    const road = html({ family: 'roadmap', look: 'block', doc: docFor('roadmap', 4), width: 1180, height: 620 })
    expect(road).toMatch(/stroke-dasharray/)
    expect(road).toMatch(/50% 50% 50% 0/)
    expect(html({ family: 'card-grid', look: 'glass', doc: docFor('card-grid', 3), width: 1180, height: 620 })).toMatch(/backdrop-filter/)
  })
})

describe('<Visual> rendered', () => {
  const html = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(lib.Visual, props))

  it('renders every family with the text as real text and no stray number', () => {
    for (const family of VISUAL_FAMILIES) {
      const b = VISUAL_BOUNDS[family]
      const out = html({ family, doc: docFor(family, b.exact ? b.min : 3), colors: ['#0f766e', '#f59e0b'], ink: '#1f2937', ground: '#fffbeb', width: 1180, height: 620 })
      expect(out, family).toContain(`data-mocky-visual="${family}"`)
      expect(out, family).toContain('Écouter')
      expect(out, family).not.toMatch(/NaN|undefined|Infinity/)
    }
  })

  it('draws a straight connector as a box, leaving only its tip to the SVG', () => {
    const out = html({ family: 'steps', doc: docFor('steps', 4), width: 1180, height: 620 })
    const paths = [...out.matchAll(/<path[^>]* d="M([\d.]+) ([\d.]+) L([\d.]+) ([\d.]+)"/g)].map((m) => m.slice(1).map(Number))
    expect(paths).toHaveLength(3)
    for (const [x0, y0, x1, y1] of paths) expect(Math.hypot(x1 - x0, y1 - y0)).toBeLessThan(0.1)
  })

  it('draws boxes in HTML and only connectors and a donut in SVG', () => {
    const out = html({ family: 'steps', doc: docFor('steps', 4), width: 1180, height: 620 })
    expect(out.match(/<svg/g)).toHaveLength(1)
    expect(out).not.toMatch(/<text/)
  })
})

describe('<Visual> motion', () => {
  // Every mount numbers its arrow marker; two renders differ by that alone.
  const html = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(lib.Visual, props)).replace(/mocky-visual-\d+/g, 'mocky-visual-N')
  const base = { colors: ['#0f766e', '#f59e0b'], ink: '#1f2937', ground: '#fffbeb', width: 1180, height: 620 }
  /** A page the frame is running in, with nothing asking for stillness. */
  const live = (extra: Record<string, unknown> = {}, reduce = false) => {
    ;(globalThis as any).window = { matchMedia: () => ({ matches: reduce }), ...extra }
  }
  afterEach(() => {
    delete (globalThis as any).window
  })
  /** The markup with every trace of the entrance taken out: what is left is where things END. */
  const settled = (out: string) =>
    out
      .replace(/<style>[^<]*<\/style>/g, '')
      .replace(/<svg[^>]*data-mocky-visual-pulse[^>]*>.*?<\/svg>/g, '')
      .replace(/ data-mocky-visual-motion="[^"]*"/g, '')
      .replace(/ pathLength="1"| stroke-dasharray="1 1"/g, '')
      .replace(/(animation|animation-play-state|--mocky-vz-[a-z]+|transform-origin):[^;"]*;?/g, '')
      .replace(/ style=""/g, '')
      .replace(/;"/g, '"')

  it('brings boxes in the order of the content, and a connector after the box it leaves', () => {
    for (const family of VISUAL_FAMILIES) {
      const b = VISUAL_BOUNDS[family]
      for (const count of [b.min, b.max]) {
        const lay = lib.layout(family, docFor(family, count), 1180, 620)
        const tl = lib.timeline(lay)
        for (let i = 1; i < tl.nodes.length; i++) expect(tl.nodes[i], family).toBeGreaterThanOrEqual(tl.nodes[i - 1])
        for (const d of tl.links) expect(d, family).toBeGreaterThanOrEqual(tl.nodes[0] ?? 0)
        // Read past, never waited for: the forty-cell chart takes as long as the four steps.
        expect(tl.total, `${family} × ${count}`).toBeLessThanOrEqual(2600)
        expect(tl.total).toBeGreaterThanOrEqual(Math.max(0, ...tl.nodes, ...tl.links))
      }
    }
  })

  it('draws on every still path exactly what a visual with no motion draws', () => {
    for (const motion of ['reveal', 'flow']) {
      const still = html({ family: 'cycle', doc: docFor('cycle', 5), ...base })
      // No window at all (a server render), a capture, "Sans animation", reduced motion.
      expect(html({ family: 'cycle', doc: docFor('cycle', 5), motion, ...base })).toBe(still)
      for (const flag of [{ __mockyStill: true }, { __mockyAnimations: false }]) {
        live(flag)
        expect(html({ family: 'cycle', doc: docFor('cycle', 5), motion, ...base }), JSON.stringify(flag)).toBe(still)
      }
      live({}, true)
      expect(html({ family: 'cycle', doc: docFor('cycle', 5), motion, ...base })).toBe(still)
    }
  })

  it('ends on the frame a still draws: the entrance only adds timing, it moves nothing', () => {
    for (const family of VISUAL_FAMILIES) {
      const b = VISUAL_BOUNDS[family]
      const doc = docFor(family, b.exact ? b.min : 4)
      for (const look of ['flat', 'block', 'neon']) {
        const still = html({ family, doc, look, ...base })
        live()
        const moving = html({ family, doc, look, motion: 'flow', ...base })
        delete (globalThis as any).window
        expect(moving, family).toContain('mocky-vz-')
        expect(settled(moving), `${family} / ${look}`).toBe(settled(still))
      }
    }
  })

  it('holds everything at its first frame until the visual is on screen', () => {
    live()
    const out = html({ family: 'steps', doc: docFor('steps', 4), motion: 'reveal', ...base })
    expect(out).toContain('@keyframes mocky-vz-in')
    expect(out).toContain('animation-play-state:paused')
    expect(out).not.toContain('animation-play-state:running')
  })

  it('runs a pulse along the connectors only when asked for the flow', () => {
    live()
    const reveal = html({ family: 'cycle', doc: docFor('cycle', 5), motion: 'reveal', ...base })
    const flow = html({ family: 'cycle', doc: docFor('cycle', 5), motion: 'flow', ...base })
    expect(reveal).not.toContain('data-mocky-visual-pulse')
    expect(flow).toContain('data-mocky-visual-pulse')
    expect(flow).toContain('mocky-vz-flow')
    expect(flow).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('ignores a motion it does not know', () => {
    live()
    const still = html({ family: 'steps', doc: docFor('steps', 4), ...base })
    expect(html({ family: 'steps', doc: docFor('steps', 4), motion: 'spin', ...base })).toBe(still)
  })
})

describe('<Visual> inside a document and under a direction', () => {
  const html = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(lib.Visual, props))

  it('never sets type under the page’s own floor: details go first', () => {
    // A strip of a flyer: 700 × 180 is where a squeezed diagram set its details at 9px.
    for (const family of ['timeline', 'steps', 'stats', 'bars'] as VisualFamily[]) {
      const b = VISUAL_BOUNDS[family]
      const lay = lib.layout(family, docFor(family, Math.max(b.min, 3)), 700, 180, { floor: { line: 14, small: 11 } })
      for (const [role, fit] of Object.entries(lay.type)) {
        expect(fit.s.L, `${family} ${role}`).toBeGreaterThanOrEqual(14)
        if (fit.detail) expect(fit.s.D, `${family} ${role}`).toBeGreaterThanOrEqual(11)
      }
    }
  })

  it('takes the direction’s corners, and keeps a dot round', () => {
    const out = html({ family: 'steps', doc: docFor('steps', 4), radius: 'rounded-none', width: 1180, height: 620 })
    const radii = [...out.matchAll(/border-radius:([^;"]+)/g)].map((m) => m[1].trim())
    expect(radii.length).toBeGreaterThan(0)
    for (const r of radii) expect(['0', '0px', '50%'], r).toContain(r)
    const free = html({ family: 'steps', doc: docFor('steps', 4), width: 1180, height: 620 })
    expect(free).toMatch(/border-radius:(?!0|50%)[\d.]+px/)
  })

  it('sets its headings in the direction’s display face, and takes a NAME only', () => {
    expect(html({ family: 'steps', doc: docFor('steps', 4), headingFont: 'Archivo Black', width: 1180, height: 620 })).toContain('font-family:&quot;Archivo Black&quot;')
    const hostile = html({ family: 'steps', doc: docFor('steps', 4), headingFont: 'x;}body{color:red', width: 1180, height: 620 })
    expect(hostile).not.toContain('body{')
  })
})

describe('<Visual> icons (Phosphor)', () => {
  const PATH = '<path d="M10 10h20v20z"/>'
  // A second copy of the snippet with an old `Icon` namespace in scope, as the
  // preview has when the icons pack is loaded.
  const withLegacy = new Function(
    'React',
    `var Icon = { Ticket: function (p) { return React.createElement('svg', { 'data-legacy': 'Ticket', width: p.size }); } };\n${VisualSource}\nreturn { Visual: Visual };`,
  )(React) as { Visual: React.FC<Record<string, unknown>> }
  const html = (props: Record<string, unknown>, C: React.FC<Record<string, unknown>> = lib.Visual) =>
    renderToStaticMarkup(React.createElement(C, { width: 1180, height: 620, ...props }))
  const doc = { title: 'Venir', items: [{ label: 'Réserver', icon: 'Ticket' }, { label: 'Recevoir', icon: 'Mail' }, { label: 'Profiter', icon: 'music-notes' }] }
  afterEach(() => {
    delete (globalThis as any).window
  })

  it('draws the style it names, by Phosphor name, the old names through their alias', () => {
    ;(globalThis as any).window = { MockyPhosphor: { duotone: { ticket: PATH, envelope: PATH, 'music-notes': PATH } } }
    const out = html({ family: 'steps', doc, iconStyle: 'duotone' })
    expect(out).toContain('data-mocky-icon="ticket"')
    expect(out).toContain('data-mocky-icon="envelope"')
    expect(out).toContain('data-mocky-icon="music-notes"')
    expect(out).toContain('viewBox="0 0 256 256"')
  })

  it('draws nothing in the slot, and does not throw, until the style has arrived', () => {
    ;(globalThis as any).window = {}
    const out = html({ family: 'steps', doc, iconStyle: 'bold' })
    expect(out).not.toContain('data-mocky-icon')
    expect(out).toContain('Réserver')
  })

  it('keeps the old icon of a visual that names no style, and draws Phosphor once a style is set', () => {
    ;(globalThis as any).window = { MockyPhosphor: { line: { envelope: PATH }, fill: { ticket: PATH, envelope: PATH } } }
    const before = html({ family: 'steps', doc }, withLegacy.Visual)
    expect(before).toContain('data-legacy="Ticket"')
    // A name the old set never had is no longer an empty slot.
    expect(before).toContain('data-mocky-icon="envelope"')
    const after = html({ family: 'steps', doc, iconStyle: 'fill' }, withLegacy.Visual)
    expect(after).not.toContain('data-legacy')
    expect(after).toContain('data-mocky-icon="ticket"')
  })

  it('ignores a style it does not know', () => {
    ;(globalThis as any).window = { MockyPhosphor: { line: { ticket: PATH } } }
    const out = html({ family: 'steps', doc, iconStyle: 'neon"><script>' })
    expect(out).toContain('data-mocky-icon="ticket"')
    expect(out).not.toContain('<script')
  })
})

describe('<Visual> star, notes and reference', () => {
  const html = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(lib.Visual, { width: 1180, height: 620, ...props }))
  const PLACE = new Set(['wheel', 'wordcloud', 'hourglass', 'heatmap', 'hero-stat', 'quote-stat', 'target', 'hub', 'mindmap', 'tree', 'fishbone', 'venn', 'converging', 'diverging', 'equation', 'comparison', 'comparison-table'])
  const starred = (family: VisualFamily, count: number, at: number) => {
    const doc = docFor(family, count)
    doc.items = doc.items.map((it, i) => (i === at ? { ...it, emphasis: true } : it))
    return doc
  }

  it('grows the star inside the frame and never over a neighbour, in every family and frame', () => {
    for (const family of VISUAL_FAMILIES) {
      if (PLACE.has(family)) continue
      const b = VISUAL_BOUNDS[family]
      const count = b.exact ? b.min : Math.min(b.max, 4)
      for (const [W, H] of FRAMES) {
        const lay = lib.layout(family, starred(family, count, 1), W, H) as Layout & { star: number; nodes: (Node & { star?: boolean; tone: number })[] }
        expect(lay.star, family).toBe(1)
        const stars = lay.nodes.filter((nd) => nd.star || (nd as any).starText)
        // A donut's star is its slice's colour, not a box.
        if (family !== 'donut') expect(stars.length, `${family} ${W}×${H}`).toBeGreaterThan(0)
        for (const s of stars.filter((nd) => nd.star)) {
          expect(s.x, family).toBeGreaterThanOrEqual(-0.5)
          expect(s.x + s.w, family).toBeLessThanOrEqual(W + 0.5)
          expect(s.y + s.h, family).toBeLessThanOrEqual(H + 0.5)
          // A star that grew did not cover a box it did not already touch.
          const plain = lib.layout(family, docFor(family, count), W, H).nodes
          for (const o of lay.nodes) {
            if (o.star || o.kind === 'track' || !BOXES.has(o.kind)) continue
            const before = plain.find((p) => p.kind === o.kind && Math.abs(p.x - o.x) < 0.01 && Math.abs(p.y - o.y) < 0.01)
            const was = plain.find((p) => p.kind === s.kind && (p as any).tone === (s as any).tone)
            if (before && was && !overlaps(was, before)) expect(overlaps(s, o), `${family}: star over ${o.kind}`).toBe(false)
          }
        }
      }
    }
  })

  it('fills the star and, on a chart, turns every other bar grey', () => {
    const doc = { title: 'Le public a presque quadruplé', items: [{ label: '2024', value: 1200 }, { label: '2025', value: 2800 }, { label: '2026', value: 4500, emphasis: true }] }
    const out = html({ family: 'columns', doc, colors: ['#e11d48', '#2563eb', '#16a34a'], ink: '#111827', ground: '#ffffff' })
    const fills = [...out.matchAll(/background:(#[0-9a-f]{6})/g)].map((m) => m[1])
    expect(fills).toContain('#e11d48')
    expect(fills).not.toContain('#2563eb')
    expect(fills).not.toContain('#16a34a')
    // Without a star, the chart is the one it always was.
    const plain = html({ family: 'columns', doc: { ...doc, items: doc.items.map(({ emphasis, ...it }) => it) }, colors: ['#e11d48', '#2563eb', '#16a34a'], ink: '#111827', ground: '#ffffff' })
    expect(plain).toContain('#2563eb')
  })

  it('lays a note beside its item with a hairline, or in its box when there is no room', () => {
    const chart = { items: [{ label: 'Semaine 1', value: 180 }, { label: 'Semaine 2', value: 260, note: 'Après l’annonce de la tête d’affiche' }, { label: 'Semaine 3', value: 650 }] }
    const lay = lib.layout('bars', chart, 1180, 620) as Layout & { nodes: (Node & { note?: boolean })[] }
    const note = lay.nodes.find((nd) => nd.note)
    expect(note).toBeTruthy()
    for (const o of lay.nodes) if (o !== note && o.kind !== 'track') expect(overlaps(note!, o), o.kind).toBe(false)
    expect(lay.links.some((l: any) => l.leader)).toBe(true)
    expect(html({ family: 'bars', doc: chart })).toContain('Après l’annonce')
    // Steps fill their frame: the note goes in the card.
    const steps = { items: [{ label: 'Écouter' }, { label: 'Cadrer', note: 'La moitié du projet se joue ici' }, { label: 'Livrer' }] }
    const out = html({ family: 'steps', doc: steps })
    expect(out).toContain('La moitié du projet se joue ici')
  })

  it('draws a reference line on bars, columns and a line, and makes room for it on the scale', () => {
    for (const family of ['bars', 'columns', 'line'] as const) {
      const doc = { items: [{ label: 'A', value: 120 }, { label: 'B', value: 180 }, { label: 'C', value: 240 }], reference: { value: 300, label: 'Objectif' } }
      const out = html({ family, doc })
      expect(out, family).toContain('data-mocky-visual-reference')
      expect(out, family).toContain('Objectif')
      expect(out, family).not.toMatch(/NaN|undefined|Infinity/)
    }
    expect(html({ family: 'steps', doc: { items: [{ label: 'A' }, { label: 'B' }], reference: { value: 3 } } })).not.toContain('data-mocky-visual-reference')
  })
})

describe('<Visual> compositions', () => {
  const layoutWith = lib.layout as unknown as (f: string, d: unknown, w: number, h: number, o: unknown) => Layout & { nodes: (Node & { tone: number })[] }
  for (const [family, layouts] of Object.entries(VISUAL_LAYOUTS) as [VisualFamily, readonly string[]][]) {
    const b = VISUAL_BOUNDS[family]
    for (const layout of layouts) {
      it(`${family} as ${layout}: inside the frame, nothing on top of anything, every item drawn`, () => {
        for (const [W, H] of FRAMES) {
          for (const count of b.exact ? [b.min] : [b.min, b.max]) {
            const doc = docFor(family, count)
            const lay = layoutWith(family, doc, W, H, { layout })
            const boxes = lay.nodes.filter((n) => BOXES.has(n.kind))
            for (const n of lay.nodes) {
              for (const v of [n.x, n.y, n.w, n.h]) expect(Number.isFinite(v)).toBe(true)
              expect(n.x, `${family}/${layout} ${W}×${H}`).toBeGreaterThanOrEqual(-0.5)
              expect(n.y).toBeGreaterThanOrEqual(lay.header.h - 0.5)
              expect(n.x + n.w, `${family}/${layout} ${W}×${H} ${n.kind}`).toBeLessThanOrEqual(W + 0.5)
              expect(n.y + n.h, `${family}/${layout} ${W}×${H} ${n.kind}`).toBeLessThanOrEqual(H + 0.5)
            }
            for (let i = 0; i < boxes.length; i++)
              for (let j = i + 1; j < boxes.length; j++)
                expect(overlaps(boxes[i], boxes[j]), `${family}/${layout} ${W}×${H} n=${count}: ${boxes[i].kind} ${i} over ${boxes[j].kind} ${j}`).toBe(false)
            const labels = new Set(lay.nodes.map((nd) => nd.t && nd.t.label))
            for (const it of doc.items) expect(labels.has(it.label), `${family}/${layout}: ${it.label}`).toBe(true)
          }
        }
      })
    }
  }

  it('draws the usual composition when none is named, or one the family does not know', () => {
    for (const family of Object.keys(VISUAL_LAYOUTS) as VisualFamily[]) {
      const doc = docFor(family, 4)
      const plain = lib.layout(family, doc, 1180, 620).nodes.map((n) => [n.kind, n.x, n.y, n.w, n.h])
      expect(layoutWith(family, doc, 1180, 620, { layout: VISUAL_LAYOUTS[family]![0] }).nodes.map((n) => [n.kind, n.x, n.y, n.w, n.h])).toEqual(plain)
      expect(layoutWith(family, doc, 1180, 620, { layout: 'nope' }).nodes.map((n) => [n.kind, n.x, n.y, n.w, n.h])).toEqual(plain)
    }
  })

  it('changes the drawing: every other composition places or shapes its boxes differently', () => {
    for (const [family, layouts] of Object.entries(VISUAL_LAYOUTS) as [VisualFamily, readonly string[]][]) {
      // Five: where the usual drawing already splits a long checklist in two, it does not yet.
      const doc = docFor(family, Math.min(5, VISUAL_BOUNDS[family].max))
      const usual = JSON.stringify(lib.layout(family, doc, 1180, 620).nodes.map((n) => [n.kind, n.x, n.y, n.w, n.h, (n as any).shape, !!(n as any).plain]))
      for (const layout of layouts.slice(1)) expect(JSON.stringify(layoutWith(family, doc, 1180, 620, { layout }).nodes.map((n) => [n.kind, n.x, n.y, n.w, n.h, (n as any).shape, !!(n as any).plain])), `${family}/${layout}`).not.toBe(usual)
    }
  })
})

describe('<Visual> decor', () => {
  const html = (props: Record<string, unknown>) =>
    renderToStaticMarkup(React.createElement(lib.Visual, { family: 'steps', doc: docFor('steps', 3), colors: ['#e11d48', '#2563eb'], ink: '#111827', ground: '#ffffff', width: 1180, height: 620, ...props })).replace(/mocky-visual-\d+/g, 'mocky-visual-N')
  const DECOR = '<defs><radialGradient id="glow"><stop offset="0" stop-color="#ff0000"/></radialGradient></defs><circle cx="90" cy="12" r="10" fill="url(#glow)"/><path d="M0 96 Q50 88 100 96" stroke="#3366ff" fill="none"/>'

  it('lays the decor under the diagram, masked around every box and every word', () => {
    const out = html({ decor: DECOR })
    expect(out).toContain('data-mocky-visual-decor')
    // Under everything: the first thing drawn.
    expect(out.indexOf('data-mocky-visual-decor')).toBeLessThan(out.indexOf('Écouter'))
    const lay = lib.layout('steps', docFor('steps', 3), 1180, 620)
    const holes = out.match(/<rect[^>]*fill="#000000"/g) ?? []
    expect(holes.length).toBeGreaterThanOrEqual(lay.nodes.length + 1)
    // Its ids renamed for this visual, its colours the visual's own.
    expect(out).toContain('id="mocky-visual-N-glow"')
    expect(out).toContain('url(#mocky-visual-N-glow)')
    expect(out).toContain('stop-color="#e11d48"')
    expect(out).toContain('stroke="#2563eb"')
  })

  it('draws nothing it refuses, and no decor draws the visual it always drew', () => {
    const out = html({ decor: '<text x="1" y="1">Pub</text><image href="x"/><script>alert(1)</script>' })
    expect(out).not.toContain('data-mocky-visual-decor')
    expect(out).not.toMatch(/Pub|alert|<image/)
    expect(html({ decor: '' })).toBe(html({}))
    expect(html({ decor: 42 })).toBe(html({}))
  })
})
