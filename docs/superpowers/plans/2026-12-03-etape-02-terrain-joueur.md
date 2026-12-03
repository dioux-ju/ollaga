# Étape 2 — Un terrain et un joueur qui s'y déplace : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> L'auteur a choisi le mode d'exécution : dans la session, lentement, une tâche à la fois, avec explications (superpowers:executing-plans).

**Goal:** En ouvrant `#/bombes`, on voit un terrain (sol, piliers, mur) dessiné avec des formes simples, et un joueur au casque rouge qu'on déplace au clavier, seul, à vitesse constante quel que soit l'écran.

**Architecture:** Trois couches qui ne se mélangent pas. La **simulation** (TypeScript pur) connaît le terrain, les règles de déplacement et l'état de la partie, et avance par pas fixes de 1/60 s. Le **rendu** (Three.js) dessine un état qu'on lui donne, sans rien décider. Entre les deux, un petit **branchement** (`jeuLocal.ts`) lit le clavier, fait avancer la simulation du bon nombre de pas à chaque image, puis demande le dessin. Vue ne voit que le démarrage, l'arrêt et une éventuelle erreur.

**Tech Stack:** Vue 3.5, TypeScript, Vite 8, Vitest (jsdom), ESLint + oxlint + Prettier, Three.js 0.187. Aucune nouvelle dépendance.

**Spec:** `docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md` (étape 2 de sa section 11 ; sections 5.1, 5.2, 5.7, 6.5, 7.1, 7.2, 7.3, 7.5, 9).

**Hors de cette étape :**
- les blocs cassables et le hasard à graine : la spec les place à l'étape 3 avec les bombes (sans bombe, des blocs enfermeraient le joueur dans trois cases) ;
- les bombes, la touche Espace, la touche Échap, les autres joueurs, les bots, le réseau, le salon, les sons ;
- le choix de la taille de grille par l'hôte (les trois tailles existent comme données, la partie utilise la taille par défaut) ;
- les modèles du donjon (étape 10) : ici, des formes simples ;
- reportés de l'étape 1 et laissés tels quels : le passage sur un écran d'une autre densité *sans* changement de taille de fenêtre (rare) ; les deux tests jugés faibles (`index.spec.ts`, « garde le pied de page »).

## Global Constraints

- Aucune dépendance ajoutée. Tout paquet nouveau serait montré à l'auteur **avant** `npm install`.
- Le dossier `simulation/` est du TypeScript pur : ni Vue, ni Three.js, ni page (`window`, `document`), ni horloge (`Date`, `performance`, minuteries), ni `Math.random`. Une règle ESLint le vérifie (tâche 1).
- L'état de la partie est fait d'objets simples, convertibles en JSON tels quels, et **n'est jamais réactif**.
- Repère : une position se compte en cases ; le centre d'une case a des coordonnées entières ; `x` grandit vers la droite, `y` vers le bas ; la case `(0, 0)` est le coin haut gauche de la zone jouable. Le mur d'enceinte est tout ce qui est hors de la grille.
- Valeurs de la spec, recopiées : 60 pas de simulation par seconde ; vitesse de base 3,5 cases par seconde ; grilles 11 × 9 (petite), 13 × 11 (classique, par défaut), 15 × 13 (grande) ; piliers sur les cases dont les deux coordonnées sont impaires ; place 1 en haut à gauche, 2 en bas à droite, 3 en haut à droite, 4 en bas à gauche ; casques rouge, bleu, vert, jaune.
- Tous les réglages de jeu vivent dans `simulation/reglages.ts`, et nulle part ailleurs.
- Les touches sont lues par leur position sur le clavier (`KeyboardEvent.code`), pas par la lettre : flèches, ou ZQSD sur un clavier français (= WASD sur un clavier américain).
- Rendu : formes simples ; pièces répétées en `InstancedMesh` ; aucune ombre calculée ; densité de pixels plafonnée à 2 ; les objets Three.js ne sont jamais réactifs.
- Tout est commenté en français : rôle du fichier en en-tête, JSDoc sur les exports. Composants atomiques sans composable.
- Tests à côté du code (`__tests__/*.spec.ts`). Chaque test est écrit et **vu échouer** avant le code qui le fait passer.
- Dépôt public : aucun secret, aucune donnée personnelle.
- Travail sur la branche `etape-02-terrain-joueur` (un envoi sur `main` met le site en ligne). Un commit par tâche, **avec l'accord de l'auteur** ; message en français terminé par `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`. Aucun `git push` sans son accord explicite.
- Après chaque tâche : explication dans la conversation (ce qui a été écrit, fichier par fichier, par où lire), mise à jour de la page d'explication privée (hors dépôt), puis arrêt.

## Review Focus

Cas que la spec implique et qui ont le plus de chances de gêner un joueur :

1. **Touche de virage pressée un peu trop tôt ou trop tard**, y compris pile entre deux couloirs → le joueur glisse dans le couloir ; il ne traverse jamais un pilier et ne sort jamais du terrain. *(tests en tâche 2 : aide au virage, promenade de 2000 pas)*
2. **La fenêtre perd le focus pendant qu'une touche est tenue** (Alt+Tab) → le joueur s'arrête ; il ne court pas tout seul au retour. Et un raccourci du navigateur (Alt+←) n'est pas avalé par le jeu. *(tests en tâche 7)*
3. **Retour sur l'onglet après une longue absence, ou image très lente** → ni saut ni rafale de pas ; et la même vitesse sur un écran à 60 ou à 144 images par seconde. *(tests en tâche 6)*
4. **Fenêtre très large ou très haute, et chacune des trois tailles de grille** → le terrain est visible en entier. *(tests en tâche 4, vérification en tâche 5)*
5. **Quitter le jeu puis y revenir, y compris quand la 3D n'a pas démarré** → plus de boucle, plus d'écouteur clavier, carte graphique libérée. *(tests en tâches 6, 7 et 8, vérification en tâche 8)*

## Fichiers

Tout est sous `src/jeux/bombes/`, sauf mention contraire.

| Fichier | Rôle |
|---|---|
| `simulation/reglages.ts` | tous les réglages de jeu (vitesse, pas de temps, tailles de grille, tolérance de virage) |
| `simulation/terrain.ts` | la grille : créer un terrain, lire une case, trouver le départ d'une place |
| `simulation/deplacement.ts` | la règle de déplacement d'un joueur, aide au virage comprise (fonction pure) |
| `simulation/partie.ts` | l'état d'une partie, la faire avancer d'un pas, la décrire en texte |
| `boucle.ts` | le temps : convertir le temps écoulé en pas fixes ; appeler une fonction à chaque image |
| `clavier.ts` | les touches enfoncées → une commande |
| `rendu/cadrage.ts` | placer la caméra pour que tout le terrain tienne à l'écran |
| `rendu/sceneJeu.ts` | la scène Three.js : sol, piliers, mur, joueurs |
| `jeuLocal.ts` | le branchement : clavier → simulation → dessin, pour une partie locale |
| `composables/useJeuBombes.ts` | lie le jeu à la vie de la vue (remplace `useSceneDemo.ts`) |
| `views/VueBombes.vue` | racine du jeu (modifiée) |
| `rendu/sceneDemo.ts`, `composables/useSceneDemo.ts` | **supprimés** (la scène de démonstration a fait son temps) |
| `eslint.config.ts`, `env.d.ts`, `vite.config.ts`, `package.json`, `README.md`, `CLAUDE.md` (racine) | règle « simulation pure » ; crochet de développement ; seuil d'avertissement ; version 0.2.0 ; carte du projet |

