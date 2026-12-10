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

- `window.__ollaga.game` : `pause(true)`, `advance(60, 'right', true)` (le troisième argument
  demande une bombe au premier pas), `state()` (la partie en texte), `restart(42)` (même graine,
  même terrain), `restart(42, 1)` (le second nombre choisit le nombre de bots, de 0 à 3 ; il est
  gardé pour les parties suivantes ; 0 donne un entraînement, seul sur le terrain), pour
  contrôler des positions exactes plutôt qu'une impression ;
- `advance` fait jouer les bots à chaque pas, comme la boucle d'images : la commande donnée est
  celle du joueur local ;
- dans `state()` : `B`, `R`, `S` sont des blocs qui cachent un bonus (bombe, portée,
  vitesse) ; en minuscule, un bonus au sol ; la ligne d'un bot se termine par `bot` ; la
  dernière ligne dit `ends in 37` pendant le délai de conclusion, puis `result: winner 1`,
  `result: winner 2 3 4` (plusieurs bots debout) ou `result: no winner` ;
- une partie qui a son résultat est figée : `advance` n'a plus d'effet, il faut `restart` ;
- `window.__ollaga.activeScenes` : doit valoir 0 hors d'un jeu.

## Documents

- Spec du jeu de bombes : `docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md`
- Un plan par étape : `docs/superpowers/plans/`
- Table des noms, du français des documents à l'anglais du code :
  `docs/superpowers/specs/2026-12-04-noms-en-anglais.md`

## Règles

Chacune vient d'un vrai problème rencontré sur ce projet.

1. Aucune dépendance sans l'accord de l'auteur, y compris celles qu'un générateur ajoute.
2. Ne jamais lancer un générateur de projet dans le dépôt, ni avec `--force`.
3. Avant tout test réseau, demander si un VPN est actif.
4. Un onglet en arrière-plan est ralenti par le navigateur : mettre au premier plan l'onglet
   qu'on mesure.
5. `git status` avant chaque commit : pas de cache d'outil (`.vite/`), pas de `dist/`.
6. Une petite étape à la fois, expliquée ; commit et push seulement avec l'accord de l'auteur.
7. Objets Three.js jamais réactifs ; composants atomiques sans composable.
8. Identifiants en anglais : fichiers, fonctions, constantes, types, valeurs de données, classes
   CSS. Un mot français a un seul mot anglais : le prendre dans la table des noms, ou l'y ajouter.
   Restent en français : les commentaires, les titres des tests, les textes affichés, les
   messages d'erreur, l'identifiant et l'adresse d'un jeu (`bombes`, `#/bombes`).
