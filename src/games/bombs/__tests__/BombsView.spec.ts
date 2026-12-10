// Tests de la vue du jeu de bombes.
// L'environnement de test n'a pas de carte graphique : ce qu'on voit à l'écran (le terrain, son
// cadrage) se vérifie dans un vrai navigateur. Ici, on vérifie ce qui se décide sans image.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import { startLocalGame, type LocalGame } from '@/games/bombs/localGame'
import MatchHud from '../components/MatchHud.vue'
import { type MatchSummary } from '../summary'
import BombsView from '../views/BombsView.vue'

// « spy: true » : le fichier du jeu garde son vrai code, mais les tests peuvent observer
// ses appels, ou remplacer une réponse le temps d'un test.
vi.mock('@/games/bombs/localGame', { spy: true })

afterEach(() => {
  // Chaque test repart d'un navigateur et d'une console intacts.
  vi.restoreAllMocks()
})

/** Un résumé de début de partie, dont un test change ce qui l'intéresse. */
const summaryWith = (changes: Partial<MatchSummary> = {}): MatchSummary => ({
  secondsLeft: 180,
  bombCapacity: 1,
  range: 2,
  speed: 3.5,
  outcome: null,
  ...changes,
})

/** Fait comme si le jeu envoyait ce résumé à la vue : il appelle la fonction qu'elle lui a confiée. */
async function sendSummary(summary: MatchSummary): Promise<void> {
  vi.mocked(startLocalGame).mock.lastCall?.[1]?.(summary)
  await nextTick()
}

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

      expect(startLocalGame).toHaveBeenCalledWith(view.get('canvas').element, expect.any(Function))
    })

    it('arrête le jeu quand on quitte la vue', () => {
      const stop = mockGame()
      const view = mount(BombsView)
      expect(stop).not.toHaveBeenCalled()

      view.unmount()

      expect(stop).toHaveBeenCalledTimes(1)
    })

    it('affiche le tableau de bord dès que le jeu envoie un résumé', async () => {
      mockGame()
      const view = mount(BombsView)
      expect(view.findComponent(MatchHud).exists()).toBe(false)

      await sendSummary(summaryWith({ secondsLeft: 125, bombCapacity: 2 }))

      expect(view.getComponent(MatchHud).props()).toEqual({
        secondsLeft: 125,
        bombCapacity: 2,
        range: 2,
        speed: 3.5,
      })
    })

    it.each([
      ['win', 'Victoire !'],
      ['loss', 'Défaite'],
      ['tie', 'Match nul'],
      ['training', 'Entraînement terminé'],
    ] as const)("issue %s : affiche « %s » par-dessus l'image", async (outcome, title) => {
      mockGame()
      const view = mount(BombsView)

      await sendSummary(summaryWith({ outcome }))

      expect(view.get('.bombs__result').text()).toContain(title)
      expect(view.get('.bombs__result').text()).toContain('Nouvelle partie dans un instant…')
      expect(view.find('canvas').exists()).toBe(true) // l'image reste dessous
    })

    it("n'affiche aucun résultat tant que la partie dure, et le retire à la partie suivante", async () => {
      mockGame()
      const view = mount(BombsView)

      await sendSummary(summaryWith())
      expect(view.find('.bombs__result').exists()).toBe(false)
      await sendSummary(summaryWith({ outcome: 'tie' }))
      expect(view.find('.bombs__result').exists()).toBe(true)
      await sendSummary(summaryWith())
      expect(view.find('.bombs__result').exists()).toBe(false)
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
