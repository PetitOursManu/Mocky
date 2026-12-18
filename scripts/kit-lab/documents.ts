/**
 * The document attachment, LOOKED at: a .pptx, .docx or .pdf through the same
 * `readDocumentFile` the composer calls, its pages shown as the pictures a run
 * would send, and what travels beside them. Open
 * /scripts/kit-lab/documents.html under `npm run dev`, or drive it from a
 * script through `window.__readDocument(name, base64)`.
 */
import { readDocumentFile } from '../../src/lib/documentSourceRender'
import { SITE_PARTS_MAX } from '../../src/lib/siteReference'

async function show(file: File) {
  const out = document.getElementById('out')!
  const shots = document.getElementById('shots')!
  shots.textContent = ''
  const t0 = performance.now()
  const shot = await readDocumentFile(file, 'lab', SITE_PARTS_MAX)
  const { text, ...doc } = shot.doc!
  out.textContent = JSON.stringify({ ...doc, parts: shot.parts.length, ms: Math.round(performance.now() - t0), text: text.slice(0, 400) }, null, 2)
  for (const part of shot.parts) {
    const img = document.createElement('img')
    img.src = part
    img.style.cssText = 'width:420px;border:1px solid #ccc'
    shots.appendChild(img)
  }
  return { ...doc, parts: shot.parts, textLength: text.length, textStart: text.slice(0, 200) }
}

document.getElementById('file')!.addEventListener('change', (e) => {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) void show(f).catch((err) => (document.getElementById('out')!.textContent = String(err?.key || err)))
})

;(window as unknown as Record<string, unknown>).__readDocument = async (name: string, base64: string) => {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  return show(new File([bytes], name))
}
