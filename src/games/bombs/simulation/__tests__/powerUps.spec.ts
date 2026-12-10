// Tests des bonus : les cacher au tirage, les faire apparaître, les détruire, les ramasser.
import { describe, expect, it } from 'vitest'

import { BLOCK, EMPTY, tileAt } from '../arena'
import { flameAt } from '../blast'
import { createMatch, type MatchState } from '../match'
import { FLAME_TICKS, GRID_SIZES } from '../settings'
import { arena7, bomb, hideUnderBlock, noBlocks, play, setTile } from './helpers'

/** Une partie sur la grille classique, avec ses blocs et ses bonus tirés à cette graine. */
const classic = (seed: number, options: { powerUpDensity?: number } = {}): MatchState =>
  createMatch({ ...GRID_SIZES.classic, slots: [1], seed, ...options })

/** Le nombre de bonus cachés de chaque sorte, dans l'ordre : bombe, portée, vitesse. */
const hiddenCounts = (state: MatchState): number[] =>
  (['bomb', 'range', 'speed'] as const).map(
    (kind) => state.hiddenPowerUps.filter((powerUp) => powerUp.kind === kind).length,
  )

describe('hidePowerUps', () => {
  it('cache un bonus sous 35 % des blocs, répartis 40 / 40 / 20', () => {
    const state = classic(42)
    expect(state.hiddenPowerUps).toHaveLength(27) // 35 % de 76 blocs
    expect(hiddenCounts(state)).toEqual([11, 11, 5])
    expect(state.powerUps).toEqual([]) // rien au sol au départ
  })

  it.each([
    ['small', 18, [7, 7, 4]],
    ['large', 37, [15, 15, 7]],
  ] as const)('sur la grille %s : %i bonus', (size, total, counts) => {
    const state = createMatch({ ...GRID_SIZES[size], slots: [1], seed: 42 })
    expect(state.hiddenPowerUps).toHaveLength(total)
    expect(hiddenCounts(state)).toEqual(counts)
  })

  it('chaque bonus est sous un bloc, et jamais deux sous le même', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const state = classic(seed)
      const tiles = state.hiddenPowerUps.map((powerUp) => powerUp.y * state.arena.width + powerUp.x)
      expect(new Set(tiles).size).toBe(tiles.length)
      for (const powerUp of state.hiddenPowerUps) {
        expect(tileAt(state.arena, powerUp.x, powerUp.y)).toBe(BLOCK)
      }
    }
  })

  it('même graine, mêmes cachettes ; autre graine, autres cachettes', () => {
    expect(classic(42).hiddenPowerUps).toEqual(classic(42).hiddenPowerUps)
    expect(classic(43).hiddenPowerUps).not.toEqual(classic(42).hiddenPowerUps)
  })

  it("ne change pas le terrain d'une graine : les bonus sont tirés après les blocs", () => {
    const without = classic(42, { powerUpDensity: 0 })
    expect(without.hiddenPowerUps).toEqual([])
    expect(classic(42).arena.tiles).toEqual(without.arena.tiles)
  })

  it('sans bloc, aucun bonus', () => {
    const state = createMatch({ ...GRID_SIZES.classic, slots: [1], ...noBlocks })
    expect(state.hiddenPowerUps).toEqual([])
  })

  it("mélange les sortes : dans l'ordre des cases, elles ne se suivent pas par paquets", () => {
    const state = classic(42)
    const kinds = [...state.hiddenPowerUps]
      .sort((a, b) => a.y * state.arena.width + a.x - (b.y * state.arena.width + b.x))
      .map((powerUp) => powerUp.kind)
    // Rangées par paquets (les bombes, puis les portées, puis les vitesses), la sorte ne
    // changerait que 2 fois d'un bonus au suivant.
    const changes = kinds.filter((kind, index) => index > 0 && kind !== kinds[index - 1]).length
    expect(changes).toBeGreaterThan(2)
  })
})

