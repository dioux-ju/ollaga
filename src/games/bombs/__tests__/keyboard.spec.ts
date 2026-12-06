// Tests du clavier : quelles touches commandent quoi, laquelle l'emporte quand plusieurs sont
// tenues, comment une frappe d'Espace est retenue, et ce que le jeu laisse au navigateur.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { listenToKeyboard, type Keyboard } from '../keyboard'

/**
 * Enfonce une touche : envoie l'événement à la fenêtre, comme le ferait le navigateur, et le
 * rend pour qu'on puisse voir si le jeu a annulé son effet par défaut.
 *
 * @param code la position de la touche sur le clavier (`ArrowUp`, `KeyW`…)
 */
function press(code: string, options: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { code, cancelable: true, ...options })
  window.dispatchEvent(event)
  return event
}

/** Relâche une touche. */
function release(code: string): void {
  window.dispatchEvent(new KeyboardEvent('keyup', { code }))
}

describe('listenToKeyboard', () => {
  let keyboard: Keyboard

  beforeEach(() => {
    keyboard = listenToKeyboard()
  })

  afterEach(() => {
    keyboard.stop()
    // Les espions posés par un test sur la fenêtre sont retirés.
    vi.restoreAllMocks()
  })

  it("ne commande rien tant qu'aucune touche n'est tenue", () => {
    expect(keyboard.readCommand()).toEqual({ direction: null, bomb: false })
  })

  it.each([
    ['ArrowUp', 'up'],
    ['ArrowDown', 'down'],
    ['ArrowLeft', 'left'],
    ['ArrowRight', 'right'],
    ['KeyW', 'up'],
    ['KeyS', 'down'],
    ['KeyA', 'left'],
    ['KeyD', 'right'],
  ])('la touche %s commande « %s »', (code, direction) => {
    press(code)
    expect(keyboard.readCommand()).toEqual({ direction, bomb: false })
  })

  it('lit la position de la touche, pas la lettre (Z sur un clavier français)', () => {
    press('KeyW', { key: 'z' })
    expect(keyboard.readCommand()).toEqual({ direction: 'up', bomb: false })
  })

  it('donne raison à la dernière touche enfoncée', () => {
    press('ArrowRight')
    press('ArrowDown')
    expect(keyboard.readCommand()).toEqual({ direction: 'down', bomb: false })
  })

  it('revient à la touche encore tenue quand on relâche la dernière', () => {
    press('ArrowRight')
    press('ArrowDown')
    release('ArrowDown')
    expect(keyboard.readCommand()).toEqual({ direction: 'right', bomb: false })
  })

  it("s'arrête quand tout est relâché", () => {
    press('ArrowRight')
    release('ArrowRight')
    expect(keyboard.readCommand()).toEqual({ direction: null, bomb: false })
  })

  it("ne se laisse pas tromper par la répétition automatique d'une touche tenue", () => {
    press('ArrowRight')
    press('ArrowDown')
    // Une touche tenue renvoie des « keydown » en rafale : ce n'est pas une nouvelle pression.
    press('ArrowRight', { repeat: true })
    expect(keyboard.readCommand()).toEqual({ direction: 'down', bomb: false })
  })

  it('relâche tout quand la fenêtre perd le focus', () => {
    press('ArrowRight')
    window.dispatchEvent(new Event('blur'))
    expect(keyboard.readCommand()).toEqual({ direction: null, bomb: false })
  })

  it('empêche les touches de jeu de faire autre chose (défilement de la page)', () => {
    expect(press('ArrowDown').defaultPrevented).toBe(true)
    expect(press('ArrowDown', { repeat: true }).defaultPrevented).toBe(true)
    expect(press('KeyD').defaultPrevented).toBe(true)
  })

  it('laisse passer les raccourcis du navigateur et les autres touches', () => {
    expect(press('ArrowLeft', { altKey: true }).defaultPrevented).toBe(false)
    expect(press('KeyP').defaultPrevented).toBe(false)
    expect(keyboard.readCommand()).toEqual({ direction: null, bomb: false })
  })

  it("retient une frappe brève d'Espace jusqu'à la prochaine lecture", () => {
    // La touche est déjà relâchée quand le jeu lit le clavier : la demande ne doit pas se perdre.
    press('Space')
    release('Space')
    expect(keyboard.readCommand()).toEqual({ direction: null, bomb: true })
  })

  it("ne sert la demande de bombe qu'une fois, même si Espace reste tenue", () => {
    press('Space')
    expect(keyboard.readCommand().bomb).toBe(true)
    press('Space', { repeat: true })
    expect(keyboard.readCommand().bomb).toBe(false)
  })

  it('accepte une nouvelle pression après le relâchement', () => {
    press('Space')
    keyboard.readCommand()
    release('Space')
    press('Space')
    expect(keyboard.readCommand().bomb).toBe(true)
  })

  it("garde la direction tenue pendant qu'on pose", () => {
    press('ArrowRight')
    press('Space')
    expect(keyboard.readCommand()).toEqual({ direction: 'right', bomb: true })
  })

  it('empêche Espace de faire autre chose, sauf dans un raccourci du navigateur', () => {
    expect(press('Space').defaultPrevented).toBe(true)
    expect(press('Space', { repeat: true }).defaultPrevented).toBe(true)
    keyboard.readCommand()
    expect(press('Space', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(keyboard.readCommand().bomb).toBe(false)
  })

  it('oublie la demande de bombe quand la fenêtre perd le focus', () => {
    press('Space')
    window.dispatchEvent(new Event('blur'))
    expect(keyboard.readCommand().bomb).toBe(false)
  })

  it("relâche tout quand un menu contextuel s'ouvre", () => {
    // Tant que le menu est ouvert, le navigateur n'envoie plus les relâchements à la page.
    press('ArrowRight')
    window.dispatchEvent(new MouseEvent('contextmenu'))
    expect(keyboard.readCommand().direction).toBeNull()
  })

  it('relâche tout quand la touche Cmd (Meta) est enfoncée', () => {
    // Sur Mac, tant que Cmd est tenue, le relâchement des autres touches n'arrive pas.
    press('ArrowRight')
    press('MetaLeft', { key: 'Meta', metaKey: true })
    expect(keyboard.readCommand().direction).toBeNull()
  })

  it("n'écoute plus rien après l'arrêt", () => {
    keyboard.stop()
    expect(press('ArrowRight').defaultPrevented).toBe(false)
    expect(keyboard.readCommand()).toEqual({ direction: null, bomb: false })
  })

  it("retire à l'arrêt tous les écouteurs qu'il avait posés sur la fenêtre", () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')

    listenToKeyboard().stop()

    // Chaque écouteur posé (type d'événement et fonction) est retiré à l'identique : aucun ne
    // reste accroché à la fenêtre quand on quitte le jeu.
    expect(add).toHaveBeenCalled()
    expect(remove.mock.calls).toHaveLength(add.mock.calls.length)
    expect(remove.mock.calls).toEqual(expect.arrayContaining(add.mock.calls))
  })
})
