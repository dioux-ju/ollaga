// Tests de la racine de l'application : le nom du site et son numéro de version s'affichent.
import { describe, it, expect } from 'vitest'

import { mount } from '@vue/test-utils'
import App from '../App.vue'

describe('App', () => {
  it('affiche le nom du site en titre', () => {
    const page = mount(App)
    expect(page.get('h1').text()).toBe('Ollaga')
  })

  it('affiche le numéro de version en pied de page', () => {
    const page = mount(App)
    expect(page.get('footer').text()).toMatch(/^Ollaga v\d+\.\d+\.\d+$/)
  })
})
