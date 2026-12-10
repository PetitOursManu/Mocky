import { describe, it, expect } from 'vitest'
import {
  cleanFlowState,
  companionSection,
  flowFromScreenInstruction,
  flowCountOf,
  flowDepthFor,
  FLOW_COUNT_MAX,
  MAX_COMPANIONS,
  flowStateScript,
  missingRoutes,
  normalizeScenarios,
  readFlow,
  resolveRoute,
  routeFor,
  slugRoute,
  SCENARIO_STATE_MAX_BYTES,
  flowScreenName,
  readFlowTransition,
  flowCurtainColor,
  backTransition,
  FLOW_CURTAIN_SECONDS,
  FLOW_CURTAIN_BEAT_MS,
  FLOW_CURTAIN_WAIT_MS,
  createFlowCurtainGate,
  flowCurtainPlace,
} from './flows'
import { CURTAIN_VARIANTS } from './capabilities/snippets/Curtains'
import previewSource from '../components/Preview.tsx?raw'
import { normalizeScreen } from './project'

const SHOP = `
function App() {
  const [cart, setCart] = useFlowState("cart", [])
  const [user] = useFlowState('user', null)
  const add = (p) => setCart((c) => [...c, { id: p.id, name: p.name, price: p.price, qty: 1 }])
  // MockyFlow.go("commented-out") is not a link
  const note = 'MockyFlow.go("in-a-string")'
  return (
    <div>
      <button onClick={() => MockyFlow.go("cart")}>Voir le panier ({cart.length})</button>
      <FlowLink to="login" className="x">Se connecter</FlowLink>
      <button onClick={() => MockyFlow.go(\`Checkout\`)}>Payer</button>
      <button onClick={() => MockyFlow.go(dynamic)}>?</button>
    </div>
  )
}`

describe('reading a screen', () => {
  it('finds the routes it opens, with the words clicked, and nothing in comments or strings', async () => {
    const r = await readFlow(SHOP)
    expect(r.links).toEqual([
      { route: 'cart', label: 'Voir le panier' },
      { route: 'login', label: 'Se connecter' },
      { route: 'checkout', label: 'Payer' },
    ])
  })

  it('finds the shared data, its initial value and how it is written', async () => {
    const r = await readFlow(SHOP)
    const cart = r.keys.find((k) => k.key === 'cart')
    expect(cart?.initial).toBe('[]')
    expect(cart?.writes[0]).toContain('setCart((c) => [...c, { id: p.id')
    expect(r.keys.find((k) => k.key === 'user')?.initial).toBe('null')
  })

  it('reads code that does not parse as saying nothing', async () => {
    expect(await readFlow('function App() { return <div onClick={() => MockyFlow.go("x")}')).toEqual({ links: [], keys: [] })
  })
})

const scr = (id: string, name: string, extra: Record<string, unknown> = {}) =>
  normalizeScreen({ id, name, code: 'function App(){}', ...extra }, 0)

describe('finding the screen a route opens', () => {
  const screens = [scr('a', 'Accueil', { route: 'home' }), scr('b', 'Panier'), scr('c', 'Confirmation de commande'), scr('d', 'Flyer', { page: 'a4' })]

  it('prefers a declared route, then the name, then the start of the name', () => {
    expect(resolveRoute(screens, 'home')).toBe('a')
    expect(resolveRoute(screens, 'Panier')).toBe('b')
    expect(resolveRoute(screens, 'confirmation')).toBe('c')
    expect(resolveRoute(screens, 'flyer')).toBeNull()
    expect(resolveRoute(screens, 'nowhere')).toBeNull()
  })

  it('lists the routes nobody answers', async () => {
    const missing = missingRoutes(screens, await readFlow(SHOP))
    expect(missing.map((m) => m.route)).toEqual(['cart', 'login', 'checkout'])
  })

  it('gives the first screen of a flow "home", and the next ones their name', () => {
    expect(routeFor(scr('x', 'Une page de connexion'), [])).toBe('home')
    expect(routeFor(scr('x', 'Une page de connexion'), [scr('a', 'A', { route: 'home' })])).toBe('une-page-de')
    expect(routeFor(scr('x', 'Y', { route: 'Mon Compte' }), [])).toBe('mon-compte')
  })
})

describe('a route', () => {
  it('is lowercase kebab-case without accents', () => {
    expect(slugRoute('  Mon Panier — Été ')).toBe('mon-panier-ete')
    expect(slugRoute('')).toBe('')
  })

  it('survives a reload on the screen, slugged', () => {
    expect(normalizeScreen({ id: 's', route: 'Panier' }, 0).route).toBe('panier')
    expect(normalizeScreen({ id: 's' }, 0).route).toBeUndefined()
  })
})

