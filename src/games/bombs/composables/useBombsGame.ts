// Composable : fait vivre le jeu de bombes tant que la vue est affichée.
// C'est le pont entre Vue (qui sait quand la vue apparaît et disparaît) et le jeu (qui ne
// connaît pas Vue).
import {
  onBeforeUnmount,
  onMounted,
  readonly,
  ref,
  shallowReadonly,
  shallowRef,
  type Ref,
  type ShallowRef,
} from 'vue'

import { startLocalGame, type LocalGame } from '@/games/bombs/localGame'
import { type MatchSummary } from '@/games/bombs/summary'

/**
 * Démarre le jeu sur la toile quand la vue apparaît, et l'arrête quand la vue disparaît.
 *
 * @param canvas la balise canvas de la vue (elle n'existe qu'une fois la vue affichée)
 * @returns `error` : nul tant que tout va bien, sinon le conseil à afficher au joueur ;
 *   `summary` : le résumé de la partie en cours, nul tant que le jeu n'a rien envoyé
 */
export function useBombsGame(canvas: Readonly<ShallowRef<HTMLCanvasElement | null>>): {
  error: Readonly<Ref<string | null>>
  /** Le résumé de la partie en cours ; null tant que le jeu n'a rien envoyé. */
  summary: Readonly<ShallowRef<MatchSummary | null>>
} {
  const error = ref<string | null>(null)

  // Le seul morceau de la partie que Vue connaît. Le jeu envoie un objet neuf à chaque
  // changement : il suffit de surveiller le remplacement de l'objet (shallowRef), pas son
  // contenu.
  const summary = shallowRef<MatchSummary | null>(null)

  // Variable ordinaire, et surtout pas un ref : le jeu contient des objets Three.js et l'état de
  // la partie, que Vue n'a aucune raison de surveiller. Les rendre réactifs coûterait cher à
  // chaque image.
  let game: LocalGame | null = null

  onMounted(() => {
    // La toile est toujours là au montage ; ce test rassure seulement TypeScript.
    if (canvas.value === null) return

    try {
      game = startLocalGame(canvas.value, (fresh) => {
        summary.value = fresh
      })
    } catch (cause) {
      // On garde la cause dans la console : le message affiché au joueur ne la donne pas.
      console.error("Le jeu n'a pas pu démarrer :", cause)
      error.value = "Vérifie que l'accélération matérielle est activée dans ton navigateur."
    }
  })

  // Quand la vue disparaît (retour à l'accueil, changement de jeu), on arrête le jeu : sans
  // cela il continuerait d'occuper la carte graphique, sans être visible.
  onBeforeUnmount(() => {
    game?.stop()
  })

  return { error: readonly(error), summary: shallowReadonly(summary) }
}
