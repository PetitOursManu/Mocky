import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { transformSync } from 'esbuild'
import { CHARACTER_MASCOT, CHARACTER_RIG, CHARACTER_SECTION, characterSection, requestAsksForCharacter } from './characters'
import { LIBRE_SECTION } from './libre'

describe('requestAsksForCharacter', () => {
  it('hears a figure to draw, in French and in English', () => {
    for (const s of [
      'Une page pour une boulangerie avec un personnage qui salue',
      'Ajoute une mascotte en forme d’ours',
      'Dessine un petit chat endormi en bas de page',
      'Une illustration de deux enfants qui lisent',
      'A landing page with a cute character waving',
      'Draw a friendly dog next to the form',
      'An onboarding with people illustrations',
    ])
      expect(requestAsksForCharacter(s), s).toBe(true)
  })
  it('leaves interface words alone', () => {
    for (const s of [
      'Un champ limité à 140 caractères',
      'A text area with a 200 characters limit',
      'A list of users with their avatar',
      'Une section hero avec une photo de la ville',
      'Un site pour les chiens et les chats, avec un formulaire de contact',
      '',
    ])
      expect(requestAsksForCharacter(s), s).toBe(false)
  })
  it('sends the guide only then', () => {
    expect(characterSection('un tableau de bord')).toBe('')
    expect(characterSection('une mascotte')).toBe(CHARACTER_SECTION)
  })
})

/** A sample with a typo would be copied into every character Mocky draws. */
describe('the samples', () => {
  const run = (source: string, name: string) =>
    new Function('React', `${transformSync(source, { loader: 'jsx' }).code}; return ${name}`)({ createElement }) as (p: Record<string, unknown>) => never

  it('the rig renders in every pose it names', () => {
    const Character = run(CHARACTER_RIG, 'Character')
    const POSES = run(CHARACTER_RIG, 'CHARACTER_POSES') as unknown as Record<string, Record<string, number[][]>>
    expect(Object.keys(POSES)).toEqual(['stand', 'wave', 'walk', 'sit', 'hold'])
    for (const pose of Object.keys(POSES)) {
      const svg = renderToStaticMarkup(createElement(Character, { pose, skin: '#c98d66', label: 'x' }))
      expect(svg).toMatch(/^<svg/)
      expect(svg).not.toMatch(/NaN|undefined,/)
    }
  })
  it('no joint of a pose leaves the frame', () => {
    const POSES = run(CHARACTER_RIG, 'CHARACTER_POSES') as unknown as Record<string, Record<string, number[][]>>
    for (const pose of Object.values(POSES))
      for (const joints of Object.values(pose)) {
        expect(joints).toHaveLength(3)
        for (const [x, y] of joints) expect(x > 20 && x < 240 && y > 20 && y < 420).toBe(true)
      }
  })
  it('the mascot renders', () => {
    const Mascot = run(`function Mascot({ body, belly, dark }) { return (${CHARACTER_MASCOT}) }`, 'Mascot')
    expect(renderToStaticMarkup(createElement(Mascot, { body: '#f2a33a', belly: '#ffe2b0', dark: '#3a2418' }))).toMatch(/^<svg/)
  })
})

it('keeps the screen the first component, which is how its root is found', () => {
  expect(CHARACTER_SECTION).toMatch(/AFTER your screen component/)
})
it('Libre carries the short version, for a figure nobody asked for', () => {
  expect(LIBRE_SECTION).toMatch(/three joints/)
})
