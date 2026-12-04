// Tests de la vue du jeu de bombes.
// L'environnement de test n'a pas de carte graphique : ce qu'on voit à l'écran (le terrain, son
// cadrage) se vérifie dans un vrai navigateur. Ici, on vérifie ce qui se décide sans image.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import { startLocalGame, type LocalGame } from '@/games/bombs/localGame'
import BombsView from '../views/BombsView.vue'

// « spy: true » : le fichier du jeu garde son vrai code, mais les tests peuvent observer
// ses appels, ou remplacer une réponse le temps d'un test.
vi.mock('@/games/bombs/localGame', { spy: true })

afterEach(() => {
  // Chaque test repart d'un navigateur et d'une console intacts.
  vi.restoreAllMocks()
})

describe('BombsView', () => {
  describe('quand la 3D démarre', () => {
    /** Remplace le jeu par une doublure qui note seulement qu'on l'arrête, et rend cette note. */
    function mockGame() {
      const stop = vi.fn<LocalGame['stop']>()
      vi.mocked(startLocalGame).mockReturnValueOnce({ stop })
      return stop
    }

    it('démarre le jeu sur la toile de la vue', () => {
      mockGame()
      const view = mount(BombsView)

      expect(startLocalGame).toHaveBeenCalledWith(view.get('canvas').element)
    })

    it('arrête le jeu quand on quitte la vue', () => {
      const stop = mockGame()
      const view = mount(BombsView)
      expect(stop).not.toHaveBeenCalled()

      view.unmount()

      expect(stop).toHaveBeenCalledTimes(1)
    })
  })

  describe('quand la 3D ne peut pas démarrer', () => {
    beforeEach(() => {
      // Un navigateur sans accélération matérielle répond « null » quand on lui demande
      // de quoi dessiner en 3D. On reproduit cette réponse.
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
      // L'échec est écrit dans la console : on la fait taire le temps du test.
      vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    it("affiche un message d'erreur à la place de la toile", async () => {
      const view = mount(BombsView)
      await nextTick()

      expect(view.text()).toContain("L'affichage 3D n'a pas pu démarrer.")
      expect(view.text()).toContain(
        "Vérifie que l'accélération matérielle est activée dans ton navigateur.",
      )
      expect(view.find('canvas').exists()).toBe(false)
    })

    it("garde le lien de retour à l'accueil", async () => {
      const view = mount(BombsView)
      await nextTick()

      expect(view.get('a[href="#/"]').text()).toBe("Retour à l'accueil")
    })
  })
})
