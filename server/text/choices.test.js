import { describe, expect, it } from 'vitest'
import { configuredProviders, defaultTextConfig, mergeTextConfig, publicTextConfig, resolveTextChoice, textChoicesFor, MAX_TEXT_CHOICES } from './config.js'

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

  it('holds four, drops an unknown provider and a repeated id', () => {
    const many = Array.from({ length: 6 }, (_, i) => one({ id: `aaaaaa11111${i}` }))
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

  it('is priced like any other model', () => {
    expect(configuredProviders(withChoices(one())).models).toContainEqual({ provider: 'anthropic', model: 'claude-x' })
  })
})
