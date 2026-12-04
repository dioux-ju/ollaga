// Tests du branchement : le clavier, le temps et la partie tournent ensemble.
//
// Seule la scène 3D est remplacée par une doublure (l'environnement de test n'a pas de carte
// graphique). Le clavier, le compteur de pas et les règles sont les vrais.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { demarrerJeuLocal, type JeuLocal } from '../localGame'
import { creerSceneJeu, type SceneJeu } from '../rendering/gameScene'
import { DUREE_PAS, VITESSE_BASE } from '../simulation/settings'

vi.mock('../rendering/gameScene')

/** La distance que parcourt un joueur en un pas, en cases. */
const UN_PAS = VITESSE_BASE * DUREE_PAS

describe('demarrerJeuLocal', () => {
  /** Les fonctions que le jeu a demandé au navigateur d'appeler à la prochaine image. */
  let images: FrameRequestCallback[]
  /** Doublure du dessin : note ce que le jeu demande de dessiner à chaque image. */
  const dessiner = vi.fn<SceneJeu['dessiner']>()
  /** Doublure de l'arrêt de la scène. */
  const arreterScene = vi.fn<SceneJeu['arreter']>()
  let toile: HTMLCanvasElement
  let jeu: JeuLocal | undefined

  /**
   * Fait arriver une image : appelle la dernière fonction demandée au navigateur.
   *
   * @param instant le moment de l'image, en millisecondes, comme le donne le navigateur
   */
  function passerImage(instant: number): void {
    images[images.length - 1]?.(instant)
  }

  beforeEach(() => {
    images = []
    // On remplace le navigateur : c'est le test qui décide quand « l'image arrive ».
    vi.stubGlobal('requestAnimationFrame', (fonction: FrameRequestCallback) =>
      images.push(fonction),
    )
    vi.stubGlobal('cancelAnimationFrame', vi.fn<(identifiant: number) => void>())
    vi.mocked(creerSceneJeu).mockReturnValue({ dessiner, arreter: arreterScene })
    toile = document.createElement('canvas')
  })

  afterEach(() => {
    jeu?.arreter()
    jeu = undefined
    vi.unstubAllGlobals()
    // Les doublures oublient leurs appels : chaque test repart de zéro.
    vi.clearAllMocks()
  })

  it("fait avancer le joueur tant que la touche est tenue, et donne de quoi lisser l'image", () => {
    jeu = demarrerJeuLocal(toile)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }))
    passerImage(1000) // première image : aucun temps écoulé
    passerImage(1040) // 40 ms plus tard : 2 pas entiers, et 0,4 pas d'avance

    const [etat, avant, fraction] = dessiner.mock.lastCall ?? []
    expect(etat?.pas).toBe(2)
    expect(etat?.joueurs[0]?.x).toBeCloseTo(2 * UN_PAS, 6)
    // La position d'avant est celle du pas précédent : le dessin se place entre les deux.
    expect(avant?.[0]?.x).toBeCloseTo(UN_PAS, 6)
    expect(fraction).toBeCloseTo(0.4, 6)
  })

  it('arrête tout : la boucle, le clavier et la scène', () => {
    jeu = demarrerJeuLocal(toile)
    passerImage(1000)
    const dessins = dessiner.mock.calls.length

    jeu.arreter()
    jeu.arreter() // une deuxième fois : sans effet
    passerImage(1016)
    const touche = new KeyboardEvent('keydown', { code: 'ArrowDown', cancelable: true })
    window.dispatchEvent(touche)

    expect(dessiner).toHaveBeenCalledTimes(dessins)
    expect(arreterScene).toHaveBeenCalledTimes(1)
    // Le clavier n'écoute plus : la touche garde son effet habituel.
    expect(touche.defaultPrevented).toBe(false)
    expect(window.__ollaga?.jeu).toBeUndefined()
  })

  it('ne laisse rien tourner quand la scène 3D ne démarre pas', () => {
    vi.mocked(creerSceneJeu).mockImplementationOnce(() => {
      throw new Error('pas de 3D')
    })

    expect(() => demarrerJeuLocal(toile)).toThrow('pas de 3D')

    const touche = new KeyboardEvent('keydown', { code: 'ArrowDown', cancelable: true })
    window.dispatchEvent(touche)
    expect(touche.defaultPrevented).toBe(false)
    expect(images).toHaveLength(0)
  })

  it('le crochet de développement met en pause et avance pas à pas', () => {
    jeu = demarrerJeuLocal(toile)
    const crochet = window.__ollaga?.jeu

    crochet?.pause(true)
    crochet?.avancer(60, 'droite')
    expect(crochet?.etat()).toContain('pas 60')
    expect(crochet?.etat()).toContain('joueur 1 : x=3.50 y=0.00 regard=droite')

    passerImage(1000)
    passerImage(1040) // en pause, le temps ne passe pas
    expect(crochet?.etat()).toContain('pas 60')
  })

  it("en pause, l'image montre l'état exact, sans lissage", () => {
    jeu = demarrerJeuLocal(toile)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }))
    passerImage(1000)
    passerImage(1040) // 2 pas, et 0,4 pas d'avance : l'image est entre deux positions

    window.__ollaga?.jeu?.pause(true)
    passerImage(1056)

    const [etat, , fraction] = dessiner.mock.lastCall ?? []
    expect(etat?.pas).toBe(2)
    // Fraction 1 : le joueur est dessiné à sa position actuelle, celle que décrit `etat()`.
    expect(fraction).toBe(1)
  })

  it("après une avance par le crochet, l'image montre exactement l'état", () => {
    jeu = demarrerJeuLocal(toile)
    window.__ollaga?.jeu?.avancer(10, 'droite')
    passerImage(1000) // première image : aucun temps écoulé, donc aucun pas joué

    const [etat, avant] = dessiner.mock.lastCall ?? []
    expect(etat?.joueurs[0]?.x).toBeCloseTo(10 * UN_PAS, 6)
    // La position d'avant a rejoint la position actuelle : quel que soit le lissage, le joueur
    // est dessiné là où il est.
    expect(avant?.[0]?.x).toBeCloseTo(10 * UN_PAS, 6)
  })
})