describe('what a companion screen is told', () => {
  it('names its route, its way back and the data it must read', async () => {
    const section = companionSection({
      route: 'cart',
      originName: 'Boutique',
      originRoute: 'home',
      label: 'Voir le panier',
      reading: await readFlow(SHOP),
      routes: ['home', 'cart'],
    })
    expect(section).toContain('route "cart"')
    expect(section).toContain('MockyFlow.go("home")')
    expect(section).toContain('"cart", initially []')
    expect(section).toContain('Routes that already exist in this prototype: "home"')
  })
})

describe('scenarios', () => {
  it('keep only what survives JSON, and refuse a state too large to be a scenario', () => {
    expect(cleanFlowState({ user: { name: 'Claire' }, fn: () => 1 })).toEqual({ user: { name: 'Claire' } })
    expect(cleanFlowState([])).toBeNull()
    expect(cleanFlowState({ big: 'x'.repeat(SCENARIO_STATE_MAX_BYTES) })).toBeNull()
  })

  it('drop malformed entries on load', () => {
    expect(
      normalizeScenarios([
        { id: 's1', name: '  Client  connecté ', startScreenId: 'a', state: { user: { name: 'C' } }, createdAt: 3 },
        { id: 's2', name: '', startScreenId: 'a', state: {} },
        { name: 'no id', startScreenId: 'a', state: {} },
        'nope',
      ]),
    ).toEqual([{ id: 's1', name: 'Client connecté', startScreenId: 'a', state: { user: { name: 'C' } }, createdAt: 3 }])
    expect(normalizeScenarios([])).toBeUndefined()
  })
})

describe('the state embedded in a srcDoc', () => {
  it('carries more than a scenario may keep', () => {
    const big = { cart: 'x'.repeat(SCENARIO_STATE_MAX_BYTES) }
    expect(JSON.parse(flowStateScript(big))).toEqual(big)
  })

  it('cannot close the script it is written in', () => {
    const out = flowStateScript({ cart: [{ name: '</script><script>alert(1)</script>' }] })
    expect(out).not.toContain('</script>')
    expect(JSON.parse(out)).toEqual({ cart: [{ name: '</script><script>alert(1)</script>' }] })
  })
})

describe('the name of a page made for a route', () => {
  const dict: Record<string, string> = { 'flows.route.cart': 'Panier' }
  const t = (k: string) => dict[k] ?? k
  it('is the person\'s word when there is one, the route capitalised otherwise', () => {
    expect(flowScreenName('cart', t)).toBe('Panier')
    expect(flowScreenName('order-history', t)).toBe('Order history')
  })
})

describe('the instruction that starts a flow from an existing screen', () => {
  it('keeps the design, bounds the pages and offers the routes that exist', () => {
    const text = flowFromScreenInstruction(['home', 'cart'])
    expect(text).toMatch(/Keep its design/)
    expect(text).toContain(`Lead to ${MAX_COMPANIONS} pages`)
    expect(text).toContain('"home", "cart"')
    expect(flowFromScreenInstruction([])).not.toMatch(/already exist/)
  })
})

describe('the number of screens a flow makes', () => {
  it('defaults to the composer’s bound and stays inside 1…FLOW_COUNT_MAX', () => {
    expect(flowCountOf(undefined)).toBe(MAX_COMPANIONS)
    expect(flowCountOf(0)).toBe(1)
    expect(flowCountOf(5.4)).toBe(5)
    expect(flowCountOf(99)).toBe(FLOW_COUNT_MAX)
    expect(flowCountOf(Number.NaN)).toBe(MAX_COMPANIONS)
  })

  it('follows the flow one step deeper past the composer’s bound', () => {
    expect(flowDepthFor(1)).toBe(2)
    expect(flowDepthFor(MAX_COMPANIONS)).toBe(2)
    expect(flowDepthFor(MAX_COMPANIONS + 1)).toBe(3)
  })

  it('asks the first screen for as many pages as were chosen, at most four, and says the total', () => {
    expect(flowFromScreenInstruction([], 1)).toContain('Lead to ONE page')
    expect(flowFromScreenInstruction([], 2)).toContain('Lead to 2 pages')
    const many = flowFromScreenInstruction([], 7)
    expect(many).toContain('between 2 and 4 pages')
    expect(many).toContain('7 new screens in all')
  })
})

