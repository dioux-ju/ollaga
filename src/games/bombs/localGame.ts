// Le jeu en local : une partie jouée sur cet ordinateur, sans réseau.
//
// C'est le fichier de branchement. La simulation connaît les règles et ne dessine rien ; le
// rendu dessine et ne connaît aucune règle ; le clavier et la boucle d'images ne savent rien du
// jeu. Ici, on crée ces pièces et on les relie : à chaque image, on joue les pas de simulation
// dus avec la commande du clavier et celles des bots, puis on demande le dessin.
import { createFixedTimestep, startLoop } from './loop'
import { listenToKeyboard } from './keyboard'
import { createGameScene } from './rendering/gameScene'
import { SLOTS, type Slot } from './simulation/arena'
import { fillBotCommands } from './simulation/bots'
import type { Direction } from './simulation/movement'
import { advance, createMatch, describeState, type Command } from './simulation/match'
import {
  TICK_DURATION,
  MAX_TICKS_PER_FRAME,
  GRID_SIZES,
  DEFAULT_GRID_SIZE,
  RESULT_DISPLAY_TICKS,
} from './simulation/settings'
import { createSummary, refreshSummary, type MatchSummary } from './summary'

/** La place du joueur de cet ordinateur : la première. Les bots prennent les suivantes. */
const LOCAL_SLOT: Slot = 1

/** Le plus grand nombre de bots : toutes les places, sauf celle du joueur. */
const MAX_BOT_COUNT = SLOTS.length - 1

/** Ce que le jeu offre à celui qui l'a démarré. */
export interface LocalGame {
  /** Arrête le jeu et rend au navigateur tout ce qu'il occupait. Peut être appelée deux fois. */
  stop(): void
}

/**
 * Crochet posé sur `window.__ollaga.game`, en développement seulement (absent du site en ligne).
 * Il sert à vérifier le jeu depuis la console du navigateur, à des positions exactes.
 */
export interface GameHook {
  /** L'état de la partie, en texte (voir `describeState`). */
  state(): string
  /** Fige ou relance le temps. */
  pause(paused: boolean): void
  /**
   * Joue `ticks` pas d'un coup, avec cette direction tenue (ou aucune). Avec `bomb`, une bombe
   * est demandée au premier pas, comme une pression d'Espace.
   */
  advance(ticks: number, direction?: Direction | null, bomb?: boolean): void
  /**
   * Abandonne la partie en cours et en démarre une neuve ; avec une graine, sur ce terrain-là.
   * Avec `botCount` (de 0 à 3), ce nombre de bots occupe les places suivantes ; 0 donne un
   * entraînement, seul sur le terrain. Ce nombre est gardé pour les parties d'après. Une valeur
   * qui n'est pas un nombre est ignorée.
   */
  restart(seed?: number, botCount?: number): void
}

/**
 * Tire la graine d'une partie : un entier de 32 bits.
 *
 * C'est le seul endroit où le jeu se sert de `Math.random`, et il est hors de la simulation.
 * Une fois la graine choisie, tout le reste de la partie en découle, sans autre tirage au sort.
 */
function randomSeed(): number {
  return Math.floor(Math.random() * 0x100000000)
}

/**
 * Démarre une partie locale sur la toile donnée.
 * Lève une erreur si la 3D ne peut pas démarrer.
 *
 * @param canvas la toile où dessiner
 * @param onSummary appelée avec un résumé neuf chaque fois que quelque chose y change : c'est
 *   par là, et seulement par là, que la page apprend ce qui se passe dans la partie
 */
