// Tests du branchement : le clavier, le temps et la partie tournent ensemble.
//
// Seule la scène 3D est remplacée par une doublure (l'environnement de test n'a pas de carte
// graphique). Le clavier, le compteur de pas et les règles sont les vrais.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { startLocalGame, type LocalGame } from '../localGame'
import { createGameScene, type GameScene } from '../rendering/gameScene'
import { TICK_DURATION, BASE_SPEED, MATCH_TICKS } from '../simulation/settings'
import { type MatchSummary } from '../summary'

vi.mock('../rendering/gameScene')

/** La distance que parcourt un joueur en un pas, en cases. */
const ONE_TICK = BASE_SPEED * TICK_DURATION

describe('startLocalGame', () => {
  /** Les fonctions que le jeu a demandé au navigateur d'appeler à la prochaine image. */
  let frames: FrameRequestCallback[]
  /** Doublure du dessin : note ce que le jeu demande de dessiner à chaque image. */
  const draw = vi.fn<GameScene['draw']>()
  /** Doublure de l'arrêt de la scène. */
  const stopScene = vi.fn<GameScene['stop']>()
  let canvas: HTMLCanvasElement
  let game: LocalGame | undefined

  /**
   * Fait arriver une image : appelle la dernière fonction demandée au navigateur.
   *
   * @param time le moment de l'image, en millisecondes, comme le donne le navigateur
   */
  function nextFrame(time: number): void {
    frames[frames.length - 1]?.(time)
  }

  beforeEach(() => {
    frames = []
    // On remplace le navigateur : c'est le test qui décide quand « l'image arrive ».
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    )
    vi.stubGlobal('cancelAnimationFrame', vi.fn<(id: number) => void>())
    vi.mocked(createGameScene).mockReturnValue({ draw, stop: stopScene })
    canvas = document.createElement('canvas')
  })

  afterEach(() => {
    game?.stop()
    game = undefined
    vi.unstubAllGlobals()
    // Les doublures oublient leurs appels : chaque test repart de zéro.
    vi.clearAllMocks()
  })

  it("fait avancer le joueur tant que la touche est tenue, et donne de quoi lisser l'image", () => {
    game = startLocalGame(canvas)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }))
    nextFrame(1000) // première image : aucun temps écoulé
    nextFrame(1040) // 40 ms plus tard : 2 pas entiers, et 0,4 pas d'avance

    const [state, previous, fraction] = draw.mock.lastCall ?? []
    expect(state?.tick).toBe(2)
    expect(state?.players[0]?.x).toBeCloseTo(2 * ONE_TICK, 6)
    // La position d'avant est celle du pas précédent : le dessin se place entre les deux.
    expect(previous?.[0]?.x).toBeCloseTo(ONE_TICK, 6)
    expect(fraction).toBeCloseTo(0.4, 6)
  })

  it('arrête tout : la boucle, le clavier et la scène', () => {
    game = startLocalGame(canvas)
    nextFrame(1000)
    const draws = draw.mock.calls.length

    game.stop()
    game.stop() // une deuxième fois : sans effet
    nextFrame(1016)
    const key = new KeyboardEvent('keydown', { code: 'ArrowDown', cancelable: true })
    window.dispatchEvent(key)

    expect(draw).toHaveBeenCalledTimes(draws)
    expect(stopScene).toHaveBeenCalledTimes(1)
    // Le clavier n'écoute plus : la touche garde son effet habituel.
    expect(key.defaultPrevented).toBe(false)
    expect(window.__ollaga?.game).toBeUndefined()
  })

  it('ne laisse rien tourner quand la scène 3D ne démarre pas', () => {
    vi.mocked(createGameScene).mockImplementationOnce(() => {
      throw new Error('pas de 3D')
    })

    expect(() => startLocalGame(canvas)).toThrow('pas de 3D')

    const key = new KeyboardEvent('keydown', { code: 'ArrowDown', cancelable: true })
    window.dispatchEvent(key)
    expect(key.defaultPrevented).toBe(false)
    expect(frames).toHaveLength(0)
  })

  it('le crochet de développement met en pause et avance pas à pas', () => {
    game = startLocalGame(canvas)
    const hook = window.__ollaga?.game

    hook?.pause(true)
    // Douze pas seulement : le joueur ne sort pas de sa zone de départ, la seule partie du
    // terrain qui soit la même quelle que soit la graine tirée.
    hook?.advance(12, 'right')
    expect(hook?.state()).toContain('tick 12')
    expect(hook?.state()).toContain('player 1: x=0.70 y=0.00 facing=right')

    nextFrame(1000)
    nextFrame(1040) // en pause, le temps ne passe pas
    expect(hook?.state()).toContain('tick 12')
  })

  it("en pause, l'image montre l'état exact, sans lissage", () => {
    game = startLocalGame(canvas)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }))
    nextFrame(1000)
    nextFrame(1040) // 2 pas, et 0,4 pas d'avance : l'image est entre deux positions

    window.__ollaga?.game?.pause(true)
    nextFrame(1056)

    const [state, , fraction] = draw.mock.lastCall ?? []
    expect(state?.tick).toBe(2)
    // Fraction 1 : le joueur est dessiné à sa position actuelle, celle que décrit `state()`.
    expect(fraction).toBe(1)
  })

  it("après une avance par le crochet, l'image montre exactement l'état", () => {
    game = startLocalGame(canvas)
    window.__ollaga?.game?.advance(10, 'right')
    nextFrame(1000) // première image : aucun temps écoulé, donc aucun pas joué

    const [state, previous] = draw.mock.lastCall ?? []
    expect(state?.players[0]?.x).toBeCloseTo(10 * ONE_TICK, 6)
    // La position d'avant a rejoint la position actuelle : quel que soit le lissage, le joueur
    // est dessiné là où il est.
    expect(previous?.[0]?.x).toBeCloseTo(10 * ONE_TICK, 6)
  })

  it("une frappe brève d'Espace pose une bombe sous le joueur", () => {
    game = startLocalGame(canvas)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })) // relâchée avant le premier pas
    nextFrame(1000)
    nextFrame(1040) // deux pas

    const [state] = draw.mock.lastCall ?? []
    expect(state?.bombs).toHaveLength(1)
    expect(state?.bombs[0]).toMatchObject({ x: 0, y: 0, owner: 1 })
  })

  it("le crochet demande une bombe au premier pas de l'avance", () => {
    game = startLocalGame(canvas)
    window.__ollaga?.game?.advance(3, null, true)
    expect(window.__ollaga?.game?.state()).toContain('bomb 1: x=0 y=0 range=2 fuse=148')
  })

  it("laisse le résultat 3 secondes à l'écran, puis démarre une partie neuve qui ne garde rien de l'ancienne", () => {
    game = startLocalGame(canvas)
    const hook = window.__ollaga?.game
    hook?.restart(undefined, 0) // aucun bot : un entraînement

    /** Le moment de la prochaine image. Les images se suivent à 50 ms : 3 pas chacune. */
    let time = 1000
    /** Fait arriver une image, et rend ce que le dessin a reçu à ce moment-là. */
    function playFrame() {
      nextFrame(time)
      time += 50
      const [state, previous] = draw.mock.lastCall ?? []
      // La position d'avant est réécrite sur place à chaque pas : on en garde une copie.
      return { state, previous: { ...previous?.[0] } }
    }

    // Première fin : le joueur reste sur sa bombe, une case à droite du coin. Le crochet joue le
    // délai d'une seconde et bien au-delà : le résultat tombe, mais lui ne relance jamais rien.
    hook?.advance(18, 'right')
    hook?.advance(1, null, true)
    hook?.advance(150)
    expect(hook?.state()).toContain('alive=false')
    hook?.advance(300)
    expect(hook?.state()).toContain('result: no winner')

    let image = playFrame() // première image : aucun temps écoulé, aucun pas compté
    for (let i = 0; i < 59; i++) image = playFrame() // 177 pas d'affichage : pas encore 3 secondes
    expect(image.state?.result).toEqual({ winners: [] })

    // Le 180e pas est le dernier de l'image suivante : elle montre la partie neuve telle quelle.
    image = playFrame()
    expect(image.state?.tick).toBe(0)
    expect(image.state?.result).toBeNull()
    expect(image.state?.endsIn).toBeNull()
    expect(image.state?.players[0]).toMatchObject({ x: 0, y: 0, alive: true })
    expect(image.state?.bombs).toEqual([])
    expect(image.state?.flames).toEqual([])
    expect(image.state?.powerUps).toEqual([])
    // La position d'avant est repartie du coin. Sans cela, cette image ferait glisser le pion
    // depuis l'endroit de l'élimination.
    expect(image.previous).toEqual({ x: 0, y: 0 })

    // Seconde fin : cette fois ce sont les images qui jouent le délai d'une seconde, puis les
    // 3 secondes repartent de zéro.
    hook?.advance(1, null, true)
    hook?.advance(150)
    for (let i = 0; i < 20; i++) image = playFrame() // 60 pas : le résultat tombe au dernier
    expect(image.state?.result).toEqual({ winners: [] })
    for (let i = 0; i < 59; i++) image = playFrame() // 177 pas d'affichage
    expect(image.state?.result).not.toBeNull()
    image = playFrame()
    expect(image.state?.players[0]?.alive).toBe(true)
  })

  it("une fois le résultat tombé, l'image montre le joueur immobile, là où il s'est arrêté", () => {
    game = startLocalGame(canvas)
    const hook = window.__ollaga?.game
    // Sans bot : un entraînement. Sur ce terrain, un bloc arrête le joueur au centre de la
    // case (1, 0).
    hook?.restart(42, 0)
    hook?.advance(MATCH_TICKS - 10, 'right') // il reste 10 pas au chrono
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft' }))
    nextFrame(1000) // première image : aucun pas
    for (let i = 1; i <= 4; i++) nextFrame(1000 + i * 50) // 12 pas : le chrono tombe au 10e

    const [state, previous] = draw.mock.lastCall ?? []
    expect(state?.result).toEqual({ winners: [] })
    expect(state?.players[0]?.x).toBeCloseTo(1 - 10 * ONE_TICK, 6) // il marchait encore
    // La position d'avant a rejoint la position actuelle : quel que soit le lissage, le pion ne
    // tremble pas entre les deux.
    expect(previous?.[0]?.x).toBe(state?.players[0]?.x)
  })

  it("une frappe d'Espace pendant l'affichage du résultat ne pose pas de bombe dans la partie suivante", () => {
    game = startLocalGame(canvas)
    const hook = window.__ollaga?.game
    hook?.restart(undefined, 0) // aucun bot : un entraînement
    hook?.advance(1, null, true)
    hook?.advance(150 + 60) // éliminé, puis le résultat

    let time = 1000
    nextFrame(time) // première image : aucun pas
    for (let i = 0; i < 59; i++) nextFrame((time += 50)) // 177 pas d'affichage
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))
    nextFrame((time += 50)) // la relance, au dernier pas de cette image
    nextFrame((time += 50)) // trois pas de la partie neuve

    const [state] = draw.mock.lastCall ?? []
    expect(state?.tick).toBe(3)
    expect(state?.bombs).toEqual([])
  })

  it("en pause, les 3 secondes du résultat ne s'écoulent pas", () => {
    game = startLocalGame(canvas)
    const hook = window.__ollaga?.game
    hook?.restart(undefined, 0) // aucun bot : un entraînement
    hook?.advance(1, null, true)
    hook?.advance(150 + 60)
    hook?.pause(true)

    let time = 1000
    nextFrame(time)
    for (let i = 0; i < 100; i++) nextFrame((time += 50))
    expect(hook?.state()).toContain('result: no winner')
  })

  it('le crochet relance une partie sur demande', () => {
    game = startLocalGame(canvas)
    const hook = window.__ollaga?.game
    hook?.advance(12, 'right')
    hook?.restart()
    expect(hook?.state()).toContain('tick 0')
    expect(hook?.state()).toContain('player 1: x=0.00 y=0.00 facing=down alive=true')
  })

  it('le crochet rejoue le même terrain avec la même graine', () => {
    game = startLocalGame(canvas)
    const hook = window.__ollaga?.game
    hook?.restart(42)
    const first = hook?.state()
    expect(first).toContain('tick 0 seed 42')
    hook?.restart(42)
    expect(hook?.state()).toBe(first)
    hook?.restart(43)
    expect(hook?.state()).not.toBe(first)
  })

  it('tire la graine de chaque partie au hasard', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)
    game = startLocalGame(canvas)
    expect(window.__ollaga?.game?.state()).toContain('seed 2147483648') // 0,5 × 2³²
    random.mockRestore()
  })

  it('prévient Vue quand le résumé change, et seulement à ce moment-là', () => {
    const onSummary = vi.fn<(summary: MatchSummary) => void>()
    game = startLocalGame(canvas, onSummary)
    nextFrame(1000)
    expect(onSummary).toHaveBeenCalledTimes(1)
    expect(onSummary).toHaveBeenLastCalledWith({
      secondsLeft: 180,
      bombCapacity: 1,
      range: 2,
      speed: 3.5,
      outcome: null,
    })
    nextFrame(1016)
    nextFrame(1033)
    expect(onSummary).toHaveBeenCalledTimes(1) // rien n'a changé : Vue n'est pas réveillé

    // Comme après un bonus de portée : le test écrit dans le vrai état, que le dessin a reçu.
    const [state] = draw.mock.lastCall ?? []
    const player = state?.players[0]
    if (player) player.range = 3
    nextFrame(1050)
    expect(onSummary).toHaveBeenCalledTimes(2)
    expect(onSummary).toHaveBeenLastCalledWith(expect.objectContaining({ range: 3 }))
    // Vue reçoit chaque fois un objet neuf, jamais celui que le jeu réécrit sur place.
    expect(onSummary.mock.calls[1]?.[0]).not.toBe(onSummary.mock.calls[0]?.[0])
  })

  it("annonce l'issue, puis repart des valeurs de départ à la partie suivante", () => {
    const onSummary = vi.fn<(summary: MatchSummary) => void>()
    game = startLocalGame(canvas, onSummary)
    const hook = window.__ollaga?.game
    hook?.restart(undefined, 0) // aucun bot : un entraînement
    hook?.advance(1, null, true)
    hook?.advance(150 + 60) // éliminé, puis le résultat

    let time = 1000
    nextFrame(time)
    expect(onSummary).toHaveBeenLastCalledWith(expect.objectContaining({ outcome: 'training' }))
    for (let i = 0; i < 60; i++) nextFrame((time += 50)) // 180 pas : la relance
    expect(onSummary).toHaveBeenLastCalledWith({
      secondsLeft: 180,
      bombCapacity: 1,
      range: 2,
      speed: 3.5,
      outcome: null,
    })
  })

  it('démarre une partie à quatre : le joueur à la place 1, trois bots aux autres', () => {
    game = startLocalGame(canvas)
    nextFrame(1000)
    const [state, previous] = draw.mock.lastCall ?? []
    expect(state?.players.map((player) => player.bot)).toEqual([false, true, true, true])
    expect(previous).toHaveLength(4)
  })

  it('le crochet choisit le nombre de bots, de 0 à 3, et le garde pour la suite', () => {
    game = startLocalGame(canvas)
    const hook = window.__ollaga?.game

    hook?.restart(42, 1)
    expect(hook?.state()).toContain('player 2:')
    expect(hook?.state()).not.toContain('player 3:')
    hook?.restart(42) // sans nombre : celui d'avant
    expect(hook?.state()).not.toContain('player 3:')
    hook?.restart(42, 0) // aucun bot : un entraînement
    expect(hook?.state()).not.toContain('player 2:')
    hook?.restart(42, 9) // au plus trois
    expect(hook?.state()).toContain('player 4:')
    hook?.restart(42, Number.NaN) // une valeur absurde ne change rien
    expect(hook?.state()).toContain('player 4:')
  })

  it('éliminé face aux bots : la partie se conclut une seconde plus tard, sur une défaite', () => {
    const onSummary = vi.fn<(summary: MatchSummary) => void>()
    game = startLocalGame(canvas, onSummary)
    const hook = window.__ollaga?.game
    hook?.restart(42)
    hook?.advance(1, null, true) // le joueur pose sa bombe et reste dessus
    hook?.advance(150 + 60)
    expect(hook?.state()).toContain('result: winner 2 3 4')

    nextFrame(1000)
    expect(onSummary).toHaveBeenLastCalledWith(expect.objectContaining({ outcome: 'loss' }))
  })

  it('les bots jouent pendant la partie : en dix secondes, des blocs ont disparu', () => {
    game = startLocalGame(canvas)
    const hook = window.__ollaga?.game
    /** Le nombre de blocs dans le texte de la partie : `+`, ou la lettre du bonus caché. */
    const countBlocks = (): number =>
      (
        hook
          ?.state()
          .split('\n')
          .slice(1, 12)
          .join('')
          .match(/[+BRS]/g) ?? []
      ).length

    hook?.restart(42)
    const blocks = countBlocks()

    let time = 1000
    nextFrame(time)
    for (let i = 0; i < 200; i++) nextFrame((time += 50)) // 600 pas ; le joueur ne touche à rien

    expect(countBlocks()).toBeLessThan(blocks)
    expect(hook?.state()).toContain('player 1: x=0.00 y=0.00 facing=down alive=true')
  })
})
