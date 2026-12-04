// Le clavier : traduit les touches tenues en une commande pour le jeu.
//
// Le jeu ne réagit pas aux événements du clavier au moment où ils arrivent. Il demande, à chaque
// pas de simulation, « quelle direction veut le joueur maintenant ? ». Ce fichier tient donc à
// jour la liste des touches tenues, et répond à cette question.
import type { Direction } from './simulation/movement'
import type { Command } from './simulation/match'

/**
 * La direction commandée par chaque touche de jeu.
 *
 * Les touches sont désignées par leur position sur le clavier (`code`), pas par la lettre
 * qu'elles portent : `KeyW` est la touche en haut à gauche des lettres, marquée Z sur un clavier
 * français et W sur un clavier américain. Les joueurs ont ainsi « ZQSD » ou « WASD » sous les
 * mêmes doigts, sans réglage.
 */
const DIRECTION_BY_KEY: ReadonlyMap<string, Direction> = new Map([
  ['ArrowUp', 'up'],
  ['KeyW', 'up'],
  ['ArrowDown', 'down'],
  ['KeyS', 'down'],
  ['ArrowLeft', 'left'],
  ['KeyA', 'left'],
  ['ArrowRight', 'right'],
  ['KeyD', 'right'],
])

/** Ce que le clavier offre à celui qui l'écoute. */
export interface Keyboard {
  /** La commande du moment : la direction de la dernière touche encore tenue, ou rien. */
  readCommand(): Command
  /** Cesse d'écouter les touches. Peut être appelée deux fois. */
  stop(): void
}

/** Écoute les touches de jeu sur la fenêtre. */
export function listenToKeyboard(): Keyboard {
  /**
   * Les touches de jeu tenues, dans l'ordre où elles ont été enfoncées. La dernière l'emporte ;
   * quand on la relâche, la précédente reprend la main sans qu'on ait à la presser de nouveau.
   */
  const heldKeys: string[] = []

  function onKeyDown(event: KeyboardEvent): void {
    if (!DIRECTION_BY_KEY.has(event.code)) return

    // Avec Ctrl, Alt ou Meta, c'est un raccourci du navigateur (Alt + flèche gauche : page
    // précédente). Le jeu n'y touche pas.
    if (event.ctrlKey || event.altKey || event.metaKey) return

    // La touche est pour le jeu : on annule ce que le navigateur en aurait fait (une flèche
    // fait défiler la page). C'est vrai aussi pour les répétitions d'une touche tenue.
    event.preventDefault()

    // Une touche tenue renvoie le même événement en rafale : elle garde sa place dans la liste.
    if (!heldKeys.includes(event.code)) heldKeys.push(event.code)
  }

  function onKeyUp(event: KeyboardEvent): void {
    const index = heldKeys.indexOf(event.code)
    if (index !== -1) heldKeys.splice(index, 1)
  }

  /**
   * Quand la fenêtre perd le focus (Alt + Tab, clic ailleurs), le navigateur ne nous prévient
   * plus des touches relâchées. On les considère toutes relâchées : sans cela, le joueur
   * continuerait de courir tout seul au retour.
   */
  function releaseAll(): void {
    heldKeys.length = 0
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', releaseAll)

  return {
    readCommand() {
      const last = heldKeys[heldKeys.length - 1]
      if (last === undefined) return { direction: null }
      return { direction: DIRECTION_BY_KEY.get(last) ?? null }
    },

    stop() {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', releaseAll)
    },
  }
}
