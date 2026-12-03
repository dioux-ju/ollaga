// Composable : fait vivre la scène de démonstration tant que la vue est affichée.
// C'est le pont entre Vue (qui sait quand la vue apparaît et disparaît) et la scène Three.js
// (qui ne connaît pas Vue).
import { onBeforeUnmount, onMounted, readonly, ref, type Ref, type ShallowRef } from 'vue'

import { creerSceneDemo, type SceneDemo } from '@/jeux/bombes/rendu/sceneDemo'

/**
 * Démarre la scène de démonstration sur la toile quand la vue apparaît, et l'arrête quand
 * la vue disparaît.
 *
 * @param toile la balise canvas de la vue (elle n'existe qu'une fois la vue affichée)
 * @returns `erreur` : nul tant que tout va bien, sinon le conseil à afficher au joueur
 */
export function useSceneDemo(toile: Readonly<ShallowRef<HTMLCanvasElement | null>>): {
  erreur: Readonly<Ref<string | null>>
} {
  const erreur = ref<string | null>(null)

  // Variable ordinaire, et surtout pas un ref : la scène contient des objets Three.js, que Vue
  // n'a aucune raison de surveiller. Les rendre réactifs coûterait cher à chaque image.
  let scene: SceneDemo | null = null

  onMounted(() => {
    // La toile est toujours là au montage ; ce test rassure seulement TypeScript.
    if (toile.value === null) return

    try {
      scene = creerSceneDemo(toile.value)
    } catch (cause) {
      // On garde la cause dans la console : le message affiché au joueur ne la donne pas.
      console.error("La scène 3D n'a pas pu démarrer :", cause)
      erreur.value = "Vérifie que l'accélération matérielle est activée dans ton navigateur."
    }
  })

  // Quand la vue disparaît (retour à l'accueil, changement de jeu), on arrête la scène :
  // sans cela elle continuerait de tourner et d'occuper la carte graphique, sans être visible.
  onBeforeUnmount(() => {
    scene?.arreter()
  })

  return { erreur: readonly(erreur) }
}
