import { useEffect, useRef, useState, type ReactNode } from 'react'
import UsageBadge from './UsageBadge'
import { isOfferedFamily, visualLayoutsFor, VISUAL_FAMILIES, VISUAL_OFFERED, VISUAL_MOTIONS, VISUAL_THEME, VISUAL_VARIANTS, familyRefusal, type VisualFamily, type VisualMotion, type VisualVariant } from '../lib/visuals/families'
import { themeDocumentFormats } from '../lib/screenThemes'
import type { PageFormatId } from '../lib/pageFormats'
import { applyVisualIdea, changeScreenVisual, dropVisualDecor, findScreenVisuals, setVisualEmphasis, setVisualItemIcon, type ScreenVisual, type VisualChange } from '../lib/visuals/read'
import { proposeVisualIdeas, type VisualIdea } from '../lib/visuals/ideas'
import { loadSettings } from '../lib/settings'
import Preview from './Preview'
import { VISUAL_ICON_STYLES, isVisualIconStyle, type VisualIconStyle } from '../lib/visuals/icons'
import VisualIconPicker from './VisualIconPicker'
import { Banner, Button, Modal, Spinner } from '../ui'
import { useT } from '../i18n'

/**
 * A screen's visuals: switch a visual's family or its box style, without a
 * model call.
 *
 * The content of a visual does not depend on its family (lib/visuals/
 * families.ts), so every family that can draw it is one attribute away —
 * written at offsets the parser vouched for (`lib/visuals/read.ts`), the
 * caller owning `previousCode` so "Revert" undoes it. The families the
 * generation proposed come first; the ones that cannot draw this content are
 * shown greyed with the reason, never hidden: a person who expected a chart
 * learns that the text gave no figures.
 *
 * The thumbnails are glyphs of each family's shape, not renders of the
 * content: the canvas behind the dialog shows the real thing the moment a
 * family is picked.
 */

const G = 'stroke-current'