---

### Task 1 : Les réglages et le terrain

**Files:**
- Create: `src/jeux/bombes/simulation/reglages.ts`, `src/jeux/bombes/simulation/terrain.ts`
- Modify: `eslint.config.ts`
- Test: `src/jeux/bombes/simulation/__tests__/terrain.spec.ts`

**Interfaces:**
- Produces:

```ts
// reglages.ts
export const PAS_PAR_SECONDE = 60
export const DUREE_PAS = 1 / PAS_PAR_SECONDE // secondes
export const PAS_MAX_PAR_IMAGE = 5
export const VITESSE_BASE = 3.5 // cases par seconde
export const TOLERANCE_VIRAGE = 0.75 // cases
export const TAILLES_GRILLE = {
  petite: { largeur: 11, hauteur: 9 },
  classique: { largeur: 13, hauteur: 11 },
  grande: { largeur: 15, hauteur: 13 },
} as const
export type TailleGrille = keyof typeof TAILLES_GRILLE
export const TAILLE_PAR_DEFAUT: TailleGrille = 'classique'

// terrain.ts
export const VIDE = 0
export const MUR = 1
export const PILIER = 2
export type Case = typeof VIDE | typeof MUR | typeof PILIER
export type Place = 1 | 2 | 3 | 4
export interface Position { x: number; y: number }
export interface Terrain { largeur: number; hauteur: number; cases: Case[] } // case (x, y) à l'indice y * largeur + x
export function creerTerrain(largeur: number, hauteur: number): Terrain
export function caseEn(terrain: Terrain, x: number, y: number): Case
export function estLibre(terrain: Terrain, x: number, y: number): boolean
export function departDeLaPlace(terrain: Terrain, place: Place): Position
```

Les cases sont des nombres, pas des mots : cet état sera envoyé aux invités 30 fois par seconde à l'étape 6.

- [ ] **Step 1 : Écrire les tests du terrain**

```ts
describe('creerTerrain', () => {
  it('range une case par emplacement de la grille', () => {
    expect(creerTerrain(13, 11).cases).toHaveLength(143)
  })

  it('pose un pilier là où les deux coordonnées sont impaires, et rien ailleurs', () => {
    const terrain = creerTerrain(13, 11)
    expect(caseEn(terrain, 1, 1)).toBe(PILIER)
    expect(caseEn(terrain, 11, 9)).toBe(PILIER)
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [2, 2], [12, 10]] as const) {
      expect(caseEn(terrain, x, y)).toBe(VIDE)
    }
  })

  it.each([['petite', 20], ['classique', 30], ['grande', 42]] as const)(
    'grille %s : %i piliers',
    (taille, attendu) => {
      const { largeur, hauteur } = TAILLES_GRILLE[taille]
      expect(creerTerrain(largeur, hauteur).cases.filter((c) => c === PILIER)).toHaveLength(attendu)
    },
  )

  it('refuse une largeur ou une hauteur paire', () => {
    expect(() => creerTerrain(12, 11)).toThrow(RangeError)
    expect(() => creerTerrain(13, 10)).toThrow(RangeError)
  })
})

describe('caseEn et estLibre', () => {
  const terrain = creerTerrain(13, 11)

  it('répondent « mur » pour tout ce qui est hors de la grille', () => {
    for (const [x, y] of [[-1, 0], [13, 0], [0, -1], [0, 11]] as const) {
      expect(caseEn(terrain, x, y)).toBe(MUR)
      expect(estLibre(terrain, x, y)).toBe(false)
    }
  })

  it('ne laissent passer que les cases vides', () => {
    expect(estLibre(terrain, 0, 0)).toBe(true)
    expect(estLibre(terrain, 1, 1)).toBe(false)
  })
})

describe('departDeLaPlace', () => {
  it('met chaque place dans son coin', () => {
    const terrain = creerTerrain(13, 11)
    expect(departDeLaPlace(terrain, 1)).toEqual({ x: 0, y: 0 })
    expect(departDeLaPlace(terrain, 2)).toEqual({ x: 12, y: 10 })
    expect(departDeLaPlace(terrain, 3)).toEqual({ x: 12, y: 0 })
    expect(departDeLaPlace(terrain, 4)).toEqual({ x: 0, y: 10 })
  })
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/jeux/bombes/simulation` — Expected : FAIL, module `../terrain` introuvable.

- [ ] **Step 3 : Écrire `reglages.ts` et `terrain.ts`** selon le bloc Interfaces. Chaque réglage porte un commentaire d'une ligne : ce qu'il règle, son unité.

- [ ] **Step 4 : Les voir passer** — Run : `npx vitest run src/jeux/bombes/simulation` — Expected : PASS, 9 tests.

- [ ] **Step 5 : Ajouter la règle « simulation pure » dans `eslint.config.ts`**, après la ligne d'oxlint et avant `skipFormatting` :

```ts
  // La simulation doit donner le même résultat partout (page, test, hôte, invité) : elle n'a
  // droit ni à Vue, ni à Three.js, ni à la page, ni à l'horloge, ni au hasard du navigateur.
  {
    name: 'ollaga/simulation-pure',
    files: ['src/jeux/*/simulation/**/*.ts'],
    ignores: ['**/__tests__/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['vue', 'three', 'three/*'], message: 'La simulation reste du TypeScript pur.' }] },
      ],
      'no-restricted-globals': [
        'error',
        'window', 'document', 'navigator', 'performance', 'Date',
        'setTimeout', 'setInterval', 'requestAnimationFrame',
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Le hasard passera par une graine (étape 3).' },
      ],
    },
  },
```

- [ ] **Step 6 : Prouver que la règle mord** — ajouter provisoirement `export const essai = Math.random() + Date.now()` à la fin de `terrain.ts`. Run : `npx eslint src/jeux/bombes/simulation` — Expected : 2 erreurs (`no-restricted-properties`, `no-restricted-globals`). Retirer la ligne ; relancer — Expected : aucune erreur.

- [ ] **Step 7 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur (41 tests).

- [ ] **Step 8 : Commit (avec l'accord de l'auteur)** — Message : `Terrain : grille, piliers, départs et réglages du jeu`

---

### Task 2 : Le déplacement et l'aide au virage

**Files:**
- Create: `src/jeux/bombes/simulation/deplacement.ts`
- Test: `src/jeux/bombes/simulation/__tests__/deplacement.spec.ts`

**Interfaces:**
- Consumes: `Terrain`, `Position`, `estLibre`, `creerTerrain` (tâche 1) ; `TOLERANCE_VIRAGE`, `VITESSE_BASE`, `DUREE_PAS`.
- Produces:

```ts
export type Direction = 'haut' | 'bas' | 'gauche' | 'droite'
/** Rend la nouvelle position ; ne modifie pas celle qu'on lui donne. */
export function deplacer(
  terrain: Terrain,
  position: Position,
  direction: Direction,
  distance: number,
  tolerance: number = TOLERANCE_VIRAGE,
): Position
```

