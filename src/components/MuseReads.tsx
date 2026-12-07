import { siteName, type MuseRead } from '../lib/muse'
import { Icon, Spinner } from '../ui'
import { useT } from '../i18n'

/**
 * Each inspiration site of a run and what became of it: being read, read, or not
 * — and why. Drawn beside the button while Muse works, and under Muse's own
 * links afterwards: whether the sites were read is the first question about a
 * page that resembles none of them.
 */
export default function MuseReads({ reads, className = '' }: { reads: MuseRead[]; className?: string }) {
  const t = useT()
  if (!reads.length) return null
  return (
    <ul className={`space-y-1 ${className}`} aria-live="polite" aria-label={t('muse.sources')}>
      {reads.map((r) => (
        <li key={r.url} className="flex items-baseline gap-2 text-caption" title={r.url}>
          <span
            className={`inline-flex shrink-0 self-center ${r.state === 'failed' ? 'text-warn' : r.state === 'reading' ? 'text-muse-ink' : 'text-ok'}`}
            aria-hidden
          >
            {r.state === 'reading' ? <Spinner className="h-3 w-3" /> : <Icon name={r.state === 'failed' ? 'close' : 'check'} size={13} />}
          </span>
          <span className="min-w-0 truncate font-medium text-ink">{siteName(r.url)}</span>
          <span className={`min-w-0 ${r.state === 'failed' ? 'text-warn' : 'text-ink-muted'}`}>
            {r.state === 'reading'
              ? t('muse.readState.reading')
              : r.state === 'failed'
                ? t(`muse.readFailure.${r.reason ?? 'unreachable'}`)
                : t(r.cached ? 'muse.readState.cached' : r.state === 'seen' ? 'muse.readState.seen' : 'muse.readState.read')}
          </span>
        </li>
      ))}
    </ul>
  )
}
