/**
 * What a screen can be sent as (SendDialog): the download menus' own exporters,
 * as functions that make the file and leave it to the caller. Imported when the
 * file is asked for, like the downloads are: a PDF or PowerPoint writer has no
 * business in the bundle of a person who never exports.
 */
import type { SendFormat } from '../components/SendDialog'
import type { TranslationKey } from '../i18n'
import type { ExportKind } from './docExport'
import { tsxFile } from './export'
import type { Screen } from './project'
import { getLang } from '../i18n'

type T = (k: TranslationKey, v?: Record<string, string | number>) => string

const lang = () => (getLang() === 'en' ? ('en' as const) : ('fr' as const))

const DOC_KINDS: [ExportKind, string][] = [
  ['pdf', 'PDF'],
  ['png', 'PNG'],
  ['pptx', 'PowerPoint (.pptx)'],
  ['psd', 'Photoshop (.psd)'],
  ['svg', 'SVG'],
]

/** A document's files, or a web screen's picture, slides and source. */
export function sendFormatsFor(screen: Screen, t: T): SendFormat[] {
  if (screen.page) {
    return DOC_KINDS.map(([kind, label]) => ({
      id: kind,
      label,
      make: async (signal) => (await import('./docExport')).exportDocument(screen, kind, { signal, lang: lang() }),
    }))
  }
  return [
    ...(['png', 'pptx'] as const).map((kind) => ({
      id: kind,
      label: t(kind === 'png' ? 'project.webExportPng' : 'project.webExportPptx'),
      make: async (signal: AbortSignal) => (await import('./docExport/web')).exportWebScreen(screen, kind, { signal, lang: lang() }),
    })),
    { id: 'tsx', label: t('canvas.download'), make: async () => tsxFile(screen) },
  ]
}

/** The pictures of a post: one per page of a document, the whole page of a web screen. */
export async function sendPictures(screen: Screen, signal: AbortSignal): Promise<Blob[]> {
  if (!screen.page) return [(await (await import('./docExport/web')).exportWebScreen(screen, 'png', { signal, lang: lang() })).blob]
  const [{ capsForScreen }, { renderDocument }, { getPageFormat }] = await Promise.all([import('./docExport'), import('./docExport/render'), import('./pageFormats')])
  const { pages } = await renderDocument(screen.code, capsForScreen(screen), getPageFormat(screen.page), { purpose: 'png', signal })
  return pages.map((p) => new Blob([p.image as BlobPart], { type: 'image/png' }))
}
