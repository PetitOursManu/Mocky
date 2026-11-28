/**
 * Removing raw Motion code the model was never meant to write.
 *
 * WHAT THIS GUARDS
 *
 * The animation vocabulary is a closed list of presets behind `<Animated>`; the
 * model never sees Motion's API and is told, in the capability documentation,
 * that there is no module system in the sandbox. It can still slip — models
 * have memorised `import { motion } from "motion/react"` and `<motion.div>` from
 * the whole internet, and one of those in a generated screen is a hard render
 * failure rather than a degraded one.
 *
 * WHY AN AST AND NOT A REGEX
 *
 * Invariant I1: never regex-parse generated source to decide what it contains.
 * A regex for `motion.` matches inside a string, inside a comment, and inside
 * the word `promotion`; removing an import by line pattern breaks on a
 * multi-line specifier list. Babel already compiles this code — asking it what
 * the code *is* costs one parse and cannot be fooled.
 *
 * WHAT IT DOES, AND WHAT IT DELIBERATELY DOES NOT
 *
 * An offending import is removed. `<motion.div>` becomes `<div>` — the element
 * survives with its children, its className and its content, and simply does
 * not animate. That is the same contract as everywhere else in this feature:
 * degrade to the static version, never to a blank frame.
 *
 * It does not touch `<Animated>`, and it does not touch a component the user
 * legitimately named `Motion`; only the lowercase `motion` namespace the
 * library is known by.
 */

/** Module names that mean "the animation library", in any of its published forms. */
const MOTION_MODULE = /^(motion|framer-motion)(\/.*)?$/

/**
 * And the 3D one, for the same reason one library over.
 *
 * `<Scene3D preset="…">` is the whole 3D surface the model is shown, and behind
 * it sits a budget the page cannot see: a browser grants about sixteen live
 * WebGL contexts per renderer process, so every scene on the canvas is granted
 * one by the parent and gives it back when it is not being looked at. A scene
 * the model wrote by hand belongs to nobody — it takes a context, never returns
 * it, and blanks a screen somewhere else on the canvas.
 *
 * Only the IMPORT is removed, and deliberately only that: an import is a hard
 * render failure in a sandbox with no module system, while a stray `THREE`
 * reference is an ordinary undefined identifier the repair loop can see and
 * fix. Cutting expressions out of somebody's component would be the silent
 * rewrite this file's header refuses.
 */
const THREE_MODULE = /^(three|@react-three\/.*)(\/.*)?$/

export interface StripResult {
  code: string
  /** Human-readable list of what was removed, for a soft warning. Empty is the normal case. */
  removed: string[]
}

/**
 * Strip raw Motion usage from generated source.
 *
 * Never throws: a file Babel cannot parse is returned untouched, because the
 * compiler downstream will report that syntax error far better than this can,
 * and swallowing the code here would turn a fixable error into an empty screen.
 */
export async function stripForbiddenMotion(source: string, opts?: { allow?: readonly string[] }): Promise<StripResult> {
  if (!source || !/motion|three|@react-three/i.test(source)) return { code: source, removed: [] }
  /*
   * A Libre screen may import some of these by name (lib/libre.ts,
   * LIBRE_MODULES): those imports stay, and so does `<motion.div>` when Motion
   * is one of them. Everything else is removed as on any screen — notably
   * `@react-three/*`, which no bundle provides.
   */
  const allow = new Set(opts?.allow ?? [])
  const motionAllowed = [...allow].some((m) => MOTION_MODULE.test(m))

  const removed: string[] = []
  try {
    const Babel = await import('@babel/standalone')
    const transform = Babel.transform ?? Babel.default?.transform
    if (typeof transform !== 'function') return { code: source, removed: [] }

    const plugin = () => ({
      visitor: {
        ImportDeclaration(path: any) {
          const name = String(path.node?.source?.value || '')
          if (!MOTION_MODULE.test(name) && !THREE_MODULE.test(name)) return
          if (allow.has(name)) return
          removed.push(`import from "${name}"`)
          path.remove()
        },
        /** `<motion.div>` → `<div>`, opening and closing tag alike. */
        JSXMemberExpression(path: any) {
          const obj = path.node?.object
          if (!obj || obj.type !== 'JSXIdentifier' || obj.name !== 'motion') return
          if (motionAllowed) return
          const tag = String(path.node?.property?.name || 'div')
          removed.push(`<motion.${tag}>`)
          path.replaceWith({ type: 'JSXIdentifier', name: /^[a-z]/.test(tag) ? tag : 'div' })
        },
      },
    })

    const out = transform(source, {
      // Parse only — the caller still gets JSX back, because the preview
      // compiles it itself inside the iframe.
      plugins: [plugin],
      parserOpts: { plugins: ['jsx'] },
      code: true,
      compact: false,
      retainLines: true,
      filename: 'mocky-component.jsx',
    })
    if (!out?.code) return { code: source, removed: [] }
    return { code: removed.length ? out.code : source, removed }
  } catch {
    // Unparseable: leave it exactly as it is and let the real compiler speak.
    return { code: source, removed: [] }
  }
}
