// Le clavier : traduit les touches en une commande pour le jeu.
//
// Le jeu ne réagit pas aux événements du clavier au moment où ils arrivent. Il demande, à chaque
// pas de simulation, « que veut le joueur maintenant ? ». Ce fichier garde donc en mémoire de
// quoi répondre, de deux façons :
// - une direction est un état : la touche est tenue ou ne l'est pas, on le lit quand on veut ;
// - une bombe est un événement : Espace a été frappée. La frappe peut être finie avant que le
//   jeu ne lise le clavier ; on la retient donc jusqu'à cette lecture.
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

/** La touche qui pose une bombe : la barre d'espace. */
const BOMB_KEY = 'Space'

/** Ce que le clavier offre à celui qui l'écoute. */
export interface Keyboard {
  /**
   * La commande du moment : la direction de la dernière touche encore tenue (ou rien), et une
   * demande de bombe si Espace a été pressée depuis la lecture précédente.
   *
   * Lire la commande consomme la demande de bombe : la lecture suivante ne la rendra plus.
   */
  readCommand(): Command
  /** Cesse d'écouter les touches. Peut être appelée deux fois. */
  stop(): void
}

/** Écoute les touches de jeu sur la fenêtre. */
export function listenToKeyboard(): Keyboard {
  /**
   * Les touches de direction tenues, dans l'ordre où elles ont été enfoncées. La dernière
   * l'emporte ; quand on la relâche, la précédente reprend la main sans qu'on ait à la presser
   * de nouveau.
   */
  const heldKeys: string[] = []

  /** Vrai quand Espace a été pressée et que le jeu n'a pas encore lu cette demande. */
  let bombRequested = false

  function onKeyDown(event: KeyboardEvent): void {
    // La touche Meta (Cmd sur Mac, Windows sur PC) : tant qu'elle est tenue, le navigateur ne
    // prévient plus la page quand on relâche les autres touches. On les relâche d'office.
    if (event.key === 'Meta') {
      releaseAll()
      return
    }

    const isBombKey = event.code === BOMB_KEY
    if (!isBombKey && !DIRECTION_BY_KEY.has(event.code)) return

    // Avec Ctrl, Alt ou Meta, c'est un raccourci du navigateur (Alt + flèche gauche : page
    // précédente). Le jeu n'y touche pas.
    if (event.ctrlKey || event.altKey || event.metaKey) return

    // La touche est pour le jeu : on annule ce que le navigateur en aurait fait (une flèche ou
    // Espace font défiler la page). C'est vrai aussi pour les répétitions d'une touche tenue.
    event.preventDefault()

    if (isBombKey) {
      // Une pression, une bombe : les répétitions d'une touche tenue ne redemandent rien.
      if (!event.repeat) bombRequested = true
      return
    }

    // Une touche tenue renvoie le même événement en rafale : elle garde sa place dans la liste.
    if (!heldKeys.includes(event.code)) heldKeys.push(event.code)
  }

  function onKeyUp(event: KeyboardEvent): void {
    const index = heldKeys.indexOf(event.code)
    if (index !== -1) heldKeys.splice(index, 1)
  }

  /**
   * Oublie tout : les touches tenues et la demande de bombe.
   *
   * Dans certains cas, le navigateur ne nous prévient plus des touches relâchées : la fenêtre a
   * perdu le focus (Alt + Tab, clic ailleurs), un menu contextuel s'est ouvert (clic droit), ou
   * la touche Meta est tenue. On considère alors tout relâché : sans cela, une touche resterait
   * « collée » et le joueur continuerait de courir tout seul.
   */
  function releaseAll(): void {
    heldKeys.length = 0
    bombRequested = false
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', releaseAll)
  window.addEventListener('contextmenu', releaseAll)

  return {
    readCommand() {
      const last = heldKeys[heldKeys.length - 1]
      const direction = last === undefined ? null : (DIRECTION_BY_KEY.get(last) ?? null)

      // La demande de bombe est servie une seule fois : on la lit, puis on l'oublie.
      const bomb = bombRequested
      bombRequested = false

      return { direction, bomb }
    },

    stop() {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', releaseAll)
      window.removeEventListener('contextmenu', releaseAll)
    },
  }
}
