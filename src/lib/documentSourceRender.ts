import { documentKindOf, documentPageFormat, type SiteDoc } from './documentSource'
import { OfficeDocError, officeKindOf, readDocx, readPptx, type OfficePage } from './officeDoc'
import { PdfImportError, readPdf, releasePdfReading } from './pdfImport'
import { prepareSiteShot, type SiteShot } from './siteReference'
import { SITE_RENDER_HEIGHT, SITE_RENDER_MAX_HEIGHT, STILL_CSP } from './siteSource'
import { loadHtml2canvas, stillDocument } from './stillCopy'
import { ZipError, openZip } from './zipRead'

/**
 * A PowerPoint, Word or PDF file, as the pictures of its pages (lib/documentSource.ts
 * says why pictures, and what else travels). Browser only.
 *
 * - A PDF is drawn by pdf.js (lib/pdfImport.ts, the campaign import's own
 *   reader: no script, no XFA, no eval) — one picture per page.
 * - A .pptx or a .docx is first made into HTML by lib/officeDoc.ts, then
 *   photographed in the STILL frame of lib/stillCopy.ts: `allow-same-origin`
 *   and no `allow-scripts`, its own CSP, every address that is not a picture as
 *   `data:` removed again. The converter already promises all of that; the
 *   frame does not take its word for it, since the file is somebody else's.
 */

/** A refusal the composer can name: an i18n key. */
export class DocumentSourceError extends Error {
  constructor(public readonly key: 'project.docUnreadable' | 'project.docPassword' | 'project.docEmpty' | 'project.docTooBig') {
    super(key)
  }
}

const STILL_POLICY = {
  csp: STILL_CSP,
  css: 'html,body{margin:0}*{scrollbar-width:none}*::-webkit-scrollbar{display:none}',
}

/** One converted page, laid out at its own width and photographed. */
async function photograph(page: OfficePage, signal?: AbortSignal): Promise<HTMLCanvasElement> {
  const html2canvas = await loadHtml2canvas().catch(() => {
    throw new DocumentSourceError('project.docUnreadable')
  })
  const width = Math.max(200, Math.min(4000, Math.round(page.width)))
  const viewHeight = page.height > 0 ? Math.round(page.height) : SITE_RENDER_HEIGHT
  const iframe = document.createElement('iframe')
  iframe.setAttribute('sandbox', 'allow-same-origin')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.tabIndex = -1
  iframe.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${viewHeight}px;border:0;opacity:0;pointer-events:none;z-index:-1;`
  try {
    await new Promise<void>((resolve) => {
      iframe.onload = () => resolve()
      iframe.srcdoc = stillDocument({ html: page.html, css: '' }, STILL_POLICY)
      document.body.appendChild(iframe)
    })
    signal?.throwIfAborted()
    const doc = iframe.contentDocument
    if (!doc) throw new DocumentSourceError('project.docUnreadable')
    // Pictures are data: URLs, so this is usually immediate; bounded all the same.
    await Promise.race([
      Promise.all(Array.from(doc.images).map((img) => (img.complete ? null : new Promise((r) => (img.onload = img.onerror = r))))),
      new Promise((r) => setTimeout(r, 3000)),
    ])
    const height =
      page.height > 0
        ? Math.round(page.height)
        : Math.min(SITE_RENDER_MAX_HEIGHT, Math.max(viewHeight, doc.documentElement.scrollHeight, doc.body?.scrollHeight ?? 0))
    return await html2canvas(doc.documentElement, {
      windowWidth: width,
      windowHeight: viewHeight,
      width,
      height,
      x: 0,
      y: 0,
      scale: 1,
      backgroundColor: '#ffffff',
      logging: false,
      useCORS: false,
      allowTaint: false,
    })
  } finally {
    iframe.remove()
  }
}

/**
 * A document file as one attachment: its pages as pictures, within `maxParts`
 * of the request's budget, and what the run needs beside them (`SiteDoc`).
 */
export async function readDocumentFile(file: File, id: string, maxParts: number, signal?: AbortSignal): Promise<SiteShot> {
  const kind = documentKindOf(file)
  const budget = Math.max(1, Math.floor(maxParts))
  if (kind === 'pdf') {
    let reading: Awaited<ReturnType<typeof readPdf>> | null = null
    try {
      reading = await readPdf(file, { signal })
    } catch (err) {
      if (err instanceof PdfImportError) {
        throw new DocumentSourceError(err.code === 'password' ? 'project.docPassword' : err.code === 'too-big' ? 'project.docTooBig' : 'project.docUnreadable')
      }
      throw err
    }
    try {
      const shots = reading.pageShots.slice(0, budget)
      if (!shots.length) throw new DocumentSourceError('project.docEmpty')
      const parts: string[] = []
      for (const s of shots) parts.push(...(await prepareSiteShot(s.blob, id, file.name, 1)).parts)
      const doc: SiteDoc = {
        kind,
        pages: reading.pages,
        shown: parts.length,
        page: documentPageFormat('pdf', shots[0].w, shots[0].h),
        text: reading.text,
      }
      return { id, name: file.name, parts, doc }
    } finally {
      releasePdfReading(reading)
    }
  }

  let zip
  try {
    zip = openZip(new Uint8Array(await file.arrayBuffer()))
  } catch (err) {
    if (err instanceof ZipError) throw new DocumentSourceError('project.docUnreadable')
    throw err
  }
  const office = officeKindOf(zip)
  if (!office || office !== kind) throw new DocumentSourceError('project.docUnreadable')
  let reading
  try {
    reading = office === 'pptx' ? await readPptx(zip, { maxPages: budget }) : await readDocx(zip)
  } catch (err) {
    if (err instanceof OfficeDocError) throw new DocumentSourceError('project.docUnreadable')
    throw err
  }
  if (!reading.rendered.length) throw new DocumentSourceError('project.docEmpty')
  const parts: string[] = []
  for (const page of reading.rendered) {
    signal?.throwIfAborted()
    const left = budget - parts.length
    if (left <= 0) break
    const canvas = await photograph(page, signal)
    // A slide is one picture; a Word document is one long sheet, cut like a long page.
    parts.push(...(await prepareSiteShot(canvas, id, file.name, office === 'pptx' ? 1 : left)).parts)
  }
  const doc: SiteDoc = {
    kind: office,
    pages: reading.pages,
    shown: office === 'pptx' ? parts.length : 1,
    page: documentPageFormat(office, reading.pageWidth, reading.pageHeight, true),
    text: reading.text,
    ...(reading.missed ? { missed: reading.missed } : {}),
  }
  return { id, name: file.name, parts, doc }
}