describe('the curtain a link asks for', () => {
  it('is read off the frame’s message, and only with a name from the closed list', () => {
    expect(readFlowTransition({ route: 'cart' })).toBeNull()
    expect(readFlowTransition({ route: 'cart', transition: 'explode' })).toBeNull()
    expect(readFlowTransition(null)).toBeNull()
    for (const v of CURTAIN_VARIANTS) expect(readFlowTransition({ transition: v })).toEqual({ variant: v })
    expect(readFlowTransition({ transition: 'iris-click', direction: 'left', color: 'rgb(225, 29, 72)', origin: [0.5, 0.92] })).toEqual({
      variant: 'iris-click',
      direction: 'left',
      color: 'rgb(225, 29, 72)',
      origin: [0.5, 0.92],
    })
  })

  it('drops what a frame could abuse: a direction it does not know, an origin out of bounds', () => {
    expect(readFlowTransition({ transition: 'wipe', direction: 'diagonal', origin: [0.5, 900] })).toEqual({ variant: 'wipe' })
    expect(readFlowTransition({ transition: 'wipe', origin: ['0.5', 0.2] })).toEqual({ variant: 'wipe' })
    expect(readFlowTransition({ transition: 'wipe', origin: [NaN, 0.2] })).toEqual({ variant: 'wipe' })
  })

  it('takes a colour only in a form that cannot be anything else, and makes it opaque', () => {
    expect(flowCurtainColor('#E11D48')).toBe('#e11d48')
    expect(flowCurtainColor('#e11d4880')).toBe('#e11d48')
    expect(flowCurtainColor('rgba(15, 23, 42, 0.9)')).toBe('rgb(15, 23, 42)')
    expect(flowCurtainColor('rgb(15 23 42 / 50%)')).toBe('rgb(15, 23, 42)')
    expect(flowCurtainColor('oklch(0.62 0.21 25 / 0.8)')).toBe('oklch(0.62 0.21 25)')
    expect(flowCurtainColor('rgba(0, 0, 0, 0)')).toBeNull()
    expect(flowCurtainColor('transparent')).toBeNull()
    // As a background, a url() would be a request from Mocky's own page.
    expect(flowCurtainColor('url(https://example.com/x.png)')).toBeNull()
    expect(flowCurtainColor('rgb(0,0,0) url(x)')).toBeNull()
    expect(flowCurtainColor('oklch(var(--x))')).toBeNull()
    expect(flowCurtainColor(42)).toBeNull()
  })

  it('plays the other way for "Back"', () => {
    expect(backTransition({ variant: 'wipe' })).toEqual({ variant: 'wipe', direction: 'left' })
    expect(backTransition({ variant: 'stagger-wipe' }).direction).toBe('down')
    expect(backTransition({ variant: 'blinds', direction: 'up', color: '#000' })).toEqual({ variant: 'blinds', direction: 'down', color: '#000' })
  })

  it('rests on Preview dropping its "ready" the moment the code changes', () => {
    // Why the change waits for the curtain to be CLOSED: Preview lays its
    // loading skeleton over the frame in the very render the code changes. A
    // change made as the curtain started was a cut to grey, then a curtain
    // closing over the skeleton.
    const preview = previewSource.replace(/\r\n/g, '\n')
    const effect = preview.slice(preview.indexOf('// Listen for messages from the iframe.'))
    expect(effect.slice(0, effect.indexOf('function onMsg'))).toContain('setReady(false)')
    expect(effect).toContain('}, [srcDoc, frameId, code])')
    expect(FLOW_CURTAIN_SECONDS).toBeLessThanOrEqual(1)
  })

  it('plays only between two screens that draw the curtain in the same place', () => {
    const phone = { device: 'iphone' }
    const desk = { device: 'desktop' }
    expect(flowCurtainPlace(phone, true)).toBe(flowCurtainPlace(desk, true))
    expect(flowCurtainPlace(phone, false)).not.toBe(flowCurtainPlace(desk, false))
    expect(flowCurtainPlace({ page: 'a4' }, true)).toBeNull()
    expect(flowCurtainPlace(undefined, true)).toBeNull()
  })
})

/** A fake engine and fake timers, to drive the gate through the races a lab run found. */
function rig() {
  const log: string[] = []
  const timers: { fn: () => void; ms: number; live: boolean }[] = []
  const gate = createFlowCurtainGate({
    set: (fn, ms) => {
      const t = { fn, ms, live: true }
      timers.push(t)
      return t
    },
    clear: (t) => {
      ;(t as { live: boolean }).live = false
    },
  })
  const covers: Record<string, () => void> = {}
  let covered: () => void = () => {}
  let done: () => void = () => {}
  const play = (to: string, sameDocument = false) =>
    gate.begin(
      to,
      (onCovered, onDone) => {
        covered = covers[to] = onCovered
        done = onDone
        log.push('play ' + to)
        return { reveal: (ms) => log.push('reveal ' + ms), cancel: () => log.push('cancel ' + to) }
      },
      () => log.push('swap ' + to),
      sameDocument,
    )
  const fire = (ms: number) => timers.filter((t) => t.live && t.ms === ms).forEach((t) => ((t.live = false), t.fn()))
  return { gate, log, play, closed: () => covered(), closedFor: (to: string) => covers[to](), finished: () => done(), fire }
}

