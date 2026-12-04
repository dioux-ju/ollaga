// Chargement d'un jeu à la demande, et compte rendu de ce qui s'est passé.
//
// Trois issues possibles, que la vue traduit en trois affichages : le jeu est prêt,
// l'identifiant ne correspond à aucun jeu, ou le téléchargement a échoué.
import type { Component } from 'vue'

import { GAMES, type GameDescription } from './index'

/** Comment le chargement d'un jeu s'est terminé. */
export type LoadResult =
  | {
      status: 'ready'
      /** Le composant racine du jeu, à afficher. */
      component: Component
    }
  | { status: 'notFound' }
  | { status: 'error' }

/**
 * Cherche un jeu dans le registre et le télécharge.
 *
 * Ne lève jamais d'erreur : un échec devient le résultat `error`, pour que la vue puisse
 * l'expliquer au joueur. Le cas typique : un onglet resté ouvert pendant une mise en ligne.
 * Les fichiers du jeu portent un nom qui change à chaque version ; l'onglet demande alors
 * un fichier qui n'existe plus sur le serveur.
 *
 * @param id Identifiant du jeu, tel que lu dans l'adresse.
 * @param games Registre où chercher ; celui de l'application par défaut (les tests en passent un faux).
 */
export async function loadGame(
  id: string,
  games: readonly GameDescription[] = GAMES,
): Promise<LoadResult> {
  const game = games.find((candidate) => candidate.id === id)
  if (!game) return { status: 'notFound' }

  try {
    const module = await game.load()
    return { status: 'ready', component: module.default }
  } catch (error) {
    // On garde une trace : sans elle, une vraie panne du jeu passerait pour un souci de réseau.
    console.error(`Chargement du jeu « ${id} » impossible :`, error)
    return { status: 'error' }
  }
}
