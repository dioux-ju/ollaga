// Tests de la vue du jeu de bombes.
// L'environnement de test n'a pas de carte graphique : ce qu'on voit à l'écran (le cube, ses
// proportions) se vérifie dans un vrai navigateur. Ici, on vérifie ce qui se décide sans image.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import { creerSceneDemo, type SceneDemo } from '@/jeux/bombes/rendu/sceneDemo'
import VueBombes from '../views/VueBombes.vue'

// « spy: true » : le fichier de la scène garde son vrai code, mais les tests peuvent observer
// ses appels, ou remplacer une réponse le temps d'un test.
vi.mock('@/jeux/bombes/rendu/sceneDemo', { spy: true })

afterEach(() => {
  // Chaque test repart d'un navigateur et d'une console intacts.
  vi.restoreAllMocks()
})

describe('VueBombes', () => {
  describe('quand la 3D démarre', () => {
    /** Remplace la scène par une doublure qui note seulement qu'on l'arrête, et rend cette note. */
    function doublerLaScene() {
      const arreter = vi.fn<SceneDemo['arreter']>()
      vi.mocked(creerSceneDemo).mockReturnValueOnce({ arreter })
      return arreter
    }

    it('démarre la scène sur la toile de la vue', () => {
      doublerLaScene()
      const vue = mount(VueBombes)

      expect(creerSceneDemo).toHaveBeenCalledWith(vue.get('canvas').element)
    })

    it('arrête la scène quand on quitte le jeu', () => {
      const arreter = doublerLaScene()
      const vue = mount(VueBombes)
      expect(arreter).not.toHaveBeenCalled()

      vue.unmount()

      expect(arreter).toHaveBeenCalledTimes(1)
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
      const vue = mount(VueBombes)
      await nextTick()

      expect(vue.text()).toContain("L'affichage 3D n'a pas pu démarrer.")
      expect(vue.text()).toContain(
        "Vérifie que l'accélération matérielle est activée dans ton navigateur.",
      )
      expect(vue.find('canvas').exists()).toBe(false)
    })

    it("garde le lien de retour à l'accueil", async () => {
      const vue = mount(VueBombes)
      await nextTick()

      expect(vue.get('a[href="#/"]').text()).toBe("Retour à l'accueil")
    })
  })
})
