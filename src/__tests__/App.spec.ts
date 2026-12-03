// Tests de la racine de l'application : elle affiche la bonne vue selon l'adresse.
import { describe, it, expect, afterEach } from 'vitest'

import { flushPromises, mount } from '@vue/test-utils'
import App from '../App.vue'

/** Change le fragment comme le ferait un clic sur un lien, puis attend que la page ait réagi. */
async function allerA(fragment: string): Promise<void> {
  window.location.hash = fragment
  window.dispatchEvent(new HashChangeEvent('hashchange'))
  await flushPromises()
}

afterEach(async () => {
  // L'adresse est partagée par toute l'application : on la remet à l'accueil entre deux tests.
  await allerA('#/')
})

describe('App', () => {
  it('affiche le nom du site en titre', () => {
    const page = mount(App)
    expect(page.get('h1').text()).toBe('Ollaga')
  })

  it('affiche le numéro de version en pied de page', () => {
    const page = mount(App)
    expect(page.get('footer').text()).toMatch(/^Ollaga v\d+\.\d+\.\d+$/)
  })

  it("propose le jeu de bombes sur l'accueil, avec un lien pour y jouer", () => {
    const page = mount(App)
    expect(page.text()).toContain('Bombes')
    expect(page.get('a[href="#/bombes"]').text()).toBe('Jouer')
  })

  it("dit qu'un jeu n'existe pas quand l'adresse en demande un inconnu", async () => {
    const page = mount(App)
    await allerA('#/nimporte')
    expect(page.text()).toContain("Ce jeu n'existe pas.")
  })

  it("garde le pied de page quand on quitte l'accueil", async () => {
    const page = mount(App)
    await allerA('#/nimporte')
    expect(page.get('footer').text()).toMatch(/^Ollaga v/)
  })
})
