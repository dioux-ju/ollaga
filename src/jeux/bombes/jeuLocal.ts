// Le jeu en local : une partie jouée sur cet ordinateur, sans réseau.
//
// C'est le fichier de branchement. D'un côté la simulation, qui connaît les règles et ne dessine
// rien ; de l'autre le rendu, qui dessine et ne connaît aucune règle. Ici, on crée l'une et
// l'autre et on les relie. Pour l'instant : une partie, et son image.
import { creerSceneJeu } from './rendu/sceneJeu'
import { creerPartie } from './simulation/partie'
import { TAILLES_GRILLE, TAILLE_PAR_DEFAUT } from './simulation/reglages'

/** Ce que le jeu offre à celui qui l'a démarré. */
export interface JeuLocal {
  /** Arrête le jeu et rend au navigateur tout ce qu'il occupait. */
  arreter(): void
}

/**
 * Démarre une partie locale sur la toile donnée.
 * Lève une erreur si la 3D ne peut pas démarrer.
 */
export function demarrerJeuLocal(toile: HTMLCanvasElement): JeuLocal {
  // Un seul joueur pour l'instant, à la place 1 : le coin en haut à gauche.
  const etat = creerPartie({ ...TAILLES_GRILLE[TAILLE_PAR_DEFAUT], places: [1] })
  const scene = creerSceneJeu(toile, etat)

  // Rien ne bouge encore : les positions « d'avant » sont celles de l'état lui-même.
  scene.dessiner(etat, etat.joueurs, 1)

  return {
    arreter() {
      scene.arreter()
    },
  }
}
