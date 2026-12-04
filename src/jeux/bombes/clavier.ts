// Le clavier : traduit les touches tenues en une commande pour le jeu.
//
// Le jeu ne réagit pas aux événements du clavier au moment où ils arrivent. Il demande, à chaque
// pas de simulation, « quelle direction veut le joueur maintenant ? ». Ce fichier tient donc à
// jour la liste des touches tenues, et répond à cette question.
import type { Direction } from './simulation/deplacement'
import type { Commande } from './simulation/partie'

/**
 * La direction commandée par chaque touche de jeu.
 *
 * Les touches sont désignées par leur position sur le clavier (`code`), pas par la lettre
 * qu'elles portent : `KeyW` est la touche en haut à gauche des lettres, marquée Z sur un clavier
 * français et W sur un clavier américain. Les joueurs ont ainsi « ZQSD » ou « WASD » sous les
 * mêmes doigts, sans réglage.
 */
const DIRECTION_DE_LA_TOUCHE: ReadonlyMap<string, Direction> = new Map([
  ['ArrowUp', 'haut'],
  ['KeyW', 'haut'],
  ['ArrowDown', 'bas'],
  ['KeyS', 'bas'],
  ['ArrowLeft', 'gauche'],
  ['KeyA', 'gauche'],
  ['ArrowRight', 'droite'],
  ['KeyD', 'droite'],
])

/** Ce que le clavier offre à celui qui l'écoute. */
export interface Clavier {
  /** La commande du moment : la direction de la dernière touche encore tenue, ou rien. */
  lireCommande(): Commande
  /** Cesse d'écouter les touches. Peut être appelée deux fois. */
  arreter(): void
}

/** Écoute les touches de jeu sur la fenêtre. */
export function ecouterClavier(): Clavier {
  /**
   * Les touches de jeu tenues, dans l'ordre où elles ont été enfoncées. La dernière l'emporte ;
   * quand on la relâche, la précédente reprend la main sans qu'on ait à la presser de nouveau.
   */
  const tenues: string[] = []

  function surToucheEnfoncee(evenement: KeyboardEvent): void {
    if (!DIRECTION_DE_LA_TOUCHE.has(evenement.code)) return

    // Avec Ctrl, Alt ou Meta, c'est un raccourci du navigateur (Alt + flèche gauche : page
    // précédente). Le jeu n'y touche pas.
    if (evenement.ctrlKey || evenement.altKey || evenement.metaKey) return

    // La touche est pour le jeu : on annule ce que le navigateur en aurait fait (une flèche
    // fait défiler la page). C'est vrai aussi pour les répétitions d'une touche tenue.
    evenement.preventDefault()

    // Une touche tenue renvoie le même événement en rafale : elle garde sa place dans la liste.
    if (!tenues.includes(evenement.code)) tenues.push(evenement.code)
  }

  function surToucheRelachee(evenement: KeyboardEvent): void {
    const rang = tenues.indexOf(evenement.code)
    if (rang !== -1) tenues.splice(rang, 1)
  }

  /**
   * Quand la fenêtre perd le focus (Alt + Tab, clic ailleurs), le navigateur ne nous prévient
   * plus des touches relâchées. On les considère toutes relâchées : sans cela, le joueur
   * continuerait de courir tout seul au retour.
   */
  function toutRelacher(): void {
    tenues.length = 0
  }

  window.addEventListener('keydown', surToucheEnfoncee)
  window.addEventListener('keyup', surToucheRelachee)
  window.addEventListener('blur', toutRelacher)

  return {
    lireCommande() {
      const derniere = tenues[tenues.length - 1]
      if (derniere === undefined) return { direction: null }
      return { direction: DIRECTION_DE_LA_TOUCHE.get(derniere) ?? null }
    },

    arreter() {
      window.removeEventListener('keydown', surToucheEnfoncee)
      window.removeEventListener('keyup', surToucheRelachee)
      window.removeEventListener('blur', toutRelacher)
    },
  }
}
