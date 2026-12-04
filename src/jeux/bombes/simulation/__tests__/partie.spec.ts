// Tests de l'état de la partie : la créer, la faire avancer d'un pas, la décrire en texte.
import { describe, expect, it } from 'vitest'

import { type Direction } from '../deplacement'
import { avancer, creerPartie, decrireEtat, type EtatPartie } from '../partie'

const classique = { largeur: 13, hauteur: 11 }

describe('creerPartie', () => {
  it('pose chaque joueur sur le départ de sa place, tourné vers le bas', () => {
    const etat = creerPartie({ ...classique, places: [1, 2] })
    expect(etat.pas).toBe(0)
    expect(etat.joueurs).toEqual([
      { place: 1, x: 0, y: 0, regard: 'bas' },
      { place: 2, x: 12, y: 10, regard: 'bas' },
    ])
  })
})

describe('avancer', () => {
  it('fait courir le joueur à 3,5 cases par seconde', () => {
    const etat = creerPartie({ ...classique, places: [1] })
    for (let i = 0; i < 60; i++) avancer(etat, [{ direction: 'droite' }])
    expect(etat.pas).toBe(60)
    expect(etat.joueurs[0]).toMatchObject({ y: 0, regard: 'droite' })
    expect(etat.joueurs[0]?.x).toBeCloseTo(3.5, 6)
  })

  it("l'arrête au bout du couloir", () => {
    const etat = creerPartie({ ...classique, places: [1] })
    for (let i = 0; i < 300; i++) avancer(etat, [{ direction: 'droite' }])
    expect(etat.joueurs[0]?.x).toBe(12)
  })

  it('laisse immobile un joueur sans commande, mais compte le pas', () => {
    const etat = creerPartie({ ...classique, places: [1] })
    avancer(etat, [{ direction: null }])
    avancer(etat, [])
    expect(etat.pas).toBe(2)
    expect(etat.joueurs[0]).toEqual({ place: 1, x: 0, y: 0, regard: 'bas' })
  })

  it('tourne le joueur vers un obstacle sans le déplacer', () => {
    const etat = creerPartie({ ...classique, places: [1] })
    avancer(etat, [{ direction: 'haut' }])
    expect(etat.joueurs[0]).toEqual({ place: 1, x: 0, y: 0, regard: 'haut' })
  })

  it('donne à chaque joueur sa propre commande', () => {
    const etat = creerPartie({ ...classique, places: [1, 2] })
    for (let i = 0; i < 60; i++) avancer(etat, [{ direction: 'droite' }, { direction: 'gauche' }])
    expect(etat.joueurs[0]?.x).toBeCloseTo(3.5, 6)
    expect(etat.joueurs[1]?.x).toBeCloseTo(8.5, 6)
  })

  // Une suite de 100 commandes : 30 pas à droite, 20 en bas, 40 à gauche, 10 sans rien.
  const SUITE: Array<[number, Direction | null]> = [
    [30, 'droite'],
    [20, 'bas'],
    [40, 'gauche'],
    [10, null],
  ]
  function jouer(etat: EtatPartie): void {
    for (const [pas, direction] of SUITE) {
      for (let i = 0; i < pas; i++) avancer(etat, [{ direction }])
    }
  }

  it('rejoue exactement la même partie avec les mêmes commandes', () => {
    const une = creerPartie({ ...classique, places: [1] })
    const autre = creerPartie({ ...classique, places: [1] })
    jouer(une)
    jouer(autre)
    expect(JSON.stringify(autre)).toBe(JSON.stringify(une))
  })

  it("reprend à l'identique après un aller-retour en JSON", () => {
    const etat = creerPartie({ ...classique, places: [1] })
    jouer(etat)
    const copie = JSON.parse(JSON.stringify(etat)) as EtatPartie
    jouer(etat)
    jouer(copie)
    expect(JSON.stringify(copie)).toBe(JSON.stringify(etat))
  })
})

describe('decrireEtat', () => {
  it('dessine le terrain et liste les joueurs', () => {
    const etat = creerPartie({ largeur: 5, hauteur: 5, places: [1] })
    expect(decrireEtat(etat)).toBe(
      [
        'pas 0',
        '1....',
        '.#.#.',
        '.....',
        '.#.#.',
        '.....',
        'joueur 1 : x=0.00 y=0.00 regard=bas',
      ].join('\n'),
    )
  })
})
