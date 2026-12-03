// Tests du registre des jeux : son contenu et la forme des identifiants.
import { describe, it, expect } from 'vitest'

import { JEUX } from '../index'

describe('JEUX', () => {
  it('contient le jeu de bombes', () => {
    expect(JEUX.map((jeu) => jeu.id)).toEqual(['bombes'])
  })

  it("n'a que des identifiants utilisables dans une adresse", () => {
    // lireAdresse met tout en minuscules : un identifiant avec une majuscule serait introuvable.
    for (const jeu of JEUX) {
      expect(jeu.id).toMatch(/^[a-z0-9-]+$/)
    }
  })

  it("n'a pas deux jeux avec le même identifiant", () => {
    const identifiants = JEUX.map((jeu) => jeu.id)
    expect(new Set(identifiants).size).toBe(identifiants.length)
  })
})
