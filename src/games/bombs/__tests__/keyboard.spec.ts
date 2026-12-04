// Tests du clavier : quelles touches commandent quoi, laquelle l'emporte quand plusieurs sont
// tenues, et ce que le jeu laisse au navigateur.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ecouterClavier, type Clavier } from '../keyboard'

/**
 * Enfonce une touche : envoie l'événement à la fenêtre, comme le ferait le navigateur, et le
 * rend pour qu'on puisse voir si le jeu a annulé son effet par défaut.
 *
 * @param code la position de la touche sur le clavier (`ArrowUp`, `KeyW`…)
 */
function presser(code: string, options: KeyboardEventInit = {}): KeyboardEvent {
  const evenement = new KeyboardEvent('keydown', { code, cancelable: true, ...options })
  window.dispatchEvent(evenement)
  return evenement
}

/** Relâche une touche. */
function relacher(code: string): void {
  window.dispatchEvent(new KeyboardEvent('keyup', { code }))
}

describe('ecouterClavier', () => {
  let clavier: Clavier

  beforeEach(() => {
    clavier = ecouterClavier()
  })

  afterEach(() => {
    clavier.arreter()
    // Les espions posés par un test sur la fenêtre sont retirés.
    vi.restoreAllMocks()
  })

  it("ne commande rien tant qu'aucune touche n'est tenue", () => {
    expect(clavier.lireCommande()).toEqual({ direction: null })
  })

  it.each([
    ['ArrowUp', 'haut'],
    ['ArrowDown', 'bas'],
    ['ArrowLeft', 'gauche'],
    ['ArrowRight', 'droite'],
    ['KeyW', 'haut'],
    ['KeyS', 'bas'],
    ['KeyA', 'gauche'],
    ['KeyD', 'droite'],
  ])('la touche %s commande « %s »', (code, direction) => {
    presser(code)
    expect(clavier.lireCommande()).toEqual({ direction })
  })

  it('lit la position de la touche, pas la lettre (Z sur un clavier français)', () => {
    presser('KeyW', { key: 'z' })
    expect(clavier.lireCommande()).toEqual({ direction: 'haut' })
  })

  it('donne raison à la dernière touche enfoncée', () => {
    presser('ArrowRight')
    presser('ArrowDown')
    expect(clavier.lireCommande()).toEqual({ direction: 'bas' })
  })

  it('revient à la touche encore tenue quand on relâche la dernière', () => {
    presser('ArrowRight')
    presser('ArrowDown')
    relacher('ArrowDown')
    expect(clavier.lireCommande()).toEqual({ direction: 'droite' })
  })

  it("s'arrête quand tout est relâché", () => {
    presser('ArrowRight')
    relacher('ArrowRight')
    expect(clavier.lireCommande()).toEqual({ direction: null })
  })

  it("ne se laisse pas tromper par la répétition automatique d'une touche tenue", () => {
    presser('ArrowRight')
    presser('ArrowDown')
    // Une touche tenue renvoie des « keydown » en rafale : ce n'est pas une nouvelle pression.
    presser('ArrowRight', { repeat: true })
    expect(clavier.lireCommande()).toEqual({ direction: 'bas' })
  })

  it('relâche tout quand la fenêtre perd le focus', () => {
    presser('ArrowRight')
    window.dispatchEvent(new Event('blur'))
    expect(clavier.lireCommande()).toEqual({ direction: null })
  })

  it('empêche les touches de jeu de faire autre chose (défilement de la page)', () => {
    expect(presser('ArrowDown').defaultPrevented).toBe(true)
    expect(presser('ArrowDown', { repeat: true }).defaultPrevented).toBe(true)
    expect(presser('KeyD').defaultPrevented).toBe(true)
  })

  it('laisse passer les raccourcis du navigateur et les autres touches', () => {
    expect(presser('ArrowLeft', { altKey: true }).defaultPrevented).toBe(false)
    expect(presser('KeyP').defaultPrevented).toBe(false)
    expect(clavier.lireCommande()).toEqual({ direction: null })
  })

  it("n'écoute plus rien après l'arrêt", () => {
    clavier.arreter()
    expect(presser('ArrowRight').defaultPrevented).toBe(false)
    expect(clavier.lireCommande()).toEqual({ direction: null })
  })

  it("retire à l'arrêt tous les écouteurs qu'il avait posés sur la fenêtre", () => {
    const poser = vi.spyOn(window, 'addEventListener')
    const retirer = vi.spyOn(window, 'removeEventListener')

    ecouterClavier().arreter()

    // Chaque écouteur posé (type d'événement et fonction) est retiré à l'identique : aucun ne
    // reste accroché à la fenêtre quand on quitte le jeu.
    expect(poser).toHaveBeenCalled()
    expect(retirer.mock.calls).toHaveLength(poser.mock.calls.length)
    expect(retirer.mock.calls).toEqual(expect.arrayContaining(poser.mock.calls))
  })
})
