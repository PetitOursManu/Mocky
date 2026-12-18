import { useEffect, useState } from 'react'
import { api, type AccountPlan, type Plan } from '../lib/api'
import { Button, Modal } from '../ui'
import { useT } from '../i18n'

/**
 * The plan an account is on, said where the account can see it (server/plan.js).
 *
 * It used to be known only by its effects — a refusal, a daily limit, a missing
 * "AI pictures" button — and read in Settings by whoever went looking. With
 * three plans that is no longer enough: the person who asked for the third one
 * asked, in the same breath, that people "see their account type from the home
 * page". So it is a small label, in the top bar and at the head of the projects
 * page, with what it means in its tooltip.
 *
 * One tint per plan and the plan's name in words: never the colour alone.
 */
const LOOK: Record<Plan, string> = {
  free: 'border-line bg-ink/5 text-ink-muted',
  standard: 'border-accent/30 bg-accent/5 text-accent-ink',
  plus: 'border-accent/60 bg-accent/15 text-accent-ink',
}

export function PlanBadge({ plan, className = '' }: { plan: Plan; className?: string }) {
  const t = useT()
  return (
    <span
      title={t(`plan.badgeTitle.${plan}`)}
      className={`inline-flex shrink-0 items-center border px-2 py-0.5 text-caption font-semibold uppercase ${LOOK[plan]} ${className}`}
    >
      {t('plan.badge', { plan: t(`plan.${plan}`) })}
    </span>
  )
}

/**
 * The free plan's welcome: what a free account is, and that it may be slow.
 *
 * Shown ONCE to an account on the free plan — the server remembers it was read
 * (`freeNotice` on the account, POST /api/account/free-notice), so it is said
 * to a person and not to each of their browsers. Asked for in these words:
 * "leur expliquer qu'ils sont sur un compte gratuit et que des ralentissements
 * peuvent avoir lieu dû au LLM utilisé et aux fournisseurs". The slowness is
 * therefore the first thing it says: a free model shared by strangers answers
 * late on a busy afternoon, and a newcomer who was not told reads that as a
 * broken application.
 *
 * The day's limit is read from the server rather than written into a sentence:
 * it is an administrator's setting, and 0 means there is none.
 */
export function FreePlanWelcome({ onRead }: { onRead: () => void }) {
  const t = useT()
  const [plan, setPlan] = useState<Extract<AccountPlan, { plan: 'free' }> | null>(null)
  useEffect(() => {
    let alive = true
    api
      .plan()
      .then((p) => alive && p.plan === 'free' && setPlan(p))
      // Without the figure the welcome still says everything else.
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  return (
    <Modal
      title={t('plan.welcome.title')}
      onClose={onRead}
      size="md"
      footer={
        <Button variant="primary" onClick={onRead}>
          {t('plan.welcome.ok')}
        </Button>
      }
    >
      <p className="text-body text-ink-muted">{t('plan.welcome.lead')}</p>
      <ul className="mt-4 space-y-3 text-body text-ink">
        <li className="border-l-2 border-warn pl-3">{t('plan.welcome.slow')}</li>
        {/* Only once the server said which: a limit guessed here would be a promise. */}
        {plan?.model && (
          <li className="border-l-2 border-line pl-3">
            {plan.dailyLimit ? t('plan.welcome.limit', { limit: plan.dailyLimit }) : t('plan.welcome.limitNone')}
          </li>
        )}
        <li className="border-l-2 border-line pl-3">{t('plan.welcome.pictures')}</li>
      </ul>
      <p className="mt-4 text-body-sm text-ink-faint">{t('plan.welcome.upgrade')}</p>
    </Modal>
  )
}
