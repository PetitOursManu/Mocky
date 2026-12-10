import { afterEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { FlowSource, FLOW_RULES } from './Flow'
import { CURTAIN_VARIANTS } from './Curtains'
import { readFlowTransition } from '../../flows'

/**
 * The frame's half of a working prototype, run from the very string the preview
 * prepends, in a window that records what it posts. What matters here is what
 * the DEMO receives: a route, and — when a link names one — a curtain it can
 * read with `readFlowTransition`.
 */

const g = globalThis as Record<string, unknown>
type Posted = { type: string; extra: Record<string, unknown> }

function frame(opts: { press?: { x: number; y: number }; active?: unknown } = {}) {
  const posted: Posted[] = []
  const listeners: Record<string, ((e: unknown) => void)[]> = {}
  g.window = {
    innerWidth: 400,
    innerHeight: 800,
    addEventListener: (type: string, fn: (e: unknown) => void) => (listeners[type] = [...(listeners[type] ?? []), fn]),
    dispatchEvent: () => true,
    __mockyPost: (type: string, extra: Record<string, unknown>) => posted.push({ type, extra }),
  }
  g.CustomEvent = class { constructor(public type: string, public init: unknown) {} }
  g.getComputedStyle = (el: { bg?: string; ink?: string }) => ({ backgroundColor: el.bg ?? 'rgba(0, 0, 0, 0)', color: el.ink ?? 'rgb(20, 20, 20)' })
  g.document = {
    activeElement: opts.active ?? null,
    body: { nodeType: 1, ink: 'rgb(9, 9, 11)' },
    getElementById: () => ({ firstElementChild: { nodeType: 1, ink: 'rgb(250, 250, 250)' } }),
  }
  const kit = new Function('React', `${FlowSource}\nreturn { MockyFlow, FlowLink }`)(React) as {
    MockyFlow: { go: (route: unknown, opts?: unknown) => void }
    FlowLink: React.FC<Record<string, unknown>>
  }
  if (opts.press) for (const fn of listeners.pointerdown ?? []) fn({ clientX: opts.press.x, clientY: opts.press.y })
  return { kit, posted }
}

afterEach(() => {
  for (const k of ['window', 'document', 'CustomEvent', 'getComputedStyle']) delete g[k]
})

describe('a link that names a curtain', () => {
  it('posts the route alone when it names none, as before', () => {
    const { kit, posted } = frame()
    kit.MockyFlow.go('  cart ')
    expect(posted).toEqual([{ type: 'flow-go', extra: { route: 'cart' } }])
  })

  it('posts the curtain, from the point pressed, in the colour of the page', () => {
    const { kit, posted } = frame({ press: { x: 100, y: 600 } })
    kit.MockyFlow.go('confirmation', { transition: 'wipe', direction: 'left' })
    expect(posted[0].extra).toEqual({ route: 'confirmation', transition: 'wipe', direction: 'left', origin: [0.25, 0.75], color: 'rgb(250, 250, 250)' })
    expect(readFlowTransition(posted[0].extra)).toEqual({ variant: 'wipe', direction: 'left', origin: [0.25, 0.75], color: 'rgb(250, 250, 250)' })
  })

  it('takes the fill of the button that was pressed, and its centre when the keyboard pressed it', () => {
    const button = { nodeType: 1, bg: 'rgb(225, 29, 72)', ink: '#fff', getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 80 }) }
    const { kit, posted } = frame({ active: button })
    kit.MockyFlow.go('checkout', 'iris-click')
    expect(posted[0].extra).toMatchObject({ transition: 'iris-click', color: 'rgb(225, 29, 72)', origin: [0.25, 0.05] })
  })

  it('is a FlowLink prop that never reaches the <a>', () => {
    frame()
    const { kit } = frame()
    const out = renderToStaticMarkup(React.createElement(kit.FlowLink, { to: 'cart', transition: 'doors', className: 'x' }, 'Panier'))
    expect(out).toBe('<a class="x" href="#">Panier</a>')
  })

  it('is described to the model with the same closed list the demo reads', () => {
    for (const v of CURTAIN_VARIANTS) expect(FLOW_RULES).toContain(`"${v}"`)
    expect(FLOW_RULES).toContain('<FlowLink to="checkout" transition="iris-click">')
  })
})
