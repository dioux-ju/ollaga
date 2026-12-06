// Tests du hasard à graine : une suite de nombres qui a l'air imprévisible, mais qu'on peut
// rejouer à l'identique en repartant de la même graine.
import { describe, expect, it } from 'vitest'

import { createRandom, randomInt } from '../random'

describe('createRandom', () => {
  it('donne la même suite pour la même graine', () => {
    const one = createRandom(42)
    const other = createRandom(42)
    for (let i = 0; i < 10; i++) expect(other()).toBe(one())
  })

  it('donne une autre suite pour une autre graine', () => {
    expect(createRandom(43)()).not.toBe(createRandom(42)())
  })

  it('reste entre 0 compris et 1 exclu', () => {
    const random = createRandom(7)
    for (let i = 0; i < 1000; i++) {
      const value = random()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  // Si ces nombres changent, toutes les parties déjà tirées changent avec eux : un terrain
  // retrouvé par sa graine ne serait plus le même.
  it("ne change pas d'une version à l'autre (valeurs de référence)", () => {
    const random = createRandom(1)
    expect(random()).toBeCloseTo(0.6270739406, 9)
    expect(random()).toBeCloseTo(0.0027357212, 9)
    expect(random()).toBeCloseTo(0.52744704, 9)
  })
})

describe('randomInt', () => {
  it('tire tous les entiers de 0 à max exclu, et eux seuls', () => {
    const random = createRandom(3)
    const seen = new Set<number>()
    for (let i = 0; i < 1000; i++) seen.add(randomInt(random, 4))
    expect([...seen].sort((a, b) => a - b)).toEqual([0, 1, 2, 3])
  })
})