// Terrain d'essai de 7 × 7 (voir helpers.ts) : le joueur est dans le coin bas droit, tout se
// passe sur la rangée du haut. Une bombe en (0, 0), de portée 2, atteint (1, 0) et (2, 0).
describe('un bloc détruit livre son bonus', () => {
  it("le bonus apparaît au pas où la flamme de sa case s'éteint, pas avant", () => {
    const state = arena7()
    hideUnderBlock(state, 2, 0, 'range')
    state.bombs.push(bomb(0, 0))
    play(state, 1) // l'explosion : le bloc est détruit, sa case brûle
    expect(tileAt(state.arena, 2, 0)).toBe(EMPTY)
    expect(state.powerUps).toEqual([])
    play(state, FLAME_TICKS - 1) // dernier pas de flamme
    expect(state.powerUps).toEqual([])
    expect(state.hiddenPowerUps).toHaveLength(1)
    play(state, 1) // la flamme s'éteint
    expect(state.powerUps).toEqual([{ x: 2, y: 0, kind: 'range' }])
    expect(state.hiddenPowerUps).toEqual([])
  })

  it('une explosion qui rallume la case retarde le bonus, sans le détruire', () => {
    const state = arena7()
    hideUnderBlock(state, 2, 0, 'range')
    // La seconde bombe explose au pas 10 : sa flamme repasse sur la case (2, 0), qui brûle déjà.
    state.bombs.push(bomb(0, 0), bomb(4, 0, 2, 10))
    play(state, 1 + FLAME_TICKS) // pas 31 : sans la seconde bombe, le bonus serait là
    expect(state.powerUps).toEqual([])
    play(state, 8) // pas 39 : dernier pas de la flamme rallumée
    expect(state.powerUps).toEqual([])
    play(state, 1) // pas 40
    expect(state.powerUps).toEqual([{ x: 2, y: 0, kind: 'range' }])
  })

  it('deux bombes qui touchent le bloc au même pas : le bonus apparaît quand même, une seule fois', () => {
    const state = arena7()
    hideUnderBlock(state, 2, 0, 'speed')
    state.bombs.push(bomb(0, 0), bomb(4, 0))
    play(state, 1 + FLAME_TICKS)
    expect(state.powerUps).toEqual([{ x: 2, y: 0, kind: 'speed' }])
    expect(state.hiddenPowerUps).toEqual([])
  })

  it('un bonus caché sous un bloc intact reste caché', () => {
    const state = arena7()
    hideUnderBlock(state, 2, 2, 'bomb') // hors d'atteinte de la bombe
    state.bombs.push(bomb(0, 0))
    play(state, 1 + FLAME_TICKS)
    expect(state.powerUps).toEqual([])
    expect(state.hiddenPowerUps).toEqual([{ x: 2, y: 2, kind: 'bomb' }])
  })

  it('un bloc sans bonus ne laisse rien', () => {
    const state = arena7()
    setTile(state, 2, 0, BLOCK)
    state.bombs.push(bomb(0, 0))
    play(state, 1 + FLAME_TICKS)
    expect(tileAt(state.arena, 2, 0)).toBe(EMPTY)
    expect(state.powerUps).toEqual([])
  })
})

describe('une flamme détruit un bonus au sol', () => {
  it('elle le détruit, et continue sa route', () => {
    const state = arena7()
    state.powerUps.push({ x: 1, y: 0, kind: 'bomb' }, { x: 5, y: 0, kind: 'speed' })
    state.bombs.push(bomb(0, 0))
    play(state, 1)
    expect(state.powerUps).toEqual([{ x: 5, y: 0, kind: 'speed' }]) // hors de portée : intact
    expect(flameAt(state.flames, 2, 0)).toBeDefined() // le bonus n'a pas arrêté la flamme
  })

  it('un bonus apparu est détruit par une explosion suivante', () => {
    const state = arena7()
    hideUnderBlock(state, 2, 0, 'range')
    state.bombs.push(bomb(0, 0), bomb(4, 0, 2, 60)) // la seconde, bien après l'extinction
    play(state, 59)
    expect(state.powerUps).toHaveLength(1)
    play(state, 1) // pas 60 : la seconde explose
    expect(state.powerUps).toEqual([])
  })
})
