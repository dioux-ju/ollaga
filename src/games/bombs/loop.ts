// Le temps du jeu.
//
// L'écran se rafraîchit à son propre rythme : 60 fois par seconde sur un écran courant, 144 sur
// un écran rapide, et pas toujours régulièrement. Les règles, elles, avancent par pas de durée
// fixe, pour que la partie soit exactement la même chez tout le monde. Ce fichier fait le lien :
// - `createFixedTimestep` convertit le temps réellement écoulé en un nombre de pas à jouer ;
// - `startLoop` appelle une fonction à chaque image de l'écran.

/**
 * Marge d'arrondi, en pas. Les nombres à virgule ne tombent pas toujours juste : sur un écran à
 * 144 images par seconde, la douzième image trouve 0,9999999999999996 pas en réserve au lieu
 * de 1. Sans marge, ce pas-là serait joué une image trop tard.
 */
const ROUNDING_MARGIN = 1e-9

/** Convertit du temps écoulé en pas de simulation, et se souvient de ce qui reste. */
export interface FixedTimestep {
  /** Ajoute du temps écoulé (secondes) ; rend le nombre de pas de simulation à jouer maintenant. */
  add(seconds: number): number
  /** Part du pas suivant déjà écoulée, de 0 à 1 : sert à lisser l'image entre deux pas. */
  fraction(): number
}

/**
 * Crée le compteur de pas fixes.
 *
 * @param tickDuration durée d'un pas de simulation, en secondes
 * @param maxTicksPerFrame nombre de pas qu'on accepte de jouer d'un coup. Après une longue
 *   absence (onglet en arrière-plan, machine qui peine), on ne rattrape pas tout le retard :
 *   le surplus est oublié. Le jeu ralentit un instant au lieu de faire un bond.
 */
export function createFixedTimestep(tickDuration: number, maxTicksPerFrame: number): FixedTimestep {
  /** Le temps écoulé qui n'a pas encore été joué, compté en pas. */
  let accumulator = 0

  return {
    add(seconds) {
      // Un temps négatif ou invalide (NaN) ne compte pas. Écrit ainsi, le test écarte les deux.
      if (!(seconds > 0)) return 0

      accumulator += seconds / tickDuration
      const ticks = Math.floor(accumulator + ROUNDING_MARGIN)

      if (ticks > maxTicksPerFrame) {
        accumulator = 0
        return maxTicksPerFrame
      }

      // Avec la marge, on a pu jouer un pas un rien trop tôt : le reste ne descend pas sous 0.
      accumulator = Math.max(0, accumulator - ticks)
      return ticks
    },

    fraction() {
      return accumulator
    },
  }
}

/** Ce que la boucle offre à celui qui l'a démarrée. */
export interface Loop {
  /** Arrête la boucle. Peut être appelée deux fois. */
  stop(): void
}

/**
 * Appelle `onFrame` à chaque image de l'écran, avec le temps écoulé depuis la précédente.
 *
 * @param onFrame reçoit ce temps en secondes ; la première image annonce 0
 */
export function startLoop(onFrame: (seconds: number) => void): Loop {
  /** Instant de l'image précédente, en millisecondes. Nul tant qu'aucune image n'est passée. */
  let previousTime: number | null = null

  /** Identifiant de l'image demandée au navigateur : il sert à annuler la demande. */
  let requestId = 0

  let stopped = false

  /** Le navigateur appelle cette fonction juste avant de rafraîchir l'écran. */
  function frame(time: number): void {
    // Une image déjà partie peut encore arriver après l'arrêt : on l'ignore.
    if (stopped) return

    const seconds = previousTime === null ? 0 : (time - previousTime) / 1000
    previousTime = time

    // On demande l'image suivante avant d'appeler le jeu : s'il arrête la boucle pendant son
    // tour, c'est bien cette demande-là qui sera annulée.
    requestId = requestAnimationFrame(frame)
    onFrame(seconds)
  }

  requestId = requestAnimationFrame(frame)

  return {
    stop() {
      if (stopped) return
      stopped = true
      cancelAnimationFrame(requestId)
    },
  }
}