/** A small drawing of what each family looks like, in currentColor. */
export function FamilyGlyph({ family, className }: { family: VisualFamily; className?: string }) {
  const box = (x: number, y: number, w: number, h: number, k: number | string, r = 2) => (
    <rect key={k} x={x} y={y} width={w} height={h} rx={r} className={`${G} fill-current`} fillOpacity={0.18} strokeWidth={1.5} />
  )
  const dot = (x: number, y: number, r: number, k: number | string) => <circle key={k} cx={x} cy={y} r={r} className="fill-current" />
  const line = (d: string, k: number | string) => <path key={k} d={d} className={G} fill="none" strokeWidth={1.5} strokeLinecap="round" />
  const shapes: Record<VisualFamily, ReactNode[]> = {
    steps: [0, 1, 2].flatMap((i) => [dot(8 + i * 16, 9, 3.5, `d${i}`), box(2 + i * 16, 16, 12, 14, `b${i}`)]).concat([line('M13 9h6', 'a'), line('M29 9h6', 'b')]),
    cycle: [box(17, 2, 14, 8, 0), box(34, 18, 12, 8, 1), box(17, 30, 14, 8, 2), box(2, 18, 12, 8, 3), line('M33 8c5 2 7 5 7 9', 'a'), line('M40 27c-2 4-5 6-8 7', 'b'), line('M16 34c-5-1-8-4-9-7', 'c'), line('M7 17c1-4 4-7 9-9', 'd')],
    timeline: [line('M2 20h44', 'a'), ...[0, 1, 2, 3].flatMap((i) => [dot(7 + i * 11.3, 20, 2.5, `d${i}`), box(2 + i * 11.3, i % 2 ? 25 : 4, 10, 11, `b${i}`)])],
    funnel: [box(2, 3, 44, 9, 0), box(8, 15, 32, 9, 1), box(14, 27, 20, 9, 2)],
    pyramid: [box(16, 3, 16, 9, 0), box(9, 15, 30, 9, 1), box(2, 27, 44, 9, 2)],
    comparison: [box(2, 2, 20, 8, 0, 1), box(26, 2, 20, 8, 1, 1), box(2, 13, 20, 6, 2, 1), box(26, 13, 20, 6, 3, 1), box(2, 22, 20, 6, 4, 1), box(26, 22, 20, 6, 5, 1), box(2, 31, 20, 6, 6, 1), box(26, 31, 20, 6, 7, 1)],
    'pros-cons': [box(2, 2, 20, 8, 0, 1), box(26, 2, 20, 8, 1, 1), line('M5 17h4M7 15v4M5 26h4M7 24v4', 'p'), line('M29 17h4M29 26h4', 'm'), line('M12 17h8M12 26h8M36 17h8M36 26h8', 'l')],
    matrix: [box(8, 2, 18, 16, 0), box(28, 2, 18, 16, 1), box(8, 20, 18, 16, 2), box(28, 20, 18, 16, 3), line('M4 36V3', 'y')],
    hub: [dot(24, 20, 7, 'c'), box(17, 1, 14, 7, 0), box(36, 16, 11, 8, 1), box(17, 32, 14, 7, 2), box(1, 16, 11, 8, 3), line('M24 13V9M31 20h5M24 27v5M17 20h-5', 'l')],
    mindmap: [box(17, 16, 14, 8, 'c', 4), box(2, 3, 10, 9, 0), box(2, 28, 10, 9, 1), box(36, 3, 10, 9, 2), box(36, 28, 10, 9, 3), line('M17 20C12 20 15 7 12 7M17 20C12 20 15 32 12 32M31 20C36 20 33 7 36 7M31 20C36 20 33 32 36 32', 'l')],
    flow: [box(2, 15, 11, 10, 0, 5), box(19, 4, 11, 10, 1), box(19, 26, 11, 10, 2), box(35, 15, 11, 10, 3, 5), line('M13 18l6-7M13 22l6 7M30 9l5 8M30 31l5-8', 'l')],
    stats: [box(2, 6, 13, 28, 0), box(18, 6, 13, 28, 1), box(34, 6, 12, 28, 2), line('M5 16h7M21 16h7M37 16h6', 'v')],
    bars: [line('M2 4v32', 'a'), box(4, 6, 38, 6, 0, 3), box(4, 17, 26, 6, 1, 3), box(4, 28, 16, 6, 2, 3)],
    checklist: [0, 1, 2].flatMap((i) => [dot(6, 8 + i * 12, 3.5, `d${i}`), line(`M14 ${8 + i * 12}h30`, `l${i}`)]),
    venn: [<circle key="a" cx={18} cy={20} r={12} className={`${G} fill-current`} fillOpacity={0.15} strokeWidth={1.5} />, <circle key="b" cx={30} cy={20} r={12} className={`${G} fill-current`} fillOpacity={0.15} strokeWidth={1.5} />],
    swot: [box(2, 2, 21, 17, 0), box(25, 2, 21, 17, 1), box(2, 21, 21, 17, 2), box(25, 21, 21, 17, 3), line('M6 8h8M29 8h8M6 27h8M29 27h8', 'k')],
    'before-after': [box(2, 6, 17, 28, 0), box(29, 6, 17, 28, 1), line('M21 20h6', 'a'), line('M25 17l3 3-3 3', 'h')],
    tree: [box(17, 2, 14, 8, 'r', 4), line('M24 10v5M8 15h32M8 15v4M24 15v4M40 15v4', 'l'), box(2, 19, 12, 7, 0), box(18, 19, 12, 7, 1), box(34, 19, 12, 7, 2), box(4, 29, 10, 6, 3), box(20, 29, 10, 6, 4)],
    onion: [<circle key="o" cx={16} cy={20} r={14} className={`${G} fill-current`} fillOpacity={0.12} strokeWidth={1.5} />, <circle key="m" cx={16} cy={20} r={9} className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.5} />, <circle key="i" cx={16} cy={20} r={4} className="fill-current" />, line('M34 10h12M34 20h12M34 30h12', 'l')],
    snake: [box(2, 3, 12, 9, 0), box(18, 3, 12, 9, 1), box(34, 3, 12, 9, 2), box(34, 22, 12, 9, 3), box(18, 22, 12, 9, 4), box(2, 22, 12, 9, 5), line('M14 7h4M30 7h4M40 12v10M34 26h-4M18 26h-4', 'l')],
    staircase: [box(2, 26, 10, 12, 0), box(13, 19, 10, 19, 1), box(24, 12, 10, 26, 2), box(35, 4, 11, 34, 3)],
    converging: [box(2, 3, 14, 8, 0), box(2, 16, 14, 8, 1), box(2, 29, 14, 8, 2), box(32, 13, 14, 14, 'r'), line('M16 7c8 0 8 13 16 13M16 20h16M16 33c8 0 8-13 16-13', 'l')],
    diverging: [box(2, 13, 14, 14, 'r'), box(32, 3, 14, 8, 0), box(32, 16, 14, 8, 1), box(32, 29, 14, 8, 2), line('M16 20c8 0 8-13 16-13M16 20h16M16 20c8 0 8 13 16 13', 'l')],
    equation: [box(2, 13, 10, 14, 0), box(19, 13, 10, 14, 1), box(36, 13, 10, 14, 2), line('M13.5 20h4M15.5 18v4M30.5 18.5h4M30.5 21.5h4', 'o')],
    'decision-tree': [box(17, 2, 14, 8, 'q'), box(4, 16, 14, 8, 0), box(30, 16, 14, 8, 1), box(2, 30, 10, 7, 2, 3.5), box(14, 30, 10, 7, 3, 3.5), box(32, 30, 12, 7, 4, 3.5), line('M24 10v3H11v3M24 13h13v3M11 24v3H7v3M11 27h8v3M37 24v6', 'l')],
    'user-journey': [box(2, 2, 13, 12, 0), box(17.5, 2, 13, 12, 1), box(33, 2, 13, 12, 2), line('M8 30L24 22L40 34', 'c'), dot(8, 30, 2.5, 'a'), dot(24, 22, 2.5, 'b'), dot(40, 34, 2.5, 'd')],
    fishbone: [line('M2 20h32M8 6l6 14M20 6l6 14M8 34l6-14M20 34l6-14', 'l'), box(34, 14, 12, 12, 'h')],
    treemap: [box(2, 2, 24, 36, 0, 1), box(28, 2, 18, 20, 1, 1), box(28, 24, 9, 14, 2, 1), box(39, 24, 7, 14, 3, 1)],
    layers: [box(2, 3, 44, 9, 0), box(2, 15.5, 44, 9, 1), box(2, 28, 44, 9, 2)],
    'concept-map': [box(17, 2, 14, 8, 0), box(2, 26, 14, 8, 1), box(32, 26, 14, 8, 2), line('M20 10L11 26M28 10L37 26M16 30h16', 'l')],
    'force-field': [line('M24 2v36', 's'), box(2, 6, 14, 7, 0), box(2, 26, 14, 7, 1), box(32, 6, 14, 7, 2), box(32, 26, 14, 7, 3), line('M16 9.5h6M16 29.5h6M32 9.5h-6M32 29.5h-6', 'a')],
    'quadrant-chart': [line('M4 36V3M4 36h42M25 3v33M4 19.5h42', 'l'), dot(12, 10, 2.5, 'a'), dot(34, 12, 2.5, 'b'), dot(16, 28, 2.5, 'c'), dot(38, 30, 2.5, 'd')],
    'comparison-table': [box(2, 2, 44, 8, 0, 1), box(2, 12, 44, 7, 1, 1), box(2, 21, 44, 7, 2, 1), box(2, 30, 44, 7, 3, 1), line('M16 2v35M31 2v35', 'l')],
    radar: [<path key="g" d="M24 3L40 15L34 35H14L8 15Z" className={G} fill="none" strokeWidth={1.2} strokeOpacity={0.5} />, <path key="v" d="M24 9L35 16L30 30H17L13 17Z" className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.5} />],
    columns: [line('M2 36h44', 'b'), box(5, 20, 7, 16, 0, 1), box(16, 10, 7, 26, 1, 1), box(27, 16, 7, 20, 2, 1), box(38, 6, 7, 30, 3, 1)],
    line: [line('M2 36h44M4 30L14 22L24 26L34 12L44 8', 'l'), dot(14, 22, 2, 'a'), dot(24, 26, 2, 'b'), dot(34, 12, 2, 'c')],
    progress: [<circle key="t" cx={12} cy={20} r={9} className={G} fill="none" strokeWidth={4} strokeOpacity={0.25} />, <path key="a" d="M12 11a9 9 0 1 1-8.5 12" className={G} fill="none" strokeWidth={4} />, <circle key="t2" cx={36} cy={20} r={9} className={G} fill="none" strokeWidth={4} strokeOpacity={0.25} />, <path key="a2" d="M36 11a9 9 0 0 1 9 9" className={G} fill="none" strokeWidth={4} />],
    pictogram: [0, 1, 2, 3, 4].flatMap((i) => [dot(6 + i * 9, 14, 3, `u${i}`), <circle key={`v${i}`} cx={6 + i * 9} cy={28} r={3} className={G} fill="none" strokeWidth={1.2} />]),
    'card-grid': [box(2, 3, 13, 15, 0), box(17.5, 3, 13, 15, 1), box(33, 3, 13, 15, 2), box(2, 22, 13, 15, 3), box(17.5, 22, 13, 15, 4), box(33, 22, 13, 15, 5)],
    gantt: [line('M12 2v36M24 2v36M36 2v36', 'g'), box(4, 6, 18, 6, 0, 3), box(16, 17, 20, 6, 1, 3), box(30, 28, 16, 6, 2, 3)],
    roadmap: [line('M2 24c8-10 14 10 22 0s14-10 22 0', 'r'), dot(8, 19, 2.5, 'a'), dot(24, 24, 2.5, 'b'), dot(40, 19, 2.5, 'c'), box(2, 4, 12, 7, 0), box(30, 4, 14, 7, 1), box(17, 30, 14, 7, 2)],
    kanban: [box(2, 2, 13, 6, 0, 1), box(17.5, 2, 13, 6, 1, 1), box(33, 2, 13, 6, 2, 1), box(2, 11, 13, 8, 3), box(2, 22, 13, 8, 4), box(17.5, 11, 13, 8, 5), box(33, 11, 13, 8, 6), box(33, 22, 13, 8, 7)],
    zigzag: [line('M24 2v36', 'a'), dot(24, 8, 2.5, 'd1'), dot(24, 20, 2.5, 'd2'), dot(24, 32, 2.5, 'd3'), box(2, 4, 18, 8, 0), box(28, 16, 18, 8, 1), box(2, 28, 18, 8, 2)],
    switchback: [line('M2 6H8C13 6 13 6 13 11V29C13 34 13 34 18 34H22C27 34 27 34 27 29V11C27 6 27 6 32 6H36C41 6 41 6 41 11V34H46', 'r'), dot(6, 3, 2.4, 'a'), dot(20, 31, 2.4, 'b'), dot(34, 3, 2.4, 'c')],
    'winding-road': [line('M2 22C10 22 10 8 17 8S24 32 31 32S38 14 46 14', 'r'), dot(17, 5, 2.6, 'a'), dot(31, 28, 2.6, 'b'), dot(43, 11, 2.6, 'c')],
    donut: [<circle key="r" cx={14} cy={20} r={10} className={G} fill="none" strokeWidth={6} strokeOpacity={0.35} />, <path key="s" d="M14 10a10 10 0 0 1 9.5 13" className={G} fill="none" strokeWidth={6} />, line('M31 13h14M31 20h12M31 27h10', 'l')],
    'hero-stat': [<path key="n" d="M4 8h6v24M16 8h10l-10 24h10M32 8h10v12H32v12h10" className={G} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />, line('M4 36h40', 'u')],
    'quote-stat': [<path key="q" d="M4 10c0-4 4-6 6-6M12 10c0-4 4-6 6-6" className={G} fill="none" strokeWidth={2.5} strokeLinecap="round" />, line('M4 18h18M4 24h16M4 30h12', 'l'), box(28, 10, 18, 20, 'f')],
    'big-list': [0, 1, 2].flatMap((i) => [<text key={`n${i}`} x={2} y={13 + i * 12} fontSize={11} fontWeight={800} className="fill-current">{`0${i + 1}`}</text>, line(`M18 ${9 + i * 12}h28`, `l${i}`)]),
    iceberg: [line('M2 14h44', 'w'), <path key="t" d="M14 14l5-10 6 5 4 5Z" className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.5} />, <path key="b" d="M9 14h24l3 12-8 12H14L8 26Z" className={`${G} fill-current`} fillOpacity={0.15} strokeWidth={1.5} />],
    waterfall: [line('M2 36h44', 'b'), box(4, 10, 7, 26, 0, 1), box(13, 4, 7, 8, 1, 1), box(22, 12, 7, 10, 2, 1), box(31, 16, 7, 20, 3, 1), line('M11 10h2M20 12h2M29 22h2', 'c')],
    slope: [line('M8 4v32M40 4v32', 'a'), line('M8 26L40 8M8 14L40 30M8 20L40 22', 'l'), dot(8, 26, 2.5, 'a1'), dot(40, 8, 2.5, 'a2'), dot(8, 14, 2.5, 'b1'), dot(40, 30, 2.5, 'b2')],
    bullet: [box(2, 6, 44, 8, 'r', 1), box(2, 8, 30, 4, 'v', 0), line('M38 4v12', 't'), box(2, 24, 44, 8, 'r2', 1), box(2, 26, 40, 4, 'v2', 0), line('M34 22v12', 't2')],
    gauge: [<path key="t" d="M6 34a18 18 0 0 1 36 0" className={G} fill="none" strokeWidth={6} strokeOpacity={0.25} strokeLinecap="round" />, <path key="v" d="M6 34a18 18 0 0 1 28-15" className={G} fill="none" strokeWidth={6} strokeLinecap="round" />, line('M24 34L34 20', 'n')],
    bubbles: [<circle key="a" cx={16} cy={20} r={13} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.5} />, <circle key="b" cx={36} cy={14} r={8} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.5} />, <circle key="c" cx={36} cy={31} r={6} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.5} />],
    sankey: [box(2, 4, 4, 32, 'a', 0), box(42, 2, 4, 14, 'b', 0), box(42, 20, 4, 18, 'c', 0), <path key="f1" d="M6 4C24 4 24 2 42 2V16C24 16 24 18 6 18Z" className="fill-current" fillOpacity={0.25} />, <path key="f2" d="M6 18C24 18 24 20 42 20V38C24 38 24 36 6 36Z" className="fill-current" fillOpacity={0.15} />],
    swimlane: [line('M2 14h44M2 26h44', 'l'), box(4, 3, 10, 8, 0, 1), box(18, 16, 10, 8, 1, 1), box(32, 28, 10, 8, 2, 1), line('M14 7h2v13h2M28 20h2v12h2', 'c')],
    hourglass: [box(2, 2, 44, 7, 0, 1), box(10, 11, 28, 7, 1, 1), box(18, 20, 12, 6, 2, 1), box(10, 28, 28, 5, 3, 1), box(2, 35, 44, 4, 4, 1)],
    puzzle: [box(4, 4, 19, 15, 0, 1), box(25, 4, 19, 15, 1, 1), box(4, 21, 19, 15, 2, 1), box(25, 21, 19, 15, 3, 1), dot(24, 11.5, 3, 'k1'), dot(13.5, 20, 3, 'k2'), dot(34.5, 20, 3, 'k3')],
    mountain: [<path key="m" d="M2 38L16 18L22 24L32 6L46 38Z" className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.5} />, line('M18 36L26 28L22 20L30 12L32 7', 'p'), dot(32, 6, 2.5, 's')],
    spiral: [<path key="s" d="M24 20c0-2 3-2 3 0s-3 5-6 3-3-8 3-8 9 4 8 9-6 10-12 9-11-7-10-13 7-12 14-12 15 6 15 14" className={G} fill="none" strokeWidth={1.8} strokeLinecap="round" />],
    heatmap: [0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3, 4].map((c) => <rect key={`${r}-${c}`} x={4 + c * 8.5} y={3 + r * 9} width={7.5} height={8} rx={1} className="fill-current" fillOpacity={0.12 + ((r * 3 + c * 2) % 7) * 0.12} />)),
    ring: [0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${(20 + 16 * Math.cos(-Math.PI / 2 + k * 1.2566 + 0.06)).toFixed(1)} ${(20 + 16 * Math.sin(-Math.PI / 2 + k * 1.2566 + 0.06)).toFixed(1)}A16 16 0 0 1 ${(20 + 16 * Math.cos(-Math.PI / 2 + (k + 1) * 1.2566 - 0.06)).toFixed(1)} ${(20 + 16 * Math.sin(-Math.PI / 2 + (k + 1) * 1.2566 - 0.06)).toFixed(1)}`} className={G} fill="none" strokeWidth={6} strokeOpacity={0.35 + k * 0.13} />).concat([box(40, 8, 6, 6, 'l1', 1), box(40, 26, 6, 6, 'l2', 1)]),
    wheel: [0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={`M24 20L${(24 + 18 * Math.cos(k * 1.0472)).toFixed(1)} ${(20 + 18 * Math.sin(k * 1.0472)).toFixed(1)}A18 18 0 0 1 ${(24 + 18 * Math.cos((k + 1) * 1.0472)).toFixed(1)} ${(20 + 18 * Math.sin((k + 1) * 1.0472)).toFixed(1)}Z`} className="fill-current" fillOpacity={0.2 + (k % 3) * 0.2} />).concat([<circle key="c" cx={24} cy={20} r={6} className={`${G} fill-white`} strokeWidth={1.5} />]),
    tiles: [box(4, 4, 19, 15, 0, 3), box(25, 4, 19, 15, 1, 3), box(4, 21, 19, 15, 2, 3), box(25, 21, 19, 15, 3, 3), dot(10, 10, 2.5, 'i1'), dot(31, 10, 2.5, 'i2'), dot(10, 27, 2.5, 'i3'), dot(31, 27, 2.5, 'i4')],
    chevrons: [0, 1, 2, 3].map((k) => <path key={k} d={`M${2 + k * 11} 16H${11 + k * 11}L${15 + k * 11} 20L${11 + k * 11} 24H${2 + k * 11}${k ? `L${6 + k * 11} 20Z` : 'Z'}`} className="fill-current" fillOpacity={0.3 + k * 0.15} />).concat([box(2, 3, 14, 8, 'a', 1), box(24, 3, 14, 8, 'b', 1), box(13, 29, 14, 8, 'c', 1), box(35, 29, 11, 8, 'd', 1)]),
    diamonds: [line('M8 14L18 26L28 14L40 26', 'l'), ...[[8, 14], [18, 26], [28, 14], [40, 26]].map(([x, y], k) => <path key={k} d={`M${x} ${y - 5}L${x + 5} ${y}L${x} ${y + 5}L${x - 5} ${y}Z`} className="fill-current" fillOpacity={0.35 + k * 0.15} />)],
    'trend-arrow': [<path key="a" d="M3 32L13 22L20 28L32 14L37 18" className={G} fill="none" strokeWidth={5} strokeLinejoin="round" strokeOpacity={0.6} />, <path key="h" d="M36 10L46 12L40 21Z" className="fill-current" fillOpacity={0.6} />, dot(13, 22, 2.5, 'd1'), dot(20, 28, 2.5, 'd2'), dot(32, 14, 2.5, 'd3')],
    wordcloud: [box(12, 15, 24, 9, 'a', 2), box(4, 4, 14, 6, 'b', 1), box(26, 5, 16, 6, 'c', 1), box(4, 28, 12, 6, 'd', 1), box(20, 28, 22, 7, 'e', 1), box(38, 16, 8, 6, 'f', 1)],
    train: [line('M2 31h44', 'r'), box(2, 14, 12, 14, 'l', 2), box(17, 17, 9, 11, 'a', 1), box(28, 17, 8, 11, 'b', 1), box(38, 17, 8, 11, 'c', 1), dot(6, 31, 2.5, 'w1'), dot(11, 31, 2.5, 'w2'), <rect key="s" x={4} y={7} width={4} height={7} className="fill-current" fillOpacity={0.5} />],
    ripple: [<ellipse key="o" cx={24} cy={32} rx={20} ry={6} className="fill-current" fillOpacity={0.5} />, <ellipse key="i" cx={24} cy={32} rx={11} ry={3.2} className={G} fill="none" strokeWidth={1.2} />, dot(24, 18, 3.5, 'd'), dot(24, 25, 1.5, 'd2'), box(1, 3, 12, 6, 'a', 1), box(35, 3, 12, 6, 'b', 1), line('M13 6h3v22M35 6h-3v22', 'l')],
    metamorphosis: [<path key="b" d="M2 14C14 10 30 16 46 11" className={G} fill="none" strokeWidth={3} strokeLinecap="round" />, <path key="c1" d="M15 14c3 2 3 9 0 12c-3-3-3-10 0-12Z" className="fill-current" fillOpacity={0.5} />, <path key="c2" d="M27 15c3 2 3 9 0 12c-3-3-3-10 0-12Z" className="fill-current" fillOpacity={0.6} />, <path key="w" d="M40 5c-4-4-8 0-4 4c-4 3 0 6 4 3c4 3 8 0 4-3c4-4 0-8-4-4Z" className="fill-current" fillOpacity={0.8} />, dot(5, 11, 2, 'l1'), dot(9, 10.5, 2, 'l2'), box(4, 31, 10, 5, 'x', 1), box(20, 31, 10, 5, 'y', 1), box(36, 31, 10, 5, 'z', 1)],
    growth: [0, 1, 2].flatMap((i) => [<path key={`p${i}`} d={`M${5 + i * 15} 22h10l-1.5 9h-7Z`} className="fill-current" fillOpacity={0.5} />, line(`M${10 + i * 15} 22V${17 - i * 5}`, `s${i}`), <path key={`l${i}`} d={`M${10 + i * 15} ${18 - i * 5}c3-${2 + i} 5-${1 + i} 6 0c-2 ${2 + i}-4 2-6 0Z`} className="fill-current" fillOpacity={0.7} />, box(3 + i * 15, 34, 14, 4, `t${i}`, 1)]),
    custom: [<circle key="m1" cx={10} cy={16} r={7} className={G} fill="none" strokeWidth={1.5} />, <circle key="m2" cx={24} cy={16} r={7} className={G} fill="none" strokeWidth={1.5} />, <circle key="m3" cx={38} cy={16} r={7} className={G} fill="none" strokeWidth={1.5} />, line('M2 25h44', 'g'), dot(10, 16, 2.5, 'a'), dot(24, 16, 2.5, 'b'), dot(38, 16, 2.5, 'c'), box(4, 30, 12, 5, 'x', 1), box(18, 30, 12, 5, 'y', 1), box(32, 30, 12, 5, 'z', 1)],
    'first-aid': [box(4, 4, 40, 10, 'l', 2), box(4, 16, 40, 20, 'b', 3), <rect key="c1" x={22} y={6} width={4} height={6} className="fill-current" />, <rect key="c2" x={21} y={7.5} width={6} height={3} className="fill-current" />, line('M12 22v10M24 20v12M36 24v8', 'o')],
    books: [box(10, 28, 28, 8, 'a', 1), box(8, 19, 30, 8, 'b', 1), box(12, 10, 26, 8, 'c', 1), dot(22, 6, 3, 'ap')],
    coins: [0, 1, 2, 3].flatMap((i) => Array.from({ length: i + 2 }, (_, j) => <ellipse key={`c${i}-${j}`} cx={8 + i * 11} cy={34 - j * 4} rx={4.5} ry={1.8} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.2} />)),
    recycling: [0, 1, 2].flatMap((i) => [<path key={`b${i}`} d={`M${4 + i * 15} 12h12l-1.5 22h-9Z`} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.4} />, box(3 + i * 15, 8, 14, 4, `l${i}`, 1)]),
    jars: [line('M2 36h44', 's'), ...[0, 1, 2].map((i) => <rect key={`j${i}`} x={5 + i * 14} y={14} width={10} height={21} rx={3} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.4} />), ...[0, 1, 2].map((i) => box(6 + i * 14, 9, 8, 4, `c${i}`, 1))],
    ladder: [line('M8 38L16 2M20 38L28 2', 'r'), line('M10 30h12M12 22h12M14 14h12M15 7h12', 'g'), box(32, 26, 14, 5, 'a', 1), box(32, 12, 14, 5, 'b', 1)],
    tickets: [0, 1, 2].map((i) => <rect key={`t${i}`} x={2 + i * 15.5} y={12} width={14} height={16} rx={2} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.4} />).concat([line('M7 12v16M22.5 12v16M38 12v16', 'p')]),
    'bus-line': [line('M2 22h44', 'l'), box(2, 12, 10, 8, 'bus', 2), dot(18, 22, 2.5, 'a'), dot(28, 22, 2.5, 'b'), dot(38, 22, 2.5, 'c'), box(14, 5, 10, 5, 'x', 1), box(24, 28, 10, 5, 'y', 1), box(34, 5, 10, 5, 'z', 1)],
    rocket: [<path key="r" d="M12 4C18 8 18 22 18 30H6C6 22 6 8 12 4Z" className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.4} />, <path key="f" d="M8 30l4 7 4-7Z" className="fill-current" />, line('M18 10h6M18 20h6M18 28h6', 'l'), box(26, 7, 18, 5, 'a', 1), box(26, 17, 18, 5, 'b', 1), box(26, 25, 18, 5, 'c', 1)],
    house: [<path key="r" d="M3 14L13 4L23 14Z" className="fill-current" fillOpacity={0.6} />, box(5, 14, 16, 9, 'f', 0), box(4, 24, 18, 6, 'g', 0), box(4, 31, 18, 5, 'h', 0), box(28, 8, 16, 5, 'a', 1), box(28, 18, 16, 5, 'b', 1), box(28, 28, 16, 5, 'c', 1)],
    folders: [0, 1, 2].flatMap((i) => [<path key={`f${i}`} d={`M${3 + i * 15} 10h5l2 3h6v22h-13Z`} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.4} />, box(4 + i * 15, 20, 11, 5, `l${i}`, 1)]),
    podium: [box(16, 14, 16, 24, 'a', 0), box(2, 22, 14, 16, 'b', 0), box(32, 26, 14, 12, 'c', 0), <path key="t" d="M20 4h8c0 5-2 7-4 7s-4-2-4-7Z" className="fill-current" />],
    'toy-blocks': [0, 1, 2].map((i) => <path key={`b${i}`} d={`M${3 + i * 15} ${30 - i * 5}h${8 + i * 2}v${8 + i * 5}h-${8 + i * 2}Z M${3 + i * 15} ${30 - i * 5}l3-3h${8 + i * 2}l-3 3`} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.3} />),
    beehive: [[12, 12], [24, 12], [36, 12], [18, 24], [30, 24]].map(([x, y], k) => <path key={k} d={`M${x} ${y - 7}l6 3.5v7l-6 3.5-6-3.5v-7Z`} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.3} />),
    gears: [<circle key="a" cx={12} cy={18} r={9} className={G} fill="none" strokeWidth={4} strokeDasharray="3 2" />, <circle key="b" cx={27} cy={22} r={6} className={G} fill="none" strokeWidth={3.5} strokeDasharray="2.5 2" />, <circle key="c" cx={38} cy={15} r={7} className={G} fill="none" strokeWidth={3.5} strokeDasharray="2.5 2" />, box(4, 32, 40, 5, 'l', 1)],
    'road-signs': [<path key="t" d="M9 4l7 12H2Z" className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.4} />, <circle key="d" cx={24} cy={10} r={6} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.4} />, <rect key="s" x={33} y={4} width={12} height={12} rx={2} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.4} />, line('M9 16v14M24 16v14M39 16v14', 'p'), line('M2 32h44', 'g')],
    'traffic-light': [<rect key="b" x={6} y={2} width={13} height={36} rx={3} className="fill-current" fillOpacity={0.6} />, <circle key="r" cx={12.5} cy={9} r={4} className="fill-white" />, <circle key="o" cx={12.5} cy={20} r={4} className="fill-white" fillOpacity={0.6} />, <circle key="g" cx={12.5} cy={31} r={4} className="fill-white" fillOpacity={0.3} />, box(25, 7, 19, 4, 'a', 1), box(25, 18, 19, 4, 'b', 1), box(25, 29, 19, 4, 'c', 1)],
    'cones': [0, 1, 2].flatMap((i) => [<path key={`c${i}`} d={`M${7 + i * 15} 30l4-22h2l4 22Z`} className={`${G} fill-current`} fillOpacity={0.35} strokeWidth={1.2} />, line(`M${4 + i * 15} 31h16`, `b${i}`)]),
    'theatre': [<rect key="f" x={2} y={2} width={44} height={36} className="fill-current" fillOpacity={0.15} />, <path key="l" d="M2 2h9q-2 18 3 34H2Z" className="fill-current" fillOpacity={0.6} />, <path key="r" d="M46 2h-9q2 18-3 34h12Z" className="fill-current" fillOpacity={0.6} />, box(14, 14, 9, 8, 'a', 1), box(25, 14, 9, 8, 'b', 1)],
    'frames': [[3, 8, 12, 14], [18, 4, 13, 18], [34, 10, 11, 12]].flatMap(([x, y, w, h], i) => [<rect key={`f${i}`} x={x} y={y} width={w} height={h} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.6} />, line(`M${x + w / 2} ${y}l-3-3M${x + w / 2} ${y}l3-3`, `n${i}`), box(x, 30, w, 4, `t${i}`, 1)]),
    'umbrella': [<path key="u" d="M2 18Q24 -4 46 18Z" className={`${G} fill-current`} fillOpacity={0.35} strokeWidth={1.3} />, line('M24 6v14q0 3-3 3', 'h'), box(3, 26, 12, 6, 'a', 1), box(18, 26, 12, 6, 'b', 1), box(33, 26, 12, 6, 'c', 1), line('M4 4l-1 3M44 4l-1 3', 'r')],
    'bridge': [<rect key="d" x={2} y={8} width={44} height={4} className="fill-current" fillOpacity={0.6} />, ...[8, 24, 40].map((x, i) => <rect key={`p${i}`} x={x - 2} y={12} width={4} height={14} className="fill-current" fillOpacity={0.45} />), <path key="w" d="M2 24q6-3 11 0t11 0 11 0 11 0" className={G} fill="none" strokeWidth={1.4} />, box(3, 31, 10, 4, 'a', 1), box(19, 31, 10, 4, 'b', 1), box(35, 31, 10, 4, 'c', 1)],
    'thermometer': [<rect key="t" x={7} y={3} width={8} height={26} rx={4} className={G} fill="none" strokeWidth={1.4} />, <circle key="b" cx={11} cy={32} r={6} className="fill-current" fillOpacity={0.6} />, <rect key="m" x={9.5} y={14} width={3} height={14} className="fill-current" fillOpacity={0.6} />, line('M15 9h3M15 17h3M15 25h3', 'g'), box(24, 7, 20, 4, 'a', 1), box(24, 15, 20, 4, 'b', 1), box(24, 23, 20, 4, 'c', 1)],
    'medicine-bottles': [[4, 14, 10, 22], [19, 8, 10, 28], [34, 16, 10, 20]].flatMap(([x, y, w, h], i) => [<rect key={`b${i}`} x={x} y={y} width={w} height={h} rx={2} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.3} />, <rect key={`c${i}`} x={x + 2} y={y - 4} width={w - 4} height={4} className="fill-current" fillOpacity={0.6} />, <rect key={`l${i}`} x={x + 1.5} y={y + h * 0.4} width={w - 3} height={h * 0.3} className="fill-white" />]),
    'blackboard': [<rect key="b" x={2} y={3} width={44} height={22} rx={1.5} className="fill-current" fillOpacity={0.6} />, line('M17 6v16M31 6v16', 'd'), <path key="c" d="M6 10h6M6 14h4M20 10h6M20 14h5M34 10h7M34 14h4" className="stroke-white" strokeWidth={1.2} fill="none" />, line('M4 27h40', 't'), box(3, 31, 12, 4, 'a', 1), box(18, 31, 12, 4, 'b', 1), box(33, 31, 12, 4, 'c', 1)],
    'notebooks': [0, 1, 2].flatMap((i) => [<rect key={`n${i}`} x={4 + i * 14} y={6 + (i % 2) * 3} width={12} height={28} rx={1.5} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.3} />, line(`M${5 + i * 14} ${10 + (i % 2) * 3}h-2M${5 + i * 14} ${16 + (i % 2) * 3}h-2M${5 + i * 14} ${22 + (i % 2) * 3}h-2M${5 + i * 14} ${28 + (i % 2) * 3}h-2`, `s${i}`), <rect key={`l${i}`} x={7 + i * 14} y={14 + (i % 2) * 3} width={7} height={5} className="fill-white" />]),
    'bank-cards': [0, 1, 2].flatMap((i) => [<rect key={`c${i}`} x={3 + i * 15} y={10} width={13} height={9} rx={1.5} className={`${G} fill-current`} fillOpacity={0.4} strokeWidth={1.2} />, <rect key={`p${i}`} x={5 + i * 15} y={13} width={3} height={2.5} className="fill-white" />, box(3 + i * 15, 26, 13, 4, `t${i}`, 1)]),
    'receipt': [<path key="r" d="M4 3h18v32l-3-2-3 2-3-2-3 2-3-2-3 2Z" className={`${G} fill-current`} fillOpacity={0.15} strokeWidth={1.3} />, line('M7 10h12M7 16h12M7 22h12', 'l'), <rect key="t" x={7} y={27} width={12} height={2.5} className="fill-current" fillOpacity={0.6} />, box(28, 8, 16, 4, 'a', 1), box(28, 14, 16, 4, 'b', 1), box(28, 20, 16, 4, 'c', 1)],
    'wind-turbines': [[10, 14], [24, 6], [38, 18]].flatMap(([x, y], i) => [line(`M${x} ${y}V36`, `m${i}`), <path key={`b${i}`} d={`M${x} ${y}l-1-9 2 0ZM${x} ${y}l8 5-1 1.5ZM${x} ${y}l-7 5-1-1.5Z`} className="fill-current" fillOpacity={0.6} />, dot(x, y, 1.6, `h${i}`)]).concat([line('M2 36q12-4 22 0t22 0', 'g')]),
    'herbarium': [0, 1, 2].flatMap((i) => [<rect key={`s${i}`} x={3 + i * 15} y={4} width={13} height={18} className={`${G} fill-current`} fillOpacity={0.1} strokeWidth={1.2} />, <path key={`f${i}`} d={`M${9.5 + i * 15} 19c-5-4-3-10 0-12 3 2 5 8 0 12Z`} className="fill-current" fillOpacity={0.6} />, box(3 + i * 15, 27, 13, 4, `t${i}`, 1)]),
    'layer-cake': [<rect key="a" x={4} y={26} width={22} height={8} rx={1.5} className="fill-current" fillOpacity={0.5} />, <rect key="b" x={7} y={18} width={16} height={8} rx={1.5} className="fill-current" fillOpacity={0.35} />, <rect key="c" x={10} y={11} width={10} height={7} rx={1.5} className="fill-current" fillOpacity={0.5} />, dot(15, 8, 2.2, 'h'), line('M2 36h26', 's'), box(31, 12, 14, 4, 'x', 1), box(31, 20, 14, 4, 'y', 1), box(31, 28, 14, 4, 'z', 1)],
    'mugs': [0, 1, 2].flatMap((i) => [<path key={`c${i}`} d={`M${4 + i * 15} 16h10v8q0 5-5 5t-5-5Z`} className={`${G} fill-current`} fillOpacity={0.35} strokeWidth={1.2} />, <path key={`h${i}`} d={`M${14 + i * 15} 18q3 0 3 3t-3 3`} className={G} fill="none" strokeWidth={1.2} />, line(`M${7 + i * 15} 12q-1-2 0-4M${11 + i * 15} 12q-1-2 0-4`, `s${i}`), line(`M${2 + i * 15} 31h14`, `p${i}`)]),
    'desks': [0, 1, 2].flatMap((i) => [<rect key={`s${i}`} x={5 + i * 15} y={8} width={9} height={7} rx={1} className={`${G} fill-current`} fillOpacity={0.35} strokeWidth={1.2} />, line(`M${9.5 + i * 15} 15v3M${2 + i * 15} 19h15M${4 + i * 15} 19v9M${15 + i * 15} 19v9`, `d${i}`), box(3 + i * 15, 31, 12, 4, `t${i}`, 1)]),
    'corkboard': [<rect key="b" x={2} y={3} width={44} height={34} rx={1.5} className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.6} />, ...[[6, 8, -4], [19, 10, 3], [32, 7, -2], [8, 23, 2], [24, 22, -3]].flatMap(([x, y, r], i) => [<rect key={`n${i}`} x={x} y={y} width={11} height={9} className="fill-white" transform={`rotate(${r} ${x + 5} ${y + 4})`} />, dot(x + 5.5, y + 1, 1.3, `p${i}`)])],
    'fireworks': [[10, 10, 6], [25, 7, 7], [39, 12, 5]].flatMap(([x, y, r], i) => [line(Array.from({ length: 8 }, (_, a) => `M${x} ${y}l${(Math.cos(a * 0.785) * r).toFixed(1)} ${(Math.sin(a * 0.785) * r).toFixed(1)}`).join(''), `f${i}`), line(`M${x} ${y + r + 2}V26`, `t${i}`)]).concat([<path key="c" d="M2 34v-6h6v-3h5v5h6v-6h6v4h6v-3h6v5h6v4Z" className="fill-current" fillOpacity={0.35} />]),
    'market-stalls': [0, 1, 2].flatMap((i) => [<path key={`a${i}`} d={`M${3 + i * 15} 12l2-6h9l2 6Z`} className="fill-current" fillOpacity={0.6} />, <rect key={`c${i}`} x={4 + i * 15} y={20} width={11} height={9} className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.2} />, line(`M${5 + i * 15} 12v8M${14 + i * 15} 12v8`, `p${i}`), box(3 + i * 15, 32, 13, 4, `t${i}`, 1)]),
    'vehicles': [<circle key="w1" cx={6} cy={24} r={3.5} className={G} fill="none" strokeWidth={1.3} />, <circle key="w2" cx={15} cy={24} r={3.5} className={G} fill="none" strokeWidth={1.3} />, line('M6 24l4-6h5M10 18l5 6M12 16h3', 'v'), <path key="c" d="M20 24v-5l3-4h9l3 4h3v5Z" className="fill-current" fillOpacity={0.45} />, dot(24, 25, 2, 'a'), dot(35, 25, 2, 'b'), line('M2 29h44', 'r'), box(3, 33, 12, 4, 'x', 1), box(24, 33, 14, 4, 'y', 1)],
    'sailboats': [0, 1, 2].flatMap((i) => [<path key={`s${i}`} d={`M${10 + i * 14} 4v16h-7Z`} className="fill-current" fillOpacity={0.6} />, <path key={`j${i}`} d={`M${11 + i * 14} 7v13h5Z`} className="fill-current" fillOpacity={0.3} />, <path key={`h${i}`} d={`M${3 + i * 14} 21h14l-3 4h-9Z`} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1} />]).concat([line('M2 28q4-2 8 0t8 0 8 0 8 0 8 0', 'w'), box(3, 33, 11, 4, 'a', 1), box(18, 33, 11, 4, 'b', 1), box(33, 33, 11, 4, 'c', 1)]),
    'server-rack': [<rect key="r" x={4} y={2} width={20} height={36} rx={1.5} className={`${G} fill-current`} fillOpacity={0.15} strokeWidth={1.4} />, ...[6, 14, 22, 30].map((y, i) => <rect key={`u${i}`} x={6} y={y} width={16} height={6} rx={0.8} className="fill-current" fillOpacity={0.45} />), dot(9, 9, 1, 'a'), dot(9, 17, 1, 'b'), dot(9, 25, 1, 'c'), box(29, 8, 16, 4, 'x', 1), box(29, 18, 16, 4, 'y', 1), box(29, 28, 16, 4, 'z', 1)],
    'chat-bubbles': [dot(5, 8, 3, 'a'), <path key="b1" d="M10 4h20q2 0 2 2v4q0 2-2 2H12l-3 3v-3Z" className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.2} />, dot(43, 21, 3, 'b'), <path key="b2" d="M38 17H18q-2 0-2 2v4q0 2 2 2h18l3 3v-3Z" className="fill-current" fillOpacity={0.45} />, dot(5, 33, 3, 'c'), <path key="b3" d="M10 29h16q2 0 2 2v3q0 2-2 2H12l-3 3v-3Z" className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.2} />],
    'rooms': [<path key="h" d="M12 14L24 4l12 10v24H12Z" className={`${G} fill-current`} fillOpacity={0.15} strokeWidth={1.4} />, line('M12 26h24M24 14v24', 'w'), <rect key="s" x={14} y={20} width={8} height={4} className="fill-current" fillOpacity={0.5} />, <rect key="b" x={26} y={32} width={8} height={4} className="fill-current" fillOpacity={0.5} />, box(1, 18, 9, 4, 'a', 1), box(38, 30, 9, 4, 'b', 1)],
    'doors': [0, 1, 2].flatMap((i) => [<rect key={`f${i}`} x={3 + i * 15} y={6} width={13} height={24} rx={1} className={`${G} fill-current`} fillOpacity={0.12} strokeWidth={1.2} />, <path key={`d${i}`} d={`M${5 + i * 15} 30V12q4.5-4 9 0v18Z`} className="fill-current" fillOpacity={0.55} />, dot(12 + i * 15, 22, 1, `k${i}`), line(`M${2 + i * 15} 31h15`, `s${i}`)]),
    'rubber-stamps': [0, 1, 2].flatMap((i) => [<path key={`h${i}`} d={`M${7 + i * 15} 4h5v6h3v4H${4 + i * 15}v-4h3Z`} className={`${G} fill-current`} fillOpacity={0.4} strokeWidth={1.1} />, <circle key={`p${i}`} cx={9.5 + i * 15} cy={23} r={5.5} className={G} fill="none" strokeWidth={1.4} />, dot(9.5 + i * 15, 23, 2, `c${i}`), box(3 + i * 15, 32, 13, 4, `t${i}`, 1)]),
    'filing-cabinet': [<rect key="c" x={4} y={8} width={18} height={30} rx={1} className={`${G} fill-current`} fillOpacity={0.15} strokeWidth={1.4} />, <rect key="o" x={2} y={4} width={22} height={9} className="fill-current" fillOpacity={0.45} />, line('M4 20h18M4 29h18', 'd'), <rect key="l1" x={10} y={15} width={6} height={3} className="fill-current" fillOpacity={0.6} />, <rect key="l2" x={10} y={24} width={6} height={3} className="fill-current" fillOpacity={0.6} />, box(28, 7, 16, 4, 'a', 1), box(28, 17, 16, 4, 'b', 1), box(28, 27, 16, 4, 'c', 1)],
    'balls': [<circle key="f" cx={9} cy={18} r={7} className={`${G} fill-current`} fillOpacity={0.15} strokeWidth={1.3} />, <path key="fp" d="M9 15l3 2-1 3H7l-1-3Z" className="fill-current" fillOpacity={0.7} />, <circle key="b" cx={24} cy={18} r={7} className="fill-current" fillOpacity={0.5} />, line('M17 18h14M24 11v14M19 13q5 5 0 10M29 13q-5 5 0 10', 'bl'), <ellipse key="r" cx={39} cy={18} rx={7} ry={5} className="fill-current" fillOpacity={0.35} />, line('M36 18h6M37 17v2M39 17v2M41 17v2', 'rl'), box(3, 31, 12, 4, 'a', 1), box(18, 31, 12, 4, 'b', 1), box(33, 31, 12, 4, 'c', 1)],
    'jerseys': [line('M2 4h44', 'r'), ...[0, 1, 2].flatMap((i) => [line(`M${9.5 + i * 15} 4v3M${4 + i * 15} 10l5.5-3 5.5 3`, `h${i}`), <path key={`j${i}`} d={`M${5 + i * 15} 10l-3 4 3 2v12h9V16l3-2-3-4-2 1q-2.5 2-5 0Z`} className={`${G} fill-current`} fillOpacity={0.4} strokeWidth={1.1} />, box(3 + i * 15, 32, 13, 4, `t${i}`, 1)])],
    'kites': [[10, 6], [25, 3], [39, 8]].flatMap(([x, y], i) => [<path key={`k${i}`} d={`M${x} ${y}l5 6-5 8-5-8Z`} className={`${G} fill-current`} fillOpacity={0.45} strokeWidth={1} />, line(`M${x} ${y + 14}q2 4-1 8q-2 3 1 6`, `t${i}`)]).concat([box(3, 33, 12, 4, 'a', 1), box(18, 33, 12, 4, 'b', 1), box(33, 33, 12, 4, 'c', 1)]),
    'stacking-rings': [<rect key="b" x={3} y={34} width={22} height={4} rx={2} className="fill-current" fillOpacity={0.6} />, <ellipse key="a" cx={14} cy={30} rx={10} ry={4} className="fill-current" fillOpacity={0.5} />, <ellipse key="c" cx={14} cy={23} rx={8} ry={3.5} className="fill-current" fillOpacity={0.35} />, <ellipse key="d" cx={14} cy={16.5} rx={6} ry={3} className="fill-current" fillOpacity={0.5} />, dot(14, 10, 3, 'e'), box(29, 13, 16, 4, 'x', 1), box(29, 21, 16, 4, 'y', 1), box(29, 29, 16, 4, 'z', 1)],
    'tractor': [<path key="t" d="M2 26v-8h6l2-6h6v14Z" className="fill-current" fillOpacity={0.6} />, <circle key="w" cx={12} cy={27} r={5} className={G} fill="none" strokeWidth={1.6} />, dot(4, 29, 2, 'f'), ...[0, 1].flatMap((i) => [<rect key={`r${i}`} x={19 + i * 14} y={18} width={12} height={8} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.2} />, dot(22 + i * 14, 15, 2.5, `l${i}`), dot(27 + i * 14, 15, 2.5, `m${i}`), dot(25 + i * 14, 28, 2, `x${i}`)]), box(19, 33, 12, 4, 'a', 1), box(33, 33, 12, 4, 'b', 1)],
    'silos': [[4, 14], [18, 6], [32, 18]].flatMap(([x, y], i) => [<path key={`r${i}`} d={`M${x} ${y}l6-4 6 4Z`} className="fill-current" fillOpacity={0.6} />, <rect key={`s${i}`} x={x} y={y} width={12} height={34 - y} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.2} />, line(`M${x} ${y + 5}h12M${x} ${y + 10}h12`, `b${i}`)]),
    'pegboard': [<rect key="b" x={2} y={2} width={44} height={24} rx={1} className="fill-current" fillOpacity={0.15} />, <path key="w" d="M8 6l2 2-1 12h-2L6 8Z" className="fill-current" fillOpacity={0.6} />, <path key="h" d="M19 6h9v4h-3v12h-3V10h-3Z" className="fill-current" fillOpacity={0.6} />, <path key="s" d="M36 5h4v6l-1 2v8h-2v-8l-1-2Z" className="fill-current" fillOpacity={0.6} />, box(3, 31, 12, 4, 'a', 1), box(18, 31, 12, 4, 'b', 1), box(33, 31, 12, 4, 'c', 1)],
    'pipeline': [<rect key="p" x={2} y={17} width={36} height={6} className="fill-current" fillOpacity={0.35} />, <rect key="t" x={38} y={8} width={8} height={22} rx={3} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.2} />, ...[8, 20, 32].flatMap((x, i) => [line(`M${x} 17v-6`, `s${i}`), <circle key={`v${i}`} cx={x} cy={9} r={3.5} className={G} fill="none" strokeWidth={1.6} />, box(x - 5, 30, 10, 4, `t${i}`, 1)])],
    'safety-gear': [<path key="h" d="M3 20q0-11 9-11t9 11Z" className="fill-current" fillOpacity={0.55} />, <rect key="hb" x={1} y={20} width={22} height={3} rx={1} className="fill-current" fillOpacity={0.7} />, <path key="v" d="M30 8l4 3h4l4-3 4 4-2 4v16H28V16l-2-4Z" className={`${G} fill-current`} fillOpacity={0.35} strokeWidth={1.2} />, line('M28 22h16M28 26h16', 'vs'), box(3, 31, 18, 4, 'a', 1), box(27, 34, 18, 4, 'b', 1)],
    'padlocks': [0, 1, 2].flatMap((i) => [<path key={`s${i}`} d={`M${6 + i * 15} 16v-5q0-5 4-5t4 5v5`} className={G} fill="none" strokeWidth={1.8} />, <rect key={`b${i}`} x={4 + i * 15} y={15} width={12} height={12} rx={2} className="fill-current" fillOpacity={0.5} />, dot(10 + i * 15, 21, 1.6, `k${i}`), box(4 + i * 15, 31, 12, 4, `t${i}`, 1)]),
    'instruments': [<path key="g" d="M8 28c-5 0-5-7-1-8-2-3 1-6 4-4l6-12 2 1-6 12c3 1 3 5 0 7-1 3-3 4-5 4Z" className="fill-current" fillOpacity={0.55} />, <ellipse key="d" cx={26} cy={18} rx={6} ry={2.5} className="fill-current" fillOpacity={0.35} />, <path key="db" d="M20 18v8q6 3 12 0v-8" className={G} fill="none" strokeWidth={1.3} />, <path key="t" d="M36 18h6l3-3v10l-3-3h-6Z" className="fill-current" fillOpacity={0.55} />, box(3, 32, 12, 4, 'a', 1), box(20, 32, 12, 4, 'b', 1), box(35, 32, 11, 4, 'c', 1)],
    'pedestals': [[4, 20], [18, 14], [32, 22]].flatMap(([x, y], i) => [<rect key={`p${i}`} x={x} y={y} width={12} height={32 - y} className={`${G} fill-current`} fillOpacity={0.12} strokeWidth={1.2} />, <path key={`o${i}`} d={`M${x + 3} ${y}q-1-5 3-8q4 3 3 8Z`} className="fill-current" fillOpacity={0.55} />]).concat([line('M2 32h44', 'g')]),
    'donation-boxes': [0, 1, 2].flatMap((i) => [<path key={`f${i}`} d={`M${3 + i * 15} 14l-2-5h6l2 5M${16 + i * 15} 14l2-5h-6l-2 5`} className={G} fill="none" strokeWidth={1.1} />, <rect key={`b${i}`} x={3 + i * 15} y={14} width={13} height={14} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.2} />, dot(9.5 + i * 15, 21, 2.3, `h${i}`), box(3 + i * 15, 32, 13, 4, `t${i}`, 1)]),
    'round-table': [<circle key="t" cx={24} cy={20} r={9} className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.4} />, ...[0, 1, 2, 3, 4, 5].map((a) => <circle key={`c${a}`} cx={24 + Math.cos(a * 1.047) * 14} cy={20 + Math.sin(a * 1.047) * 14} r={3} className="fill-current" fillOpacity={0.55} />)],
    'balloons': [[10, 10], [24, 6], [38, 12]].flatMap(([x, y], i) => [<ellipse key={`b${i}`} cx={x} cy={y + 4} rx={5} ry={6} className={`${G} fill-current`} fillOpacity={0.35} strokeWidth={1.2} />, line(`M${x} ${y + 10}q2 6 0 12q-2 5 0 8`, `s${i}`)]),
    'crayons': [0, 1, 2, 3].flatMap((i) => [<path key={`c${i}`} d={`M${5 + i * 11} ${36 - (14 + i * 5)}l3-5 3 5v${14 + i * 5}h-6Z`} className={`${G} fill-current`} fillOpacity={0.35} strokeWidth={1.2} />]),
    'crates': [0, 1, 2].flatMap((i) => [<rect key={`c${i}`} x={3 + i * 15} y={18} width={13} height={12} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.3} />, dot(6 + i * 15, 16, 2.4, `a${i}`), dot(10 + i * 15, 15, 2.4, `b${i}`), dot(14 + i * 15, 16, 2.4, `c${i}`)]),
    'field-rows': [<rect key="f" x={2} y={8} width={22} height={30} className="fill-current" fillOpacity={0.2} />, dot(20, 5, 2.5, 's'), ...[14, 22, 30].map((y, i) => line(`M4 ${y}h18`, `r${i}`)), box(28, 12, 16, 4, 'a', 1), box(28, 20, 16, 4, 'b', 1), box(28, 28, 16, 4, 'c', 1)],
    'conveyor': [<rect key="b" x={2} y={20} width={36} height={5} rx={2.5} className="fill-current" fillOpacity={0.5} />, <rect key="m" x={38} y={8} width={9} height={22} className="fill-current" fillOpacity={0.6} />, box(4, 13, 7, 7, 'a', 3), box(15, 13, 7, 7, 'b', 3), box(26, 13, 7, 7, 'c', 3), box(3, 30, 9, 4, 'x', 1), box(14, 30, 9, 4, 'y', 1), box(25, 30, 9, 4, 'z', 1)],
    'factory': [0, 1, 2].flatMap((i) => [<path key={`f${i}`} d={`M${3 + i * 15} 32V20l4-4v4l4-4v4l4-4v16Z`} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.2} />, <rect key={`c${i}`} x={12 + i * 15} y={8} width={2.5} height={10} className="fill-current" fillOpacity={0.6} />]),
    'building': [<rect key="b" x={4} y={4} width={18} height={34} className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.4} />, line('M4 13h18M4 22h18M4 30h18', 'f'), dot(9, 9, 1.6, 'w1'), dot(17, 9, 1.6, 'w2'), dot(9, 18, 1.6, 'w3'), dot(17, 18, 1.6, 'w4'), box(28, 7, 16, 4, 'a', 1), box(28, 17, 16, 4, 'b', 1), box(28, 27, 16, 4, 'c', 1)],
    'keys': [line('M4 4h40', 'r'), ...[0, 1, 2].flatMap((i) => [<circle key={`h${i}`} cx={10 + i * 14} cy={11} r={5} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.3} />, line(`M${10 + i * 14} 16v16h3M${10 + i * 14} 26h3`, `s${i}`)])],
    'clipboard': [<rect key="b" x={3} y={4} width={20} height={34} rx={2} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.4} />, <rect key="c" x={9} y={2} width={8} height={4} className="fill-current" />, ...[12, 21, 30].map((y, i) => <rect key={`x${i}`} x={7} y={y - 2} width={4} height={4} className={G} fill="none" strokeWidth={1.2} />), box(28, 10, 16, 4, 'a', 1), box(28, 19, 16, 4, 'b', 1), box(28, 28, 16, 4, 'c', 1)],
    'envelopes': [0, 1, 2].flatMap((i) => [<rect key={`e${i}`} x={3 + i * 15} y={12} width={13} height={10} rx={1} className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.3} />, line(`M${3 + i * 15} 12l6.5 5 6.5-5`, `f${i}`), box(3 + i * 15, 28, 13, 4, `t${i}`, 1)]),
    'medals': [0, 1, 2].flatMap((i) => [<path key={`r${i}`} d={`M${5 + i * 15} 2l5 14 5-14`} className={`${G} fill-current`} fillOpacity={0.4} strokeWidth={1.2} />, <circle key={`m${i}`} cx={10 + i * 15} cy={22} r={6} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.3} />, box(4 + i * 15, 32, 12, 4, `t${i}`, 1)]),
    'running-track': [<rect key="t" x={14} y={4} width={32} height={32} className="fill-current" fillOpacity={0.25} />, line('M14 12h32M14 20h32M14 28h32', 'l'), dot(36, 8, 2.4, 'a'), dot(28, 16, 2.4, 'b'), dot(40, 24, 2.4, 'c'), box(1, 6, 11, 4, 'x', 1), box(1, 14, 11, 4, 'y', 1), box(1, 22, 11, 4, 'z', 1)],
    'stage': [<rect key="t" x={2} y={3} width={44} height={3} className="fill-current" fillOpacity={0.6} />, ...[0, 1, 2].map((i) => <path key={`b${i}`} d={`M${9 + i * 15} 7L${4 + i * 15} 28H${14 + i * 15}Z`} className="fill-current" fillOpacity={0.2 + i * 0.1} />), <rect key="f" x={2} y={28} width={44} height={3} className="fill-current" fillOpacity={0.5} />, box(4, 34, 10, 4, 'a', 1), box(19, 34, 10, 4, 'b', 1), box(34, 34, 10, 4, 'c', 1)],
    'calendar': [0, 1, 2].flatMap((i) => [<rect key={`p${i}`} x={3 + i * 15} y={8} width={13} height={22} rx={1.5} className={`${G} fill-current`} fillOpacity={0.15} strokeWidth={1.3} />, <rect key={`h${i}`} x={3 + i * 15} y={8} width={13} height={6} className="fill-current" fillOpacity={0.6} />, dot(9.5 + i * 15, 22, 2.4, `d${i}`)]),
    'map-pins': [<path key="m" d="M2 6l14-3 16 3 14-3v28l-14 3-16-3-14 3Z" className={`${G} fill-current`} fillOpacity={0.15} strokeWidth={1.3} />, line('M8 22Q16 10 24 18T40 12', 'r'), dot(8, 22, 2.6, 'a'), dot(24, 18, 2.6, 'b'), dot(40, 12, 2.6, 'c'), box(3, 34, 10, 4, 'x', 1), box(19, 34, 10, 4, 'y', 1), box(35, 34, 10, 4, 'z', 1)],
    'suitcases': [[3, 14, 12, 20], [18, 8, 13, 26], [34, 18, 11, 16]].flatMap(([x, y, w, h], i) => [<rect key={`s${i}`} x={x} y={y} width={w} height={h} rx={2} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.3} />, line(`M${x + w / 2 - 2} ${y}v-3h4v3`, `h${i}`)]),
    'laptop': [<rect key="s" x={12} y={6} width={24} height={17} rx={1.5} className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.4} />, <path key="k" d="M8 25h32l3 6H5Z" className="fill-current" fillOpacity={0.5} />, box(15, 9, 8, 5, 'a', 3), box(25, 14, 8, 5, 'b', 3), box(1, 9, 8, 4, 'x', 1), box(39, 15, 8, 4, 'y', 1)],
    'phones': [0, 1, 2].flatMap((i) => [<rect key={`p${i}`} x={5 + i * 14} y={4} width={10} height={20} rx={2} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.3} />, dot(10 + i * 14, 12, 2.4, `d${i}`), box(4 + i * 14, 28, 12, 4, `t${i}`, 1)]),
    'fruit-tree': [<circle key="c" cx={24} cy={15} r={11} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.4} />, <rect key="t" x={22} y={25} width={4} height={12} className="fill-current" fillOpacity={0.6} />, dot(19, 12, 2.2, 'a'), dot(29, 16, 2.2, 'b'), box(1, 8, 9, 4, 'x', 1), box(38, 14, 9, 4, 'y', 1), line('M10 10h9M38 16h-9', 'l')],
    'planet': [<circle key="p" cx={24} cy={20} r={12} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.4} />, <ellipse key="o" cx={24} cy={20} rx={22} ry={6} className={G} fill="none" strokeWidth={1} strokeDasharray="2 2" />, dot(19, 15, 2.2, 'a'), dot(29, 24, 2.2, 'b')],
    'cooking-pot': [0, 1, 2].map((i) => <path key={`b${i}`} d={`M${4 + i * 15} 6h12q-1 6-6 6t-6-6Z`} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.2} />).concat([<path key="p" d="M12 24h24v10q0 4-4 4H16q-4 0-4-4Z" className={`${G} fill-current`} fillOpacity={0.35} strokeWidth={1.4} />, line('M10 14L18 23M24 14v9M38 14L30 23', 'a')]),
    'plates': [0, 1, 2].flatMap((i) => [<ellipse key={`p${i}`} cx={9 + i * 15} cy={24} rx={6.5} ry={3} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.3} />, <ellipse key={`f${i}`} cx={9 + i * 15} cy={21} rx={3.5} ry={2.2} className="fill-current" fillOpacity={0.6} />, box(3 + i * 15, 31, 12, 4, `t${i}`, 1)]),
    'badges': [0, 1, 2].flatMap((i) => [line(`M${7 + i * 15} 2L${10 + i * 15} 12L${13 + i * 15} 2`, `s${i}`), <rect key={`b${i}`} x={4 + i * 15} y={12} width={12} height={16} rx={2} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.3} />, dot(10 + i * 15, 20, 2.5, `p${i}`)]),
    'signpost': [<rect key="p" x={22} y={2} width={4} height={36} className="fill-current" fillOpacity={0.6} />, <path key="a" d="M4 9l4-5h16v10H8Z" className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.3} />, <path key="b" d="M44 21l-4-5H24v10h16Z" className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.3} />],
    'pill-box': [0, 1, 2, 3].flatMap((i) => [<path key={`l${i}`} d={`M${3 + i * 11} 18l2-10h7l2 10Z`} className="fill-current" fillOpacity={0.3} />, <rect key={`c${i}`} x={3 + i * 11} y={18} width={11} height={14} rx={1.5} className={`${G} fill-current`} fillOpacity={0.25} strokeWidth={1.3} />]),
    'heartbeat': [<rect key="s" x={2} y={4} width={44} height={26} rx={2} className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.4} />, line('M4 20h6l2-4 2 8 2-14 2 10h8l2-4 2 8 2-14 2 10h8', 't'), box(4, 33, 10, 4, 'a', 1), box(19, 33, 10, 4, 'b', 1), box(34, 33, 10, 4, 'c', 1)],
    'abacus': [<rect key="f" x={2} y={4} width={22} height={32} rx={2} className={G} fill="none" strokeWidth={1.6} />, line('M3 12h20M3 20h20M3 28h20', 'r'), dot(16, 12, 2.5, 'a'), dot(19.5, 12, 2.5, 'b'), dot(19.5, 20, 2.5, 'c'), dot(12.5, 28, 2.5, 'd'), dot(16, 28, 2.5, 'e'), dot(19.5, 28, 2.5, 'f'), box(28, 10, 18, 4, 'x', 1), box(28, 18, 18, 4, 'y', 1), box(28, 26, 18, 4, 'z', 1)],
    'diplomas': [0, 1, 2].flatMap((i) => [<rect key={`d${i}`} x={4 + i * 15} y={14 - i * 4} width={11} height={18 + i * 4} className={`${G} fill-current`} fillOpacity={0.2} strokeWidth={1.3} />, line(`M${3 + i * 15} ${14 - i * 4}h13M${3 + i * 15} ${32}h13`, `r${i}`), dot(12 + i * 15, 27, 2.2, `s${i}`)]),
    'banknotes': [0, 1, 2].flatMap((i) => Array.from({ length: i + 2 }, (_, j) => <rect key={`n${i}-${j}`} x={4 + i * 15} y={32 - j * 6} width={12} height={5} rx={1} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.1} />)),
    'piggy-bank': [<ellipse key="p" cx={33} cy={26} rx={12} ry={9} className={`${G} fill-current`} fillOpacity={0.3} strokeWidth={1.4} />, <rect key="s" x={30} y={16} width={6} height={2} className="fill-current" />, dot(6, 8, 3, 'a'), dot(6, 18, 3, 'b'), dot(6, 28, 3, 'c'), line('M10 8Q30 6 33 15M10 18Q28 14 33 15', 'l')],
    'film-strip': [<circle key="r" cx={8} cy={20} r={7} className={G} fill="none" strokeWidth={1.6} />, <rect key="s" x={14} y={10} width={32} height={20} className="fill-current" fillOpacity={0.45} />, ...[0, 1, 2].map((i) => <rect key={`f${i}`} x={16 + i * 10} y={14} width={8} height={12} rx={1} className="fill-current" fillOpacity={0.25} />)],
    chain: [0, 1, 2, 3].map((i) => <rect key={`l${i}`} x={2 + i * 10.5} y={i % 2 ? 15 : 13} width={14} height={i % 2 ? 10 : 14} rx={i % 2 ? 5 : 7} className={G} fill="none" strokeWidth={2.4} />).concat([box(4, 32, 40, 5, 'x', 1)]),
    target: [<circle key="o" cx={20} cy={20} r={17} className={G} fill="none" strokeWidth={1.5} />, <circle key="m" cx={20} cy={20} r={11} className={G} fill="none" strokeWidth={1.5} />, <circle key="i" cx={20} cy={20} r={5} className="fill-current" />, line('M20 20L46 4', 'a')],
  }
  return (
    <svg viewBox="0 0 48 40" className={className} aria-hidden="true">
      {shapes[family]}
    </svg>
  )
}

export default function ScreenVisualDialog({
  screenName,
  code,
  page,
  caps,
  request,
  size,
  onChange,
  onDecline,
  onClose,
}: {
  screenName: string
  /** The screen's current source; the lists follow it. */
  code: string
  /** The screen's page, when it is a document: the sizes it can be declined in are the others. */
  page?: PageFormatId
  /** The screen's packs, so an idea's preview draws what the screen draws. */
  caps?: string[]
  /** The screen's request, as context for "Propose other diagrams". */
  request?: string
  /** The screen's size, so an idea's preview is the page at its own proportions. */
  size?: { width: number; height: number }
  /** Hands the rewritten source back; the caller owns previousCode and Revert. */
  onChange: (nextCode: string) => void
  /** A copy of the screen at another size, beside it — no model. */
  onDecline?: (page: PageFormatId) => void
  onClose: () => void
}) {
  const t = useT()
  const [visuals, setVisuals] = useState<ScreenVisual[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  // "Propose other diagrams": one model call, its ideas previewed as the page
  // they would make (lib/visuals/ideas.ts). Per visual, by index.
  const [ideas, setIdeas] = useState<Record<number, Array<{ idea: VisualIdea; code: string }> | 'busy' | 'none'>>({})
  const ideasCall = useRef<AbortController | null>(null)
  useEffect(() => () => ideasCall.current?.abort(), [])

  async function askIdeas(v: ScreenVisual) {
    if (!v.doc) return
    ideasCall.current?.abort()
    const ac = new AbortController()
    ideasCall.current = ac
    setError(null)
    setIdeas((m) => ({ ...m, [v.index]: 'busy' }))
    try {
      const found = await proposeVisualIdeas(loadSettings(), v.doc, { current: v.family, layout: v.layout, request }, ac.signal)
      const drawn: Array<{ idea: VisualIdea; code: string }> = []
      for (const idea of found) {
        const next = await applyVisualIdea(code, v.index, idea)
        if (next) drawn.push({ idea, code: next })
      }
      if (!ac.signal.aborted) setIdeas((m) => ({ ...m, [v.index]: drawn.length ? drawn : 'none' }))
    } catch {
      if (!ac.signal.aborted) {
        setIdeas((m) => ({ ...m, [v.index]: 'none' }))
        setError(t('visuals.ideas.failed'))
      }
    }
  }

  useEffect(() => {
    let live = true
    findScreenVisuals(code)
      .then((found) => live && setVisuals(found))
      .catch(() => live && setVisuals([]))
    return () => {
      live = false
    }
  }, [code])

  async function apply(index: number, change: VisualChange) {
    setError(null)
    const next = await changeScreenVisual(code, index, change)
    if (next == null) {
      setError(t('visuals.cannotWrite'))
      return
    }
    onChange(next)
  }

  async function pickStar(index: number, item: number | null) {
    setError(null)
    const next = await setVisualEmphasis(code, index, item)
    if (next == null) {
      setError(t('visuals.cannotWrite'))
      return
    }
    onChange(next)
  }

  async function removeDecor(index: number) {
    setError(null)
    const next = await dropVisualDecor(code, index)
    if (next == null) {
      setError(t('visuals.cannotWrite'))
      return
    }
    onChange(next)
  }

  async function pickIcon(index: number, item: number, icon: string) {
    setError(null)
    const next = await setVisualItemIcon(code, index, item, icon)
    if (next == null) {
      setError(t('visuals.cannotWrite'))
      return
    }
    onChange(next)
  }

  return (
    <Modal
      title={t('visuals.title', { name: screenName })}
      onClose={onClose}
      size="lg"
      footer={
        <Button variant="primary" onClick={onClose}>
          {t('visuals.close')}
        </Button>
      }
    >
      <p className="measure text-body-sm text-ink-muted">{t('visuals.intro')}</p>
      {error && (
        <Banner tone="danger" className="mt-3">
          {error}
        </Banner>
      )}
      {visuals === null ? (
        <p className="mt-4 flex items-center gap-2 text-body-sm text-ink-faint">
          <Spinner /> {t('visuals.loading')}
        </p>
      ) : !visuals.length ? (
        <p className="mt-4 text-body-sm text-ink-faint">{t('visuals.empty')}</p>
      ) : null}

      {page && onDecline && visuals && visuals.length > 0 && (
        <section className="mt-5 border-t border-line-soft pt-4">
          <p className="kicker">{t('visuals.decline')}</p>
          <p className="mt-1 text-caption text-ink-faint">{t('visuals.declineHint')}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(themeDocumentFormats(VISUAL_THEME) ?? [])
              .filter((f) => f !== page)
              .map((f) => (
                <Button key={f} size="sm" variant="ghost" onClick={() => onDecline(f)}>
                  {t(`composer.pageFormat.${f}`)}
                </Button>
              ))}
          </div>
        </section>
      )}

      {visuals?.map((v) => {
        const current = v.family
        // A retired family (families.ts, VISUAL_RETIRED) is shown only while it is
        // the screen's own: switching away from it is fine, switching to it is not.
        const suggested = v.alternatives.filter((f) => f !== current && isOfferedFamily(f))
        const order = [...(current && VISUAL_FAMILIES.includes(current as VisualFamily) ? [current as VisualFamily] : []), ...suggested]
        const others = VISUAL_OFFERED.filter((f) => !order.includes(f))
        const tile = (f: VisualFamily) => {
          const refusal = v.doc ? familyRefusal(f, v.doc) : null
          const isCurrent = f === current
          return (
            <button
              key={f}
              type="button"
              aria-pressed={isCurrent}
              disabled={!!refusal && !isCurrent}
              title={refusal ? t(`visuals.refusal.${refusal.reason}`, { n: refusal.n }) : t(`visuals.family.${f}.desc`)}
              onClick={() => !isCurrent && void apply(v.index, { family: f })}
              className={`flex flex-col items-start gap-1 border p-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                isCurrent ? 'border-accent bg-accent/10 text-accent-ink' : 'border-line-soft text-ink-muted hover:border-line hover:text-ink'
              }`}
            >
              <FamilyGlyph family={f} className="h-10 w-12" />
              <span className="text-body-sm text-ink">{t(`visuals.family.${f}`)}</span>
              <span className="text-caption text-ink-faint">
                {isCurrent ? t('visuals.current') : refusal ? t(`visuals.refusal.${refusal.reason}`, { n: refusal.n }) : t(`visuals.family.${f}.desc`)}
              </span>
            </button>
          )
        }
        return (
          <section key={v.index} className="mt-5 border-t border-line-soft pt-4 first-of-type:border-t-0">
            {visuals.length > 1 && <p className="kicker">{t('visuals.which', { n: v.index + 1 })}</p>}
            {!v.doc && <p className="mt-1 text-caption text-ink-faint">{t('visuals.unreadable')}</p>}
            {v.doc && (
              <div className="mt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="ghost" disabled={ideas[v.index] === 'busy'} onClick={() => void askIdeas(v)}>
                    {ideas[v.index] === 'busy' ? <Spinner /> : null} {t(Array.isArray(ideas[v.index]) ? 'visuals.ideas.again' : 'visuals.ideas')}
                  </Button>
                  <span className="text-caption text-ink-faint">{t('visuals.ideas.help')}</span>
                </div>
                {ideas[v.index] === 'none' && <p className="mt-1 text-caption text-ink-faint">{t('visuals.ideas.none')}</p>}
                {Array.isArray(ideas[v.index]) && (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(ideas[v.index] as Array<{ idea: VisualIdea; code: string }>).map(({ idea, code: next }, k) => {
                      const w = size?.width ?? 794, h = size?.height ?? 1123, scale = 200 / w
                      return (
                        <div key={k} className="flex flex-col gap-2 border border-line-soft p-2">
                          <div className="relative overflow-hidden bg-paper" style={{ width: 200, height: h * scale }} aria-hidden="true">
                            <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
                              <Preview code={next} caps={caps} animations={false} radius="0" />
                            </div>
                          </div>
                          <span className="text-body-sm text-ink">
                            {t(`visuals.family.${idea.family}`)}
                            {idea.layout ? ` · ${t(`visuals.layout.${idea.layout}`)}` : ''}
                          </span>
                          {idea.why && <span className="text-caption text-ink-faint">{idea.why}</span>}
                          <Button size="sm" variant="primary" onClick={() => { setIdeas((m) => ({ ...m, [v.index]: 'none' })); onChange(next) }}>
                            {t('visuals.ideas.pick')}
                          </Button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
            {order.length > 0 && (
              <>
                <p className="kicker mt-2">{t('visuals.suggested')}</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{order.map(tile)}</div>
              </>
            )}
            <p className="kicker mt-4">{t('visuals.others')}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{others.map(tile)}</div>
            {visualLayoutsFor(v.family).length > 1 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-body-sm text-ink-muted">{t('visuals.layout')}</span>
                {visualLayoutsFor(v.family).map((layout, k) => {
                  const on = (v.layout && visualLayoutsFor(v.family).includes(v.layout) ? v.layout : visualLayoutsFor(v.family)[0]) === layout
                  return (
                    <Button key={layout} variant="ghost" active={on} size="sm" aria-pressed={on} onClick={() => !on && void apply(v.index, { layout })}>
                      {t(`visuals.layout.${layout}`)}{k === 0 ? ` · ${t('visuals.layout.usual')}` : ''}
                    </Button>
                  )
                })}
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-body-sm text-ink-muted">{t('visuals.variant')}</span>
              {VISUAL_VARIANTS.map((variant: VisualVariant) => {
                const on = (v.variant ?? 'soft') === variant
                return (
                  <Button key={variant} variant="ghost" active={on} size="sm" aria-pressed={on} onClick={() => !on && void apply(v.index, { variant })}>
                    {t(`visuals.variant.${variant}`)}
                  </Button>
                )
              })}
            </div>
            {/* A document is a still (lib/visuals/usage.ts): its switch is not
                there, and the line says where the movement lives instead of
                offering a button that writes an attribute nothing ever plays. */}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-body-sm text-ink-muted">{t('visuals.motion')}</span>
              <UsageBadge usage="web" />
              {!page && VISUAL_MOTIONS.map((motion: VisualMotion) => {
                const on = (v.motion ?? 'none') === motion
                return (
                  <Button key={motion} variant="ghost" active={on} size="sm" aria-pressed={on} onClick={() => !on && void apply(v.index, { motion })}>
                    {t(`visuals.motion.${motion}`)}
                  </Button>
                )
              })}
            </div>
            <p className="mt-1 text-caption text-ink-faint">{t(page ? 'visuals.motion.onDocument' : 'visuals.motion.help')}</p>
            {v.doc?.play !== undefined && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-body-sm text-ink-muted">{t('visuals.play.label')}</span>
                <UsageBadge usage="web" />
                <span className="text-caption text-ink-faint">{t(page ? 'visuals.play.onDocument' : 'visuals.play.onWeb')}</span>
              </div>
            )}
            {v.decor != null && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-body-sm text-ink-muted">{t('visuals.decor')}</span>
                <Button variant="ghost" size="sm" onClick={() => void removeDecor(v.index)}>
                  {t('visuals.decor.remove')}
                </Button>
                <span className="text-caption text-ink-faint">{t('visuals.decor.help')}</span>
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-body-sm text-ink-muted">{t('visuals.iconStyle')}</span>
              {VISUAL_ICON_STYLES.map((style: VisualIconStyle) => {
                const on = v.iconStyle === style
                return (
                  <Button key={style} variant="ghost" active={on} size="sm" aria-pressed={on} onClick={() => !on && void apply(v.index, { iconStyle: style })}>
                    {t(`visuals.iconStyle.${style}`)}
                  </Button>
                )
              })}
            </div>
            {v.doc && v.doc.items.length > 0 && (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-body-sm text-ink-muted">{t('visuals.star')}</span>
                  <Button variant="ghost" size="sm" active={!v.doc.items.some((it) => it.emphasis)} aria-pressed={!v.doc.items.some((it) => it.emphasis)} onClick={() => void pickStar(v.index, null)}>
                    {t('visuals.star.none')}
                  </Button>
                  {v.doc.items.map((it, i) => (
                    <Button key={i} variant="ghost" size="sm" active={!!it.emphasis} aria-pressed={!!it.emphasis} onClick={() => !it.emphasis && void pickStar(v.index, i)}>
                      <span className="max-w-[12rem] truncate">{it.label}</span>
                    </Button>
                  ))}
                </div>
                <p className="mt-1 text-caption text-ink-faint">{t('visuals.star.help')}</p>
              </div>
            )}
            {v.doc && v.doc.items.length > 0 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-body-sm text-ink-muted">{t('visuals.icons')}</summary>
                <VisualIconPicker
                  doc={v.doc}
                  style={isVisualIconStyle(v.iconStyle) ? v.iconStyle : 'line'}
                  onPick={(item, icon) => void pickIcon(v.index, item, icon)}
                />
              </details>
            )}
          </section>
        )
      })}
    </Modal>
  )
}
