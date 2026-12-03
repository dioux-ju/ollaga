# Étape 1 — Squelette, accueil, jeu chargé à la demande, mise en ligne : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> L'auteur a choisi le mode d'exécution : dans la session, lentement, une tâche à la fois, avec explications (superpowers:executing-plans).

**Goal:** Une application Vue en ligne sur GitHub Pages, dont l'accueil liste les jeux et ne télécharge un jeu (et Three.js) qu'au moment où on l'ouvre.

**Architecture:** Squelette create-vue à la racine du dépôt. L'adresse de la page est lue dans le fragment de l'URL par une fonction pure ; un registre décrit les jeux et sait les charger par import dynamique ; le jeu « bombes » n'est pour l'instant qu'une scène Three.js de démonstration, qui prouve le découpage en morceaux de bout en bout.

**Tech Stack:** Vue 3.5, TypeScript, Vite 8, Vitest, ESLint + Prettier, Three.js 0.187, GitHub Actions + GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md` (étape 1 de sa section 11 ; sections 7.2, 7.3, 7.6, 8, 9, 10).

**Hors de cette étape :** le pseudo, la salle et PeerJS (étape 6) ; le terrain et les règles (étape 2) ; l'allure définitive de l'accueil (habillage minimal ici).

## Global Constraints

- Dépendances autorisées (spec, section 8) : `vue`, `three` ; pour développer : `vite`, `@vitejs/plugin-vue`, `typescript`, `vue-tsc`, `@types/three`, `eslint`, `prettier` et leurs réglages create-vue, `vitest`. `peerjs` est approuvé mais **n'est pas installé à cette étape**.
- Tout autre paquet, y compris ceux que le générateur ajoute de lui-même, est montré à l'auteur **avant** `npm install`.
- Écartés : vue-router, Pinia, surcouche Vue pour Three.js, kit de composants.
- L'application est servie sous `/ollaga/` (`base` de Vite).
- Adresses : `#/` pour l'accueil, `#/bombes` pour le jeu.
- Tout est commenté en français : rôle du fichier en en-tête, JSDoc sur les exports, props commentées.
- Composants atomiques : props en entrée, événements en sortie, aucun composable dedans. Seules les vues (et `App.vue`) appellent les composables.
- Les objets Three.js et les composants chargés ne sont jamais placés dans un `ref` ou un `reactive` profond (`shallowRef` ou variable simple).
- Dépôt public : aucun secret, aucune donnée personnelle.
- Le générateur de projet n'est **jamais** lancé dans le dépôt, et jamais avec `--force`.
- Un commit par tâche, **avec l'accord de l'auteur** ; message en français terminé par `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`. Aucun `git push` sans son accord explicite.
- Après chaque tâche : explication dans la conversation (ce qui a été écrit, fichier par fichier, par où lire), puis arrêt. Après les tâches 4 et 5 : mise à jour de la page d'explication privée.

## Review Focus

Cas que la spec implique et qui ont le plus de chances de gêner un joueur :

1. **Onglet resté ouvert pendant une mise en ligne** : le morceau du jeu a changé de nom, son téléchargement échoue → un message et un bouton « Recharger la page », pas un écran vide. *(test en tâche 3)*
2. **Adresse inattendue** (`#/inconnu`, `#/BOMBES`, `#bombes`, `#/%E0%A4%A`) → accueil, jeu, ou « Ce jeu n'existe pas. », jamais d'erreur. *(tests en tâches 2 et 3)*
3. **Entrer dans le jeu et en sortir de nombreuses fois** : la boucle d'affichage s'arrête et la carte graphique est libérée à chaque sortie (un navigateur n'accorde qu'une quinzaine de contextes 3D). *(vérification en tâche 4)*
4. **3D indisponible** (accélération matérielle coupée) → un message clair. *(vérification en tâche 4)*
5. **Fenêtre redimensionnée, écran à haute densité** : l'image garde ses proportions ; la densité de pixels est plafonnée à 2. *(vérification en tâche 4)*

