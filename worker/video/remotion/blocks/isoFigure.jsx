/**
 * `isoFigure` - a real object in isometric relief, whose named parts come apart
 * and back: the page's technical figure (`<IsoFigure>`), as a film.
 *
 * PROPS: the contract `map.jsx` states - `block`, `palette`, `theme`, `box`,
 * `unit`, `progress`, `life`. No colour, no curve and no Remotion import here;
 * the geometry, the exploded view and where the numbers go are `iso.js`, where
 * `iso.test.js` holds them to the page's own drawing.
 *
 * SURFACE: the ground. Every face is mixed between `palette.ground` and
 * `palette.display` (the page's own proportions, `isoTones`), the one accented
 * material leans from `palette.accent` towards those two, and the outlines are
 * the same mix at its strongest. That is the `type` claim in `FIELD_PAINTS`:
 * nothing here is painted outside the segment from the ground to the display
 * ink, or the accent.
 *
 * LEGIBILITY: the only words are a plate's numbers and its legend, set FLAT on
 * the ground in `palette.body` - never on a face, which is the rule the page's
 * figure was built on (text on a tilted face is why isometric diagrams were
 * turned down on 2026-11-28). The numbers stand in a column BESIDE the object,
 * each joined to its part by a hairline: set over the parts, as the first
 * render had them, the hopper's number landed under the lid that had just
 * lifted off it.
 *
 * SIZE, and the reason the block exists in two looks. A `plate` is a subject:
 * numbered, with a legend, it wants the frame. A `mark` is the object alone, a
 * small thing beside a headline or in a corner. The drawing is `blockExtent`'s
 * square (`fills: 'minor'`) at the share `size` names; a wide box hands a
 * plate's legend the width the square leaves, a narrow one puts it under. A
 * plate whose square is under `ISO_PLATE_MIN_PX`, or whose legend would take
 * more than `ISO_LEGEND_CEILING` of it, draws as a mark - numbers nobody can
 * read are a plate pretending.
 */

import { useId } from 'react'
import { DECLARED_SHARE, typeSize } from '../composition.js'
import { ISO_LEGEND_CEILING, ISO_PLATE_MIN_PX, isoCallouts, isoFrame, isoNumbers, isoSpread, isoTones } from './iso.js'

/** The legend's line height, in caption sizes. */
const LEGEND_LEADING = 1.4

