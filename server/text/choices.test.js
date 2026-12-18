import { describe, expect, it } from 'vitest'
import { choiceOfferedTo, configuredProviders, defaultTextConfig, mergeTextConfig, publicTextConfig, resolveTextChoice, resolveTextTarget, textChoicesFor, MAX_TEXT_CHOICES, MODEL_NOTE_MAX } from './config.js'

const ann = { id: 'ann' }
const bob = { id: 'bob' }
const one = (over = {}) => ({ id: 'aaaaaa111111', label: 'Claude', provider: 'anthropic', baseUrl: '', model: 'claude-x', access: { mode: 'allowlist', userIds: ['ann'] }, ...over })
const withChoices = (...choices) => mergeTextConfig(defaultTextConfig(), { choices })

describe('models to choose from', () => {
  it('none by default, and a config written before them still reads', () => {
    expect(defaultTextConfig().choices).toEqual([])
    expect(mergeTextConfig({ generation: { provider: 'openai' } }, {}).choices).toEqual([])
    expect(textChoicesFor({}, ann)).toEqual([])
  })

  it('is offered to the accounts named, and to nobody until then', () => {
    const cfg = withChoices(one())
    expect(textChoicesFor(cfg, ann)).toEqual([{ id: 'aaaaaa111111', label: 'Claude', model: 'claude-x', provider: 'anthropic' }])
    expect(textChoicesFor(cfg, bob)).toEqual([])
    expect(textChoicesFor(cfg, null)).toEqual([])
    // Fails closed: no scope, or a garbage mode, is nobody.
    expect(textChoicesFor(withChoices(one({ access: undefined })), ann)).toEqual([])
    expect(textChoicesFor(withChoices(one({ access: { mode: 'everybody' } })), ann)).toEqual([])
    expect(textChoicesFor(withChoices(one({ access: { mode: 'all' } })), bob)).toHaveLength(1)
  })

  it('holds eight, drops an unknown provider and a repeated id', () => {
    const many = Array.from({ length: 10 }, (_, i) => one({ id: `aaaaaa11111${i}` }))
    expect(withChoices(...many).choices).toHaveLength(MAX_TEXT_CHOICES)
    expect(withChoices(one({ provider: 'nope' })).choices).toEqual([])
    expect(withChoices(one(), one()).choices).toHaveLength(1)
  })

  it('keeps the key it was given, never shows it, and forgets it with the provider', () => {
    let cfg = withChoices(one({ apiKey: 'sk-secret' }))
    cfg = mergeTextConfig(cfg, { choices: [one({ label: 'Renamed' })] })
    expect(cfg.choices[0]).toMatchObject({ label: 'Renamed', apiKey: 'sk-secret' })
    expect(JSON.stringify(publicTextConfig(cfg))).not.toContain('sk-secret')
    expect(publicTextConfig(cfg).choices[0].hasApiKey).toBe(true)
    expect(mergeTextConfig(cfg, { choices: [one({ provider: 'openai' })] }).choices[0].apiKey).toBe('')
    expect(mergeTextConfig(cfg, { choices: [one({ apiKey: null })] }).choices[0].apiKey).toBe('')
    // A patch about something else leaves the list alone; an empty list empties it.
    expect(mergeTextConfig(cfg, { generation: { provider: 'openai' } }).choices).toHaveLength(1)
    expect(mergeTextConfig(cfg, { choices: [] }).choices).toEqual([])
  })

  it('borrows the generation key of the same provider, at the same address only', () => {
    const base = mergeTextConfig(defaultTextConfig(), { generation: { provider: 'anthropic', anthropic: { apiKey: 'sk-gen' } } })
    const cfg = mergeTextConfig(base, { choices: [one()] })
    expect(resolveTextChoice(cfg, 'aaaaaa111111').apiKey).toBe('sk-gen')
    expect(publicTextConfig(cfg).choices[0].borrowsKey).toBe(true)
    const elsewhere = mergeTextConfig(base, { choices: [one({ baseUrl: 'https://elsewhere.test' })] })
    expect(resolveTextChoice(elsewhere, 'aaaaaa111111').apiKey).toBe('')
  })

  // 2026-12-18: "que les modèles puissent être choisis dispo ou non sur les
  // types de compte directement".
  it('is offered to the account types ticked, beside the accounts named', () => {
    const free = { id: 'fay', plan: 'free' }
    const std = { id: 'sam', plan: 'standard' }
    const plus = { id: 'pat' } // no field: Plus
    const cfg = withChoices(one({ plans: ['plus'], access: { mode: 'allowlist', userIds: [] } }))
    expect(textChoicesFor(cfg, plus)).toHaveLength(1)
    expect(textChoicesFor(cfg, std)).toEqual([])
    expect(textChoicesFor(cfg, free)).toEqual([])
    // A named account beside the plans: one Standard account gets the Plus model.
    const named = withChoices(one({ plans: ['plus'], access: { mode: 'allowlist', userIds: ['sam'] } }))
    expect(textChoicesFor(named, std)).toHaveLength(1)
    // Unknown plans are dropped, the known ones kept once, in the plans' order.
    expect(withChoices(one({ plans: ['plus', 'gold', 'free', 'plus'] })).choices[0].plans).toEqual(['free', 'plus'])
    // A patch that does not carry the ticks keeps them.
    const kept = mergeTextConfig(cfg, { choices: [{ ...one(), label: 'Renamed' }] })
    expect(kept.choices[0].plans).toEqual(['plus'])
  })

  // F1: the free plan reaches a model that bills only where an administrator
  // TICKED that plan. A list of accounts never does it, nor "everybody".
  it('opens to the free plan by its tick alone', () => {
    const free = { id: 'ann', plan: 'free' } // on the list below, and free
    expect(textChoicesFor(withChoices(one()), free)).toEqual([])
    expect(textChoicesFor(withChoices(one({ access: { mode: 'all' } })), free)).toEqual([])
    expect(textChoicesFor(withChoices(one({ plans: ['free'] })), free)).toHaveLength(1)
    expect(choiceOfferedTo({ plans: ['free'] }, { id: 'x', plan: 'free' })).toBe(true)
    expect(choiceOfferedTo({ access: { mode: 'all' } }, { id: 'x', plan: 'free' })).toBe(false)
    // An administrator trying the free plan is a free account, here too.
    expect(textChoicesFor(withChoices(one({ access: { mode: 'all' } })), { id: 'root', role: 'admin', testPlan: 'free' })).toEqual([])
  })

  it('carries a short comment to the accounts it is offered to', () => {
    const cfg = withChoices(one({ label: 'Opus 5.5', note: '  Ultra  ' }))
    expect(textChoicesFor(cfg, ann)).toEqual([{ id: 'aaaaaa111111', label: 'Opus 5.5', model: 'claude-x', provider: 'anthropic', note: 'Ultra' }])
    expect(withChoices(one({ note: 'x'.repeat(200) })).choices[0].note).toHaveLength(MODEL_NOTE_MAX)
    // Renaming without the field keeps the comment; an empty one clears it.
    expect(mergeTextConfig(cfg, { choices: [one({ label: 'Opus' })] }).choices[0].note).toBe('Ultra')
    expect(mergeTextConfig(cfg, { choices: [one({ note: '' })] }).choices[0].note).toBe('')
    expect(publicTextConfig(withChoices(one())).choices[0]).toMatchObject({ note: '', plans: [] })
  })

  it('a profile’s model has a name and a comment of its own, absent until set', () => {
    const base = mergeTextConfig(defaultTextConfig(), { free: { provider: 'openai', openai: { model: 'gpt-x' } } })
    expect(resolveTextTarget(base, 'free')).not.toHaveProperty('note')
    const named = mergeTextConfig(base, { free: { label: 'Haiku 5.5', note: 'Basique' } })
    expect(resolveTextTarget(named, 'free')).toMatchObject({ label: 'Haiku 5.5', note: 'Basique' })
    expect(publicTextConfig(named).free).toMatchObject({ label: 'Haiku 5.5', note: 'Basique' })
    // A patch about something else keeps them; '' clears one.
    expect(mergeTextConfig(named, { free: { reasoning: 'low' } }).free.note).toBe('Basique')
    expect(mergeTextConfig(named, { free: { note: '' } }).free.note).toBe('')
  })

  it('is priced like any other model', () => {
    expect(configuredProviders(withChoices(one())).models).toContainEqual({ provider: 'anthropic', model: 'claude-x' })
  })
})
