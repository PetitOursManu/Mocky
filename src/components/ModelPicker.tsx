import { Select } from '../ui'
import { useT } from '../i18n'
import type { TextModels } from '../lib/textModels'

/**
 * Which model writes the next screens, among those the administrator offers
 * this account (lib/textModels.ts). One select and not a row of buttons: four
 * model names do not fit a 320 px column, and it is set once and left.
 */
export default function ModelPicker({
  models,
  onPick,
  disabled,
  className = '',
}: {
  models: TextModels
  onPick: (id: string | null) => void
  /** While something is being written: the run's later calls would change model under it. */
  disabled?: boolean
  className?: string
}) {
  const t = useT()
  if (!models.choices.length) return null
  return (
    <label className={`flex min-w-0 items-center gap-2 ${className}`}>
      <span className="kicker shrink-0">{t('composer.model')}</span>
      <Select
        className="min-w-0 flex-1 text-body-sm"
        aria-label={t('composer.modelTitle')}
        title={t('composer.modelTitle')}
        value={models.choice ?? ''}
        disabled={disabled}
        onChange={(e) => onPick((e.target as HTMLSelectElement).value || null)}
      >
        <option value="">{models.standard ? t('composer.modelDefault', { model: models.standard.model }) : t('composer.modelDefaultBare')}</option>
        {models.choices.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </Select>
    </label>
  )
}
