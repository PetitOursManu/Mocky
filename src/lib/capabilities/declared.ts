/**
 * The names a source declares at its TOP LEVEL, read with no parser.
 *
 * The prelude and the screen are one program (Preview compiles them together)
 * or two scripts sharing one global scope (the capture shell), so a top-level
 * name both of them declare is "Identifier 'X' has already been declared" and
 * a blank frame. Two callers need to know which names a source takes:
 * `capabilitiesUsedBy`, so a screen that defines its own `AnimatedTabs` does not
 * load a pack for that name, and `buildPrelude`, so the pack it loads anyway
 * leaves that name to the screen.
 *
 * Synchronous on purpose: both run while a srcDoc is being built, and Babel is a
 * lazily loaded 3 MB chunk in the parent. So "top level" is read as COLUMN ZERO,
 * which is how a model writes a screen and how every snippet is written. On a
 * snippet source that is not a guess: `tests/prelude-names.test.js` compares
 * this reading with @babel/parser's on every pack of the registry, so a pack
 * written in a shape this cannot read fails the suite instead of shipping. On a
 * screen it can miss a top-level declaration that is indented — the frame is then
 * as it was before this existed — and it never mistakes an indented local for a
 * top-level one, which would only cost a pack the screen needed.
 *
 * `var a = 0, b = ''` declares both: the packs write their state that way
 * (`var mockyUlLocks = 0, mockyUlLockWas = null`), so the rest of the statement
 * is walked for commas outside brackets and strings. Destructuring
 * (`const { a } = …`) yields nothing — no pack writes it at the top level (the
 * test holds that), and a screen that does is back to the old behaviour for
 * those names, no worse.
 */
const TOP_LEVEL =
  /^(?:export[ \t]+(?:default[ \t]+)?)?(?:(const|let|var)[ \t]+([A-Za-z_$][\w$]*)|(?:async[ \t]+)?function\b[ \t]*\*?[ \t]*([A-Za-z_$][\w$]*)|class[ \t]+([A-Za-z_$][\w$]*))/gm

const IDENT_AFTER_COMMA = /^\s*([A-Za-z_$][\w$]*)[ \t]*(?=[=,;\r\n]|$)/

export function topLevelNames(source: string): string[] {
  const out = new Set<string>()
  if (!source) return []
  for (const m of source.matchAll(TOP_LEVEL)) {
    if (m[2]) {
      out.add(m[2])
      for (const n of laterDeclarators(source, m.index! + m[0].length)) out.add(n)
    } else {
      out.add(m[3] ?? m[4])
    }
  }
  return [...out]
}

/**
 * The names after the first in one `var`/`let`/`const` statement, from `from`
 * (just past the first name) to its end: a `;` outside brackets, or a line break
 * outside brackets that neither ends nor starts with a comma. Strings and
 * template literals are skipped whole, so the commas of a CSS string or a call's
 * arguments are never read as declarators.
 */
function laterDeclarators(src: string, from: number): string[] {
  const names: string[] = []
  let depth = 0
  for (let i = from; i < src.length; i++) {
    const c = src[i]
    if (c === "'" || c === '"' || c === '`') {
      i = skipString(src, i)
      continue
    }
    if (c === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++
      i--
      continue
    }
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2)
      i = end < 0 ? src.length : end + 1
      continue
    }
    // A regular expression: its `\(` and `[^)]` are not brackets. A `/` is one
    // where an operand is expected, which is what the previous character says
    // (not after `<`: that is a JSX closing tag).
    if (c === '/' && /(?:^|[(,=:[!&|?{};+\-*%~^]|\breturn|\btypeof)\s*$/.test(src.slice(Math.max(from, i - 12), i))) {
      i = skipRegex(src, i)
      continue
    }
    if (c === '(' || c === '[' || c === '{') depth++
    else if (c === ')' || c === ']' || c === '}') depth--
    if (depth < 0) break
    if (depth > 0) continue
    if (c === ';') break
    if (c === '\n') {
      const before = src.slice(from, i).trimEnd()
      const after = src.slice(i + 1).trimStart()
      if (!before.endsWith(',') && !after.startsWith(',')) break
    }
    if (c === ',') {
      const m = IDENT_AFTER_COMMA.exec(src.slice(i + 1, i + 200))
      if (m) names.push(m[1])
    }
  }
  return names
}

/** The index of the `/` closing the regular expression that opens at `i`. */
function skipRegex(src: string, i: number): number {
  let inClass = false
  for (let j = i + 1; j < src.length; j++) {
    const c = src[j]
    if (c === '\\') {
      j++
      continue
    }
    if (c === '\n') return j - 1
    if (inClass) {
      if (c === ']') inClass = false
    } else if (c === '[') inClass = true
    else if (c === '/') return j
  }
  return src.length
}

/** The index of the quote closing the string that opens at `i`. */
function skipString(src: string, i: number): number {
  const q = src[i]
  for (let j = i + 1; j < src.length; j++) {
    if (src[j] === '\\') {
      j++
      continue
    }
    if (src[j] === q) return j
    // An unclosed quote ends at the line for '…' and "…": a stray apostrophe
    // must not swallow the rest of the file.
    if (q !== '`' && src[j] === '\n') return j - 1
  }
  return src.length
}
