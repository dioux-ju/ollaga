/// <reference types="vite/client" />

/** Numéro de version de l'application, injecté par Vite à la construction (voir vite.config.ts). */
declare const __VERSION_APP__: string

interface Window {
  /**
   * Crochets de vérification posés par le code en développement seulement (absents du site
   * en ligne). On les lit depuis la console du navigateur.
   */
  __ollaga?: {
    /** Nombre de scènes 3D actuellement en vie. Doit valoir 0 hors d'un jeu. */
    scenesActives: number
    /** Le jeu de bombes en cours : lire son état, le figer, l'avancer pas à pas. */
    jeu?: import('@/games/bombs/localGame').CrochetJeu
  }
}
