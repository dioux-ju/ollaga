// Scène de démonstration : un cube éclairé qui tourne.
// Elle ne sert pas au jeu. Elle prouve trois choses avant qu'on construise dessus :
// Three.js démarre, l'image suit la taille de la fenêtre, et tout est rendu au navigateur
// quand on quitte le jeu. Elle sera remplacée par le vrai terrain à l'étape 2.
//
// Ce fichier ne connaît pas Vue : il reçoit une toile et dessine dessus.
import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three'

/** Vitesse de rotation du cube, en radians par seconde (un tour complet en dix secondes environ). */
const VITESSE_ROTATION = 0.6

/**
 * Densité de pixels maximale. Les écrans très fins (téléphones, portables récents) annoncent 3
 * ou plus : dessiner à cette finesse coûte cher à la carte graphique pour un gain invisible.
 */
const DENSITE_MAX = 2

/** Couleur du fond de la scène : la même que le fond du site (--fond dans base.css). */
const COULEUR_FOND = 0x16141c

/** Couleur du cube : l'accent du site (--accent dans base.css). */
const COULEUR_CUBE = 0xe2533a

/** Ce que la scène offre à celui qui l'a créée. */
export interface SceneDemo {
  /** Arrête l'animation et rend au navigateur tout ce que la scène occupait. */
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
 * Crée la scène de démonstration et lance son animation sur la toile donnée.
 * Lève une erreur si le navigateur ne peut pas fournir d'affichage 3D.
 */
export function creerSceneDemo(toile: HTMLCanvasElement): SceneDemo {
  // Le moteur de rendu : c'est lui qui parle à la carte graphique et dessine sur la toile.
  // C'est aussi la seule ligne qui peut échouer (pas d'accélération matérielle, par exemple).
  const rendu = new WebGLRenderer({ canvas: toile, antialias: true })

  // La scène : le « monde » qui contient les objets et les lumières.
  const scene = new Scene()
  scene.background = new Color(COULEUR_FOND)

  // La caméra : le point de vue. 50° d'angle de vue, placée en hauteur et tournée vers le centre.
  // Le rapport largeur/hauteur (1 ici) est réglé juste après, dès que la taille est connue.
  const camera = new PerspectiveCamera(50, 1, 0.1, 100)
  camera.position.set(3, 3, 5)
  camera.lookAt(0, 0, 0)

  // Le cube : une forme (géométrie) habillée d'une matière qui réagit à la lumière.
  const geometrie = new BoxGeometry(1.5, 1.5, 1.5)
  const matiere = new MeshStandardMaterial({ color: COULEUR_CUBE })
  const cube = new Mesh(geometrie, matiere)
  scene.add(cube)

  // Deux lumières : une d'ambiance pour qu'aucune face ne soit noire,
  // une directionnelle (comme un soleil) pour donner du relief.
  scene.add(new AmbientLight(0xffffff, 1))
  const soleil = new DirectionalLight(0xffffff, 3)
  soleil.position.set(4, 6, 3)
  scene.add(soleil)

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
    camera.aspect = largeur / hauteur
    camera.updateProjectionMatrix()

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

  /** Instant de l'image précédente, en millisecondes. Nul tant qu'aucune image n'a été dessinée. */
  let instantPrecedent: number | null = null

  // La boucle d'animation : le navigateur appelle cette fonction avant chaque rafraîchissement
  // de l'écran (60 fois par seconde sur un écran courant, 144 sur un écran rapide).
  rendu.setAnimationLoop((instant) => {
    // On fait tourner le cube d'après le temps réellement écoulé, pas d'après le nombre
    // d'images : sinon il tournerait plus de deux fois plus vite sur un écran à 144 Hz.
    const secondesEcoulees = instantPrecedent === null ? 0 : (instant - instantPrecedent) / 1000
    instantPrecedent = instant

    cube.rotation.y += VITESSE_ROTATION * secondesEcoulees
    rendu.render(scene, camera)
  })

  if (import.meta.env.DEV) compterScenes(1)

  return {
    arreter() {
      rendu.setAnimationLoop(null)
      observateur.disconnect()

      // La mémoire de la carte graphique n'est pas libérée toute seule comme celle de
      // JavaScript : il faut rendre chaque ressource explicitement.
      geometrie.dispose()
      matiere.dispose()
      rendu.dispose()

      // Un navigateur n'accorde qu'un petit nombre d'affichages 3D en même temps (une quinzaine).
      // On rend le nôtre tout de suite, sans attendre que le navigateur fasse le ménage.
      rendu.forceContextLoss()

      if (import.meta.env.DEV) compterScenes(-1)
    },
  }
}
