// La scène du jeu : le terrain et les joueurs, dessinés en 3D d'après l'état de la partie.
//
// Ce fichier ne connaît pas Vue et n'applique aucune règle : il lit l'état et le dessine.
// Il ne lance aucune boucle non plus : il dessine quand on le lui demande (`dessiner`), et
// quand la place disponible change.
//
// Repère : la case (x, y) du terrain est au point (x, 0, y) du monde. Une case mesure 1.
// L'axe Y du monde est la hauteur ; l'axe Z pointe vers le bas de l'écran.
import {
  AmbientLight,
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from 'three'

import type { Direction } from '../simulation/deplacement'
import type { EtatPartie, Joueur } from '../simulation/partie'
import { MUR, PILIER, caseEn, type Place, type Position } from '../simulation/terrain'
import { CHAMP_VERTICAL, HAUTEUR_MUR, cadrerTerrain } from './cadrage'

/**
 * Densité de pixels maximale. Les écrans très fins (téléphones, portables récents) annoncent 3
 * ou plus : dessiner à cette finesse coûte cher à la carte graphique pour un gain invisible.
 */
const DENSITE_MAX = 2

/** Couleur du fond de la scène : la même que le fond du site (--fond dans base.css). */
const COULEUR_FOND = 0x16141c

/** Les deux teintes du sol, posées en damier pour qu'on distingue les cases. */
const COULEUR_SOL_CLAIR = 0x4b4763
const COULEUR_SOL_FONCE = 0x413d57

/** Couleur des piliers, les obstacles indestructibles posés une case sur deux. */
const COULEUR_PILIER = 0xa7a2ba

/** Couleur du mur d'enceinte. */
const COULEUR_MUR = 0x77728c

/** Hauteur d'un pilier, en cases. Plus bas que le mur : il cache moins la case de derrière. */
const HAUTEUR_PILIER = 0.7

/** Côté d'un pilier, en cases. Un peu moins qu'une case, pour qu'on voie le sol autour. */
const COTE_PILIER = 0.9

/** Couleur du casque selon la place du joueur : rouge, bleu, vert, jaune. */
const COULEURS_CASQUES: Record<Place, number> = {
  1: 0xe2533a,
  2: 0x3a8be2,
  3: 0x4fb85a,
  4: 0xe8c33a,
}

/** Couleur du corps des joueurs, la même pour tous. */
const COULEUR_CORPS = 0xdad6e4

/** Couleur de la visière, la barre sombre qui montre où le joueur regarde. */
const COULEUR_VISIERE = 0x1b1924

/** Rayon du corps d'un joueur, en cases. */
const RAYON_CORPS = 0.28

/** Hauteur du corps d'un joueur, en cases. Le casque se pose dessus. */
const HAUTEUR_CORPS = 0.42

/** Rayon du casque, en cases. Un peu plus large que le corps, qu'il dépasse comme un rebord. */
const RAYON_CASQUE = 0.33

/**
 * De combien tourner un joueur, vu de dessus, pour qu'il regarde dans chaque direction.
 * Sans rotation, il regarde vers le bas de l'écran.
 */
const ANGLE_DU_REGARD: Record<Direction, number> = {
  bas: 0,
  droite: Math.PI / 2,
  haut: Math.PI,
  gauche: -Math.PI / 2,
}

/** Ce que la scène offre à celui qui l'a créée. */
export interface SceneJeu {
  /**
   * Dessine une image. Chaque joueur est placé entre sa position d'avant et celle de l'état.
   *
   * Le jeu avance par pas fixes, alors que l'écran se rafraîchit à son propre rythme : une image
   * tombe presque toujours entre deux pas. `fraction` dit où on en est entre les deux
   * (0 : à la position d'avant ; 1 : à celle de l'état), pour que le mouvement reste fluide.
   */
  dessiner(etat: EtatPartie, avant: ReadonlyArray<Position>, fraction: number): void

  /** Rend au navigateur tout ce que la scène occupait. Peut être appelée deux fois. */
  arreter(): void
}

/**
 * Crochet de vérification, en développement seulement : tient le compte des scènes en vie.
 * Il permet de vérifier depuis la console qu'aucune scène ne survit quand on quitte le jeu.
 */
function compterScenes(variation: 1 | -1): void {
  window.__ollaga ??= { scenesActives: 0 }
  window.__ollaga.scenesActives += variation
}

/**
 * Pose la même forme sur plusieurs cases, en un seul objet.
 *
 * Chaque objet de la scène coûte un « ordre de dessin » envoyé à la carte graphique, et c'est
 * surtout le nombre d'ordres qui pèse. Avec un objet par case, le terrain en demanderait plus
 * de deux cents ; avec des copies groupées, trois suffisent : le sol, les piliers, le mur.
 */
function creerCopies(
  geometrie: BufferGeometry,
  matiere: Material,
  cases: ReadonlyArray<Position>,
): InstancedMesh {
  const copies = new InstancedMesh(geometrie, matiere, cases.length)
  // Une matrice dit où poser une copie. On réutilise la même pour les remplir toutes.
  const emplacement = new Matrix4()
  cases.forEach((position, rang) => {
    copies.setMatrixAt(rang, emplacement.makeTranslation(position.x, 0, position.y))
  })
  return copies
}

/**
 * Crée la scène du jeu sur la toile donnée, d'après l'état de départ de la partie.
 * Lève une erreur si le navigateur ne peut pas fournir d'affichage 3D.
 */
export function creerSceneJeu(toile: HTMLCanvasElement, etat: EtatPartie): SceneJeu {
  // Le moteur de rendu : c'est lui qui parle à la carte graphique et dessine sur la toile.
  // Il est créé en premier parce que c'est la seule ligne qui peut échouer (pas d'accélération
  // matérielle, par exemple) : à ce moment-là, rien d'autre n'existe qu'il faudrait défaire.
  const rendu = new WebGLRenderer({ canvas: toile, antialias: true })

  // La scène : le « monde » qui contient les objets et les lumières.
  const scene = new Scene()
  scene.background = new Color(COULEUR_FOND)

  // La caméra. Sa position et ses proportions sont réglées par le cadrage, dès que la taille de
  // l'image est connue. Elle dessine ce qui se trouve entre 1 et 1000 cases devant elle.
  const camera = new PerspectiveCamera(CHAMP_VERTICAL, 1, 1, 1000)

  // La mémoire de la carte graphique n'est pas libérée toute seule comme celle de JavaScript.
  // On note ici chaque forme et chaque matière créée, pour tout rendre quand la scène s'arrête.
  const aLiberer: Array<{ dispose(): void }> = []

  /** Note une ressource à libérer à l'arrêt, et la rend telle quelle. */
  function garder<Ressource extends { dispose(): void }>(ressource: Ressource): Ressource {
    aLiberer.push(ressource)
    return ressource
  }

  // --- Le terrain ---

  const { terrain } = etat

  // On parcourt la grille et son pourtour une seule fois, en rangeant chaque case selon ce
  // qu'on y dessine. Hors de la grille, `caseEn` répond « mur » : c'est le mur d'enceinte.
  const dalles: Position[] = []
  const piliers: Position[] = []
  const murs: Position[] = []
  for (let y = -1; y <= terrain.hauteur; y++) {
    for (let x = -1; x <= terrain.largeur; x++) {
      const contenu = caseEn(terrain, x, y)
      if (contenu === MUR) {
        murs.push({ x, y })
      } else {
        dalles.push({ x, y })
        if (contenu === PILIER) piliers.push({ x, y })
      }
    }
  }

  // Les matières sont « mates » (Lambert) : c'est le calcul d'éclairage le moins cher, et il
  // suffit pour des formes simples aux couleurs unies.

  // Le sol : une dalle carrée par case, couchée à plat. La matière est blanche, et chaque copie
  // reçoit sa propre teinte, qui s'y multiplie.
  const geometrieDalle = garder(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2))
  const matiereSol = garder(new MeshLambertMaterial())
  const sol = garder(creerCopies(geometrieDalle, matiereSol, dalles))
  const teinte = new Color()
  dalles.forEach(({ x, y }, rang) => {
    const clair = (x + y) % 2 === 0
    sol.setColorAt(rang, teinte.setHex(clair ? COULEUR_SOL_CLAIR : COULEUR_SOL_FONCE))
  })
  scene.add(sol)

  // Les piliers et le mur : des pavés. `translate` remonte la forme d'une demi-hauteur, pour
  // qu'elle soit posée sur le sol au lieu d'être à moitié enfoncée dedans.
  const geometriePilier = garder(new BoxGeometry(COTE_PILIER, HAUTEUR_PILIER, COTE_PILIER))
  geometriePilier.translate(0, HAUTEUR_PILIER / 2, 0)
  const matierePilier = garder(new MeshLambertMaterial({ color: COULEUR_PILIER }))
  scene.add(garder(creerCopies(geometriePilier, matierePilier, piliers)))

  const geometrieMur = garder(new BoxGeometry(1, HAUTEUR_MUR, 1))
  geometrieMur.translate(0, HAUTEUR_MUR / 2, 0)
  const matiereMur = garder(new MeshLambertMaterial({ color: COULEUR_MUR }))
  scene.add(garder(creerCopies(geometrieMur, matiereMur, murs)))

  // --- Les joueurs ---

  // Un joueur est fait de trois formes simples : un corps (cylindre), un casque (la moitié haute
  // d'une sphère, posée sur le corps) et une visière (une barre sombre sur l'avant). Les formes
  // sont partagées entre les joueurs ; seule la matière du casque change, pour la couleur.
  const geometrieCorps = garder(new CylinderGeometry(RAYON_CORPS, RAYON_CORPS, HAUTEUR_CORPS, 16))
  geometrieCorps.translate(0, HAUTEUR_CORPS / 2, 0)

  // Les deux derniers nombres découpent la sphère du sommet jusqu'à l'équateur : un dôme.
  const geometrieCasque = garder(
    new SphereGeometry(RAYON_CASQUE, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  )
  geometrieCasque.translate(0, HAUTEUR_CORPS, 0)

  // La visière traverse l'avant du casque et en dépasse un peu. Elle est sur le casque, et pas
  // sur le corps, pour rester visible d'en haut quelle que soit la direction du regard. Elle est
  // du côté des Z positifs : le bas de l'écran, là où regarde un joueur au repos.
  const geometrieVisiere = garder(new BoxGeometry(0.36, 0.14, 0.2))
  geometrieVisiere.translate(0, HAUTEUR_CORPS + 0.13, RAYON_CASQUE - 0.08)

  const matiereCorps = garder(new MeshLambertMaterial({ color: COULEUR_CORPS }))
  const matiereVisiere = garder(new MeshLambertMaterial({ color: COULEUR_VISIERE }))

  // Un groupe par joueur : déplacer ou tourner le groupe déplace ses trois formes ensemble.
  const pions = etat.joueurs.map((joueur) => {
    const matiereCasque = garder(new MeshLambertMaterial({ color: COULEURS_CASQUES[joueur.place] }))
    const pion = new Group()
    pion.add(
      new Mesh(geometrieCorps, matiereCorps),
      new Mesh(geometrieCasque, matiereCasque),
      new Mesh(geometrieVisiere, matiereVisiere),
    )
    scene.add(pion)
    return pion
  })

  /** Place chaque joueur entre sa position d'avant et sa position actuelle, et le tourne. */
  function placerJoueurs(
    joueurs: ReadonlyArray<Joueur>,
    avant: ReadonlyArray<Position>,
    fraction: number,
  ): void {
    joueurs.forEach((joueur, rang) => {
      const pion = pions[rang]
      if (!pion) return
      // Sans position d'avant, le joueur est dessiné là où il est.
      const depart = avant[rang] ?? joueur
      pion.position.set(
        depart.x + (joueur.x - depart.x) * fraction,
        0,
        depart.y + (joueur.y - depart.y) * fraction,
      )
      pion.rotation.y = ANGLE_DU_REGARD[joueur.regard]
    })
  }
  placerJoueurs(etat.joueurs, etat.joueurs, 1)

  // --- Les lumières ---

  // Deux lumières, et aucune ombre portée : une d'ambiance pour qu'aucune face ne soit noire,
  // une directionnelle (comme un soleil) pour donner du relief. Une lumière directionnelle
  // éclaire depuis sa position vers l'origine, et seule cette direction compte : ici, d'en
  // haut, un peu de la gauche et du côté de la caméra.
  scene.add(new AmbientLight(0xffffff, 1.5))
  const soleil = new DirectionalLight(0xffffff, 2.5)
  soleil.position.set(-3, 10, 6)
  scene.add(soleil)

  // --- La taille de l'image ---

  /**
   * Ajuste l'image à la place disponible, donnée en pixels CSS.
   * Le nombre de pixels réellement dessinés vaut cette taille multipliée par la densité de l'écran.
   */
  function ajusterTaille(largeur: number, hauteur: number): void {
    // Une zone sans surface (vue masquée) donnerait un rapport largeur/hauteur absurde.
    if (largeur === 0 || hauteur === 0) return

    // La densité de pixels de l'écran peut changer en cours de route (zoom du navigateur, par
    // exemple) : on la relit à chaque ajustement. On ne la règle que si elle a changé, parce que
    // ce réglage recrée toute la surface de dessin.
    const densite = Math.min(window.devicePixelRatio, DENSITE_MAX)
    if (densite !== rendu.getPixelRatio()) rendu.setPixelRatio(densite)

    // « false » : on ne touche pas au style de la toile, c'est le CSS qui décide de sa taille
    // à l'écran. On règle seulement le nombre de pixels réellement dessinés.
    rendu.setSize(largeur, hauteur, false)

    // La forme de l'image a changé : la caméra recule ou avance pour que le terrain tienne.
    cadrerTerrain(camera, terrain.largeur, terrain.hauteur, largeur / hauteur)

    // Changer la taille efface la toile : on redessine tout de suite pour éviter un clignotement.
    rendu.render(scene, camera)
  }

  // On observe le parent de la toile plutôt que la fenêtre : la scène suit la place qu'on lui
  // donne, quelle qu'en soit la cause. L'observateur prévient aussi une première fois dès le
  // branchement, ce qui règle la taille de départ.
  const observateur = new ResizeObserver((entrees) => {
    const zone = entrees[0]?.contentRect
    if (zone) ajusterTaille(zone.width, zone.height)
  })
  if (toile.parentElement) observateur.observe(toile.parentElement)

  if (import.meta.env.DEV) compterScenes(1)

  let arretee = false

  return {
    dessiner(etatActuel, avant, fraction) {
      placerJoueurs(etatActuel.joueurs, avant, fraction)
      rendu.render(scene, camera)
    },

    arreter() {
      if (arretee) return
      arretee = true

      observateur.disconnect()
      for (const ressource of aLiberer) ressource.dispose()
      rendu.dispose()

      // Un navigateur n'accorde qu'un petit nombre d'affichages 3D en même temps (une quinzaine).
      // On rend le nôtre tout de suite, sans attendre que le navigateur fasse le ménage.
      rendu.forceContextLoss()

      if (import.meta.env.DEV) compterScenes(-1)
    },
  }
}
