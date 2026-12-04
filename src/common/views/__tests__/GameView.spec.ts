// Tests de la vue d'un jeu : ce qu'elle affiche selon la façon dont le chargement se termine.
import { describe, expect, it, vi } from 'vitest'

import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

import { loadGame, type LoadResult } from '@/games/loading'
import GameView from '../GameView.vue'

// Le chargement est doublé : chaque test décide de la réponse, sans rien télécharger.
vi.mock('@/games/loading')

/** Un jeu de remplacement, reconnaissable à son texte. */
const FakeGame = defineComponent({
  render: () => h('p', 'Jeu factice'),
})

describe('GameView', () => {
  it("propose de recharger la page quand le jeu n'a pas pu être chargé", async () => {
    // C'est ce qui arrive à un onglet resté ouvert pendant une mise en ligne :
    // le morceau du jeu a changé de nom, son téléchargement échoue.
    vi.mocked(loadGame).mockResolvedValueOnce({ status: 'error' })

    const view = mount(GameView, { props: { game: 'bombes' } })
    await flushPromises()

    expect(view.text()).toContain("Le jeu n'a pas pu être chargé.")
    expect(view.get('button').text()).toBe('Recharger la page')
  })

  it("ignore une réponse arrivée trop tard, quand l'adresse a déjà changé", async () => {
    // Le premier chargement ne répond que lorsque le test le décide.
    let resolveFirst!: (result: LoadResult) => void
    vi.mocked(loadGame)
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveFirst = resolve
        }),
      )
      .mockResolvedValueOnce({ status: 'notFound' })

    const view = mount(GameView, { props: { game: 'lent' } })
    await view.setProps({ game: 'inconnu' })
    await flushPromises()
    expect(view.text()).toContain("Ce jeu n'existe pas.")

    // La réponse du premier jeu arrive enfin : elle ne doit pas remplacer l'affichage.
    resolveFirst({ status: 'ready', component: FakeGame })
    await flushPromises()

    expect(view.text()).toContain("Ce jeu n'existe pas.")
    expect(view.text()).not.toContain('Jeu factice')
  })
})