export const IsoFigure = ({ block, palette, theme, box, unit, progress, life }) => {
  // Two figures in one frame (a carried one crossing a cut) must not share a
  // gradient or a blur by id: SVG ids are document-wide.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const width = Math.max(0, Number(box?.width) || 0)
  const height = Math.max(0, Number(box?.height) || 0)
  const share = DECLARED_SHARE.isoFigure?.[block.size] ?? 1
  const side = Math.floor(Math.min(width, height) * share)
  const parts = Array.isArray(block.parts) ? block.parts : []

  // The body size, not the caption's: rendered at 1080p, a legend set as a
  // caption was a column of grey crumbs beside the object it named.
  const caption = typeSize('body', unit)
  const rows = parts.length
  const plate = block.look === 'plate' && rows > 0 && side >= ISO_PLATE_MIN_PX

  /*
   * The DRAWING always fills its square, plate or mark; the numbers and the
   * legend are set AROUND it, in the room the box leaves. The first version
   * laid them out beside the drawing in one flex row, so the row — not the
   * drawing — was centred, and a figure carried from a plate into a mark
   * jumped sideways at the cut by half the legend's width. A carried block
   * starts where `drawnRect` says it was, and `drawnRect` knows the square.
   *
   * Only where there is no room around it (a portrait frame, a tight cell)
   * do they come inside, and the drawing gives up that room.
   */
  const gutter = Math.round(caption * 2.6)
  const roomX = Math.max(0, (width - side) / 2)
  const roomY = Math.max(0, (height - side) / 2)
  const outside = plate && roomX >= gutter
  const legendHeight = Math.ceil(rows * caption * LEGEND_LEADING)
  const besideOffset = (outside ? gutter : 0) + Math.round(caption * 0.8)
  const legendAt = !plate
    ? null
    : roomX - besideOffset >= caption * 9
      ? 'beside'
      : roomY >= legendHeight + caption
        ? 'below'
        : legendHeight + caption <= side * ISO_LEGEND_CEILING
          ? 'inside'
          : null
  const inset = plate && !outside ? gutter : 0
  const plotWidth = side - 2 * inset
  const plotHeight = side - (legendAt === 'inside' ? legendHeight + caption : 0)

  const pal = isoTones(palette.ground.color, palette.display.color, palette.accent.color)
  const spread = isoSpread(block.motion, life)
  const pad = Math.round(side * 0.04)
  const frame = isoFrame(block, pal, plotWidth, plotHeight, spread, { pad })
  const numbers = isoNumbers(parts)
  const hair = Math.max(1, frame.view.k * 0.045)
  const callouts = plate
    ? [
        ...isoCallouts(parts, frame.tips, numbers, caption * 1.3, plotHeight, frame.sides, 'left').map((c) => ({ ...c, side: 'left' })),
        ...isoCallouts(parts, frame.tips, numbers, caption * 1.3, plotHeight, frame.sides, 'right').map((c) => ({ ...c, side: 'right' })),
      ]
    : []

  const legendList = legendAt ? (
    <ol
      style={{
        position: 'absolute',
        margin: 0,
        padding: 0,
        listStyle: 'none',
        fontFamily: theme.bodyFont,
        fontSize: caption,
        lineHeight: LEGEND_LEADING,
        color: palette.body.color,
        ...(legendAt === 'beside'
          ? { left: side + besideOffset, top: '50%', transform: 'translateY(-50%)', maxWidth: roomX - besideOffset }
          : legendAt === 'below'
            ? { left: 0, top: side + Math.round(caption * 0.5) }
            : { left: inset, bottom: 0 }),
      }}
    >
      {parts.map((p) => (
        <li key={p.id} style={{ display: 'flex', gap: caption * 0.6, whiteSpace: 'nowrap', overflow: 'hidden' }}>
          <span style={{ fontWeight: 700, minWidth: caption }}>{numbers[p.id]}</span>
          <span>{p.label}</span>
        </li>
      ))}
    </ol>
  ) : null

  return (
    // The square and nothing else in the flow: a `minor` block leaves the rest
    // of its box to the zone's own alignment, which is what puts a `mark`
    // anchored `bottom-right` in the corner instead of in the middle.
    <div style={{ position: 'relative', width: side, height: side, opacity: progress }}>
      <svg width={side} height={plotHeight} style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          {/* The finish's two shared inks: a shade down a wall, from nothing at
              its top to the darker end at its foot, and the softness of a
              shadow — both out of `isoTones`, so nothing here names a colour. */}
          <linearGradient id={`${uid}-shade`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={pal.darker} stopOpacity={0} />
            <stop offset="1" stopColor={pal.darker} stopOpacity={1} />
          </linearGradient>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={Math.max(1, frame.view.k * 0.9)} />
          </filter>
        </defs>
        <g transform={`translate(${inset} 0)`}>
          {frame.shapes.map((s, i) => {
            const common = {
              fill: s.shade ? `url(#${uid}-shade)` : (s.fill ?? 'none'),
              stroke: s.stroke ?? 'none',
              strokeWidth: s.w ?? 0,
              opacity: s.opacity ?? 1,
              filter: s.blur ? `url(#${uid}-soft)` : undefined,
            }
            return s.c ? (
              <circle key={i} cx={s.c[0]} cy={s.c[1]} r={s.r} {...common} />
            ) : (
              <path
                key={i}
                d={s.d}
                {...common}
                strokeDasharray={s.dash ? s.dash.join(' ') : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )
          })}
        </g>
        {callouts.map((c) => {
          const left = c.side === 'left'
          // The number sits in its gutter — outside the square when the box has
          // room, inside it otherwise; the leader runs level from it, then bends
          // to land on the part — the plate's own way of pointing.
          const edge = left ? inset : inset + plotWidth
          const out = left ? -1 : 1
          const tipX = inset + c.tip[0]
          return (
            <g key={c.id}>
              <polyline
                points={`${edge + out * caption * 0.35},${c.y} ${edge - out * caption * 0.4},${c.y} ${tipX},${c.tip[1]}`}
                fill="none"
                stroke={pal.line}
                strokeWidth={hair}
              />
              <circle cx={tipX} cy={c.tip[1]} r={hair * 1.8} fill={pal.line} />
              <text
                x={edge + out * caption * 0.6}
                y={c.y}
                textAnchor={left ? 'end' : 'start'}
                dominantBaseline="central"
                fontFamily={theme.bodyFont}
                fontSize={caption}
                fontWeight={700}
                fill={palette.body.color}
              >
                {c.n}
              </text>
            </g>
          )
        })}
      </svg>
      {legendList}
    </div>
  )
}
