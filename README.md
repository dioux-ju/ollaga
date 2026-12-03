# Ollaga

Des jeux rétro à plusieurs, directement dans le navigateur. Les joueurs se connectent entre eux en
pair-à-pair, sans serveur de jeu. Projet personnel, pour jouer entre amis et pour apprendre.

Le premier jeu, un jeu de bombes de 1 à 4 joueurs, est en construction.

## Jouer

<https://dioux-ju.github.io/ollaga/>

## Lancer en local

Il faut Node 22 (22.18 ou plus récent) ou Node 24 (24.12 ou plus récent).

| Commande            | Effet                                                                 |
| ------------------- | --------------------------------------------------------------------- |
| `npm install`       | installe les dépendances (une fois)                                   |
| `npm run dev`       | lance le site en développement ; l'adresse s'affiche dans le terminal |
| `npm run test:unit` | lance les tests, et les relance à chaque modification                 |
| `npm run build`     | vérifie les types puis construit le site dans `dist/`                 |

Le site est servi sous `/ollaga/`, en local comme en ligne.

## Carte du projet

Ce qui sert à tous les jeux est dans `src/common`. Chaque jeu a son dossier dans `src/jeux` et
n'est téléchargé par le navigateur qu'au moment où on l'ouvre.

| Emplacement                                             | Rôle                                                                 |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| `src/main.ts`, `src/App.vue`                            | démarrage ; choix de la vue selon l'adresse                          |
| `src/assets/base.css`                                   | habillage minimal, couleurs du site                                  |
| `src/common/adresse.ts`                                 | lire le fragment de l'adresse (fonctions pures)                      |
| `src/common/composables/useAdresse.ts`                  | l'adresse courante, réactive                                         |
| `src/common/components/`                                | composants atomiques : des props en entrée, des événements en sortie |
| `src/common/views/`                                     | l'accueil (liste des jeux) ; le chargement d'un jeu                  |
| `src/jeux/index.ts`                                     | le registre des jeux                                                 |
| `src/jeux/chargement.ts`                                | charger un jeu et dire comment ça s'est passé                        |
| `src/jeux/bombes/views/`                                | l'écran du jeu de bombes                                             |
| `src/jeux/bombes/composables/`                          | ce qui relie les vues au reste du jeu                                |
| `src/jeux/bombes/rendu/`                                | l'affichage 3D (Three.js) ; ce dossier ne connaît pas Vue            |
| `public/spike-p2p/`                                     | le brouillon du test p2p, servi tel quel                             |
| `.github/workflows/deploy.yml`                          | construction et mise en ligne automatiques                           |
| `docs/superpowers/`                                     | la spec du jeu et le plan de chaque étape                            |
| `vite.config.ts`, `tsconfig*.json`, `eslint.config.ts`… | réglages des outils (squelette généré par create-vue)                |

Les tests sont rangés à côté du code qu'ils vérifient, dans des dossiers `__tests__`.

## Je veux changer…

- **Ajouter un jeu** : créer son dossier dans `src/jeux/`, puis l'inscrire dans `src/jeux/index.ts`.
  L'accueil et le chargement à la demande suivent tout seuls.
- **L'accueil** : `src/common/views/VueAccueil.vue`.
- **Les couleurs du site** : `src/assets/base.css`.
- **La mise en ligne** : `.github/workflows/deploy.yml`.

## Glossaire

- **Hôte** : le joueur dont le navigateur fait tourner la partie et l'envoie aux autres.
- **Morceau** (_chunk_) : un fichier JavaScript produit par la construction du site. Le navigateur
  ne télécharge un morceau que lorsqu'il en a besoin.
- **Fragment d'adresse** : la partie de l'adresse après le `#` (par exemple `#/bombes`). Elle dit
  quelle vue afficher.
- **Scène** : le monde 3D, c'est-à-dire les objets et les lumières que la caméra regarde.

Le glossaire complet est à la fin de la
[spec du jeu de bombes](docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md#glossaire).

## Documents

- [Spec du jeu de bombes](docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md) : ce que le
  jeu doit faire, et comment il est construit.
- [Plans](docs/superpowers/plans/) : un plan par étape, écrit juste avant de la commencer.

## Brouillon p2p

<https://dioux-ju.github.io/ollaga/spike-p2p/>

Un test de faisabilité de la connexion pair-à-pair : un code de salle, un carré par joueur. Il est
**jetable** et ne sert pas de base au jeu. Il reste en ligne pour refaire des essais de connexion.
