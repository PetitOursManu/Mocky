import { Icon, type IconName } from '../ui'
import { useT } from '../i18n'
import type { Usage } from '../lib/visuals/usage'

/**
 * Where a drawing is at home — print, web, or both (lib/visuals/usage.ts) — as
 * one small label, the same wherever a person chooses or changes a drawing.
 *
 * The word is always written: an icon alone would ask the person to learn a
 * code, and the whole point is that nobody should have to find out by trying
 * that a pop-up card does not stand up on a flyer. Only `web` is tinted — it is
 * the one that says "not on this document".
 */
const LOOK: Record<Usage, { icons: IconName[]; tone: string }> = {
  print: { icons: ['formats'], tone: 'border-line bg-raised text-ink-muted' },
  web: { icons: ['globe'], tone: 'border-accent/40 bg-accent-wash/10 text-accent-ink' },
  both: { icons: ['formats', 'globe'], tone: 'border-line bg-raised text-ink' },
}

export default function UsageBadge({ usage }: { usage: Usage }) {
  const t = useT()
  const look = LOOK[usage]
  return (
    <span
      data-usage={usage}
      title={t(`visuals.usage.${usage}.help`)}
      className={`inline-flex shrink-0 items-center gap-1 rounded-sm border px-1.5 py-0.5 text-caption font-medium ${look.tone}`}
    >
      {look.icons.map((name) => (
        <Icon key={name} name={name} size={12} />
      ))}
      {t(`visuals.usage.${usage}`)}
    </span>
  )
}
