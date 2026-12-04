// L'état d'une partie, et la fonction qui la fait avancer d'un pas.
//
// L'état est un objet simple (nombres, chaînes, tableaux) : il se convertit en JSON tel quel,
// ce qui servira à l'envoyer aux invités. Tout ce qui fait la partie est dedans ; rien n'est
// gardé ailleurs. Il n'est jamais réactif : Vue n'a pas à le surveiller 60 fois par seconde.
import { deplacer, type Direction } from './deplacement'
import { DUREE_PAS, VITESSE_BASE } from './reglages'
import { PILIER, caseEn, creerTerrain, departDeLaPlace, type Place, type Terrain } from './terrain'

/** Un joueur dans la partie. */
export interface Joueur {
  /** Sa place dans la salle, de 1 à 4 : son coin de départ et la couleur de son casque. */
  place: Place
  /** Sa position, en cases. */
  x: number
  y: number
  /** La direction vers laquelle il est tourné. */
  regard: Direction
}

/** Ce qu'un joueur demande pour un pas : une direction, ou rien. */
export interface Commande {
  direction: Direction | null
}

/** Tout ce qu'il faut pour décrire une partie à un instant donné. */
export interface EtatPartie {
  /** Nombre de pas joués depuis le début : l'horloge de la partie. */
  pas: number
  terrain: Terrain
  joueurs: Joueur[]
}

/** Distance que parcourt un joueur en un pas, en cases. */
const DISTANCE_PAR_PAS = VITESSE_BASE * DUREE_PAS

/**
 * Crée une partie prête à démarrer : le terrain, et chaque joueur sur le départ de sa place.
 *
 * @param options la taille de la grille, et les places occupées (une par joueur)
 */
export function creerPartie(options: {
  largeur: number
  hauteur: number
  places: Place[]
}): EtatPartie {
  const terrain = creerTerrain(options.largeur, options.hauteur)
  const joueurs = options.places.map((place): Joueur => {
    const depart = departDeLaPlace(terrain, place)
    return { place, x: depart.x, y: depart.y, regard: 'bas' }
  })
  return { pas: 0, terrain, joueurs }
}

/**
 * Fait avancer la partie d'un pas. L'état est modifié sur place : on ne recopie pas toute la
 * partie 60 fois par seconde.
 *
 * @param etat la partie à faire avancer
 * @param commandes la commande de chaque joueur, dans l'ordre de `etat.joueurs` ; une commande
 *   absente vaut « rien »
 */
export function avancer(etat: EtatPartie, commandes: ReadonlyArray<Commande>): void {
  etat.joueurs.forEach((joueur, rang) => {
    const direction = commandes[rang]?.direction ?? null
    if (direction === null) return

    // Le joueur se tourne vers la direction demandée, même s'il est bloqué.
    joueur.regard = direction
    const position = deplacer(etat.terrain, joueur, direction, DISTANCE_PAR_PAS)
    joueur.x = position.x
    joueur.y = position.y
  })
  etat.pas += 1
}

/**
 * Décrit la partie en texte, pour les tests et pour le débogage dans le navigateur.
 *
 * Première ligne : le numéro du pas. Puis la grille, une ligne par rangée : `.` pour une case
 * libre, `#` pour un pilier, le numéro de sa place là où se tient un joueur. Puis une ligne
 * par joueur, avec sa position exacte.
 */
export function decrireEtat(etat: EtatPartie): string {
  const { terrain, joueurs } = etat
  const lignes = [`pas ${etat.pas}`]

  for (let y = 0; y < terrain.hauteur; y++) {
    let rangee = ''
    for (let x = 0; x < terrain.largeur; x++) {
      const joueur = joueurs.find((j) => Math.round(j.x) === x && Math.round(j.y) === y)
      if (joueur) rangee += joueur.place
      else rangee += caseEn(terrain, x, y) === PILIER ? '#' : '.'
    }
    lignes.push(rangee)
  }

  for (const joueur of joueurs) {
    const x = joueur.x.toFixed(2)
    const y = joueur.y.toFixed(2)
    lignes.push(`joueur ${joueur.place} : x=${x} y=${y} regard=${joueur.regard}`)
  }

  return lignes.join('\n')
}
