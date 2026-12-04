// Lecture de l'adresse de la page.
//
// Ollaga n'a pas de routeur : la page à afficher est décrite par le « fragment » de l'URL,
// c'est-à-dire ce qui suit le « # » (exemple : https://…/ollaga/#/bombes).
// Changer de fragment ne recharge pas la page, et GitHub Pages n'a rien à savoir de nos adresses.
//
// Ce fichier ne contient que des fonctions pures : même entrée, même sortie, aucun effet ailleurs.
// La version réactive, branchée sur le navigateur, est dans composables/useAddress.ts.

/** Ce que l'adresse demande d'afficher. */
export type Address =
  | { page: 'home' }
  | {
      page: 'game'
      /** Identifiant du jeu demandé, en minuscules. Rien ne garantit qu'un tel jeu existe. */
      game: string
    }

/** Fragment qui mène à l'accueil. */
export const HOME_ADDRESS = '#/'

/**
 * Traduit le fragment de l'URL en page à afficher.
 *
 * Seul le premier segment compte pour l'instant (`#/bombes/XXXX` → jeu « bombes ») ;
 * le code de salle, qui viendra en second, sera lu à l'étape 6.
 *
 * Le fragment n'est volontairement jamais décodé : `decodeURIComponent` lève une erreur
 * sur une entrée mal formée, et un identifiant inconnu sera de toute façon « introuvable »
 * dans le registre des jeux.
 *
 * @param fragment La valeur de `location.hash`, « # » compris (ou une chaîne vide).
 */
export function readAddress(fragment: string): Address {
  // On retire le « # » et les « / » qui le suivent, puis on garde ce qui précède le « / » suivant.
  const path = fragment.replace(/^#\/*/, '')
  const game = (path.split('/')[0] ?? '').toLowerCase()

  return game === '' ? { page: 'home' } : { page: 'game', game }
}

/**
 * Construit le fragment qui mène à un jeu : l'inverse de `readAddress`.
 *
 * @param game Identifiant du jeu, tel qu'il figure dans le registre.
 */
export function gameAddress(game: string): string {
  return `#/${game}`
}
