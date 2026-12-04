# Ollaga : consignes pour Claude

Jeux rétro multijoueur dans le navigateur (Vue 3, TypeScript, Vite, Three.js).
La carte du projet est dans `README.md`.

## Commandes

- `npm run dev` : serveur de développement (le site est servi sous `/ollaga/`)
- `npx vitest run` : tous les tests, une fois
- `npm run type-check`, `npm run lint`, `npm run format`
- `npm run build` : vérifie les types, puis construit le site dans `dist/`

## Vérifier le jeu dans le navigateur

En développement seulement (absents du site construit), depuis la console :

- `window.__ollaga.jeu` : `pause(true)`, `avancer(60, 'droite')`, `etat()` (la partie en texte),
  pour contrôler des positions exactes plutôt qu'une impression ;
- `window.__ollaga.scenesActives` : doit valoir 0 hors d'un jeu.

## Documents

- Spec du jeu de bombes : `docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md`
- Un plan par étape : `docs/superpowers/plans/`

## Règles

Chacune vient d'un vrai problème rencontré sur ce projet.

1. Aucune dépendance sans l'accord de l'auteur, y compris celles qu'un générateur ajoute.
2. Ne jamais lancer un générateur de projet dans le dépôt, ni avec `--force`.
3. Avant tout test réseau, demander si un VPN est actif.
4. Un onglet en arrière-plan est ralenti par le navigateur : mettre au premier plan l'onglet
   qu'on mesure.
5. `git status` avant chaque commit : pas de cache d'outil (`.vite/`), pas de `dist/`.
6. Une petite étape à la fois, expliquée ; commit et push seulement avec l'accord de l'auteur.
7. Objets Three.js jamais réactifs ; composants atomiques sans composable ; commentaires en
   français.
