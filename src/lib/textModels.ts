/**
 * The models an administrator offers this account (Admin → Text models → Models to
 * choose from, server/text/config.js), and the one it picked.
 *
 * The pick lives on the ACCOUNT, on the server: the same model answers on every
 * device and for an assistant connected through MCP, and an account taken off a
 * model's list falls back at its next call without this browser knowing.
 *
 * Nothing on offer — every instance whose administrator added no model, the free
 * plan, an account on its own key — and nothing is drawn.
 */
import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

export interface TextModelChoice {
  id: string
  label: string
  model: string
  provider: string
  /** The administrator's short comment on it: "Basique", "Ultra". */
  note?: string
}

export interface TextModels {
  choices: TextModelChoice[]
  /** The picked model's id; null: the instance's own. */
  choice: string | null
  /** What "the instance's model" is, when there is one — with the name and comment an administrator gave it. */
  standard: { model: string; provider: string; label?: string; note?: string } | null
}

/** `openai/gpt-x` as a person says it: the vendor is the gateway's bookkeeping. */
export const shortModelName = (model: string) => model.split('/').pop() || model

/** "GPT 6.2 Sol" and gpt-6.2-sol: the same name, not worth saying twice. */
const sameName = (a: string, b: string) => a.toLowerCase().replace(/[^a-z0-9]/g, '') === b.toLowerCase().replace(/[^a-z0-9]/g, '')

/** One line of the model menu. */
export interface TextModelEntry {
  /** null: the instance's own model. */
  id: string | null
  name: string
  /** The administrator's comment, when there is one. */
  note: string
  /** The model's technical name, when the name above does not already say it. */
  detail: string
}

/**
 * A model as one short phrase — "Opus 5.5 — Ultra" — for a chip or a button,
 * where the menu's two lines have no room. The comment follows the name with a
 * dash, which is how the person who asked for it wrote it.
 */
export function modelTitle(entry: Pick<TextModelEntry, 'name' | 'note'>): string {
  return entry.note ? `${entry.name} — ${entry.note}` : entry.name
}

/**
 * The menu's lines: the instance's model first, then those on offer. Pure, so
 * the naming rules are a test and not a reading of the picker.
 *
 * The instance's model is called by the name an administrator gave it; without
 * one it is `defaultName` ("Instance's model") with the model under it, as it
 * always was. A model is not named twice: a label that IS the model's name has
 * no detail line.
 */
export function modelEntries(models: TextModels, defaultName: string): TextModelEntry[] {
  const own = models.standard
  const ownModel = own ? shortModelName(own.model) : ''
  const first: TextModelEntry = own?.label
    ? { id: null, name: own.label, note: own.note ?? '', detail: sameName(ownModel, own.label) ? '' : ownModel }
    : { id: null, name: defaultName, note: own?.note ?? '', detail: ownModel }
  return [
    first,
    ...models.choices.map((c) => ({
      id: c.id as string | null,
      name: c.label,
      note: c.note ?? '',
      detail: sameName(shortModelName(c.model), c.label) ? '' : shortModelName(c.model),
    })),
  ]
}

const NONE: TextModels = { choices: [], choice: null, standard: null }

type ConfigTextProvider = Awaited<ReturnType<typeof api.config>>['textProvider']

/** Read off /api/config; an account on its own key has nothing to pick. */
export function textModelsOf(tp: ConfigTextProvider): TextModels {
  if (!tp?.choices?.length || tp.own) return NONE
  return { choices: tp.choices, choice: tp.choice ?? null, standard: tp.instance ?? null }
}

/** `onPicked` runs once the server has the pick — what was probed about the old model is then stale. */
export function useTextModels(onPicked?: () => void): TextModels & { pick: (id: string | null) => void; error: string | null } {
  const [models, setModels] = useState<TextModels>(NONE)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    api
      .config()
      .then((c) => alive && setModels(textModelsOf(c.textProvider)))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  const pick = useCallback(
    (id: string | null) => {
      setError(null)
      const before = models
      setModels({ ...before, choice: id })
      api.setTextModel(id).then(
        () => onPicked?.(),
        (e) => {
          setModels(before)
          setError(e instanceof Error ? e.message : String(e))
        },
      )
    },
    [models, onPicked],
  )
  return { ...models, pick, error }
}
