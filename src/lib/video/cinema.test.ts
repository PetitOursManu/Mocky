import { describe, it, expect } from 'vitest'
import { cinemaPalette } from './cinema'
import { themeFromDesign } from './theme'

/** The two real directions whose films came back in the default violet. */
const TRAME = `## Tokens

### Colors
- Papier crème: #F5F1E6  (Fond de la grille et du tableau)
- Encre olive: #20241B  (Titres, prix et boutons principaux)
- Craie: #FFFDF6  (Titre sur la vidéo et texte des boutons foncés)
- Vermillon: #B83C24  (Trait de période active, focus et repère de sélection)
- Chamois: #E8D7B3  (Fond du récapitulatif)
- Mousse: #545A49  (Mentions fiscales et détails secondaires)
- Fibre: #C9C1AD  (Filets et séparateurs non interactifs)
`
const TABLEE = `### Colors
- Papier: #F7F6F3
- Surface: #FFFFFF
- Encre: #1D2226
- Gris doux: #6F7A80
- Terracotta (accent): #e0301e
- Bleu fenêtre: #4A7C8C
- Filet: #E3E5E4
`

describe('the colours a page is filmed in', () => {
  it('are the ones its direction writes', () => {
    expect(cinemaPalette(TRAME)).toMatchObject({ paper: '#f5f1e6', ink: '#20241b', accent: '#b83c24' })
    expect(cinemaPalette(TABLEE)).toMatchObject({ paper: '#f7f6f3', ink: '#1d2226', accent: '#e0301e', surface: '#ffffff' })
  })

  it('leave out what it does not say', () => {
    expect(cinemaPalette('### Colors\n- Fond: #fff\n')).toEqual({ paper: '#ffffff' })
    expect(cinemaPalette('')).toEqual({})
    expect(cinemaPalette(null)).toEqual({})
  })

  it('reach the catalogue’s films too', () => {
    expect(themeFromDesign(TRAME)?.colors?.accent?.toLowerCase()).toBe('#b83c24')
    expect(themeFromDesign(TABLEE)?.colors?.accent?.toLowerCase()).toBe('#e0301e')
  })
})
