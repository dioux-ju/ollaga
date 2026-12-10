// La scène du jeu : le terrain, les blocs, les joueurs, les bombes, les flammes et les bonus,
// dessinés en 3D d'après l'état de la partie.
//
// Ce fichier ne connaît pas Vue et n'applique aucune règle : il lit l'état et le dessine.
// Il ne lance aucune boucle non plus : il dessine quand on le lui demande (`draw`), et
// quand la place disponible change.
//
// Repère : la case (x, y) du terrain est au point (x, 0, y) du monde. Une case mesure 1.
// L'axe Y du monde est la hauteur ; l'axe Z pointe vers le bas de l'écran.
import {
  AmbientLight,
  BoxGeometry,
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from 'three'

import type { Bomb } from '../simulation/bombs'
import type { Flame } from '../simulation/blast'
import { FLAME_TICKS } from '../simulation/settings'
import type { Direction } from '../simulation/movement'
import type { MatchState, Player } from '../simulation/match'
import type { PowerUp, PowerUpKind } from '../simulation/powerUps'
import {
  WALL,
  PILLAR,
  BLOCK,
  SLOTS,
  tileAt,
  type Arena,
  type Slot,
  type Position,
} from '../simulation/arena'
import { VERTICAL_FOV, WALL_HEIGHT, frameArena } from './framing'
import { createDynamicInstances, createInstances, placeInstances } from './instances'

/**
 * Densité de pixels maximale. Les écrans très fins (téléphones, portables récents) annoncent 3
 * ou plus : dessiner à cette finesse coûte cher à la carte graphique pour un gain invisible.
 */
const MAX_PIXEL_RATIO = 2

/** Couleur du fond de la scène : la même que le fond du site (--background dans base.css). */
const BACKGROUND_COLOR = 0x16141c

/** Les deux teintes du sol, posées en damier pour qu'on distingue les cases. */
const FLOOR_COLOR_LIGHT = 0x4b4763
const FLOOR_COLOR_DARK = 0x413d57

/** Couleur des piliers, les obstacles indestructibles posés une case sur deux. */
const PILLAR_COLOR = 0xa7a2ba

/** Couleur du mur d'enceinte. */
const WALL_COLOR = 0x77728c

/** Hauteur d'un pilier, en cases. Plus bas que le mur : il cache moins la case de derrière. */
const PILLAR_HEIGHT = 0.7

/** Côté d'un pilier, en cases. Un peu moins qu'une case, pour qu'on voie le sol autour. */
const PILLAR_SIDE = 0.9

/** Couleur des blocs cassables : un brun de bois, pour trancher sur le gris des piliers. */
const BLOCK_COLOR = 0x8a623c

/** Hauteur d'un bloc, en cases. Un peu plus bas qu'un pilier : il a l'air moins solide. */
const BLOCK_HEIGHT = 0.6

/** Côté d'un bloc, en cases. Comme un pilier : on voit le sol autour. */
const BLOCK_SIDE = 0.9

/** Couleur du casque selon la place du joueur : rouge, bleu, vert, jaune. */
const HELMET_COLORS: Record<Slot, number> = {
  1: 0xe2533a,
  2: 0x3a8be2,
  3: 0x4fb85a,
  4: 0xe8c33a,
}

/** Couleur du corps des joueurs, la même pour tous. */
const BODY_COLOR = 0xdad6e4

/** Couleur de la visière, la barre sombre qui montre où le joueur regarde. */
const VISOR_COLOR = 0x1b1924

/** Rayon du corps d'un joueur, en cases. */
const BODY_RADIUS = 0.28

/** Hauteur du corps d'un joueur, en cases. Le casque se pose dessus. */
const BODY_HEIGHT = 0.42

/** Rayon du casque, en cases. Un peu plus large que le corps, qu'il dépasse comme un rebord. */
const HELMET_RADIUS = 0.33

/** Couleur des bombes : presque noire, pour trancher sur le sol. */
const BOMB_COLOR = 0x17151e

/** Rayon d'une bombe, en cases. */
const BOMB_RADIUS = 0.3

/** Le battement d'une bombe : de combien sa taille varie autour de la normale (0,08 : ± 8 %). */
const BOMB_PULSE = 0.08

/** Durée d'un battement, en pas de simulation (24 pas : 0,4 seconde). */
const BOMB_PULSE_TICKS = 24

/** Couleur des flammes : un orange vif, la seule couleur chaude du terrain. */
const FLAME_COLOR = 0xff8a1f

/** Côté d'une flamme, en cases. Un peu moins qu'une case : on voit qu'elle tient sur une case. */
const FLAME_SIDE = 0.8

/** Hauteur d'une flamme, en cases. Plus basse qu'un pilier : elle ne cache pas ce qui l'entoure. */
const FLAME_HEIGHT = 0.4

/** Taille d'une flamme au moment de s'éteindre (1 : sa taille à l'explosion). */
const FLAME_MIN_SCALE = 0.4

/** Les trois sortes de bonus, dans l'ordre où la scène les prépare. */
const POWER_UP_KINDS: ReadonlyArray<PowerUpKind> = ['bomb', 'range', 'speed']

/** Couleur de chaque sorte de bonus : bleu pour la bombe, jaune pour la portée, vert pour la vitesse. */
const POWER_UP_COLORS: Record<PowerUpKind, number> = {
  bomb: 0x4aa3ff,
  range: 0xffd23f,
  speed: 0x5fe08a,
}

/** Demi-largeur d'un bonus, en cases. */
const POWER_UP_SIZE = 0.22

/** Hauteur de son centre au-dessus du sol, en cases : il flotte un peu. */
const POWER_UP_HEIGHT = 0.35

/**
 * De combien tourner un joueur, vu de dessus, pour qu'il regarde dans chaque direction.
 * Sans rotation, il regarde vers le bas de l'écran.
 */
const FACING_ANGLE: Record<Direction, number> = {
  down: 0,
  right: Math.PI / 2,
  up: Math.PI,
  left: -Math.PI / 2,
}

/** Ce que la scène offre à celui qui l'a créée. */
export interface GameScene {
  /**
   * Dessine une image. Chaque joueur est placé entre sa position d'avant et celle de l'état.
   *
   * Le jeu avance par pas fixes, alors que l'écran se rafraîchit à son propre rythme : une image
   * tombe presque toujours entre deux pas. `fraction` dit où on en est entre les deux
   * (0 : à la position d'avant ; 1 : à celle de l'état), pour que le mouvement reste fluide.
   */
  draw(state: MatchState, previous: ReadonlyArray<Position>, fraction: number): void

  /** Rend au navigateur tout ce que la scène occupait. Peut être appelée deux fois. */
  stop(): void
}

/**
 * Crochet de vérification, en développement seulement : tient le compte des scènes en vie.
 * Il permet de vérifier depuis la console qu'aucune scène ne survit quand on quitte le jeu.
 */
function countScenes(delta: 1 | -1): void {
  window.__ollaga ??= { activeScenes: 0 }
  window.__ollaga.activeScenes += delta
}

/**
 * La taille d'une bombe à cet instant (1 : sa taille normale). Elle « bat » : sa taille oscille
 * autour de la normale. Le battement est calculé d'après la mèche, donc d'après l'état de la
 * partie : le dessin ne lit aucune horloge, et une partie en pause montre une bombe figée.
 */
function bombScale(bomb: Bomb): number {
  return 1 + BOMB_PULSE * Math.sin((bomb.fuse / BOMB_PULSE_TICKS) * Math.PI * 2)
}

/**
 * La taille d'une flamme à cet instant : 1 à l'explosion, puis elle rétrécit régulièrement
 * jusqu'à `FLAME_MIN_SCALE` à mesure qu'elle s'éteint. Comme pour la bombe, tout vient de l'état
 * de la partie (les pas qu'il lui reste), jamais d'une horloge.
 */
function flameScale(flame: Flame): number {
  return FLAME_MIN_SCALE + (1 - FLAME_MIN_SCALE) * (flame.ticksLeft / FLAME_TICKS)
}

/**
 * Crée la scène du jeu sur la toile donnée, d'après l'état de départ de la partie.
 * Lève une erreur si le navigateur ne peut pas fournir d'affichage 3D.
 */
export function createGameScene(canvas: HTMLCanvasElement, state: MatchState): GameScene {
  // Le moteur de rendu : c'est lui qui parle à la carte graphique et dessine sur la toile.
  // Il est créé en premier parce que c'est la seule ligne qui peut échouer (pas d'accélération
  // matérielle, par exemple) : à ce moment-là, rien d'autre n'existe qu'il faudrait défaire.
  const renderer = new WebGLRenderer({ canvas, antialias: true })

  // La scène : le « monde » qui contient les objets et les lumières.
  const scene = new Scene()
  scene.background = new Color(BACKGROUND_COLOR)

  // La caméra. Sa position et ses proportions sont réglées par le cadrage, dès que la taille de
  // l'image est connue. Elle dessine ce qui se trouve entre 1 et 1000 cases devant elle.
  const camera = new PerspectiveCamera(VERTICAL_FOV, 1, 1, 1000)

  // La mémoire de la carte graphique n'est pas libérée toute seule comme celle de JavaScript.
  // On note ici chaque forme et chaque matière créée, pour tout rendre quand la scène s'arrête.
  const disposables: Array<{ dispose(): void }> = []

  /** Note une ressource à libérer à l'arrêt, et la rend telle quelle. */
  function track<Resource extends { dispose(): void }>(resource: Resource): Resource {
    disposables.push(resource)
    return resource
  }

  // --- Le terrain ---

  const { arena } = state

  // On parcourt la grille et son pourtour une seule fois, en rangeant chaque case selon ce
  // qu'on y dessine. Hors de la grille, `tileAt` répond « mur » : c'est le mur d'enceinte.
  const floorTiles: Position[] = []
  const pillars: Position[] = []
  const walls: Position[] = []
  for (let y = -1; y <= arena.height; y++) {
    for (let x = -1; x <= arena.width; x++) {
      const content = tileAt(arena, x, y)
      if (content === WALL) {
        walls.push({ x, y })
      } else {
        floorTiles.push({ x, y })
        if (content === PILLAR) pillars.push({ x, y })
      }
    }
  }

  // Les matières sont « mates » (Lambert) : c'est le calcul d'éclairage le moins cher, et il
  // suffit pour des formes simples aux couleurs unies.

  // Le sol : une dalle carrée par case, couchée à plat. La matière est blanche, et chaque copie
  // reçoit sa propre teinte, qui s'y multiplie.
  const floorTileGeometry = track(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2))
  const floorMaterial = track(new MeshLambertMaterial())
  const floor = track(createInstances(floorTileGeometry, floorMaterial, floorTiles))
  const tint = new Color()
  floorTiles.forEach(({ x, y }, index) => {
    const light = (x + y) % 2 === 0
    floor.setColorAt(index, tint.setHex(light ? FLOOR_COLOR_LIGHT : FLOOR_COLOR_DARK))
  })
  scene.add(floor)

  // Les piliers et le mur : des pavés. `translate` remonte la forme d'une demi-hauteur, pour
  // qu'elle soit posée sur le sol au lieu d'être à moitié enfoncée dedans.
  const pillarGeometry = track(new BoxGeometry(PILLAR_SIDE, PILLAR_HEIGHT, PILLAR_SIDE))
  pillarGeometry.translate(0, PILLAR_HEIGHT / 2, 0)
  const pillarMaterial = track(new MeshLambertMaterial({ color: PILLAR_COLOR }))
  scene.add(track(createInstances(pillarGeometry, pillarMaterial, pillars)))

  const wallGeometry = track(new BoxGeometry(1, WALL_HEIGHT, 1))
  wallGeometry.translate(0, WALL_HEIGHT / 2, 0)
  const wallMaterial = track(new MeshLambertMaterial({ color: WALL_COLOR }))
  scene.add(track(createInstances(wallGeometry, wallMaterial, walls)))

  // --- Les blocs ---

  // Un bloc cassable est un pavé couleur de bois, un peu plus bas qu'un pilier. Ce sont des
  // copies changeantes : les explosions en retirent, et chaque partie a les siens. La place est
  // réservée pour le pire des cas, un bloc par case. La scène suppose que la taille de la grille
  // ne change pas d'une partie à l'autre.
  const blockGeometry = track(new BoxGeometry(BLOCK_SIDE, BLOCK_HEIGHT, BLOCK_SIDE))
  blockGeometry.translate(0, BLOCK_HEIGHT / 2, 0)
  const blockMaterial = track(new MeshLambertMaterial({ color: BLOCK_COLOR }))
  const blocks = track(
    createDynamicInstances(blockGeometry, blockMaterial, arena.width * arena.height),
  )
  scene.add(blocks)

  /** Le terrain dont les blocs sont à l'écran, et leur nombre à ce moment-là. */
  let shownArena: Arena | undefined
  let shownBlockCount = 0

  /** La liste des cases qui portent un bloc. Elle est créée une fois, puis réécrite sur place. */
  const blockTiles: Position[] = []

  /**
   * Met les blocs à l'écran, seulement s'ils ont changé.
   *
   * Contrairement aux bombes et aux flammes, les blocs changent rarement : une explosion de
   * temps en temps. On compte donc les blocs du terrain à chaque image (moins de deux cents
   * nombres à lire), et on ne replace les copies que si ce nombre a changé, ou si le terrain est
   * celui d'une autre partie. Pendant une partie, un bloc ne peut que disparaître : si leur
   * nombre n'a pas bougé, aucun n'a bougé.
   */
  function placeBlocks(current: Arena): void {
    let count = 0
    for (let index = 0; index < current.tiles.length; index++) {
      if (current.tiles[index] === BLOCK) count += 1
    }
    if (current === shownArena && count === shownBlockCount) return

    blockTiles.length = 0
    for (let y = 0; y < current.height; y++) {
      for (let x = 0; x < current.width; x++) {
        if (tileAt(current, x, y) === BLOCK) blockTiles.push({ x, y })
      }
    }
    placeInstances(blocks, blockTiles)
    shownArena = current
    shownBlockCount = count
  }
  placeBlocks(arena)

  // --- Les joueurs ---

  // Un joueur est fait de trois formes simples : un corps (cylindre), un casque (la moitié haute
  // d'une sphère, posée sur le corps) et une visière (une barre sombre sur l'avant). Les formes
  // sont partagées entre les joueurs ; seule la matière du casque change, pour la couleur.
  const bodyGeometry = track(new CylinderGeometry(BODY_RADIUS, BODY_RADIUS, BODY_HEIGHT, 16))
  bodyGeometry.translate(0, BODY_HEIGHT / 2, 0)

  // Les deux derniers nombres découpent la sphère du sommet jusqu'à l'équateur : un dôme.
  const helmetGeometry = track(
    new SphereGeometry(HELMET_RADIUS, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  )
  helmetGeometry.translate(0, BODY_HEIGHT, 0)

  // La visière traverse l'avant du casque et en dépasse un peu. Elle est sur le casque, et pas
  // sur le corps, pour rester visible d'en haut quelle que soit la direction du regard. Elle est
  // du côté des Z positifs : le bas de l'écran, là où regarde un joueur au repos.
  const visorGeometry = track(new BoxGeometry(0.36, 0.14, 0.2))
  visorGeometry.translate(0, BODY_HEIGHT + 0.13, HELMET_RADIUS - 0.08)

  const bodyMaterial = track(new MeshLambertMaterial({ color: BODY_COLOR }))
  const visorMaterial = track(new MeshLambertMaterial({ color: VISOR_COLOR }))

  // Un groupe par pion : déplacer ou tourner le groupe déplace ses trois formes ensemble.
  // Les quatre pions sont créés une fois pour toutes, un par place, dans l'ordre des places :
  // celui de la place n est le n-ième de la liste. Une partie ne montre que ceux de ses joueurs
  // en vie ; le nombre de joueurs peut ainsi changer d'une partie à l'autre.
  const pawns = SLOTS.map((slot) => {
    const helmetMaterial = track(new MeshLambertMaterial({ color: HELMET_COLORS[slot] }))
    const pawn = new Group()
    pawn.add(
      new Mesh(bodyGeometry, bodyMaterial),
      new Mesh(helmetGeometry, helmetMaterial),
      new Mesh(visorGeometry, visorMaterial),
    )
    pawn.visible = false
    scene.add(pawn)
    return pawn
  })

  /** Place chaque joueur entre sa position d'avant et sa position actuelle, et le tourne. */
  function placePlayers(
    players: ReadonlyArray<Player>,
    previous: ReadonlyArray<Position>,
    fraction: number,
  ): void {
    // Tous les pions sont cachés, puis on montre ceux des joueurs en vie. Le pion d'une place
    // vide ou d'un joueur éliminé n'est pas détruit, seulement caché : il resservira tel quel.
    for (const pawn of pawns) pawn.visible = false

    players.forEach((player, index) => {
      if (!player.alive) return
      const pawn = pawns[player.slot - 1]
      if (!pawn) return
      pawn.visible = true
      // Sans position d'avant, le joueur est dessiné là où il est.
      const from = previous[index] ?? player
      pawn.position.set(
        from.x + (player.x - from.x) * fraction,
        0,
        from.y + (player.y - from.y) * fraction,
      )
      pawn.rotation.y = FACING_ANGLE[player.facing]
    })
  }
  placePlayers(state.players, state.players, 1)

  // --- Les bombes ---

  // Une bombe est une sphère sombre, remontée de son rayon pour être posée sur le sol. Ce sont
  // des copies changeantes : leur nombre et leur place suivent la partie, image après image. Il
  // ne peut pas y avoir plus de bombes que de cases, d'où la capacité.
  const bombGeometry = track(new SphereGeometry(BOMB_RADIUS, 16, 12))
  bombGeometry.translate(0, BOMB_RADIUS, 0)
  const bombMaterial = track(new MeshLambertMaterial({ color: BOMB_COLOR }))
  const bombs = track(
    createDynamicInstances(bombGeometry, bombMaterial, arena.width * arena.height),
  )
  scene.add(bombs)

  // --- Les flammes ---

  // Une flamme est un pavé bas, posé sur le sol, une par case qui brûle. Ce sont des copies
  // changeantes, comme les bombes.
  //
  // Sa matière n'est pas « mate » comme les autres. Une matière mate renvoie la lumière qu'elle
  // reçoit : sa couleur à l'écran dépend des lumières et de l'orientation de chaque face. Une
  // flamme ne reçoit pas la lumière, elle en produit. `MeshBasicMaterial` ignore les lumières et
  // montre sa couleur telle quelle, la même sur toutes les faces : la flamme a l'air de briller.
  // (Elle n'éclaire pas pour autant ce qui l'entoure : il faudrait une vraie lumière par flamme.)
  const flameGeometry = track(new BoxGeometry(FLAME_SIDE, FLAME_HEIGHT, FLAME_SIDE))
  flameGeometry.translate(0, FLAME_HEIGHT / 2, 0)
  const flameMaterial = track(new MeshBasicMaterial({ color: FLAME_COLOR }))
  const flames = track(
    createDynamicInstances(flameGeometry, flameMaterial, arena.width * arena.height),
  )
  scene.add(flames)

  // --- Les bonus ---

  // Un bonus au sol est une petite forme de couleur vive, qui flotte au-dessus de sa case. Chaque
  // sorte a sa forme et sa couleur, pour se reconnaître d'un coup d'œil : une sphère bleue pour la
  // bombe, un cône jaune pour la portée, un losange vert pour la vitesse. Aucune de ces couleurs
  // ne sert ailleurs sur le terrain, et la sphère est claire là où une vraie bombe est noire.
  // Les bonus encore cachés ne sont pas dessinés : la scène ne lit que les bonus au sol.
  const powerUpGeometries: Record<PowerUpKind, BufferGeometry> = {
    bomb: new SphereGeometry(POWER_UP_SIZE, 16, 12),
    range: new ConeGeometry(POWER_UP_SIZE, POWER_UP_SIZE * 2, 16),
    speed: new OctahedronGeometry(POWER_UP_SIZE),
  }

  // Un jeu de copies changeantes par sorte, puisque la forme et la matière diffèrent. Chacun a
  // sa liste des bonus à montrer, créée une fois puis réécrite sur place à chaque image.
  const powerUpSets = POWER_UP_KINDS.map((kind) => {
    const geometry = track(powerUpGeometries[kind].translate(0, POWER_UP_HEIGHT, 0))
    const material = track(new MeshLambertMaterial({ color: POWER_UP_COLORS[kind] }))
    const instances = track(createDynamicInstances(geometry, material, arena.width * arena.height))
    // Un nom, pour retrouver ces copies dans la scène (les tests s'en servent).
    instances.name = `power-ups-${kind}`
    scene.add(instances)
    const shown: PowerUp[] = []
    return { kind, instances, shown }
  })

  /** Range les bonus au sol par sorte, puis place les copies de chaque sorte. */
  function placePowerUps(powerUps: ReadonlyArray<PowerUp>): void {
    for (const set of powerUpSets) {
      set.shown.length = 0
      for (const powerUp of powerUps) {
        if (powerUp.kind === set.kind) set.shown.push(powerUp)
      }
      placeInstances(set.instances, set.shown)
    }
  }

  // --- Les lumières ---

  // Deux lumières, et aucune ombre portée : une d'ambiance pour qu'aucune face ne soit noire,
  // une directionnelle (comme un soleil) pour donner du relief. Une lumière directionnelle
  // éclaire depuis sa position vers l'origine, et seule cette direction compte : ici, d'en
  // haut, un peu de la gauche et du côté de la caméra.
  scene.add(new AmbientLight(0xffffff, 1.5))
  const sun = new DirectionalLight(0xffffff, 2.5)
  sun.position.set(-3, 10, 6)
  scene.add(sun)

  // --- La taille de l'image ---

  /**
   * Ajuste l'image à la place disponible, donnée en pixels CSS.
   * Le nombre de pixels réellement dessinés vaut cette taille multipliée par la densité de l'écran.
   */
  function resize(width: number, height: number): void {
    // Une zone sans surface (vue masquée) donnerait un rapport largeur/hauteur absurde.
    if (width === 0 || height === 0) return

    // La densité de pixels de l'écran peut changer en cours de route (zoom du navigateur, par
    // exemple) : on la relit à chaque ajustement. On ne la règle que si elle a changé, parce que
    // ce réglage recrée toute la surface de dessin.
    const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO)
    if (pixelRatio !== renderer.getPixelRatio()) renderer.setPixelRatio(pixelRatio)

    // « false » : on ne touche pas au style de la toile, c'est le CSS qui décide de sa taille
    // à l'écran. On règle seulement le nombre de pixels réellement dessinés.
    renderer.setSize(width, height, false)

    // La forme de l'image a changé : la caméra recule ou avance pour que le terrain tienne.
    frameArena(camera, arena.width, arena.height, width / height)

    // Changer la taille efface la toile : on redessine tout de suite pour éviter un clignotement.
    renderer.render(scene, camera)
  }

  // On observe le parent de la toile plutôt que la fenêtre : la scène suit la place qu'on lui
  // donne, quelle qu'en soit la cause. L'observateur prévient aussi une première fois dès le
  // branchement, ce qui règle la taille de départ.
  const observer = new ResizeObserver((entries) => {
    const rect = entries[0]?.contentRect
    if (rect) resize(rect.width, rect.height)
  })
  if (canvas.parentElement) observer.observe(canvas.parentElement)

  if (import.meta.env.DEV) countScenes(1)

  let stopped = false

  return {
    draw(currentState, previous, fraction) {
      placeBlocks(currentState.arena)
      placePlayers(currentState.players, previous, fraction)
      placeInstances(bombs, currentState.bombs, bombScale)
      placeInstances(flames, currentState.flames, flameScale)
      placePowerUps(currentState.powerUps)
      renderer.render(scene, camera)
    },

    stop() {
      if (stopped) return
      stopped = true

      observer.disconnect()
      for (const resource of disposables) resource.dispose()
      renderer.dispose()

      // Un navigateur n'accorde qu'un petit nombre d'affichages 3D en même temps (une quinzaine).
      // On rend le nôtre tout de suite, sans attendre que le navigateur fasse le ménage.
      renderer.forceContextLoss()

      if (import.meta.env.DEV) countScenes(-1)
    },
  }
}
