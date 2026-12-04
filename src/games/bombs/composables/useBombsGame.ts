// Composable : fait vivre le jeu de bombes tant que la vue est affichée.
// C'est le pont entre Vue (qui sait quand la vue apparaît et disparaît) et le jeu (qui ne
// connaît pas Vue).
import { onBeforeUnmount, onMounted, readonly, ref, type Ref, type ShallowRef } from 'vue'

import { demarrerJeuLocal, type JeuLocal } from '@/games/bombs/localGame'

/**
 * Démarre le jeu sur la toile quand la vue apparaît, et l'arrête quand la vue disparaît.
 *
 * @param toile la balise canvas de la vue (elle n'existe qu'une fois la vue affichée)
 * @returns `erreur` : nul tant que tout va bien, sinon le conseil à afficher au joueur
 */
export function useJeuBombes(toile: Readonly<ShallowRef<HTMLCanvasElement | null>>): {
  erreur: Readonly<Ref<string | null>>
} {
  const erreur = ref<string | null>(null)

  // Variable ordinaire, et surtout pas un ref : le jeu contient des objets Three.js et l'état de
  // la partie, que Vue n'a aucune raison de surveiller. Les rendre réactifs coûterait cher à
  // chaque image.
  let jeu: JeuLocal | null = null

  onMounted(() => {
    // La toile est toujours là au montage ; ce test rassure seulement TypeScript.
    if (toile.value === null) return

    try {
      jeu = demarrerJeuLocal(toile.value)
    } catch (cause) {
      // On garde la cause dans la console : le message affiché au joueur ne la donne pas.
      console.error("Le jeu n'a pas pu démarrer :", cause)
      erreur.value = "Vérifie que l'accélération matérielle est activée dans ton navigateur."
    }
  })

  // Quand la vue disparaît (retour à l'accueil, changement de jeu), on arrête le jeu : sans
  // cela il continuerait d'occuper la carte graphique, sans être visible.
  onBeforeUnmount(() => {
    jeu?.arreter()
  })

  return { erreur: readonly(erreur) }
}
