import { useEffect, useRef, useState } from 'react'
import { Banner, Button, ButtonLink, Icon, Modal, type IconName } from '../ui'
import { useLang, useT } from '../i18n'
import type { Screen } from '../lib/project'
import { DEFAULT_PAGE_FORMAT, getPageFormat } from '../lib/pageFormats'
import { exportDocument, type ExportKind, type ExportProgress, type RenderNotice } from '../lib/docExport'
import { documentHasFields, startDownload } from '../lib/docExport/files'
import DocumentPreflight from './DocumentPreflight'
import { isLibre, libreApproximate, readLibre } from '../lib/libre'

/**
 * Downloading a DOCUMENT screen (lib/pageFormats.ts): PDF with fillable
 * fields, PowerPoint / Google Slides / Canva, the same taken apart for Canva,
 * PNG per page, and the page in layers for Photoshop and for Figma.
 *
 * Six buttons and nothing to configure, because each output answers a
 * different next step — print it, keep editing it, rework its pieces, post it,
 * finish it in a layered editor — and the page
 * format was chosen when the document was made. The file is handed to the
 * browser as a download the moment it exists: the print dialog was the other
 * way to get a PDF out of a page, and it is the one the user asked NOT to have
 * (it paginates by itself, drops backgrounds by default, and cannot make a
 * field fillable).
 *
 * An export renders the screen offscreen and walks it page by page, so it takes
 * seconds, not milliseconds: it reports which page it is on, can be cancelled,
 * and a failure is a sentence in the dialog — the canvas is never touched.
 */

type KindDef = { kind: ExportKind; icon: IconName; title: string; help: string }

/**
 * The downloads, in families. One line of help each: the dialog used to explain
 * every file in a paragraph, and the person asked for it lighter — what a file
 * IS goes in docs/documents.md, the button only says what it is for.
 *
 * The two .pptx sit side by side under ONE heading that names PowerPoint, Google
 * Slides and Canva once: they are the same kind of file answering two wishes —
 * the design as drawn with its words editable, or the design in pieces — and,
 * listed one under the other with the whole name repeated, they read as two
 * unrelated choices. Still two buttons, never an option of one: a choice hidden
 * behind the first is a choice nobody who wanted the second one finds.
 */
const GROUPS: { label?: string; kinds: KindDef[] }[] = [
  { kinds: [{ kind: 'pdf', icon: 'download', title: 'docExport.pdf.title', help: 'docExport.pdf.help' }] },
  {
    label: 'docExport.group.pptx',
    kinds: [
      { kind: 'pptx', icon: 'pencil', title: 'docExport.pptx.title', help: 'docExport.pptx.help' },
      { kind: 'pptx-edit', icon: 'grid', title: 'docExport.pptxEdit.title', help: 'docExport.pptxEdit.help' },
    ],
  },
  { kinds: [{ kind: 'png', icon: 'image', title: 'docExport.png.title', help: 'docExport.png.help' }] },
  {
    label: 'docExport.group.layers',
    kinds: [
      { kind: 'psd', icon: 'grid', title: 'docExport.psd.title', help: 'docExport.psd.help' },
      { kind: 'svg', icon: 'crop', title: 'docExport.svg.title', help: 'docExport.svg.help' },
    ],
  },
]

type State =
  | { step: 'idle' }
  | { step: 'running'; kind: ExportKind; progress: ExportProgress }
  | { step: 'done'; filename: string; url: string; notices: RenderNotice[] }
  | { step: 'cancelled' }
  | { step: 'error' }

/** How far along, 0–1, for the bar. Rendering the frame is a fixed slice; pages share the rest. */
function fraction(p: ExportProgress): number {
  if (p.phase === 'render') return 0.05
  if (p.phase === 'build') return 0.92
  return 0.1 + (0.8 * (p.page - 1)) / Math.max(1, p.total)
}

