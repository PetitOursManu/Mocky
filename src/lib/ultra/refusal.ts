/**
 * Does the request turn Motion Ultra OFF?
 *
 * Motion Ultra runs on every new screen since 2026-11-29 — the user's decision,
 * which removed its switch from both composers — "unless the person's prompt
 * says otherwise". This is that "otherwise", read with no model: a negation
 * ("sans", "pas de", "no", "without", "don't use"…) close before a name of the
 * feature, or before what it is made of (a storyboard, a series of pictures, any
 * picture at all — Ultra's whole output is pictures).
 *
 * Deliberately narrow. A false "off" costs the person the look they now get by
 * default; a false "on" costs a series they can delete. So only an explicit
 * refusal counts: "une page sobre" or "minimaliste" is a style, not a refusal.
 */

/* A negation followed by a space — or, for the French elided form ("pas
   d’images"), by nothing at all: the apostrophe is the separator. */
const NEGATION = String.raw`(?:(?:sans|pas\s+(?:de|du|des)|aucune?s?|ni|no|not|without|don['’]?t\s+use|do\s+not\s+use|skip|disable|d[ée]sactiv\p{L}*)\s+|pas\s+d['’]\s*)`
const TARGET = String.raw`(?:motion\s*ultra|mode\s+ultra|ultra|storyboard|s[ée]rie\s+d['’]?\s*images?|image\s+series|series\s+of\s+(?:images|pictures)|images?|photos?|pictures?|illustrations?)`

const REFUSAL = new RegExp(String.raw`(?:^|[^\p{L}])${NEGATION}(?:\p{L}+\s+){0,2}${TARGET}(?![\p{L}])`, 'iu')

export function promptRefusesUltra(text: string | null | undefined): boolean {
  if (!text) return false
  return REFUSAL.test(text.normalize('NFC'))
}
