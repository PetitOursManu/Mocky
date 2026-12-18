import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Screenshots of an existing site (lib/siteReference.ts), held where a unit
 * test cannot reach: ProjectView's `generate`, a closure over React state, and
 * the pipeline it hands a new screen to (lib/pipeline/newScreen.ts), which
 * needs a dozen network stages to run. Read from the source, like
 * tests/ultra-off.test.js.
 *
 * Two promises. With no screenshot attached, the generation path is the one it
 * was — every new branch is behind `siteNew`, `reproducing` or `siteSection`,
 * all false or empty then. And the screenshots never go anywhere but the model
 * request: somebody else's site is the third-party picture M2 keeps out of
 * storage, so only the composer may hold them.
 */
const root = fileURLToPath(new URL('..', import.meta.url))
const view = readFileSync(join(root, 'src/components/ProjectView.tsx'), 'utf8').replace(/\r\n/g, '\n')
const pipeline = readFileSync(join(root, 'src/lib/pipeline/newScreen.ts'), 'utf8').replace(/\r\n/g, '\n')

function files(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...files(p))
    else if (/\.(ts|tsx|js|jsx)$/.test(name)) out.push(p)
  }
  return out
}

describe('site screenshots in the generation path', () => {
  it('derive every branch from the attached shots, so none runs without them', () => {
    // The composer hands the shots over only for a new screen…
    expect(view).toContain('const siteNew = !!site && targets.length === 0')
    expect(view).toContain("const reproducing = siteNew && site.mode === 'reproduce'")
    // …and the pipeline, which only ever makes new screens, reads them from there.
    expect(pipeline).toContain('const siteNew = !!site')
    expect(pipeline).toContain("const reproducing = siteNew && site.mode === 'reproduce'")
    // Through `referenceSection`, which picks the site's section or a document's (lib/documentSource.ts).
    expect(pipeline).toContain('let siteSection = siteNew ? referenceSection() : undefined')
    expect(pipeline).toContain('if (siteSection) planSection = [planSection, siteSection, sitePicturesSection]')
  })

  it('keep the annotations first, so their visible numbers stay the model’s', () => {
    expect(view).toContain('const images = [...annotations.map((a) => a.dataUrl), ...(site ? site.parts : [])]')
    expect(view).toContain('annotationCount: annotations.length')
    // Both sections count their pictures from after the annotations, the site's and a document's.
    expect(pipeline).toContain('buildSiteReferenceSection(site!.mode, site!.groups, req.annotationCount + 1, content)')
    expect(pipeline).toContain('buildDocumentReferenceSection(site.mode, site.doc, site.groups, req.annotationCount + 1, content)')
  })

  it('skip Muse, Motion Ultra and the planner where the screenshot is the authority', () => {
    expect(pipeline).toContain('if (museConfig.enabled && museAvail !== false && !reproducing && !museBlind && museForVisual) {')
  })

  it('read the site before Muse on a redesign, and keep Muse out when the reading failed', () => {
    // Written from "Refonte graphique de ce site" alone, the dossier invented a
    // product and its preamble made the invention authoritative.
    const reading = pipeline.indexOf('siteContent = await readSiteContent(settings, site.parts, signal)')
    const dossier = pipeline.indexOf('const res = await runMuseDossier(museBrief, {')
    expect(reading).toBeGreaterThan(0)
    expect(dossier).toBeGreaterThan(reading)
    expect(pipeline).toContain('const museBlind = siteNew && !reproducing && !siteContent')
    expect(pipeline).toContain('if (runUltra && project.ultra && !siteNew) {')
    expect(pipeline).toContain('if (settings.usePlanner && pipe.planner && !musePreamble && !ultraRecord && !siteNew) {')
  })

  it('replace the site pictures only where no dossier already made them', () => {
    // A redesign Muse ran for has its pictures; a second set would compete.
    expect(pipeline).toContain('const sitePictures = siteNew && (reproducing || !museRan) && picturesAllowed ? parseSitePictures(siteContent) : []')
    // `picturesAllowed` says no for a DOCUMENT whose own Images choice is "Sans
    // image", and for any other screen only when the composer said "Aucune"
    // (`picturesOff`, absent for every caller but the composer): otherwise it
    // is true, and the rule above is the one it always was.
    expect(pipeline).toContain('const picturesAllowed = pipe.document ? runDocPicture !== null : !req.picturesOff')
    expect(pipeline).toContain('if (siteSection) planSection = [planSection, siteSection, sitePicturesSection]')
  })

  it('refuse to regenerate a screen whose screenshots are gone, instead of inventing one', () => {
    expect(view).toContain('if (screen.siteRef && !siteRun) {')
  })
})

