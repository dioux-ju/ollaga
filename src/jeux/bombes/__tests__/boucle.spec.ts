// Tests du temps du jeu : le découpage en pas fixes, et la boucle d'images.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { creerPasFixe, demarrerBoucle } from '../boucle'

describe('creerPasFixe', () => {
  /** La durée d'un pas de simulation : 1/60 de seconde. */
  const PAS = 1 / 60

  it('rend un pas quand un pas de temps est écoulé', () => {
    expect(creerPasFixe(PAS, 5).ajouter(PAS)).toBe(1)
  })

  it('attend que le temps cumulé atteigne un pas', () => {
    const horloge = creerPasFixe(PAS, 5)
    expect(horloge.ajouter(PAS / 2)).toBe(0)
    expect(horloge.ajouter(PAS / 2)).toBe(1)
  })

  it('rend plusieurs pas et garde le reste comme fraction', () => {
    const horloge = creerPasFixe(PAS, 5)
    expect(horloge.ajouter(3.2 * PAS)).toBe(3)
    expect(horloge.fraction()).toBeCloseTo(0.2, 6)
  })

  it('donne 600 pas en 10 secondes sur un écran à 60 images par seconde', () => {
    const horloge = creerPasFixe(PAS, 5)
    let total = 0
    for (let i = 0; i < 600; i++) total += horloge.ajouter(1 / 60)
    expect(total).toBe(600)
  })

  it('donne aussi 600 pas en 10 secondes sur un écran à 144 images par seconde', () => {
    const horloge = creerPasFixe(PAS, 5)
    let total = 0
    for (let i = 0; i < 1440; i++) total += horloge.ajouter(1 / 144)
    expect(total).toBe(600)
  })

  it('ne laisse pas un reste négatif après un arrondi', () => {
    // Avec des pas d'une seconde, dix fois un dixième font 0,9999999999999999 et non 1.
    const horloge = creerPasFixe(1, 5)
    let total = 0
    for (let i = 0; i < 10; i++) total += horloge.ajouter(0.1)
    // Le pas est joué quand même…
    expect(total).toBe(1)
    // …et il ne reste rien, plutôt qu'un nombre négatif minuscule.
    expect(horloge.fraction()).toBe(0)
  })

  it('plafonne les pas après une longue absence et oublie le surplus', () => {
    const horloge = creerPasFixe(PAS, 5)
    expect(horloge.ajouter(1)).toBe(5)
    expect(horloge.fraction()).toBe(0)
    expect(horloge.ajouter(0)).toBe(0)
  })

  it('ignore un temps négatif ou invalide', () => {
    const horloge = creerPasFixe(PAS, 5)
    expect(horloge.ajouter(-1)).toBe(0)
    expect(horloge.ajouter(Number.NaN)).toBe(0)
    expect(horloge.ajouter(PAS)).toBe(1)
  })
})

describe('demarrerBoucle', () => {
  /** Les fonctions que la boucle a demandé au navigateur d'appeler à la prochaine image. */
  let images: FrameRequestCallback[]
  /** Doublure de `cancelAnimationFrame` : note les demandes annulées. */
  const annuler = vi.fn<(identifiant: number) => void>()
  /** La fonction que la boucle doit appeler à chaque image. */
  const surImage = vi.fn<(secondes: number) => void>()

  beforeEach(() => {
    images = []
    // On remplace le navigateur : au lieu d'attendre le prochain rafraîchissement de l'écran,
    // on range la fonction demandée, et c'est le test qui décide quand « l'image arrive ».
    // L'identifiant rendu est le rang de la demande (1, 2…), comme le ferait un navigateur.
    vi.stubGlobal('requestAnimationFrame', (fonction: FrameRequestCallback) =>
      images.push(fonction),
    )
    vi.stubGlobal('cancelAnimationFrame', annuler)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    // Les doublures oublient leurs appels : chaque test repart de zéro.
    vi.clearAllMocks()
  })

  it('appelle la fonction à chaque image, avec le temps écoulé en secondes', () => {
    demarrerBoucle(surImage)
    // Le navigateur donne l'instant de chaque image en millisecondes.
    images[0]?.(1000)
    images[1]?.(1016)
    expect(surImage).toHaveBeenNthCalledWith(1, 0)
    expect(surImage.mock.calls[1]?.[0]).toBeCloseTo(0.016, 6)
  })

  it("n'appelle plus rien après l'arrêt, même pour une image déjà demandée", () => {
    const boucle = demarrerBoucle(surImage)
    boucle.arreter()
    images[0]?.(1000)
    expect(surImage).not.toHaveBeenCalled()
    expect(annuler).toHaveBeenCalledWith(1)
    expect(images).toHaveLength(1)
  })

  it("accepte d'être arrêtée deux fois", () => {
    const boucle = demarrerBoucle(surImage)
    boucle.arreter()
    boucle.arreter()
    expect(annuler).toHaveBeenCalledTimes(1)
  })
})
