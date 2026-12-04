// Registre des jeux d'Ollaga : la liste de ce qu'on peut lancer depuis l'accueil.
//
// Ajouter un jeu, c'est ajouter une entrée ici. Chaque jeu vit dans son dossier (src/games/bombs/
// pour le jeu de bombes) et n'est téléchargé par le navigateur qu'au moment où quelqu'un l'ouvre.
// Le dossier porte un nom anglais, comme tout le code. L'identifiant, lui, se lit dans l'adresse
// de la page : il reste en français.
import type { Component } from 'vue'

/** Ce que l'application a besoin de savoir d'un jeu pour le proposer et le lancer. */
export interface DescriptionJeu {
  /** Identifiant utilisé dans l'adresse (`#/bombes`) : minuscules, chiffres et tirets seulement. */
  id: string
  /** Nom affiché sur l'accueil. */
  nom: string
  /** Une phrase ou deux pour donner envie, affichées sur l'accueil. */
  description: string
  /**
   * Télécharge le jeu et donne son composant racine.
   *
   * Doit être écrit avec `import()` : c'est cette forme qui dit à Vite de ranger le jeu
   * dans un fichier à part (un « morceau »), que la page d'accueil ne télécharge pas.
   */
  charger: () => Promise<{ default: Component }>
}

/** Tous les jeux, dans l'ordre où l'accueil les présente. */
export const JEUX: readonly DescriptionJeu[] = [
  {
    id: 'bombes',
    nom: 'Bombes', // nom de travail
    description: 'Pose des bombes, casse les blocs, sois le dernier debout. De 1 à 4 joueurs.',
    charger: () => import('./bombs/views/BombsView.vue'),
  },
]
