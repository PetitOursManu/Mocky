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
}

export interface TextModels {
  choices: TextModelChoice[]
  /** The picked model's id; null: the instance's own. */
  choice: string | null
  /** What "the instance's model" is, when there is one. */
  standard: { model: string; provider: string } | null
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
