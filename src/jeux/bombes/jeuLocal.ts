// Le jeu en local : une partie jouée sur cet ordinateur, sans réseau.
//
// C'est le fichier de branchement. La simulation connaît les règles et ne dessine rien ; le
// rendu dessine et ne connaît aucune règle ; le clavier et la boucle d'images ne savent rien du
// jeu. Ici, on crée ces pièces et on les relie : à chaque image, on joue les pas de simulation
// dus avec la commande du clavier, puis on demande le dessin.
import { creerPasFixe, demarrerBoucle } from './boucle'
import { ecouterClavier } from './clavier'
import { creerSceneJeu } from './rendu/sceneJeu'
import type { Direction } from './simulation/deplacement'
import { avancer, creerPartie, decrireEtat } from './simulation/partie'
import {
  DUREE_PAS,
  PAS_MAX_PAR_IMAGE,
  TAILLES_GRILLE,
  TAILLE_PAR_DEFAUT,
} from './simulation/reglages'

/** Ce que le jeu offre à celui qui l'a démarré. */
export interface JeuLocal {
  /** Arrête le jeu et rend au navigateur tout ce qu'il occupait. Peut être appelée deux fois. */
  arreter(): void
}

/**
 * Crochet posé sur `window.__ollaga.jeu`, en développement seulement (absent du site en ligne).
 * Il sert à vérifier le jeu depuis la console du navigateur, à des positions exactes.
 */
export interface CrochetJeu {
  /** L'état de la partie, en texte (voir `decrireEtat`). */
  etat(): string
  /** Fige ou relance le temps. */
  pause(enPause: boolean): void
  /** Joue `pas` pas d'un coup, avec cette direction tenue (ou aucune). */
  avancer(pas: number, direction?: Direction | null): void
}

/**
 * Démarre une partie locale sur la toile donnée.
 * Lève une erreur si la 3D ne peut pas démarrer.
 */
export function demarrerJeuLocal(toile: HTMLCanvasElement): JeuLocal {
  // Un seul joueur pour l'instant, à la place 1 : le coin en haut à gauche.
  const etat = creerPartie({ ...TAILLES_GRILLE[TAILLE_PAR_DEFAUT], places: [1] })

  // La scène d'abord : elle seule peut échouer (pas de 3D sur cette machine). Si elle échoue,
  // ni le clavier ni la boucle n'ont été mis en route, et il n'y a rien à arrêter.
  const scene = creerSceneJeu(toile, etat)
  const clavier = ecouterClavier()
  const pasFixe = creerPasFixe(DUREE_PAS, PAS_MAX_PAR_IMAGE)

  /**
   * La position de chaque joueur juste avant le dernier pas joué. Entre deux pas, le dessin
   * place le joueur quelque part entre cette position et sa position actuelle : c'est ce qui
   * rend le mouvement fluide sur un écran qui affiche plus de 60 images par seconde.
   * Le tableau est créé une fois, puis réécrit sur place.
   */
  const avant = etat.joueurs.map((joueur) => ({ x: joueur.x, y: joueur.y }))

  /** Recopie la position actuelle de chaque joueur dans `avant`. */
  function noterPositions(): void {
    etat.joueurs.forEach((joueur, rang) => {
      const position = avant[rang]
      if (position === undefined) return
      position.x = joueur.x
      position.y = joueur.y
    })
  }

  /** Vrai quand le temps est figé (par le crochet de développement). */
  let enPause = false

  const boucle = demarrerBoucle((secondes) => {
    // En pause, le temps écoulé n'est pas compté : rien ne sera rattrapé à la reprise.
    const pas = enPause ? 0 : pasFixe.ajouter(secondes)

    for (let i = 0; i < pas; i++) {
      noterPositions()
      avancer(etat, [clavier.lireCommande()])
    }

    // La fraction dit où on en est entre le dernier pas joué et le suivant. En pause, on
    // dessine l'état exact (fraction 1 : le joueur est à sa position actuelle).
    scene.dessiner(etat, avant, enPause ? 1 : pasFixe.fraction())
  })

  if (import.meta.env.DEV) {
    const crochet: CrochetJeu = {
      etat() {
        return decrireEtat(etat)
      },
      pause(valeur) {
        enPause = valeur
      },
      avancer(pas, direction = null) {
        for (let i = 0; i < pas; i++) avancer(etat, [{ direction }])
        // La position d'avant rejoint la position actuelle : la prochaine image montre
        // exactement l'état, sans glissement entre deux positions.
        noterPositions()
      },
    }
    window.__ollaga ??= { scenesActives: 0 }
    window.__ollaga.jeu = crochet
  }

  let arrete = false

  return {
    arreter() {
      if (arrete) return
      arrete = true

      boucle.arreter()
      clavier.arreter()
      scene.arreter()
      if (import.meta.env.DEV) delete window.__ollaga?.jeu
    },
  }
}
