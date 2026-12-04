// Le temps du jeu.
//
// L'écran se rafraîchit à son propre rythme : 60 fois par seconde sur un écran courant, 144 sur
// un écran rapide, et pas toujours régulièrement. Les règles, elles, avancent par pas de durée
// fixe, pour que la partie soit exactement la même chez tout le monde. Ce fichier fait le lien :
// - `creerPasFixe` convertit le temps réellement écoulé en un nombre de pas à jouer ;
// - `demarrerBoucle` appelle une fonction à chaque image de l'écran.

/**
 * Marge d'arrondi, en pas. Les nombres à virgule ne tombent pas toujours juste : sur un écran à
 * 144 images par seconde, la douzième image trouve 0,9999999999999996 pas en réserve au lieu
 * de 1. Sans marge, ce pas-là serait joué une image trop tard.
 */
const MARGE_ARRONDI = 1e-9

/** Convertit du temps écoulé en pas de simulation, et se souvient de ce qui reste. */
export interface PasFixe {
  /** Ajoute du temps écoulé (secondes) ; rend le nombre de pas de simulation à jouer maintenant. */
  ajouter(secondes: number): number
  /** Part du pas suivant déjà écoulée, de 0 à 1 : sert à lisser l'image entre deux pas. */
  fraction(): number
}

/**
 * Crée le compteur de pas fixes.
 *
 * @param dureePas durée d'un pas de simulation, en secondes
 * @param pasMaxParImage nombre de pas qu'on accepte de jouer d'un coup. Après une longue
 *   absence (onglet en arrière-plan, machine qui peine), on ne rattrape pas tout le retard :
 *   le surplus est oublié. Le jeu ralentit un instant au lieu de faire un bond.
 */
export function creerPasFixe(dureePas: number, pasMaxParImage: number): PasFixe {
  /** Le temps écoulé qui n'a pas encore été joué, compté en pas. */
  let reserve = 0

  return {
    ajouter(secondes) {
      // Un temps négatif ou invalide (NaN) ne compte pas. Écrit ainsi, le test écarte les deux.
      if (!(secondes > 0)) return 0

      reserve += secondes / dureePas
      const pas = Math.floor(reserve + MARGE_ARRONDI)

      if (pas > pasMaxParImage) {
        reserve = 0
        return pasMaxParImage
      }

      // Avec la marge, on a pu jouer un pas un rien trop tôt : le reste ne descend pas sous 0.
      reserve = Math.max(0, reserve - pas)
      return pas
    },

    fraction() {
      return reserve
    },
  }
}

/** Ce que la boucle offre à celui qui l'a démarrée. */
export interface Boucle {
  /** Arrête la boucle. Peut être appelée deux fois. */
  arreter(): void
}

/**
 * Appelle `surImage` à chaque image de l'écran, avec le temps écoulé depuis la précédente.
 *
 * @param surImage reçoit ce temps en secondes ; la première image annonce 0
 */
export function demarrerBoucle(surImage: (secondes: number) => void): Boucle {
  /** Instant de l'image précédente, en millisecondes. Nul tant qu'aucune image n'est passée. */
  let instantPrecedent: number | null = null

  /** Identifiant de l'image demandée au navigateur : il sert à annuler la demande. */
  let demande = 0

  let arretee = false

  /** Le navigateur appelle cette fonction juste avant de rafraîchir l'écran. */
  function image(instant: number): void {
    // Une image déjà partie peut encore arriver après l'arrêt : on l'ignore.
    if (arretee) return

    const secondes = instantPrecedent === null ? 0 : (instant - instantPrecedent) / 1000
    instantPrecedent = instant

    // On demande l'image suivante avant d'appeler le jeu : s'il arrête la boucle pendant son
    // tour, c'est bien cette demande-là qui sera annulée.
    demande = requestAnimationFrame(image)
    surImage(secondes)
  }

  demande = requestAnimationFrame(image)

  return {
    arreter() {
      if (arretee) return
      arretee = true
      cancelAnimationFrame(demande)
    },
  }
}