**La règle, en quatre points** (c'est elle que les tests fixent) :

1. *Invariant.* Un joueur est toujours sur une ligne ou une colonne de centres de cases : au moins une de ses deux coordonnées est un entier exact.
2. *Dans l'axe* (la coordonnée perpendiculaire au mouvement est entière) : il avance de centre en centre. Il ne s'engage vers le centre suivant que si cette case est libre ; sinon il s'arrête sur le centre où il est. Quand il atteint un centre, on **affecte** la valeur entière (on n'additionne pas), puis on continue avec la distance qui reste.
3. *Désaxé* (la coordonnée perpendiculaire n'est pas entière) : deux couloirs sont candidats, celui de la partie entière inférieure et celui de la supérieure. On regarde le plus proche d'abord (à égalité : l'inférieur). Un couloir convient si son écart ne dépasse pas `tolerance` **et** si la case devant, dans ce couloir, est libre. Le joueur glisse alors vers lui, de `distance` au plus ; s'il l'atteint (affectation de l'entier), le reste de la distance part vers l'avant selon le point 2. Aucun couloir ne convient : il ne bouge pas.
4. Une distance nulle ou négative ne change rien.

- [ ] **Step 1 : Écrire les tests** sur `terrain = creerTerrain(5, 5)` (piliers en (1,1), (3,1), (1,3), (3,3)), avec l'aide `apres(x, y, direction, distance)` = `deplacer(terrain, { x, y }, direction, distance)` :

```ts
describe('en ligne droite', () => {
  it('avance de la distance demandée', () => {
    expect(apres(0, 0, 'droite', 0.25)).toEqual({ x: 0.25, y: 0 })
    expect(apres(0, 0, 'bas', 0.25)).toEqual({ x: 0, y: 0.25 })
    expect(apres(0.5, 0, 'gauche', 0.25)).toEqual({ x: 0.25, y: 0 })
    expect(apres(0, 0.5, 'haut', 0.25)).toEqual({ x: 0, y: 0.25 })
  })
  it("traverse le centre d'une case sans s'y arrêter", () => {
    expect(apres(0.9, 0, 'droite', 0.25).x).toBeCloseTo(1.15, 9)
  })
  it('ne modifie pas la position reçue', () => {
    const depart = { x: 0, y: 0 }
    deplacer(terrain, depart, 'droite', 0.25)
    expect(depart).toEqual({ x: 0, y: 0 })
  })
})

describe('contre un obstacle', () => {
  it('reste sur place face au mur', () => {
    expect(apres(0, 0, 'gauche', 0.25)).toEqual({ x: 0, y: 0 })
    expect(apres(0, 0, 'haut', 0.25)).toEqual({ x: 0, y: 0 })
  })
  it('reste sur place face à un pilier', () => {
    expect(apres(1, 0, 'bas', 0.25)).toEqual({ x: 1, y: 0 })
    expect(apres(0, 1, 'droite', 0.25)).toEqual({ x: 0, y: 1 })
  })
  it("s'arrête exactement au centre de la dernière case libre", () => {
    expect(apres(3.9, 0, 'droite', 0.25)).toEqual({ x: 4, y: 0 })
  })
})

describe('aide au virage', () => {
  it('fait glisser vers le couloir quand la touche arrive trop tôt', () => {
    const p = apres(1.8, 0, 'bas', 0.1)
    expect(p.x).toBeCloseTo(1.9, 9)
    expect(p.y).toBe(0)
  })
  it('fait glisser en arrière quand la touche arrive trop tard', () => {
    expect(apres(2.3, 0, 'bas', 0.1).x).toBeCloseTo(2.2, 9)
  })
  it('marche aussi pour un virage à l\'horizontale', () => {
    const p = apres(0, 1.8, 'droite', 0.1)
    expect(p.x).toBe(0)
    expect(p.y).toBeCloseTo(1.9, 9)
  })
  it("arrive pile dans l'axe, puis tourne dans le même pas", () => {
    const p = apres(1.95, 0, 'bas', 0.25)
    expect(p.x).toBe(2)
    expect(p.y).toBeCloseTo(0.2, 9)
  })
  it('prend l\'autre couloir quand le plus proche est fermé par un pilier', () => {
    expect(apres(1.3, 0, 'bas', 0.1).x).toBeCloseTo(1.4, 9) // couloir 2, à 0,7 case
  })
  it('choisit le seul couloir ouvert quand le joueur est pile entre deux', () => {
    expect(apres(0.5, 0, 'bas', 0.1).x).toBeCloseTo(0.4, 9)
    expect(apres(1.5, 0, 'bas', 0.1).x).toBeCloseTo(1.6, 9)
  })
  it('ne fait rien au-delà de la tolérance', () => {
    expect(apres(1.2, 0, 'bas', 0.1)).toEqual({ x: 1.2, y: 0 }) // couloir ouvert à 0,8 case
  })
  it('suit la tolérance qu\'on lui donne', () => {
    expect(deplacer(terrain, { x: 1.2, y: 0 }, 'bas', 0.1, 1).x).toBeCloseTo(1.3, 9)
  })
  it('ne fait pas glisser vers le mur', () => {
    expect(apres(1.5, 0, 'haut', 0.1)).toEqual({ x: 1.5, y: 0 })
  })
})

it('ne triche jamais, quelles que soient les touches (2000 pas rejoués à l\'identique)', () => {
  const terrain = creerTerrain(13, 11)
  const directions = ['haut', 'bas', 'gauche', 'droite'] as const
  const distance = VITESSE_BASE * DUREE_PAS
  // Petit générateur à graine : le test rejoue toujours la même promenade.
  let graine = 12345
  const tirer = (maximum: number): number => {
    graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0
    return (graine >>> 16) % maximum
  }
  let position: Position = { x: 0, y: 0 }
  let direction: Direction = 'droite'
  let total = 0
  for (let pas = 0; pas < 2000; pas++) {
    if (pas % 7 === 0) direction = directions[tirer(4)] ?? 'droite'
    const suivante = deplacer(terrain, position, direction, distance)
    // 1. toujours sur une ligne ou une colonne de centres
    expect(Number.isInteger(suivante.x) || Number.isInteger(suivante.y)).toBe(true)
    // 2. jamais dans un obstacle, jamais hors du terrain
    expect(estLibre(terrain, Math.floor(suivante.x), Math.floor(suivante.y))).toBe(true)
    expect(estLibre(terrain, Math.ceil(suivante.x), Math.ceil(suivante.y))).toBe(true)
    // 3. jamais plus vite que demandé
    const parcouru = Math.abs(suivante.x - position.x) + Math.abs(suivante.y - position.y)
    expect(parcouru).toBeLessThanOrEqual(distance + 1e-9)
    total += parcouru
    position = suivante
  }
  expect(total).toBeGreaterThan(10) // la promenade a vraiment eu lieu
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/jeux/bombes/simulation/__tests__/deplacement.spec.ts` — Expected : FAIL, module `../deplacement` introuvable.

- [ ] **Step 3 : Écrire `deplacer`** selon les quatre points. Une petite fonction interne pour « avancer dans l'axe » sert aux points 2 et 3.

- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS, 16 tests.

- [ ] **Step 5 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.

- [ ] **Step 6 : Commit (avec l'accord de l'auteur)** — Message : `Déplacement du joueur et aide au virage`

---

### Task 3 : L'état de la partie

**Files:**
- Create: `src/jeux/bombes/simulation/partie.ts`
- Test: `src/jeux/bombes/simulation/__tests__/partie.spec.ts`

**Interfaces:**
- Consumes: `creerTerrain`, `departDeLaPlace`, `caseEn`, `Terrain`, `Place` ; `deplacer`, `Direction` ; `VITESSE_BASE`, `DUREE_PAS`.
- Produces:

```ts
export interface Joueur { place: Place; x: number; y: number; regard: Direction }
/** Ce qu'un joueur demande pour un pas : une direction, ou rien. */
export interface Commande { direction: Direction | null }
export interface EtatPartie { pas: number; terrain: Terrain; joueurs: Joueur[] }
export function creerPartie(options: { largeur: number; hauteur: number; places: Place[] }): EtatPartie
/** Fait avancer la partie d'un pas, sur place. `commandes[i]` est celle de `etat.joueurs[i]`. */
export function avancer(etat: EtatPartie, commandes: ReadonlyArray<Commande>): void
export function decrireEtat(etat: EtatPartie): string
```

`avancer` modifie l'état sur place (pas de copie 60 fois par seconde). Un joueur qui reçoit une direction se tourne vers elle (`regard`) même s'il est bloqué, puis se déplace de `VITESSE_BASE * DUREE_PAS`. Une commande absente vaut « rien ».

Format de `decrireEtat`, lignes séparées par `\n`, sans saut de ligne final : `pas N` ; puis une ligne par rangée de la grille (`.` vide, `#` pilier, le chiffre de la place là où se tient un joueur, position arrondie) ; puis une ligne par joueur, `joueur P : x=0.00 y=0.00 regard=bas` (deux décimales).

- [ ] **Step 1 : Écrire les tests**

```ts
const classique = { largeur: 13, hauteur: 11 }

describe('creerPartie', () => {
  it('pose chaque joueur sur le départ de sa place, tourné vers le bas', () => {
    const etat = creerPartie({ ...classique, places: [1, 2] })
    expect(etat.pas).toBe(0)
    expect(etat.joueurs).toEqual([
      { place: 1, x: 0, y: 0, regard: 'bas' },
      { place: 2, x: 12, y: 10, regard: 'bas' },
    ])
  })
})

describe('avancer', () => {
  it('fait courir le joueur à 3,5 cases par seconde', () => {
    const etat = creerPartie({ ...classique, places: [1] })
    for (let i = 0; i < 60; i++) avancer(etat, [{ direction: 'droite' }])
    expect(etat.pas).toBe(60)
    expect(etat.joueurs[0]).toMatchObject({ y: 0, regard: 'droite' })
    expect(etat.joueurs[0]?.x).toBeCloseTo(3.5, 6)
  })
  it("l'arrête au bout du couloir", () => {
    const etat = creerPartie({ ...classique, places: [1] })
    for (let i = 0; i < 300; i++) avancer(etat, [{ direction: 'droite' }])
    expect(etat.joueurs[0]?.x).toBe(12)
  })
  it('laisse immobile un joueur sans commande, mais compte le pas', () => {
    const etat = creerPartie({ ...classique, places: [1] })
    avancer(etat, [{ direction: null }])
    avancer(etat, [])
    expect(etat.pas).toBe(2)
    expect(etat.joueurs[0]).toEqual({ place: 1, x: 0, y: 0, regard: 'bas' })
  })
  it('tourne le joueur vers un obstacle sans le déplacer', () => {
    const etat = creerPartie({ ...classique, places: [1] })
    avancer(etat, [{ direction: 'haut' }])
    expect(etat.joueurs[0]).toEqual({ place: 1, x: 0, y: 0, regard: 'haut' })
  })
  it('donne à chaque joueur sa propre commande', () => {
    const etat = creerPartie({ ...classique, places: [1, 2] })
    for (let i = 0; i < 60; i++) avancer(etat, [{ direction: 'droite' }, { direction: 'gauche' }])
    expect(etat.joueurs[0]?.x).toBeCloseTo(3.5, 6)
    expect(etat.joueurs[1]?.x).toBeCloseTo(8.5, 6)
  })
  // Une suite de 100 commandes : 30 pas à droite, 20 en bas, 40 à gauche, 10 sans rien.
  const SUITE: Array<[number, Direction | null]> = [[30, 'droite'], [20, 'bas'], [40, 'gauche'], [10, null]]
  function jouer(etat: EtatPartie): void {
    for (const [pas, direction] of SUITE) for (let i = 0; i < pas; i++) avancer(etat, [{ direction }])
  }

  it('rejoue exactement la même partie avec les mêmes commandes', () => {
    const une = creerPartie({ ...classique, places: [1] })
    const autre = creerPartie({ ...classique, places: [1] })
    jouer(une)
    jouer(autre)
    expect(JSON.stringify(autre)).toBe(JSON.stringify(une))
  })
  it("reprend à l'identique après un aller-retour en JSON", () => {
    const etat = creerPartie({ ...classique, places: [1] })
    jouer(etat)
    const copie = JSON.parse(JSON.stringify(etat)) as EtatPartie
    jouer(etat)
    jouer(copie)
    expect(JSON.stringify(copie)).toBe(JSON.stringify(etat))
  })
})

describe('decrireEtat', () => {
  it('dessine le terrain et liste les joueurs', () => {
    const etat = creerPartie({ largeur: 5, hauteur: 5, places: [1] })
    expect(decrireEtat(etat)).toBe(
      ['pas 0', '1....', '.#.#.', '.....', '.#.#.', '.....', 'joueur 1 : x=0.00 y=0.00 regard=bas'].join('\n'),
    )
  })
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/jeux/bombes/simulation/__tests__/partie.spec.ts` — Expected : FAIL, module `../partie` introuvable.
- [ ] **Step 3 : Écrire `partie.ts`** selon le bloc Interfaces.
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS, 9 tests.
- [ ] **Step 5 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 6 : Commit (avec l'accord de l'auteur)** — Message : `État de la partie : avancer d'un pas, décrire en texte`

---

### Task 4 : La caméra qui cadre le terrain

**Files:**
- Create: `src/jeux/bombes/rendu/cadrage.ts`
- Test: `src/jeux/bombes/rendu/__tests__/cadrage.spec.ts`

**Interfaces:**
- Produces:

```ts
export const CHAMP_VERTICAL = 40 // degrés : ouverture de la caméra, de bas en haut
export const INCLINAISON = 25 // degrés : écart entre l'axe de la caméra et la verticale
export const MARGE_CADRAGE = 0.92 // part de l'écran que le terrain peut occuper
export const HAUTEUR_MUR = 1 // en cases : hauteur du plus haut obstacle
/**
 * Place la caméra pour que le terrain, mur d'enceinte compris, tienne en entier dans une image
 * de proportions `rapport` (largeur / hauteur). Laisse la caméra à jour.
 */
export function cadrerTerrain(camera: PerspectiveCamera, largeur: number, hauteur: number, rapport: number): void
```

Repère du rendu : la case `(x, y)` est au point `(x, 0, y)` du monde ; une case mesure 1. Le volume à cadrer va de −1,5 à `largeur + 0,5` en X, de 0 à `HAUTEUR_MUR` en Y, de −1,5 à `hauteur + 0,5` en Z. La caméra vise le centre du sol, `c = ((largeur − 1) / 2, 0, (hauteur − 1) / 2)`, depuis la direction `d = (0, cos i, sin i)` (au-dessus, penchée vers le bas de l'écran), où `i` est `INCLINAISON`.

Distance, en formule directe (pas de tâtonnement) : pour chaque coin `q` du volume, relatif à `c`, on calcule sa position vue de la caméra — `px = q.x`, `py = q.y · sin i − q.z · cos i`, `pz = q.y · cos i + q.z · sin i` — puis la distance qu'il exige : `pz + |px| / (m · t · rapport)` et `pz + |py| / (m · t)`, avec `t = tan(CHAMP_VERTICAL / 2)` et `m = MARGE_CADRAGE`. La distance retenue est la plus grande des seize. La caméra se place en `c + d × distance`, regarde `c`, et la fonction appelle `updateProjectionMatrix()` (après avoir fixé `aspect`) puis `updateMatrixWorld()`.

- [ ] **Step 1 : Écrire les tests**

```ts
/** Jusqu'où va le terrain à l'écran : 1 = il touche un bord, plus de 1 = il dépasse. */
function etendue(camera: PerspectiveCamera, largeur: number, hauteur: number): number {
  let maximum = 0
  for (const x of [-1.5, largeur + 0.5])
    for (const y of [0, HAUTEUR_MUR])
      for (const z of [-1.5, hauteur + 0.5]) {
        const coin = new Vector3(x, y, z).project(camera)
        maximum = Math.max(maximum, Math.abs(coin.x), Math.abs(coin.y))
      }
  return maximum
}

describe.each(Object.values(TAILLES_GRILLE))('grille $largeur × $hauteur', ({ largeur, hauteur }) => {
  it.each([0.5, 1, 16 / 9, 3])('tient en entier dans une fenêtre de proportions %f', (rapport) => {
    const camera = new PerspectiveCamera(CHAMP_VERTICAL, 1, 1, 1000)
    cadrerTerrain(camera, largeur, hauteur, rapport)
    expect(camera.aspect).toBe(rapport)
    expect(etendue(camera, largeur, hauteur)).toBeCloseTo(MARGE_CADRAGE, 6) // ni coupé, ni perdu au loin
  })
})

it('regarde le terrain de dessus, penchée vers le bas de l\'écran', () => {
  const camera = new PerspectiveCamera(CHAMP_VERTICAL, 1, 1, 1000)
  cadrerTerrain(camera, 13, 11, 16 / 9)
  expect(camera.position.x).toBeCloseTo(6, 6)
  expect(camera.position.y).toBeGreaterThan(0)
  expect(camera.position.z).toBeGreaterThan(5)
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/jeux/bombes/rendu` — Expected : FAIL, module `../cadrage` introuvable.
- [ ] **Step 3 : Écrire `cadrage.ts`** selon le bloc Interfaces.
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS, 13 tests.
- [ ] **Step 5 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 6 : Commit (avec l'accord de l'auteur)** — Message : `Caméra : cadrer le terrain quelle que soit la fenêtre`

---

### Task 5 : On voit le terrain

**Files:**
- Create: `src/jeux/bombes/rendu/sceneJeu.ts`, `src/jeux/bombes/jeuLocal.ts`, `src/jeux/bombes/composables/useJeuBombes.ts`
- Modify: `src/jeux/bombes/views/VueBombes.vue`, `src/jeux/bombes/__tests__/VueBombes.spec.ts`
- Delete: `src/jeux/bombes/rendu/sceneDemo.ts`, `src/jeux/bombes/composables/useSceneDemo.ts`

**Interfaces:**
- Consumes: `EtatPartie`, `creerPartie` ; `Position`, `caseEn`, `MUR`, `PILIER` ; `cadrerTerrain`, `CHAMP_VERTICAL`, `HAUTEUR_MUR` ; `TAILLES_GRILLE`, `TAILLE_PAR_DEFAUT`.
- Produces:

```ts
// rendu/sceneJeu.ts
export interface SceneJeu {
  /** Dessine une image. Chaque joueur est placé entre sa position d'avant et celle de l'état. */
  dessiner(etat: EtatPartie, avant: ReadonlyArray<Position>, fraction: number): void
  arreter(): void
}
export function creerSceneJeu(toile: HTMLCanvasElement, etat: EtatPartie): SceneJeu

// jeuLocal.ts
export interface JeuLocal { arreter(): void }
/** Démarre une partie locale sur la toile. Lève une erreur si la 3D ne peut pas démarrer. */
export function demarrerJeuLocal(toile: HTMLCanvasElement): JeuLocal

// composables/useJeuBombes.ts — même forme que useSceneDemo
export function useJeuBombes(toile: Readonly<ShallowRef<HTMLCanvasElement | null>>): {
  erreur: Readonly<Ref<string | null>>
}
```

Ce que contient la scène (décisions ; les couleurs et hauteurs sont des constantes en tête de fichier, à régler à l'œil) :
- **sol** : un `InstancedMesh`, une dalle par case jouable, deux teintes en damier (`setColorAt`) pour qu'on lise les cases ;
- **piliers** : un `InstancedMesh`, un pavé de 0,9 × `HAUTEUR_PILIER` (0,7) × 0,9 par case `PILIER` ;
- **mur** : un `InstancedMesh`, un cube de hauteur `HAUTEUR_MUR` par case du pourtour (là où `caseEn` répond `MUR`, pour x de −1 à `largeur` et y de −1 à `hauteur`) ;
- **joueurs** : un groupe par joueur de l'état — corps (cylindre gris), casque (demi-sphère de la couleur de la place : rouge, bleu, vert, jaune), visière sombre du côté du regard ; le groupe pivote selon `regard` ;
- une lumière d'ambiance et une lumière directionnelle, **aucune ombre** ; caméra `PerspectiveCamera(CHAMP_VERTICAL, 1, 1, 1000)` ;
- le moteur de rendu est créé **en premier** : c'est lui qui peut échouer, et rien d'autre n'existe encore à ce moment-là ;
- taille : même logique que la scène de démonstration (observateur de taille sur le parent de la toile ; densité relue à chaque changement et plafonnée à 2 ; redessin immédiat), avec `cadrerTerrain` en plus ;
- la scène **ne lance aucune boucle** : elle dessine quand on appelle `dessiner`, et après un changement de taille ;
- `arreter()` peut être appelée deux fois ; elle libère géométries, matières, `InstancedMesh`, moteur de rendu et contexte 3D ; en développement, le compteur `window.__ollaga.scenesActives` suit, comme avant.

`demarrerJeuLocal`, à cette tâche : crée la partie (taille par défaut, place 1), crée la scène, dessine une fois (`dessiner(etat, etat.joueurs, 1)`), et son `arreter()` arrête la scène. La tâche 8 y branche le temps et les touches.

- [ ] **Step 1 : Adapter `VueBombes.spec.ts`** — le module doublé devient `@/jeux/bombes/jeuLocal` (`demarrerJeuLocal`, `JeuLocal`) à la place de `rendu/sceneDemo`. Les quatre tests gardent leurs assertions : « démarre le jeu sur la toile de la vue », « arrête le jeu quand on quitte la vue », le message « L'affichage 3D n'a pas pu démarrer. » sans toile, le lien de retour.

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/jeux/bombes/__tests__/VueBombes.spec.ts` — Expected : FAIL, module `@/jeux/bombes/jeuLocal` introuvable.

- [ ] **Step 3 : Écrire `sceneJeu.ts`, `jeuLocal.ts`, `useJeuBombes.ts` ; brancher `VueBombes.vue`** (`useJeuBombes` à la place de `useSceneDemo`, commentaires mis à jour) ; **supprimer** `sceneDemo.ts` et `useSceneDemo.ts`.

- [ ] **Step 4 : Les voir passer** — Run : `npx vitest run` — Expected : PASS ; plus aucune mention de `sceneDemo` dans `src/` (`grep -ri scenedemo src` ne rend rien).

- [ ] **Step 5 : Vérifier dans le navigateur**

Avec `ollaga-dev`, sur `#/bombes` :
- capture d'écran : sol en damier de 13 × 11 cases, 30 piliers, mur tout autour, joueur au casque rouge dans le coin haut gauche, tourné vers le bas ; console sans erreur ;
- cadrage : fenêtre de 394 × 462, de 1000 × 450, puis de 500 × 900 → le terrain et son mur sont visibles en entier, sans déformation ; la toile compte largeur affichée × `Math.min(devicePixelRatio, 2)` pixels ;
- les deux autres grilles : passer provisoirement `TAILLE_PAR_DEFAUT` à `'petite'`, puis `'grande'` → même constat ; remettre `'classique'` (`git diff --stat` ne cite pas `reglages.ts`) ;
- 3D indisponible : sur l'accueil, remplacer `HTMLCanvasElement.prototype.getContext` par une fonction qui rend `null`, puis ouvrir `#/bombes` → le message s'affiche ;
- sorties : 20 allers-retours `#/` ↔ `#/bombes` par script → `window.__ollaga.scenesActives` vaut 0 sur l'accueil et 1 dans le jeu, sans avertissement « Too many active WebGL contexts ».

- [ ] **Step 6 : Vérifier** — Run : `npm run type-check`, `npm run lint`, `npx vitest run` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Le terrain à l'écran : sol, piliers, mur et joueur en formes simples`

---

### Task 6 : Le temps — pas fixes et boucle d'images

**Files:**
- Create: `src/jeux/bombes/boucle.ts`
- Test: `src/jeux/bombes/__tests__/boucle.spec.ts`

**Interfaces:**
- Produces:

```ts
export interface PasFixe {
  /** Ajoute du temps écoulé (secondes) ; rend le nombre de pas de simulation à jouer maintenant. */
  ajouter(secondes: number): number
  /** Part du pas suivant déjà écoulée, de 0 à 1 : sert à lisser l'image entre deux pas. */
  fraction(): number
}
export function creerPasFixe(dureePas: number, pasMaxParImage: number): PasFixe

export interface Boucle { arreter(): void }
/** Appelle `surImage` à chaque image de l'écran, avec le temps écoulé depuis la précédente. */
export function demarrerBoucle(surImage: (secondes: number) => void): Boucle
```

`creerPasFixe` : au-delà de `pasMaxParImage`, le surplus de temps est **oublié** (le jeu ralentit, il ne saute pas). Une marge d'arrondi de 1e-9 pas évite de perdre un pas sur une addition de flottants ; le reste ne descend jamais sous 0. `demarrerBoucle` utilise `requestAnimationFrame` ; la première image annonce 0 seconde.

- [ ] **Step 1 : Écrire les tests**

```ts
describe('creerPasFixe', () => {
  const PAS = 1 / 60

  it('rend un pas quand un pas de temps est écoulé', () => {
    expect(creerPasFixe(PAS, 5).ajouter(PAS)).toBe(1)
  })
  it('attend que le temps cumulé atteigne un pas', () => {
    const horloge = creerPasFixe(PAS, 5)
    expect(horloge.ajouter(PAS / 2)).toBe(0)
    expect(horloge.ajouter(PAS / 2)).toBe(1)
  })
  it('rend plusieurs pas et garde le reste comme fraction', () => {
    const horloge = creerPasFixe(PAS, 5)
    expect(horloge.ajouter(3.2 * PAS)).toBe(3)
    expect(horloge.fraction()).toBeCloseTo(0.2, 6)
  })
  it('donne 600 pas en 10 secondes sur un écran à 60 images par seconde', () => {
    const horloge = creerPasFixe(PAS, 5)
    let total = 0
    for (let i = 0; i < 600; i++) total += horloge.ajouter(1 / 60)
    expect(total).toBe(600)
  })
  it('donne aussi 600 pas en 10 secondes sur un écran à 144 images par seconde', () => {
    const horloge = creerPasFixe(PAS, 5)
    let total = 0
    for (let i = 0; i < 1440; i++) total += horloge.ajouter(1 / 144)
    expect(total).toBe(600)
  })
  it('plafonne les pas après une longue absence et oublie le surplus', () => {
    const horloge = creerPasFixe(PAS, 5)
    expect(horloge.ajouter(1)).toBe(5)
    expect(horloge.fraction()).toBe(0)
    expect(horloge.ajouter(0)).toBe(0)
  })
  it('ignore un temps négatif ou invalide', () => {
    const horloge = creerPasFixe(PAS, 5)
    expect(horloge.ajouter(-1)).toBe(0)
    expect(horloge.ajouter(Number.NaN)).toBe(0)
    expect(horloge.ajouter(PAS)).toBe(1)
  })
})

describe('demarrerBoucle', () => {
  // Montage : requestAnimationFrame et cancelAnimationFrame remplacés (vi.stubGlobal) ;
  // `images` garde les fonctions demandées, dans l'ordre ; l'identifiant rendu est leur rang (1, 2…).

  it('appelle la fonction à chaque image, avec le temps écoulé en secondes', () => {
    demarrerBoucle(surImage)
    images[0]?.(1000)
    images[1]?.(1016)
    expect(surImage).toHaveBeenNthCalledWith(1, 0)
    expect(surImage.mock.calls[1]?.[0]).toBeCloseTo(0.016, 6)
  })
  it("n'appelle plus rien après l'arrêt, même pour une image déjà demandée", () => {
    const boucle = demarrerBoucle(surImage)
    boucle.arreter()
    images[0]?.(1000)
    expect(surImage).not.toHaveBeenCalled()
    expect(annuler).toHaveBeenCalledWith(1)
    expect(images).toHaveLength(1)
  })
  it("accepte d'être arrêtée deux fois", () => {
    const boucle = demarrerBoucle(surImage)
    boucle.arreter()
    boucle.arreter()
    expect(annuler).toHaveBeenCalledTimes(1)
  })
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/jeux/bombes/__tests__/boucle.spec.ts` — Expected : FAIL, module `../boucle` introuvable.
- [ ] **Step 3 : Écrire `boucle.ts`** selon le bloc Interfaces.
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS, 10 tests.
- [ ] **Step 5 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 6 : Commit (avec l'accord de l'auteur)** — Message : `Le temps du jeu : pas fixes et boucle d'images`

---

### Task 7 : Le clavier

**Files:**
- Create: `src/jeux/bombes/clavier.ts`
- Test: `src/jeux/bombes/__tests__/clavier.spec.ts`

**Interfaces:**
- Consumes: `Commande` (tâche 3), `Direction` (tâche 2).
- Produces:

```ts
export interface Clavier {
  /** La commande du moment : la direction de la dernière touche encore tenue, ou rien. */
  lireCommande(): Commande
  arreter(): void
}
/** Écoute les touches de jeu sur la fenêtre. */
export function ecouterClavier(): Clavier
```

Touches (par `code`) : `ArrowUp`/`KeyW` → haut ; `ArrowDown`/`KeyS` → bas ; `ArrowLeft`/`KeyA` → gauche ; `ArrowRight`/`KeyD` → droite. Le clavier garde la liste des touches tenues, dans l'ordre où elles ont été enfoncées (une touche déjà dans la liste n'y change pas de place). Une touche de jeu enfoncée **sans** Ctrl, Alt ni Meta est retenue et son effet par défaut est annulé (`preventDefault`, répétitions comprises : sinon la flèche tenue fait défiler la page) ; avec l'une de ces touches, l'événement est ignoré en entier. La perte de focus de la fenêtre (`blur`) vide la liste.

- [ ] **Step 1 : Écrire les tests**, avec les aides `presser(code, options?)` (envoie sur `window` un `keydown` annulable et le rend) et `relacher(code)` ; un clavier neuf avant chaque test, arrêté après :

```ts
it("ne commande rien tant qu'aucune touche n'est tenue", () => {
  expect(clavier.lireCommande()).toEqual({ direction: null })
})
it.each([
  ['ArrowUp', 'haut'], ['ArrowDown', 'bas'], ['ArrowLeft', 'gauche'], ['ArrowRight', 'droite'],
  ['KeyW', 'haut'], ['KeyS', 'bas'], ['KeyA', 'gauche'], ['KeyD', 'droite'],
])('la touche %s commande « %s »', (code, direction) => {
  presser(code)
  expect(clavier.lireCommande()).toEqual({ direction })
})
it('lit la position de la touche, pas la lettre (Z sur un clavier français)', () => {
  presser('KeyW', { key: 'z' })
  expect(clavier.lireCommande()).toEqual({ direction: 'haut' })
})
it('donne raison à la dernière touche enfoncée', () => {
  presser('ArrowRight')
  presser('ArrowDown')
  expect(clavier.lireCommande()).toEqual({ direction: 'bas' })
})
it('revient à la touche encore tenue quand on relâche la dernière', () => {
  presser('ArrowRight')
  presser('ArrowDown')
  relacher('ArrowDown')
  expect(clavier.lireCommande()).toEqual({ direction: 'droite' })
})
it("s'arrête quand tout est relâché", () => {
  presser('ArrowRight')
  relacher('ArrowRight')
  expect(clavier.lireCommande()).toEqual({ direction: null })
})
it("ne se laisse pas tromper par la répétition automatique d'une touche tenue", () => {
  presser('ArrowRight')
  presser('ArrowDown')
  presser('ArrowRight', { repeat: true })
  expect(clavier.lireCommande()).toEqual({ direction: 'bas' })
})
it('relâche tout quand la fenêtre perd le focus', () => {
  presser('ArrowRight')
  window.dispatchEvent(new Event('blur'))
  expect(clavier.lireCommande()).toEqual({ direction: null })
})
it('empêche les touches de jeu de faire autre chose (défilement de la page)', () => {
  expect(presser('ArrowDown').defaultPrevented).toBe(true)
  expect(presser('ArrowDown', { repeat: true }).defaultPrevented).toBe(true)
  expect(presser('KeyD').defaultPrevented).toBe(true)
})
it('laisse passer les raccourcis du navigateur et les autres touches', () => {
  expect(presser('ArrowLeft', { altKey: true }).defaultPrevented).toBe(false)
  expect(presser('KeyP').defaultPrevented).toBe(false)
  expect(clavier.lireCommande()).toEqual({ direction: null })
})
it("n'écoute plus rien après l'arrêt", () => {
  clavier.arreter()
  expect(presser('ArrowRight').defaultPrevented).toBe(false)
  expect(clavier.lireCommande()).toEqual({ direction: null })
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/jeux/bombes/__tests__/clavier.spec.ts` — Expected : FAIL, module `../clavier` introuvable.
- [ ] **Step 3 : Écrire `clavier.ts`** selon le bloc Interfaces.
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS, 18 tests.
- [ ] **Step 5 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 6 : Commit (avec l'accord de l'auteur)** — Message : `Clavier : flèches ou ZQSD, la dernière touche l'emporte`

---

### Task 8 : Le joueur bouge

**Files:**
- Modify: `src/jeux/bombes/jeuLocal.ts`, `env.d.ts`
- Test: `src/jeux/bombes/__tests__/jeuLocal.spec.ts`

**Interfaces:**
- Consumes: `ecouterClavier` (tâche 7) ; `creerPasFixe`, `demarrerBoucle` (tâche 6) ; `avancer`, `decrireEtat`, `creerPartie` (tâche 3) ; `creerSceneJeu` (tâche 5) ; `DUREE_PAS`, `PAS_MAX_PAR_IMAGE`.
- Produces:

```ts
// jeuLocal.ts
/** Crochet posé sur `window.__ollaga.jeu`, en développement seulement. */
export interface CrochetJeu {
  /** L'état de la partie, en texte (voir `decrireEtat`). */
  etat(): string
  /** Fige ou relance le temps. */
  pause(enPause: boolean): void
  /** Joue `pas` pas d'un coup, avec cette direction tenue (ou aucune). */
  avancer(pas: number, direction?: Direction | null): void
}
```

`env.d.ts` : dans `Window.__ollaga`, ajouter `jeu?: import('@/jeux/bombes/jeuLocal').CrochetJeu`.

**Ce que fait `demarrerJeuLocal`** :
- ordre de démarrage : la scène d'abord (elle seule peut échouer), puis le clavier, puis la boucle — si la scène échoue, rien d'autre n'a été mis en route ;
- à chaque image : `n = pasFixe.ajouter(secondes)` (0 en pause) ; pour chacun des `n` pas, on note la position des joueurs dans `avant` (tableau réutilisé, pas d'allocation), puis `avancer(etat, [clavier.lireCommande()])` ; enfin `scene.dessiner(etat, avant, fraction)`, où `fraction` vaut `pasFixe.fraction()`, ou 1 en pause ;
- `arreter()` : boucle, clavier, scène, puis retrait du crochet ; sans effet la deuxième fois ;
- crochet (`import.meta.env.DEV` seulement) : `avancer(pas, direction)` joue les pas tout de suite et aligne `avant` sur l'état, pour que l'image montre exactement l'état.

- [ ] **Step 1 : Écrire les tests.** Seule la scène est doublée (`vi.mock('../rendu/sceneJeu')`, jsdom n'a pas de carte graphique) : clavier, horloge et règles sont les vrais. Montage : `requestAnimationFrame` remplacé, `images` garde les fonctions demandées ; `passerImage(instant)` joue la dernière demandée ; `creerSceneJeu` rend `{ dessiner, arreter: arreterScene }` (deux `vi.fn` typés) ; `toile = document.createElement('canvas')` ; `UN_PAS = VITESSE_BASE * DUREE_PAS`. Après chaque test : `jeu?.arreter()`, puis `vi.unstubAllGlobals()`.

```ts
it("fait avancer le joueur tant que la touche est tenue, et donne de quoi lisser l'image", () => {
  jeu = demarrerJeuLocal(toile)
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }))
  passerImage(1000) // première image : aucun temps écoulé
  passerImage(1040) // 40 ms plus tard : 2 pas entiers, et 0,4 pas d'avance
  const [etat, avant, fraction] = dessiner.mock.lastCall ?? []
  expect(etat?.pas).toBe(2)
  expect(etat?.joueurs[0]?.x).toBeCloseTo(2 * UN_PAS, 6)
  expect(avant?.[0]?.x).toBeCloseTo(UN_PAS, 6)
  expect(fraction).toBeCloseTo(0.4, 6)
})

it('arrête tout : la boucle, le clavier et la scène', () => {
  jeu = demarrerJeuLocal(toile)
  passerImage(1000)
  const dessins = dessiner.mock.calls.length
  jeu.arreter()
  jeu.arreter() // une deuxième fois : sans effet
  passerImage(1016)
  const touche = new KeyboardEvent('keydown', { code: 'ArrowDown', cancelable: true })
  window.dispatchEvent(touche)
  expect(dessiner).toHaveBeenCalledTimes(dessins)
  expect(arreterScene).toHaveBeenCalledTimes(1)
  expect(touche.defaultPrevented).toBe(false)
  expect(window.__ollaga?.jeu).toBeUndefined()
})

it('ne laisse rien tourner quand la scène 3D ne démarre pas', () => {
  vi.mocked(creerSceneJeu).mockImplementationOnce(() => {
    throw new Error('pas de 3D')
  })
  expect(() => demarrerJeuLocal(toile)).toThrow('pas de 3D')
  const touche = new KeyboardEvent('keydown', { code: 'ArrowDown', cancelable: true })
  window.dispatchEvent(touche)
  expect(touche.defaultPrevented).toBe(false)
  expect(images).toHaveLength(0)
})

it('le crochet de développement met en pause et avance pas à pas', () => {
  jeu = demarrerJeuLocal(toile)
  const crochet = window.__ollaga?.jeu
  crochet?.pause(true)
  crochet?.avancer(60, 'droite')
  expect(crochet?.etat()).toContain('pas 60')
  expect(crochet?.etat()).toContain('joueur 1 : x=3.50 y=0.00 regard=droite')
  passerImage(1000)
  passerImage(1040) // en pause, le temps ne passe pas
  expect(crochet?.etat()).toContain('pas 60')
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/jeux/bombes/__tests__/jeuLocal.spec.ts` — Expected : FAIL sur le premier et le dernier test (le joueur ne bouge pas, le crochet n'existe pas).

- [ ] **Step 3 : Compléter `jeuLocal.ts` et `env.d.ts`.**

- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS, 4 tests. Puis prouver le troisième test, qui passait déjà : déplacer provisoirement `ecouterClavier()` avant `creerSceneJeu(...)` → il échoue ; remettre l'ordre → il passe.

- [ ] **Step 5 : Vérifier dans le navigateur**

Avec `ollaga-dev`, sur `#/bombes`, onglet au premier plan :
- pas à pas : `__ollaga.jeu.pause(true)`, `__ollaga.jeu.avancer(60, 'droite')` → `__ollaga.jeu.etat()` contient `x=3.50 y=0.00 regard=droite` ; capture d'écran : le joueur est à trois cases et demie du coin, tourné vers la droite ;
- virage : `avancer(9, 'droite')` (x ≈ 4,03) puis `avancer(40, 'bas')` → le joueur est revenu dans le couloir de la colonne 4 et y descend (`x=4.00`, `y` vers 2,3) ;
- en temps réel : `pause(false)`, envoyer un `keydown` `ArrowDown` par script, attendre une seconde, envoyer le `keyup` → `y` a augmenté d'environ 3,5, à quelques pas près ; console sans erreur ;
- perte du contexte 3D : sur la toile, `getContext('webgl2').getExtension('WEBGL_lose_context')`, `loseContext()` puis `restoreContext()` → l'image revient d'elle-même. **Si elle ne revient pas : s'arrêter, le noter au journal et le dire à l'auteur** (piste : écouter `webglcontextlost` et proposer « Recharger la page ») ;
- sorties : 20 allers-retours `#/` ↔ `#/bombes` → `scenesActives` vaut 0 sur l'accueil, `__ollaga.jeu` y est absent ; de retour dans le jeu, une seule pression de touche déplace le joueur à la vitesse normale (pas d'écouteur en double).

- [ ] **Step 6 : Vérifier** — Run : `npm run type-check`, `npm run lint`, `npx vitest run` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Le joueur se déplace au clavier, à pas fixes`

---

### Task 9 : Clôture de l'étape

**Files:**
- Modify: `package.json` et `package-lock.json` (version), `vite.config.ts`, `README.md`, `CLAUDE.md`

- [ ] **Step 1 : Version 0.2.0** — Run : `npm version 0.2.0 --no-git-tag-version` — Expected : `package.json` et `package-lock.json` affichent `0.2.0` ; aucun commit ni étiquette créé.

- [ ] **Step 2 : Régler l'avertissement de taille** — dans `vite.config.ts`, `build: { chunkSizeWarningLimit: 700 }`, avec son commentaire : Three.js pèse à lui seul un peu plus de 500 ko (130 ko compressé) dans le morceau du jeu, chargé à la demande ; le seuil reste là pour signaler une vraie dérive.

- [ ] **Step 3 : Vérifier le site construit** — Run : `npm run build` — Expected : aucun avertissement de taille ; `WebGLRenderer` absent de `dist/assets/index-*.js` et présent dans le morceau du jeu ; `__ollaga` absent de tous les fichiers de `dist/assets/` (le crochet ne part pas en ligne). Noter les tailles pour l'explication. Puis, avec `ollaga-preview` : `http://localhost:4175/ollaga/#/bombes` affiche le terrain, le pied de page annonce `v0.2.0`.

- [ ] **Step 4 : Mettre à jour `README.md` et `CLAUDE.md`** — README : la carte du projet (les trois couches et leurs fichiers), « Je veux changer… » (vitesse, tolérance de virage, tailles → `simulation/reglages.ts` ; touches → `clavier.ts` ; couleurs, hauteurs, caméra → `rendu/`), glossaire (« Pas de simulation », « Aide au virage », « Lissage de l'image »). CLAUDE.md : une ligne sur le crochet `window.__ollaga.jeu` (`etat`, `pause`, `avancer`) pour vérifier le jeu dans le navigateur.

- [ ] **Step 5 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint`, `npx prettier --check src/` — Expected : sans erreur.

- [ ] **Step 6 : Commit (avec l'accord de l'auteur)** — Message : `Version 0.2.0 : carte du projet à jour, seuil d'avertissement réglé`

- [ ] **Step 7 : Fusion et mise en ligne — ARRÊT, accord explicite de l'auteur** — après la revue de toute la branche : fusion dans `main`, `git push`, puis contrôle en ligne (`https://dioux-ju.github.io/ollaga/` affiche `v0.2.0`, le joueur se déplace, `/ollaga/spike-p2p/` répond toujours).

- [ ] **Step 8 : Essai par l'auteur** — points de sensation à lui faire juger, chacun réglable en une constante : la vitesse (3,5 cases par seconde) ; la tolérance de virage (0,75 case), et la petite zone, face à un pilier, où le joueur s'arrête au lieu de glisser ; l'inclinaison et l'ouverture de la caméra ; la hauteur des piliers (une case derrière reste-t-elle lisible ?) ; les couleurs ; le pied de page visible sous le jeu ; le lien « Retour à l'accueil » posé sur l'image.
