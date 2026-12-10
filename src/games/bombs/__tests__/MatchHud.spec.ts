// Tests du tableau de bord : le chrono et les trois valeurs du joueur, mis en forme.
import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'

import MatchHud from '../components/MatchHud.vue'

/** Monte le tableau de bord d'un début de partie, dont un test change ce qui l'intéresse. */
const mountHud = (
  props: { secondsLeft?: number; bombCapacity?: number; range?: number; speed?: number } = {},
) =>
  mount(MatchHud, { props: { secondsLeft: 180, bombCapacity: 1, range: 2, speed: 3.5, ...props } })

describe('MatchHud', () => {
  it.each([
    [180, '3:00'],
    [179, '2:59'],
    [65, '1:05'],
    [5, '0:05'],
    [0, '0:00'],
  ])('écrit %i secondes « %s »', (secondsLeft, text) => {
    expect(mountHud({ secondsLeft }).get('.hud__clock').text()).toBe(text)
  })

  it('affiche les trois valeurs du joueur', () => {
    const text = mountHud({ bombCapacity: 2, range: 3, speed: 4.5 }).text()
    expect(text).toMatch(/Bombes\s*2/)
    expect(text).toMatch(/Portée\s*3/)
    expect(text).toMatch(/Vitesse\s*4,5/)
  })

  it('écrit une vitesse entière sans virgule', () => {
    expect(mountHud({ speed: 4 }).text()).toMatch(/Vitesse\s*4$/)
  })
})
