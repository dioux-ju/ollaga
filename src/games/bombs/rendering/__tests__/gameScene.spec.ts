// Tests de la scène du jeu : ce que le joueur voit suit bien l'état de la partie.
//
// L'environnement de test n'a pas de carte graphique. Seul le moteur de rendu de Three.js est
// remplacé par une doublure, qui retient la scène qu'on lui demande de dessiner. La scène, les
// copies groupées et le pion sont les vrais objets créés par gameScene.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Group, InstancedMesh, Matrix4, Vector3, type MeshLambertMaterial, type Scene } from 'three'
import type * as Three from 'three'

import { createGameScene, type GameScene } from '../gameScene'
import { BLOCK } from '../../simulation/arena'
import { createMatch, type MatchState } from '../../simulation/match'
import { type PowerUpKind } from '../../simulation/powerUps'
import { noBlocks, play } from '../../simulation/__tests__/helpers'

/** La scène que la doublure du moteur de rendu a reçue en dernier. */
const rendered = vi.hoisted(() => ({ scene: undefined as Scene | undefined }))

vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof Three>()
  /** Doublure du moteur de rendu : elle ne dessine rien, et retient la scène qu'on lui confie. */
  class WebGLRenderer {
    getPixelRatio = (): number => 1
    setPixelRatio = vi.fn<() => void>()
    setSize = vi.fn<() => void>()
    render = (scene: Scene): void => {
      rendered.scene = scene
    }
    dispose = vi.fn<() => void>()
    forceContextLoss = vi.fn<() => void>()
  }
  return { ...three, WebGLRenderer }
})

/** Les cases où le dessin a posé une copie, sous la forme « x,y », triées. */
function shownTiles(mesh: InstancedMesh): string[] {
  const matrix = new Matrix4()
  const position = new Vector3()
  const tiles: string[] = []
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    position.setFromMatrixPosition(matrix)
    // Vu de dessus, le y de la grille est le z de la scène.
    tiles.push(`${position.x},${position.z}`)
  }
  return tiles.sort()
}

/** Les cases de la partie qui portent un bloc, sous la même forme. */
function blockTiles(state: MatchState): string[] {
  const tiles: string[] = []
  state.arena.tiles.forEach((tile, index) => {
    if (tile !== BLOCK) return
    tiles.push(`${index % state.arena.width},${Math.floor(index / state.arena.width)}`)
  })
  return tiles.sort()
}

/** Les trois sortes de bonus. */
const KINDS = ['bomb', 'range', 'speed'] as const

/** Les copies groupées qui dessinent les bonus de cette sorte. */
function powerUpsMesh(kind: PowerUpKind): InstancedMesh {
  const mesh = rendered.scene?.getObjectByName(`power-ups-${kind}`)
  if (!(mesh instanceof InstancedMesh))
    throw new Error(`aucune copie groupée pour les bonus ${kind}`)
  return mesh
}