export default function DocumentDownloadDialog({
  screen,
  onClose,
  onFit,
  onSend,
}: {
  screen: Screen
  onClose: () => void
  /** "Envoyer vers une application" (SendDialog), instead of a download. */
  onSend?: () => void
  /** "Ajuster à la page", offered on the overflow notice; absent while Mocky is busy. */
  onFit?: () => void
}) {
  const t = useT()
  const [lang] = useLang()
  const [state, setState] = useState<State>({ step: 'idle' })
  // The pre-export check holds its own offscreen frame: one frame at a time.
  const [checking, setChecking] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  // The run still unwinding after a cancel. A cancel disposes the offscreen
  // frame at once and the export races every step against the signal, so this
  // is short — but a page's encode may still be finishing, and the next export
  // waits for it rather than opening a second frame beside the first.
  const pendingRef = useRef<Promise<void> | null>(null)
  const buttonsRef = useRef<Partial<Record<ExportKind, HTMLButtonElement | null>>>({})
  const lastKindRef = useRef<ExportKind | null>(null)
  const format = getPageFormat(screen.page ?? DEFAULT_PAGE_FORMAT)
  const empty = !screen.code.trim()
  /*
   * A Libre screen whose own CSS asks for what the capture cannot draw — WebGL,
   * filters, blend modes — is exported approximately until native capture
   * (ADR 002, D4). Said before the click, read with the parser, and only for a
   * Libre screen: every other document opens this dialog as it always did.
   */
  const [approximate, setApproximate] = useState(false)
  useEffect(() => {
    if (!isLibre(screen.caps)) {
      setApproximate(false)
      return
    }
    let live = true
    void readLibre(screen.code).then((reading) => {
      if (live) setApproximate(libreApproximate(reading))
    })
    return () => {
      live = false
    }
  }, [screen.code, screen.caps])
  const fields = documentHasFields(screen.code)

  // Closing the dialog mid-export stops the export: a file that arrives after
  // its dialog has gone is a download nobody asked for any more.
  useEffect(() => () => abortRef.current?.abort(), [])

  // The file behind the "Enregistrer" link lives as long as that link does.
  const doneUrl = state.step === 'done' ? state.url : null
  useEffect(() => {
    if (!doneUrl) return
    return () => URL.revokeObjectURL(doneUrl)
  }, [doneUrl])

  /**
   * Focus back on the button that started the export, when it was lost. The
   * Cancel button unmounts when a run ends, and focus on an element that leaves
   * the DOM falls to <body> — outside the modal's trap, with a screen reader's
   * place gone with it.
   */
  function refocus() {
    const btn = lastKindRef.current ? buttonsRef.current[lastKindRef.current] : null
    const active = btn?.ownerDocument.activeElement
    if (btn && (!active || active === btn.ownerDocument.body)) btn.focus()
  }

  async function run(kind: ExportKind) {
    if (running || checking || empty) return
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    lastKindRef.current = kind
    setState({ step: 'running', kind, progress: { phase: 'render' } })
    const previous = pendingRef.current
    let settle: () => void = () => {}
    const pending = new Promise<void>((resolve) => (settle = resolve))
    pendingRef.current = pending
    try {
      if (previous) await previous
      if (ctrl.signal.aborted) throw new DOMException('Aborted', 'AbortError')
      const result = await exportDocument(screen, kind, {
        signal: ctrl.signal,
        lang,
        onProgress: (progress) => {
          if (!ctrl.signal.aborted) setState({ step: 'running', kind, progress })
        },
      })
      if (ctrl.signal.aborted) return
      // Kept alive while the result is on screen, for the link below.
      const url = URL.createObjectURL(result.blob)
      startDownload(url, result.filename)
      setState({ step: 'done', filename: result.filename, url, notices: result.notices })
      refocus()
    } catch (err) {
      // `cancel()` has already said so; and after an unmount there is nobody to tell.
      if (ctrl.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) return
      // The cause stays in the console: the sentence in the dialog is for the
      // person, the stack is for whoever has to find out why.
      console.warn('mocky: document export failed —', err)
      setState({ step: 'error' })
      refocus()
    } finally {
      if (abortRef.current === ctrl) abortRef.current = null
      settle()
      if (pendingRef.current === pending) pendingRef.current = null
    }
  }

  /**
   * Said at once, and done at once: the abort disposes the offscreen frame (the
   * model's code stops running with it) and every step of the export races the
   * signal, so nothing arrives after it. A Cancel that seemed to do nothing for
   * seconds got clicked again, or the dialog closed.
   */
  function cancel() {
    abortRef.current?.abort()
    setState({ step: 'cancelled' })
    // The Cancel button is about to unmount under the focus.
    requestAnimationFrame(refocus)
  }

  function progressLabel(p: ExportProgress): string {
    if (p.phase === 'render') return t('docExport.progress.render')
    if (p.phase === 'build') return t('docExport.progress.build')
    return t('docExport.progress.page', { page: p.page, total: p.total })
  }

  function noticeText(n: RenderNotice): string {
    if (n.code === 'noPages') return t('docExport.notice.noPages')
    const pages = n.pages.join(', ')
    if (n.code === 'overflow') return t('docExport.notice.overflow', { pages })
    if (n.code === 'tilted') return t('docExport.notice.tilted', { pages })
    if (n.code === 'fallback') return t('docExport.notice.fallback', { pages })
    if (n.code === 'assets') return t('docExport.notice.assets', { pages })
    if (n.code === 'external') return t('docExport.notice.external', { pages, hosts: n.hosts.join(', ') })
    if (n.code === 'frames') return t('docExport.notice.frames', { pages })
    if (n.code === 'whole') return t('docExport.notice.whole', { pages })
    // What survives a page neither renderer could draw depends on the file:
    // the .pptx keeps its editable text, the PDF only its fillable fields (its
    // text layer is invisible by design), a PNG nothing at all — and the
    // layered files, drawn as the PNG is, what the PNG would.
    if (n.code === 'raster') {
      const kind = lastKindRef.current ?? 'pdf'
      if (kind === 'pptx-edit') return t('docExport.notice.raster.pptxEdit', { pages })
      return t(`docExport.notice.raster.${kind === 'psd' || kind === 'svg' ? 'png' : kind}`, { pages })
    }
    return t('docExport.notice.measure', { pages })
  }

  const running = state.step === 'running'

  /** One download, as a button whose help says what the file is for. */
  function kindButton({ kind, icon, title: plainTitle, help: plainHelp }: KindDef) {
    const active = running && state.kind === kind
    const title = kind === 'pdf' && fields ? 'docExport.pdf.titleFields' : plainTitle
    const help = kind === 'pdf' && fields ? 'docExport.pdf.helpFields' : plainHelp
    return (
      <li key={kind}>
        {/* `aria-disabled`, not `disabled`, while an export runs:
            disabling the button that has the focus drops it to <body>,
            outside the modal, and the next Tab lands in the canvas behind
            it. `run` ignores the click instead. */}
        <button
          ref={(el) => {
            buttonsRef.current[kind] = el
          }}
          type="button"
          onClick={() => run(kind)}
          disabled={empty}
          aria-disabled={running || checking || undefined}
          aria-describedby={`doc-export-${kind}-help`}
          className={`tap-target flex h-full w-full items-start gap-3 border px-4 py-2.5 text-left transition motion-reduce:transition-none disabled:cursor-not-allowed aria-disabled:cursor-not-allowed ${
            active
              ? 'border-accent bg-surface'
              : 'border-line-soft hover:border-line disabled:opacity-50 aria-disabled:opacity-50 aria-disabled:hover:border-line-soft'
          }`}
        >
          <Icon name={icon} size={18} className="mt-0.5 shrink-0 text-ink-muted" />
          <span className="min-w-0 flex-1">
            <span className="block text-body font-medium text-ink">{t(title)}</span>
            <span id={`doc-export-${kind}-help`} className="mt-0.5 block text-body-sm text-ink-muted">
              {t(help)}
            </span>
          </span>
        </button>
      </li>
    )
  }


  return (
    <Modal title={t('docExport.title')} onClose={onClose} size="md">
      <p className="measure text-body text-ink-muted">
        {t('docExport.intro', { format: t(`docExport.format.${format.id}`) })}
      </p>

      {empty && (
        <div className="mt-3">
          <Banner tone="warn">{t('docExport.empty')}</Banner>
        </div>
      )}

      {approximate && (
        <div className="mt-3">
          <Banner tone="info">{t('libre.approximate')}</Banner>
        </div>
      )}

      {!empty && (
        <div className="mt-4">
          <DocumentPreflight screen={screen} disabled={running} onBusy={setChecking} onFit={onFit} />
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3">
        {GROUPS.map((g, i) =>
          g.label ? (
            <section key={i} aria-labelledby={`doc-export-group-${i}`}>
              <p id={`doc-export-group-${i}`} className="mb-1.5 text-body-sm font-medium text-ink-muted">
                {t(g.label)}
              </p>
              <ul className="grid gap-2 sm:grid-cols-2">{g.kinds.map((k) => kindButton(k))}</ul>
            </section>
          ) : (
            <ul key={i} className="flex flex-col gap-2">
              {g.kinds.map((k) => kindButton(k))}
            </ul>
          ),
        )}
      </div>

      {onSend && (
        <button
          type="button"
          onClick={onSend}
          disabled={empty || running}
          className="tap-target mt-3 flex w-full items-center gap-3 border border-line-soft px-4 py-2.5 text-left transition hover:border-line disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon name="upload" size={18} className="shrink-0 text-ink-muted" />
          <span className="min-w-0 flex-1">
            <span className="block text-body font-medium text-ink">{t('send.menu')}</span>
            <span className="mt-0.5 block text-body-sm text-ink-muted">{t('send.menuHint')}</span>
          </span>
        </button>
      )}

      {/* One live region for every outcome, so a screen reader hears the progress and the result. */}
      <div className="mt-4" aria-live="polite">
        {running && (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-body-sm text-ink">{progressLabel(state.progress)}</p>
              <div
                role="progressbar"
                aria-label={t('docExport.progress.label')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(fraction(state.progress) * 100)}
                className="mt-1.5 h-1 w-full bg-line-soft"
              >
                <div
                  className="h-full bg-accent transition-[width] duration-300 motion-reduce:transition-none"
                  style={{ width: `${Math.round(fraction(state.progress) * 100)}%` }}
                />
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={cancel}>
              {t('docExport.cancel')}
            </Button>
          </div>
        )}
        {state.step === 'done' && (
          <div className="flex flex-col gap-2">
            <Banner tone="ok">{t('docExport.done', { file: state.filename })}</Banner>
            {/* A real link, clicked by the person: the automatic download above
                can be blocked by the browser after the first one (see
                startDownload); this one cannot. */}
            <div className="flex flex-wrap items-center gap-2 text-body-sm text-ink-muted">
              <ButtonLink href={state.url} download={state.filename} variant="primary" size="sm">
                <Icon name="download" size={15} />
                {t('docExport.saveAgain', { file: state.filename })}
              </ButtonLink>
              <span>{t('docExport.saveAgainHint')}</span>
            </div>
            {state.notices.map((n, i) => (
              <Banner
                key={i}
                tone="warn"
                action={
                  n.code === 'overflow' && onFit ? (
                    <Button variant="primary" size="sm" onClick={onFit}>
                      {t('project.docFit')}
                    </Button>
                  ) : undefined
                }
              >
                {noticeText(n)}
              </Banner>
            ))}
          </div>
        )}
        {state.step === 'cancelled' && <Banner tone="info">{t('docExport.cancelled')}</Banner>}
        {state.step === 'error' && <Banner tone="danger">{t('docExport.error')}</Banner>}
      </div>
    </Modal>
  )
}
