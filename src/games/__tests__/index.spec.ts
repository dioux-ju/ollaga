// Tests du registre des jeux : son contenu et la forme des identifiants.
import { describe, it, expect } from 'vitest'

import { GAMES } from '../index'

describe('GAMES', () => {
  it('contient le jeu de bombes', () => {
    expect(GAMES.map((game) => game.id)).toEqual(['bombes'])
  })

  it("n'a que des identifiants utilisables dans une adresse", () => {
    // readAddress met tout en minuscules : un identifiant avec une majuscule serait introuvable.
    for (const game of GAMES) {
      expect(game.id).toMatch(/^[a-z0-9-]+$/)
    }
  })

  it("n'a pas deux jeux avec le même identifiant", () => {
    const ids = GAMES.map((game) => game.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