describe('createGameScene', () => {
  let scene: GameScene | undefined

  /** Crée la scène d'une partie, et la dessine une première fois. */
  function show(state: MatchState): GameScene {
    scene = createGameScene(document.createElement('canvas'), state)
    scene.draw(state, state.players, 1)
    return scene
  }

  /** Les copies groupées qui dessinent les blocs : celles qui sont aussi nombreuses qu'eux. */
  function blocksMesh(state: MatchState): InstancedMesh {
    const count = blockTiles(state).length
    const mesh = rendered.scene?.children.find(
      (child): child is InstancedMesh => child instanceof InstancedMesh && child.count === count,
    )
    if (!mesh) throw new Error('aucune copie groupée ne dessine les blocs')
    return mesh
  }

  /** Les cases des pions visibles, sous la forme « x,y », triées. */
  function shownPawns(): string[] {
    const pawns = rendered.scene?.children.filter(
      (child): child is Group => child instanceof Group && child.visible,
    )
    return (pawns ?? []).map((pawn) => `${pawn.position.x},${pawn.position.z}`).sort()
  }

  /** Le pion du joueur. */
  function pawn(): Group {
    const group = rendered.scene?.children.find((child): child is Group => child instanceof Group)
    if (!group) throw new Error('aucun pion dans la scène')
    return group
  }

  beforeEach(() => {
    // jsdom n'a pas de ResizeObserver : la scène s'en sert pour suivre la taille de la toile.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn<() => void>()
        disconnect = vi.fn<() => void>()
      },
    )
  })

  afterEach(() => {
    scene?.stop()
    scene = undefined
    rendered.scene = undefined
    vi.unstubAllGlobals()
  })

  it('dessine un bloc sur chaque case qui en porte un, et retire de l’image un bloc détruit', () => {
    // Sur le terrain de la graine 42, la case (2, 0) porte un bloc.
    const state = createMatch({ width: 13, height: 11, slots: [1], seed: 42 })
    const shown = show(state)
    const blocks = blocksMesh(state)
    expect(shownTiles(blocks)).toEqual(blockTiles(state))
    expect(shownTiles(blocks)).toContain('2,0')

    // Le premier coup : une bombe en (1, 0), le joueur à l'abri en (0, 1). Le bloc (2, 0) saute.
    play(state, 18, 'right')
    play(state, 1, null, true)
    play(state, 36, 'left')
    play(state, 18, 'down')
    play(state, 96)
    shown.draw(state, state.players, 1)

    expect(blockTiles(state)).not.toContain('2,0')
    expect(shownTiles(blocks)).toEqual(blockTiles(state))
  })

  it("redessine les blocs d'une partie neuve, même s'ils sont aussi nombreux", () => {
    const first = createMatch({ width: 13, height: 11, slots: [1], seed: 42 })
    const shown = show(first)
    const blocks = blocksMesh(first)

    const second = createMatch({ width: 13, height: 11, slots: [1], seed: 43 })
    shown.draw(second, second.players, 1)

    expect(blockTiles(second)).toHaveLength(blockTiles(first).length)
    expect(blockTiles(second)).not.toEqual(blockTiles(first))
    expect(shownTiles(blocks)).toEqual(blockTiles(second))
  })

  it("dessine un pion par joueur en vie, même quand leur nombre change d'une partie à l'autre", () => {
    const solo = createMatch({ width: 13, height: 11, slots: [1], ...noBlocks })
    const shown = show(solo)
    expect(shownPawns()).toEqual(['0,0'])

    const three = createMatch({ width: 13, height: 11, slots: [1, 2, 3], ...noBlocks })
    shown.draw(three, three.players, 1)
    expect(shownPawns()).toEqual(['0,0', '12,0', '12,10'])

    shown.draw(solo, solo.players, 1)
    expect(shownPawns()).toEqual(['0,0'])
  })

  it("cache le pion d'un joueur éliminé, et le montre de nouveau dans une partie neuve", () => {
    const state = createMatch({ width: 13, height: 11, slots: [1], ...noBlocks })
    const shown = show(state)
    expect(pawn().visible).toBe(true)

    play(state, 1, null, true)
    play(state, 150) // il est resté sur sa bombe
    shown.draw(state, state.players, 1)
    expect(state.players[0]?.alive).toBe(false)
    expect(pawn().visible).toBe(false)

    const fresh = createMatch({ width: 13, height: 11, slots: [1], ...noBlocks })
    shown.draw(fresh, fresh.players, 1)
    expect(pawn().visible).toBe(true)
  })

  it('dessine chaque bonus au sol sur sa case, avec les copies de sa sorte, et rien pour un bonus caché', () => {
    // Sur le terrain de la graine 42, des blocs cachent des bonus : aucun ne doit se voir.
    const state = createMatch({ width: 13, height: 11, slots: [1], seed: 42 })
    const shown = show(state)
    for (const kind of KINDS) expect(shownTiles(powerUpsMesh(kind))).toEqual([])

    state.powerUps.push(
      { x: 2, y: 0, kind: 'bomb' },
      { x: 4, y: 0, kind: 'speed' },
      { x: 0, y: 2, kind: 'bomb' },
    )
    shown.draw(state, state.players, 1)
    expect(shownTiles(powerUpsMesh('bomb'))).toEqual(['0,2', '2,0'])
    expect(shownTiles(powerUpsMesh('range'))).toEqual([])
    expect(shownTiles(powerUpsMesh('speed'))).toEqual(['4,0'])

    state.powerUps.length = 0 // ramassés, ou brûlés
    shown.draw(state, state.players, 1)
    for (const kind of KINDS) expect(shownTiles(powerUpsMesh(kind))).toEqual([])
  })

  it("les trois sortes n'ont ni la même forme ni la même couleur", () => {
    show(createMatch({ width: 13, height: 11, slots: [1], ...noBlocks }))
    const meshes = KINDS.map(powerUpsMesh)
    expect(new Set(meshes.map((mesh) => mesh.geometry.type)).size).toBe(3)
    const colors = meshes.map((mesh) => (mesh.material as MeshLambertMaterial).color.getHex())
    expect(new Set(colors).size).toBe(3)
  })
})
