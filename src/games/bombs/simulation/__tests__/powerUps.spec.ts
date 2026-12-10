// Tests des bonus : les cacher au tirage, les faire apparaître, les détruire, les ramasser.
import { describe, expect, it } from 'vitest'

import { BLOCK, tileAt } from '../arena'
import { createMatch, type MatchState } from '../match'
import { GRID_SIZES } from '../settings'
import { noBlocks } from './helpers'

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
