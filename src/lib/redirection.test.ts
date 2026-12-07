import { describe, expect, it } from 'vitest'
import { paletteLeft, restyleIntent } from './redirection'

describe('restyleIntent', () => {
  it.each([
    // The request that came back in the same palette, as it was typed.
    'je veux un thème visuel complètement différent y compris pour les couleurs',
    'Je voudrais un thème complètement différent, couleurs comprises',
    'une direction artistique totalement nouvelle',
    'Nouvelle direction artistique : brutaliste, noir et jaune',
    'passe sur une autre identité visuelle',
    'change complètement le style de cet écran',
    'refais entièrement le design',
    'change tout le design, garde le header',
    'un look qui n’a rien à voir avec l’actuel',
    'complètement différent comme style',
    'a completely different theme, colours included',
    'Give it a whole new look',
    'a new art direction, retro 70s',
    'redesign it completely',
    'change the entire visual style',
  ])('reads "%s" as a new direction', (text) => {
    expect(restyleIntent(text)).toBe('new')
  })

  it.each([
    'aligne cet écran sur la direction artistique du projet',
    'applique la DA du projet à cet écran',
    'apply the project’s art direction to this screen',
  ])('reads "%s" as following the direction in force', (text) => {
    expect(restyleIntent(text)).toBe('follow')
  })

  it.each([
    '',
    'mets le bouton en rouge',
    'un style plus moderne pour le bouton',
    'change complètement le style du bouton',
    'change complètement le texte du titre',
    'change the style of the button completely',
    'ajoute une section témoignages',
    'remplace la photo du hero',
    'change les couleurs du footer',
    'traduis le titre',
  ])('leaves "%s" to the ordinary edit', (text) => {
    expect(restyleIntent(text)).toBeNull()
  })
})

describe('paletteLeft', () => {
  const old = '- Primary: #4f46e5\n- Surface: #ffffff\n- Text: #111827'
  it('accepts a palette that left', () => {
    expect(paletteLeft(old, '- Primary: #f59e0b\n- Surface: #0a0a0a\n- Text: #fafafa')).toBe(true)
  })
  it('refuses the same palette with one word changed', () => {
    expect(paletteLeft(old, '- Primary: #4f46e5\n- Surface: #fff\n- Text: #111827\n- Accent: #22c55e')).toBe(false)
  })
  it('refuses a document with no colour at all', () => {
    expect(paletteLeft(old, '# Design\nwarm and bold')).toBe(false)
  })
  it('accepts anything coloured when there was nothing before', () => {
    expect(paletteLeft(undefined, '- Primary: #f59e0b')).toBe(true)
  })
})