export function startLocalGame(
  canvas: HTMLCanvasElement,
  onSummary?: (summary: MatchSummary) => void,
): LocalGame {
  /**
   * Le nombre de bots des parties : trois, un par coin restant. C'est provisoire : la salle
   * d'attente laissera l'hôte en décider. D'ici là, seul le crochet de développement le change.
   */
  let botCount = MAX_BOT_COUNT

  /**
   * Crée une partie neuve : le joueur à la première place, les bots aux suivantes.
   *
   * @param seed la graine du terrain ; sans elle, on en tire une au hasard
   */
  const createLocalMatch = (seed: number = randomSeed()) =>
    createMatch({
      ...GRID_SIZES[DEFAULT_GRID_SIZE],
      slots: SLOTS.slice(0, 1 + botCount),
      bots: SLOTS.slice(1, 1 + botCount),
      seed,
    })

  /** Une liste neuve des positions actuelles des joueurs. */
  const copyPositions = () => state.players.map((player) => ({ x: player.x, y: player.y }))

  // La partie en cours. Ce n'est pas une constante : une partie neuve la remplace à la relance.
  let state = createLocalMatch()

  // La scène d'abord : elle seule peut échouer (pas de 3D sur cette machine). Si elle échoue,
  // ni le clavier ni la boucle n'ont été mis en route, et il n'y a rien à arrêter.
  const scene = createGameScene(canvas, state)
  const keyboard = listenToKeyboard()
  const timestep = createFixedTimestep(TICK_DURATION, MAX_TICKS_PER_FRAME)

  /**
   * La position de chaque joueur juste avant le dernier pas joué. Entre deux pas, le dessin
   * place le joueur quelque part entre cette position et sa position actuelle : c'est ce qui
   * rend le mouvement fluide sur un écran qui affiche plus de 60 images par seconde.
   * Le tableau est créé une fois par partie, à la taille de ses joueurs, puis réécrit sur place.
   */
  let previous = copyPositions()

  /** Recopie la position actuelle de chaque joueur dans `previous`. */
  function savePositions(): void {
    state.players.forEach((player, index) => {
      const position = previous[index]
      if (position === undefined) return
      position.x = player.x
      position.y = player.y
    })
  }

  /**
   * Nombre de pas comptés par la boucle depuis que la partie a son résultat. Pendant ce temps
   * la partie est figée : c'est l'arrêt sur image, le temps de lire le résultat.
   */
  let resultTicks = 0

  /**
   * Les commandes du pas à jouer, une par joueur, dans l'ordre de `state.players` : celle du
   * clavier au premier rang, celles des bots aux suivants. La liste est gardée d'un pas à l'autre
   * et réécrite sur place.
   */
  const commands: Command[] = []

  /**
   * Joue un pas de la partie. C'est le seul endroit qui appelle `advance` : la boucle d'images
   * et le crochet de développement passent tous les deux par ici, et font donc jouer les bots de
   * la même façon.
   *
   * @param command ce que demande le joueur de cet ordinateur pour ce pas
   */
  function playTick(command: Command): void {
    commands[0] = command
    // Les bots décident en regardant la partie telle qu'elle est avant ce pas.
    fillBotCommands(state, commands)
    advance(state, commands)
  }

  /**
   * Abandonne la partie en cours et en démarre une neuve ; avec une graine, sur ce terrain-là.
   *
   * @param count le nombre de bots voulu, de 0 à 3 ; sans lui, ou si ce n'est pas un nombre,
   *   celui de la partie d'avant
   */
  function restart(seed?: number, count?: number): void {
    if (count !== undefined && Number.isFinite(count)) {
      botCount = Math.min(Math.max(Math.round(count), 0), MAX_BOT_COUNT)
    }
    state = createLocalMatch(seed)
    // Aucune commande de l'ancienne partie ne passe dans la neuve.
    commands.length = 0
    resultTicks = 0
    // Les positions d'avant repartent des départs. Sans cela, la première image ferait glisser
    // le joueur depuis l'endroit où il a été éliminé jusqu'à son coin. La liste est refaite : le
    // nombre de joueurs a pu changer.
    previous = copyPositions()
  }

  /**
   * Le résumé de la partie pour la page : le chrono, les bonus du joueur, l'issue. Un seul
   * objet, réécrit sur place ; la page n'en reçoit que des copies.
   */
  const summary = createSummary()

  /** Vrai quand le temps est figé (par le crochet de développement). */
  let paused = false

  const loop = startLoop((seconds) => {
    // En pause, le temps écoulé n'est pas compté : rien ne sera rattrapé à la reprise.
    const ticks = paused ? 0 : timestep.add(seconds)

    for (let i = 0; i < ticks; i++) {
      // La commande est lue à chaque pas, même quand elle ne servira pas : une frappe d'Espace
      // faite pendant l'affichage du résultat est ainsi consommée, et ne pose pas de bombe au
      // premier pas de la partie suivante.
      const command = keyboard.readCommand()
      // Les positions d'avant sont recopiées à chaque pas, elles aussi : pendant l'arrêt sur
      // image, elles rejoignent les positions actuelles, et le dessin ne bouge plus.
      savePositions()

      if (state.result !== null) {
        // La partie est finie : on compte ce pas au lieu de le jouer. Au bout de 3 secondes,
        // une partie neuve démarre.
        resultTicks += 1
        if (resultTicks >= RESULT_DISPLAY_TICKS) restart()
        continue
      }

      playTick(command)
    }

    // La page n'est prévenue que si une valeur affichée a changé : une fois par seconde pour le
    // chrono, et quand le joueur ramasse un bonus. Elle reçoit une copie neuve : Vue repère
    // qu'un objet a été remplacé, pas qu'il a été réécrit.
    if (refreshSummary(summary, state, LOCAL_SLOT)) onSummary?.({ ...summary })

    // La fraction dit où on en est entre le dernier pas joué et le suivant. En pause, on
    // dessine l'état exact (fraction 1 : le joueur est à sa position actuelle).
    scene.draw(state, previous, paused ? 1 : timestep.fraction())
  })

  if (import.meta.env.DEV) {
    const hook: GameHook = {
      state() {
        return describeState(state)
      },
      pause(value) {
        paused = value
      },
      advance(ticks, direction = null, bomb = false) {
        // Cette avance ne relance jamais la partie d'elle-même : une vérification pas à pas ne
        // change pas de partie sans qu'on le demande. Une fois le résultat tombé, elle n'a plus
        // d'effet.
        // La commande donnée est celle du joueur local ; les bots, eux, jouent comme d'habitude.
        for (let i = 0; i < ticks; i++) playTick({ direction, bomb: bomb && i === 0 })
        // La position d'avant rejoint la position actuelle : la prochaine image montre
        // exactement l'état, sans glissement entre deux positions.
        savePositions()
      },
      restart,
    }
    window.__ollaga ??= { activeScenes: 0 }
    window.__ollaga.game = hook
  }

  let stopped = false

  return {
    stop() {
      if (stopped) return
      stopped = true

      loop.stop()
      keyboard.stop()
      scene.stop()
      if (import.meta.env.DEV) delete window.__ollaga?.game
    },
  }
}