## Fichiers

| Fichier | Rôle |
|---|---|
| `package.json`, `vite.config.ts`, `vitest.config.ts`, `tsconfig*.json`, `eslint.config.ts`, `index.html`, `env.d.ts`… | squelette généré par create-vue |
| `public/spike-p2p/` | le brouillon de test p2p, déplacé pour rester en ligne à la même adresse |
| `src/main.ts`, `src/App.vue`, `src/assets/base.css` | démarrage ; choix de la vue selon l'adresse ; habillage minimal |
| `src/common/adresse.ts` | lire le fragment de l'URL (fonction pure) |
| `src/common/composables/useAdresse.ts` | l'adresse courante, réactive |
| `src/common/components/CarteJeu.vue`, `MessageEcran.vue` | composants atomiques |
| `src/common/views/VueAccueil.vue`, `VueJeu.vue` | la liste des jeux ; le chargement d'un jeu |
| `src/jeux/index.ts` | le registre des jeux |
| `src/jeux/chargement.ts` | charger un jeu et dire comment ça s'est passé |
| `src/jeux/bombes/views/VueBombes.vue` | racine du jeu (scène de démonstration) |
| `src/jeux/bombes/rendu/sceneDemo.ts` | la scène Three.js de démonstration (jetable, remplacée à l'étape 2) |
| `src/jeux/bombes/composables/useSceneDemo.ts` | lie la scène à la vie du composant |
| `.github/workflows/deploy.yml` | construction et mise en ligne automatiques |
| `README.md`, `CLAUDE.md` | carte du projet ; consignes courtes |

Tests : à côté du code, dans un dossier `__tests__`, fichiers `*.spec.ts` (convention create-vue).

---

### Task 1 : Le squelette dans le dépôt

**Files:**
- Create: les fichiers du générateur, à la racine du dépôt ; `src/assets/base.css`
- Modify: `.gitignore` (fusion), `src/App.vue`, `src/main.ts`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.ts`, `env.d.ts`, `D:\Projets\.claude\launch.json` (hors dépôt)
- Move: `spike-p2p/` → `public/spike-p2p/`

**Interfaces:**
- Produces: les commandes `npm run dev`, `build`, `preview`, `type-check`, `lint`, `format`, `test:unit` ; la constante globale `__VERSION_APP__: string`.

- [ ] **Step 1 : Générer le squelette dans un dossier temporaire hors du dépôt**

Run (depuis le dossier temporaire de la session) : `npx --yes create-vue@3.24.0 --ts --vitest --eslint --prettier --bare ollaga`
Expected : un dossier `ollaga/` contenant `package.json`, sans question posée.

- [ ] **Step 2 : Présenter à l'auteur la liste des paquets générés — ARRÊT**

Lire `dependencies` et `devDependencies` du `package.json` généré et les présenter en trois colonnes : approuvé (section 8 de la spec), ajouté par le générateur, proposition. Proposition de départ : retirer `jsdom` et `@vue/test-utils` (ils servent à tester des composants dans un faux navigateur ; on ne teste que de la logique pure) et `vite-plugin-vue-devtools` (confort facultatif) ; garder le reste tel que généré, puisque c'est le squelette standard. Ne rien installer avant sa réponse.

- [ ] **Step 3 : Copier le squelette dans le dépôt**

Copier tous les fichiers générés sauf `README.md`. Fusionner les deux `.gitignore` (garder `.vite/`, `dist/`, `node_modules/`, `*.log`). Appliquer la décision du step 2 dans `package.json` et dans les fichiers qui citent les paquets retirés. Fixer `"name": "ollaga"`, `"version": "0.1.0"`, `"private": true`. Puis `git mv spike-p2p public/spike-p2p`.

- [ ] **Step 4 : Régler le squelette**

- `vite.config.ts` : `base: '/ollaga/'` ; `define: { __VERSION_APP__: JSON.stringify(process.env.npm_package_version) }`.
- `env.d.ts` : `declare const __VERSION_APP__: string`.
- `vitest.config.ts` : `environment: 'node'`.
- `eslint.config.ts` (et le réglage d'oxlint) : ignorer `public/**`.

- [ ] **Step 5 : Installer et vérifier que tout passe**

Run : `npm install`, puis `npm run type-check`, `npm run lint`, `npx vitest run --passWithNoTests`, `npm run build`
Expected : chaque commande se termine sans erreur ; `dist/spike-p2p/index.html` existe ; `dist/index.html` cite des fichiers sous `/ollaga/assets/`.

- [ ] **Step 6 : Écrire la page minimale**

`src/App.vue` : un titre « Ollaga » et un pied de page « Ollaga v{{ version }} » où `version` vaut `__VERSION_APP__`. `src/assets/base.css` : remise à zéro des marges, fond sombre, police du système, texte clair ; importé par `src/main.ts`.

- [ ] **Step 7 : Voir la page dans le navigateur**

Dans `D:\Projets\.claude\launch.json` : corriger le chemin de `ollaga-spike` (`Ollaga/public/spike-p2p`) et ajouter `ollaga-dev` (`npm --prefix Ollaga run dev -- --port 5175 --strictPort`, port 5175 ; prendre un autre port s'il est pris).
Expected : `http://localhost:5175/ollaga/` affiche « Ollaga » et « Ollaga v0.1.0 », console sans erreur.

- [ ] **Step 8 : Commit (avec l'accord de l'auteur)**

Vérifier `git status` : ni `node_modules/`, ni `dist/`, ni `.vite/`. La spec et ce plan partent dans ce premier commit.
Message : `Squelette du projet : Vue, TypeScript, Vite, tests et lint`

---

### Task 2 : Lire l'adresse

**Files:**
- Create: `src/common/adresse.ts`, `src/common/composables/useAdresse.ts`
- Test: `src/common/__tests__/adresse.spec.ts`

**Interfaces:**
- Produces:
  - `type Adresse = { page: 'accueil' } | { page: 'jeu'; jeu: string }`
  - `lireAdresse(fragment: string): Adresse`
  - `adresseDuJeu(jeu: string): string`
  - `const ADRESSE_ACCUEIL = '#/'`
  - `useAdresse(): { adresse: Readonly<Ref<Adresse>> }`

- [ ] **Step 1 : Écrire les tests, qui échouent**

```ts
describe('lireAdresse', () => {
  it.each(['', '#', '#/'])('« %s » mène à l\'accueil', (fragment) => {
    expect(lireAdresse(fragment)).toEqual({ page: 'accueil' })
  })
  it.each([
    ['#/bombes', 'bombes'],
    ['#/bombes/', 'bombes'],
    ['#/bombes/K7M2QX9D', 'bombes'], // le code de salle arrive à l'étape 6
    ['#/BOMBES', 'bombes'],
    ['#bombes', 'bombes'],
  ])('« %s » mène au jeu « %s »', (fragment, jeu) => {
    expect(lireAdresse(fragment)).toEqual({ page: 'jeu', jeu })
  })
  it('ne plante pas sur un fragment mal formé', () => {
    expect(lireAdresse('#/%E0%A4%A')).toEqual({ page: 'jeu', jeu: '%e0%a4%a' })
  })
})
it('adresseDuJeu', () => {
  expect(adresseDuJeu('bombes')).toBe('#/bombes')
})
```

- [ ] **Step 2 : Lancer les tests et constater l'échec**

Run : `npx vitest run src/common` — Expected : FAIL, `lireAdresse` n'existe pas.

- [ ] **Step 3 : Écrire `lireAdresse` et `adresseDuJeu` dans `src/common/adresse.ts`**

Premier segment du fragment, en minuscules. Le fragment n'est jamais décodé (`decodeURIComponent` lèverait une erreur sur une entrée mal formée) : un identifiant inconnu sera simplement « introuvable » dans le registre.

- [ ] **Step 4 : Lancer les tests** — Run : `npx vitest run src/common` — Expected : PASS.

- [ ] **Step 5 : Écrire `useAdresse` dans `src/common/composables/useAdresse.ts`**

Composable singleton : un seul `ref` au niveau du module, initialisé avec `lireAdresse(location.hash)`, et un seul écouteur `hashchange` posé au premier appel. L'écouteur n'est jamais retiré : il vit aussi longtemps que la page (le commentaire le dit).

- [ ] **Step 6 : Vérifier** — Run : `npm run type-check` et `npm run lint` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Lecture de l'adresse dans le fragment de l'URL`

---

### Task 3 : Registre des jeux, accueil, chargement à la demande

**Files:**
- Create: `src/jeux/index.ts`, `src/jeux/chargement.ts`, `src/jeux/bombes/views/VueBombes.vue`, `src/common/components/CarteJeu.vue`, `src/common/components/MessageEcran.vue`, `src/common/views/VueAccueil.vue`, `src/common/views/VueJeu.vue`
- Modify: `src/App.vue`
- Test: `src/jeux/__tests__/index.spec.ts`, `src/jeux/__tests__/chargement.spec.ts`

**Interfaces:**
- Consumes: `Adresse`, `useAdresse`, `adresseDuJeu`, `ADRESSE_ACCUEIL` (tâche 2).
- Produces:
  - `interface DescriptionJeu { id: string; nom: string; description: string; charger: () => Promise<{ default: Component }> }`
  - `const JEUX: readonly DescriptionJeu[]`
  - `type ResultatChargement = { etat: 'pret'; composant: Component } | { etat: 'introuvable' } | { etat: 'erreur' }`
  - `chargerJeu(id: string, jeux?: readonly DescriptionJeu[]): Promise<ResultatChargement>` (`jeux` vaut `JEUX` par défaut)
  - `CarteJeu` : props `nom: string`, `description: string`, `lien: string`
  - `MessageEcran` : props `titre: string`, `texte?: string`, `libelleAction?: string` ; événement `action`
  - `VueJeu` : prop `jeu: string`

- [ ] **Step 1 : Écrire les tests, qui échouent**

```ts
// index.spec.ts
it('le registre contient le jeu de bombes, avec des identifiants valides et uniques', () => {
  expect(JEUX.map((j) => j.id)).toEqual(['bombes'])
  for (const j of JEUX) expect(j.id).toMatch(/^[a-z0-9-]+$/)
})

// chargement.spec.ts
const faux = { render: () => null }
const jeux: DescriptionJeu[] = [
  { id: 'ok', nom: 'Ok', description: '', charger: async () => ({ default: faux }) },
  { id: 'casse', nom: 'Cassé', description: '', charger: async () => { throw new Error('404') } },
]
it('jeu chargé', async () => {
  expect(await chargerJeu('ok', jeux)).toEqual({ etat: 'pret', composant: faux })
})
it('jeu inconnu', async () => {
  expect(await chargerJeu('inconnu', jeux)).toEqual({ etat: 'introuvable' })
})
it('morceau introuvable après une mise en ligne', async () => {
  expect(await chargerJeu('casse', jeux)).toEqual({ etat: 'erreur' })
})
```

- [ ] **Step 2 : Lancer les tests et constater l'échec** — Run : `npx vitest run src/jeux` — Expected : FAIL.

- [ ] **Step 3 : Écrire le registre et le chargement**

`src/jeux/index.ts` : une entrée, `id: 'bombes'`, `nom: 'Bombes'`, `description: 'Pose des bombes, casse les blocs, sois le dernier debout. De 1 à 4 joueurs.'`, `charger: () => import('./bombes/views/VueBombes.vue')`. C'est cet `import()` qui crée le morceau séparé.
`src/jeux/bombes/views/VueBombes.vue` : provisoire — le titre « Bombes » et un lien « Retour à l'accueil » vers `ADRESSE_ACCUEIL`.

- [ ] **Step 4 : Lancer les tests** — Run : `npx vitest run src/jeux` — Expected : PASS.

- [ ] **Step 5 : Écrire les composants et les vues**

- `VueAccueil.vue` : titre « Ollaga », sous-titre « Des jeux rétro à plusieurs, directement dans le navigateur. », une `CarteJeu` par entrée de `JEUX` avec `lien = adresseDuJeu(id)` ; le bouton de la carte dit « Jouer ».
- `VueJeu.vue` : à chaque changement de la prop `jeu`, passe à l'état « chargement » puis appelle `chargerJeu`. Le résultat est gardé dans un `shallowRef`. Un résultat qui arrive pour une demande devenue ancienne est ignoré. Affichage :
  - chargement → `MessageEcran` titre « Chargement du jeu… »
  - `pret` → `<component :is="…" />`
  - `introuvable` → `MessageEcran` titre « Ce jeu n'existe pas. », action « Retour à l'accueil »
  - `erreur` → `MessageEcran` titre « Le jeu n'a pas pu être chargé. », texte « Une nouvelle version vient peut-être d'être mise en ligne. », action « Recharger la page » (`location.reload()`)
- `App.vue` : `useAdresse()` ; `VueAccueil` si `page === 'accueil'`, sinon `VueJeu` avec `:jeu` ; le pied de page de version reste.

- [ ] **Step 6 : Vérifier dans le navigateur**

Avec `ollaga-dev` :
- `#/` : la carte « Bombes » est affichée ; aucune requête réseau dont l'adresse contient `VueBombes`.
- clic sur « Jouer » : l'adresse devient `#/bombes`, « Bombes » s'affiche, une requête `VueBombes` est partie ; « Retour à l'accueil » ramène à `#/`.
- `#/nimporte` : « Ce jeu n'existe pas. » ; `#/BOMBES` : le jeu.
- console sans erreur.

- [ ] **Step 7 : Vérifier** — Run : `npm run type-check`, `npm run lint`, `npx vitest run` — Expected : sans erreur.

- [ ] **Step 8 : Commit (avec l'accord de l'auteur)** — Message : `Accueil et jeu chargé à la demande`

---

### Task 4 : La scène Three.js de démonstration

**Files:**
- Create: `src/jeux/bombes/rendu/sceneDemo.ts`, `src/jeux/bombes/composables/useSceneDemo.ts`
- Modify: `src/jeux/bombes/views/VueBombes.vue`, `package.json`, `env.d.ts`

**Interfaces:**
- Consumes: `MessageEcran`, `ADRESSE_ACCUEIL`.
- Produces:
  - `interface SceneDemo { arreter(): void }`
  - `creerSceneDemo(toile: HTMLCanvasElement): SceneDemo` — lève une erreur si la 3D ne démarre pas
  - `useSceneDemo(toile: Readonly<ShallowRef<HTMLCanvasElement | null>>): { erreur: Readonly<Ref<string | null>> }`
  - en développement seulement : `window.__ollaga.scenesActives: number`

- [ ] **Step 1 : Installer Three.js** (approuvé, spec section 8)

Run : `npm install three` puis `npm install --save-dev @types/three`
Expected : `three` en `dependencies`, `@types/three` en `devDependencies`, aux versions 0.187.

- [ ] **Step 2 : Écrire `creerSceneDemo` dans `src/jeux/bombes/rendu/sceneDemo.ts`**

Avant d'écrire, relire dans la documentation de Three.js 0.187 les signatures utilisées (`WebGLRenderer`, `setAnimationLoop`, `setPixelRatio`, `setSize`, `dispose`, `forceContextLoss`).

- Contenu : un `WebGLRenderer` sur `toile` (anticrénelage activé), une scène à fond sombre, une caméra en perspective (angle 50°, placée en (3, 3, 5), tournée vers l'origine), un cube de 1,5 de côté en matière standard, une lumière d'ambiance et une lumière directionnelle.
- Densité de pixels : `Math.min(devicePixelRatio, 2)`.
- Taille : un `ResizeObserver` sur le parent de la toile règle la taille du rendu et le rapport largeur/hauteur de la caméra.
- Boucle : `setAnimationLoop`. Le cube tourne de 0,6 radian par seconde, calculé à partir du temps écoulé entre deux images et non du nombre d'images.
- `arreter()` : arrête la boucle, débranche l'observateur, libère la géométrie, la matière et le moteur de rendu, puis rend le contexte 3D au navigateur (`forceContextLoss`).
- Crochet de test, sous `import.meta.env.DEV` : `window.__ollaga.scenesActives` augmente de 1 à la création, diminue de 1 dans `arreter()`. Déclarer le type de `window.__ollaga` dans `env.d.ts`.

- [ ] **Step 3 : Écrire `useSceneDemo` et brancher `VueBombes.vue`**

`useSceneDemo` : crée la scène au montage, appelle `arreter()` au démontage ; si la création lève une erreur, `erreur` reçoit « L'affichage 3D n'a pas pu démarrer. Vérifie que l'accélération matérielle est activée dans ton navigateur. ».
`VueBombes.vue` : une toile qui remplit la fenêtre, le lien « Retour à l'accueil » par-dessus ; si `erreur` n'est pas nul, un `MessageEcran` à la place de la toile. La scène elle-même ne passe jamais par un `ref`.

- [ ] **Step 4 : Vérifier dans le navigateur**

Avec `ollaga-dev`, sur `#/bombes` :
- capture d'écran : un cube éclairé qui tourne ; console sans erreur ;
- proportions : après un changement de taille de fenêtre, la largeur interne de la toile vaut sa largeur affichée × `Math.min(devicePixelRatio, 2)`, et le cube n'est pas déformé ;
- fuites : 20 allers-retours `#/` ↔ `#/bombes` par script, puis `window.__ollaga.scenesActives` vaut 0 sur l'accueil et 1 dans le jeu, sans avertissement « Too many active WebGL contexts » ;
- 3D indisponible : sur l'accueil, remplacer `HTMLCanvasElement.prototype.getContext` par une fonction qui renvoie `null`, puis ouvrir `#/bombes` → le message d'erreur s'affiche, pas d'écran vide.

- [ ] **Step 5 : Vérifier le découpage en morceaux**

Run : `npm run build`, puis chercher le mot `WebGLRenderer` dans `dist/assets/*.js`
Expected : il n'apparaît pas dans le morceau d'entrée (`index-*.js`) et apparaît dans un autre morceau. Noter les deux tailles pour l'explication à l'auteur.

- [ ] **Step 6 : Vérifier** — Run : `npm run type-check`, `npm run lint`, `npx vitest run` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur), puis première version de la page d'explication privée** — Message : `Scène Three.js de démonstration dans le morceau du jeu`

---

### Task 5 : Mise en ligne automatique et carte du projet

**Files:**
- Create: `.github/workflows/deploy.yml`, `CLAUDE.md`
- Modify: `README.md`, `D:\Projets\.claude\launch.json` (hors dépôt)
- Delete: `.nojekyll`

**Interfaces:**
- Produces: le site à `https://julienvanneste.github.io/ollaga/`, reconstruit à chaque envoi sur `main`.

- [ ] **Step 1 : Écrire `.github/workflows/deploy.yml`**

C'est l'exemple de la documentation de Vite (relevé le 2026-12-03), avec une étape de tests avant la construction : un test qui échoue empêche la mise en ligne.

```yaml
# Construit le site et le publie sur GitHub Pages à chaque envoi sur main.
name: Mise en ligne

on:
  push:
    branches: ['main']
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: 'pages'
  cancel-in-progress: true

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Récupérer le code
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7
      - name: Installer Node
        uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7
        with:
          node-version: lts/*
          cache: 'npm'
      - name: Installer les dépendances
        run: npm ci
      - name: Tests
        run: npx vitest run
      - name: Construire
        run: npm run build
      - name: Préparer Pages
        uses: actions/configure-pages@45bfe0192ca1faeb007ade9deae92b16b8254a0d # v6
      - name: Envoyer le site construit
        uses: actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9 # v5
        with:
          path: './dist'
      - name: Publier
        id: deployment
        uses: actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346 # v5
```

Supprimer `.nojekyll` : il ne sert qu'à la publication directe d'une branche.

- [ ] **Step 2 : Récrire `README.md` comme carte du projet**

Sections, dans cet ordre : ce qu'est Ollaga (deux phrases) ; « Jouer » (l'adresse du site) ; « Lancer en local » (`npm install`, `npm run dev`, `npm run test:unit`, `npm run build`) ; « Carte du projet » (un tableau dossier → rôle, celui de ce plan) ; « Je veux changer… » (ajouter un jeu → `src/jeux/index.ts` ; l'accueil → `src/common/views/VueAccueil.vue` ; la mise en ligne → `.github/workflows/deploy.yml`) ; « Glossaire » (hôte, morceau, fragment d'adresse, scène, renvoi au glossaire de la spec) ; « Documents » (spec, plans) ; « Brouillon p2p » (son adresse, et le fait qu'il est jetable).

- [ ] **Step 3 : Écrire `CLAUDE.md`, 40 lignes au plus**

Les commandes ; les renvois à la spec et aux plans ; et les règles nées de vrais problèmes sur ce projet :
1. Aucune dépendance sans l'accord de l'auteur, y compris celles qu'un générateur ajoute.
2. Ne jamais lancer un générateur de projet dans le dépôt, ni avec `--force`.
3. Avant tout test réseau, demander si un VPN est actif.
4. Un onglet en arrière-plan est ralenti par le navigateur : mettre au premier plan l'onglet qu'on mesure.
5. `git status` avant chaque commit : pas de cache d'outil (`.vite/`), pas de `dist/`.
6. Une petite étape à la fois, expliquée ; commit et push seulement avec l'accord de l'auteur.
7. Objets Three.js jamais réactifs ; composants atomiques sans composable ; commentaires en français.

- [ ] **Step 4 : Vérifier le site construit, servi sous `/ollaga/`**

Ajouter `ollaga-preview` à `D:\Projets\.claude\launch.json` (`npm --prefix Ollaga run preview -- --port 4175 --strictPort`), après `npm run build`.
Expected : `http://localhost:4175/ollaga/` affiche l'accueil ; « Jouer » affiche le cube ; le morceau contenant Three.js n'est demandé qu'après le clic ; `http://localhost:4175/ollaga/spike-p2p/` affiche le brouillon.

- [ ] **Step 5 : Commit (avec l'accord de l'auteur)** — Message : `Mise en ligne automatique et carte du projet`

- [ ] **Step 6 : Réglage du dépôt par l'auteur — ARRÊT**

L'auteur ouvre, sur GitHub, Settings → Pages → « Build and deployment » → Source : **GitHub Actions**.

- [ ] **Step 7 : Envoyer sur GitHub (avec l'accord explicite de l'auteur) et vérifier**

Run : `git push`
Expected : l'exécution « Mise en ligne » de l'onglet Actions du dépôt se termine en vert ; `https://julienvanneste.github.io/ollaga/` affiche l'accueil avec « Ollaga v0.1.0 » ; `#/bombes` affiche le cube ; `https://julienvanneste.github.io/ollaga/spike-p2p/` répond toujours.

- [ ] **Step 8 : Essai par l'auteur, mise à jour de la page d'explication privée, bilan de l'étape**

L'auteur ouvre le site en ligne et le code. On note ce qu'il veut changer avant d'écrire le plan de l'étape 2.
