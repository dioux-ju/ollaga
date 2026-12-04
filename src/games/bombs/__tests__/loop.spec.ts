// Tests du temps du jeu : le découpage en pas fixes, et la boucle d'images.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createFixedTimestep, startLoop } from '../loop'

describe('createFixedTimestep', () => {
  /** La durée d'un pas de simulation : 1/60 de seconde. */
  const TICK = 1 / 60

  it('rend un pas quand un pas de temps est écoulé', () => {
    expect(createFixedTimestep(TICK, 5).add(TICK)).toBe(1)
  })

  it('attend que le temps cumulé atteigne un pas', () => {
    const clock = createFixedTimestep(TICK, 5)
    expect(clock.add(TICK / 2)).toBe(0)
    expect(clock.add(TICK / 2)).toBe(1)
  })

  it('rend plusieurs pas et garde le reste comme fraction', () => {
    const clock = createFixedTimestep(TICK, 5)
    expect(clock.add(3.2 * TICK)).toBe(3)
    expect(clock.fraction()).toBeCloseTo(0.2, 6)
  })

  it('donne 600 pas en 10 secondes sur un écran à 60 images par seconde', () => {
    const clock = createFixedTimestep(TICK, 5)
    let total = 0
    for (let i = 0; i < 600; i++) total += clock.add(1 / 60)
    expect(total).toBe(600)
  })

  it('donne aussi 600 pas en 10 secondes sur un écran à 144 images par seconde', () => {
    const clock = createFixedTimestep(TICK, 5)
    let total = 0
    for (let i = 0; i < 1440; i++) total += clock.add(1 / 144)
    expect(total).toBe(600)
  })

  it('ne laisse pas un reste négatif après un arrondi', () => {
    // Avec des pas d'une seconde, dix fois un dixième font 0,9999999999999999 et non 1.
    const clock = createFixedTimestep(1, 5)
    let total = 0
    for (let i = 0; i < 10; i++) total += clock.add(0.1)
    // Le pas est joué quand même…
    expect(total).toBe(1)
    // …et il ne reste rien, plutôt qu'un nombre négatif minuscule.
    expect(clock.fraction()).toBe(0)
  })

  it('plafonne les pas après une longue absence et oublie le surplus', () => {
    const clock = createFixedTimestep(TICK, 5)
    expect(clock.add(1)).toBe(5)
    expect(clock.fraction()).toBe(0)
    expect(clock.add(0)).toBe(0)
  })

  it('ignore un temps négatif ou invalide', () => {
    const clock = createFixedTimestep(TICK, 5)
    expect(clock.add(-1)).toBe(0)
    expect(clock.add(Number.NaN)).toBe(0)
    expect(clock.add(TICK)).toBe(1)
  })
})

describe('startLoop', () => {
  /** Les fonctions que la boucle a demandé au navigateur d'appeler à la prochaine image. */
  let frames: FrameRequestCallback[]
  /** Doublure de `cancelAnimationFrame` : note les demandes annulées. */
  const cancel = vi.fn<(id: number) => void>()
  /** La fonction que la boucle doit appeler à chaque image. */
  const onFrame = vi.fn<(seconds: number) => void>()

  beforeEach(() => {
    frames = []
    // On remplace le navigateur : au lieu d'attendre le prochain rafraîchissement de l'écran,
    // on range la fonction demandée, et c'est le test qui décide quand « l'image arrive ».
    // L'identifiant rendu est le rang de la demande (1, 2…), comme le ferait un navigateur.
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    )
    vi.stubGlobal('cancelAnimationFrame', cancel)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    // Les doublures oublient leurs appels : chaque test repart de zéro.
    vi.clearAllMocks()
  })

  it('appelle la fonction à chaque image, avec le temps écoulé en secondes', () => {
    startLoop(onFrame)
    // Le navigateur donne l'instant de chaque image en millisecondes.
    frames[0]?.(1000)
    frames[1]?.(1016)
    expect(onFrame).toHaveBeenNthCalledWith(1, 0)
    expect(onFrame.mock.calls[1]?.[0]).toBeCloseTo(0.016, 6)
  })

  it("n'appelle plus rien après l'arrêt, même pour une image déjà demandée", () => {
    const loop = startLoop(onFrame)
    loop.stop()
    frames[0]?.(1000)
    expect(onFrame).not.toHaveBeenCalled()
    expect(cancel).toHaveBeenCalledWith(1)
    expect(frames).toHaveLength(1)
  })

  it("accepte d'être arrêtée deux fois", () => {
    const loop = startLoop(onFrame)
    loop.stop()
    loop.stop()
    expect(cancel).toHaveBeenCalledTimes(1)
  })
})
