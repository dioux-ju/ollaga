// Tests de la lecture de l'adresse : quel fragment d'URL mène à quelle page.
import { describe, it, expect } from 'vitest'

import { readAddress, gameAddress } from '../address'

describe('readAddress', () => {
  it.each(['', '#', '#/'])("« %s » mène à l'accueil", (fragment) => {
    expect(readAddress(fragment)).toEqual({ page: 'home' })
  })

  it.each([
    ['#/bombes', 'bombes'],
    ['#/bombes/', 'bombes'],
    ['#/bombes/K7M2QX9D', 'bombes'], // le code de salle sera lu à l'étape 6
    ['#/BOMBES', 'bombes'],
    ['#bombes', 'bombes'],
  ])('« %s » mène au jeu « %s »', (fragment, game) => {
    expect(readAddress(fragment)).toEqual({ page: 'game', game })
  })

  it('ne plante pas sur un fragment mal formé', () => {
    expect(readAddress('#/%E0%A4%A')).toEqual({ page: 'game', game: '%e0%a4%a' })
  })
})

describe('gameAddress', () => {
  it('construit le fragment qui mène à un jeu', () => {
    expect(gameAddress('bombes')).toBe('#/bombes')
  })

  it('est relu correctement par readAddress', () => {
    expect(readAddress(gameAddress('bombes'))).toEqual({ page: 'game', game: 'bombes' })
  })
})