describe('the curtain between two demo screens', () => {
  it('makes the change once closed, and opens on the next frame’s "ok" after a beat', () => {
    const r = rig()
    r.play('checkout')
    expect(r.gate.phase()).toBe('closing')
    expect(r.log).toEqual(['play checkout'])
    r.closed()
    expect(r.log).toEqual(['play checkout', 'swap checkout'])
    expect(r.gate.takeSwap()).toBe(true)
    expect(r.gate.takeSwap()).toBe(false)
    expect(r.gate.phase()).toBe('covered')
    r.gate.frameSaid()
    expect(r.log[r.log.length - 1]).toBe('reveal ' + FLOW_CURTAIN_BEAT_MS)
    r.finished()
    expect(r.gate.phase()).toBe('idle')
  })

  it('opens anyway when the frame never speaks, and at once on the same document', () => {
    const r = rig()
    r.play('a')
    r.closed()
    r.fire(FLOW_CURTAIN_WAIT_MS)
    expect(r.log[r.log.length - 1]).toBe('reveal ' + FLOW_CURTAIN_BEAT_MS)
    const s = rig()
    s.play('b', true)
    s.closed()
    expect(s.log).toEqual(['play b', 'swap b', 'reveal ' + FLOW_CURTAIN_BEAT_MS])
  })

  it('makes no change once dropped — Restart pressed while the curtain closes', () => {
    const r = rig()
    r.play('checkout')
    r.gate.drop()
    expect(r.log).toEqual(['play checkout', 'cancel checkout'])
    // The engine's own callbacks, arriving late, change nothing.
    r.closed()
    r.finished()
    expect(r.log).not.toContain('swap checkout')
    expect(r.gate.phase()).toBe('idle')
    expect(r.gate.takeSwap()).toBe(false)
  })

  it('forgets the wait for the frame once dropped', () => {
    const r = rig()
    r.play('a')
    r.closed()
    r.gate.drop()
    r.fire(FLOW_CURTAIN_WAIT_MS)
    r.gate.frameSaid()
    expect(r.log.filter((l) => l.startsWith('reveal'))).toEqual([])
    expect(r.gate.takeSwap()).toBe(false)
  })

  it('ignores a second press of the link it is closing for, and every link of the old document once closed', () => {
    const r = rig()
    r.play('checkout')
    expect(r.gate.takesGo('checkout')).toBe(false)
    expect(r.gate.takesGo('cart')).toBe(true)
    r.closed()
    expect(r.gate.takesGo('checkout')).toBe(false)
    expect(r.gate.takesGo('cart')).toBe(false)
    r.gate.frameSaid()
    expect(r.gate.takesGo('cart')).toBe(true)
    r.finished()
    expect(r.gate.takesGo('checkout')).toBe(true)
  })

  it('undoes a change not made on "Back", and ignores "Back" until a made change is drawn', () => {
    const r = rig()
    r.play('checkout')
    expect(r.gate.back()).toBe('undone')
    expect(r.log).toEqual(['play checkout', 'cancel checkout'])
    r.closed()
    expect(r.log).not.toContain('swap checkout')
    expect(r.gate.back()).toBe('free')

    // The lab's trace: Back pressed while closed over Checkout. Dropping there
    // and playing the reversed curtain let the "ok" of the Checkout document
    // Preview was still building open it on the skeleton. Ignored instead, the
    // curtain stays, and that same "ok" opens it on the screen it was for.
    const s = rig()
    s.play('checkout')
    s.closed()
    expect(s.gate.back()).toBe('ignored')
    expect(s.gate.phase()).toBe('covered')
    expect(s.log).toEqual(['play checkout', 'swap checkout'])
    s.gate.frameSaid()
    expect(s.log[s.log.length - 1]).toBe('reveal ' + FLOW_CURTAIN_BEAT_MS)
    // Opening and after: the new document is drawn, Back is the visitor's.
    expect(s.gate.back()).toBe('free')
    s.finished()
    expect(s.gate.back()).toBe('free')
  })

  it('drops the curtain it replaces, whose late callbacks then do nothing', () => {
    const r = rig()
    r.play('a')
    r.play('b')
    expect(r.log).toEqual(['play a', 'cancel a', 'play b'])
    r.closedFor('a')
    expect(r.log).not.toContain('swap a')
    r.closedFor('b')
    expect(r.log[r.log.length - 1]).toBe('swap b')
  })
})