describe('site screenshots stay in the browser', () => {
  it('are named only by the two composers, the Screen type and their own module', () => {
    const allowed = new Set([
      'src/components/ProjectView.tsx',
      // The composer's generation path, moved out of ProjectView: it passes the
      // shots to the model and records the intent, and nothing else.
      'src/lib/pipeline/newScreen.ts',
      'src/components/SiteReferencePicker.tsx',
      'src/lib/sitePictures.ts',
      'src/components/Welcome.tsx',
      'src/lib/project.ts',
      'src/lib/siteReference.ts',
      'src/lib/siteReference.test.ts',
      // An .html or .zip of the site, turned into a screenshot before anything
      // else sees it.
      'src/lib/siteSource.ts',
      // A PowerPoint, Word or PDF file, turned into pictures of its pages in
      // the browser before anything else sees it (2026-12-18): the same rule,
      // nothing uploaded or stored.
      'src/lib/documentSource.ts',
      'src/lib/documentSource.test.ts',
      'src/lib/documentSourceRender.ts',
      'src/lib/officeDoc.ts',
    ])
    const offenders = [...files(join(root, 'src')), ...files(join(root, 'server'))]
      .filter((p) => /siteReference|SiteShot|siteShots/.test(readFileSync(p, 'utf8')))
      .map((p) => relative(root, p).replace(/\\/g, '/'))
      .filter((p) => !allowed.has(p))
    expect(offenders).toEqual([])
  })

  it('persist only the intent on a screen, never a picture', () => {
    const project = readFileSync(join(root, 'src/lib/project.ts'), 'utf8')
    expect(project).toContain('siteRef?: { mode: SiteRefMode; shots: number }')
    expect(pipeline).toContain('siteRef: siteNew ? { mode: site.mode, shots: site.groups.length } : undefined')
  })

  it('are never fetched, posted or uploaded by their module', () => {
    // Nor is the .html or .zip they may be rendered from.
    for (const name of ['siteReference.ts', 'siteSource.ts', 'siteSourceRender.ts', 'zipRead.ts']) {
      const mod = readFileSync(join(root, 'src/lib', name), 'utf8')
      expect(mod, name).not.toMatch(/\bfetch\(|XMLHttpRequest|localStorage|indexedDB|sendBeacon/)
    }
  })

  it('are never made from a picture linked in Muse — that is an inspiration', () => {
    // Shipped once as a capture, and refused by the person it was for: it
    // switched the composer to Reproduce / Redesign and took the screen type away.
    const view = readFileSync(join(root, 'src/components/ProjectView.tsx'), 'utf8')
    expect(view).not.toMatch(/linkedImage/)
    expect(readFileSync(join(root, 'src/lib/linkedImage.ts'), 'utf8')).not.toMatch(/siteReference|SiteShot|siteShots/)
    expect(pipeline).toContain('reference: linkReference')
    expect(pipeline).toContain('urls: linked.pages')
    // …and once written from it, the dossier outranks the project's direction
    // and the generation is told the attached picture is the user's own.
    expect(pipeline).toContain('reference: museRan && museLinkUsed')
    expect(pipeline).toContain('{ userReference: museRefIsLink && !!museVisionRef }')
    // Measured as a reference (backdrop out, ink kept), and drawn with the
    // shapes catalogue the generation is told to use.
    expect(pipeline).toContain("describeUserMedia(linked.picture.dataUrl, 'image', { vision, signal, reference: true })")
    expect(pipeline).toContain('if (museLinkUsed && !capIds.includes(ORNAMENTS_CAP)) capIds = [...capIds, ORNAMENTS_CAP]')
  })

  it("render a site file with its scripts and Mocky's origin never in the same frame", () => {
    const render = readFileSync(join(root, 'src/lib/siteSourceRender.ts'), 'utf8')
    const sandboxes = [...render.matchAll(/hiddenFrame\('([^']*)'\)/g)].map((m) => m[1]).sort()
    expect(sandboxes).toEqual(['allow-same-origin', 'allow-scripts'])
  })
})
