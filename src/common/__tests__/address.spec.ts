// Tests de la lecture de l'adresse : quel fragment d'URL mène à quelle page.
import { describe, it, expect } from 'vitest'

import { lireAdresse, adresseDuJeu } from '../address'

describe('lireAdresse', () => {
  it.each(['', '#', '#/'])("« %s » mène à l'accueil", (fragment) => {
    expect(lireAdresse(fragment)).toEqual({ page: 'accueil' })
  })

  it.each([
    ['#/bombes', 'bombes'],
    ['#/bombes/', 'bombes'],
    ['#/bombes/K7M2QX9D', 'bombes'], // le code de salle sera lu à l'étape 6
    ['#/BOMBES', 'bombes'],
    ['#bombes', 'bombes'],
  ])('« %s » mène au jeu « %s »', (fragment, jeu) => {
    expect(lireAdresse(fragment)).toEqual({ page: 'jeu', jeu })
  })

  it('ne plante pas sur un fragment mal formé', () => {
    expect(lireAdresse('#/%E0%A4%A')).toEqual({ page: 'jeu', jeu: '%e0%a4%a' })
  })
})

describe('adresseDuJeu', () => {
  it('construit le fragment qui mène à un jeu', () => {
    expect(adresseDuJeu('bombes')).toBe('#/bombes')
  })

  it('est relu correctement par lireAdresse', () => {
    expect(lireAdresse(adresseDuJeu('bombes'))).toEqual({ page: 'jeu', jeu: 'bombes' })
  })
})
