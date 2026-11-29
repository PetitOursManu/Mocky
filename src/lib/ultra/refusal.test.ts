import { describe, expect, it } from 'vitest'
import { promptRefusesUltra } from './refusal'

describe('a prompt that turns Motion Ultra off', () => {
  it.each([
    'Une page de tarifs, sans Motion Ultra.',
    'Page de contact simple, pas de motion ultra',
    'Landing page without Motion Ultra please',
    "Don't use Motion Ultra for this one",
    'Un tableau de bord, sans images.',
    'Pas d’images, juste du texte et des icônes',
    'A settings screen with no pictures at all',
    'Désactive Motion Ultra',
    'Aucune image générée',
  ])('reads « %s » as a refusal', (text) => {
    expect(promptRefusesUltra(text)).toBe(true)
  })

  it.each([
    'Une page de tarifs SaaS avec trois formules',
    'Une page sobre et minimaliste',
    'Un hero avec une grande image et un storyboard en trois temps',
    'Une galerie de photos de voyage',
    'Images libres de droits uniquement',
    'A wall of nostalgic photos from the 80s',
    '',
  ])('leaves « %s » alone', (text) => {
    expect(promptRefusesUltra(text)).toBe(false)
  })
})
