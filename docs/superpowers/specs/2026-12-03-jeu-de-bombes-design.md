# Ollaga — le jeu de bombes : document de conception

Date : 2026-12-03 — état : **approuvé par l'auteur le 2026-12-03**. Les points
marqués [Claude] sont donc acceptés tels quels, jusqu'à nouvel avis.

Ce document décrit le premier vrai jeu d'Ollaga : ce qu'il doit faire, pourquoi,
et les choix de construction déjà arrêtés. Il ne contient pas de code. Une fois
approuvé, il sert de base au plan de réalisation, étape par étape.

Convention de lecture : chaque point est marqué

- **[Auteur]** quand c'est une décision de l'auteur du projet ;
- **[Claude]** quand c'est un choix proposé par Claude, que l'auteur n'a pas
  encore formellement validé. La section 12 les récapitule tous.

« Bombes » est un **nom de travail**. Le vrai nom du jeu reste à trouver.

---

## 1. Intention

Ollaga, ce sont des jeux d'inspiration rétro, jouables à plusieurs dans le
navigateur, en pair à pair (sans serveur de jeu), gratuits à faire et à jouer.

Le but, dans les mots de l'auteur : **« jouer avec des amis et en même temps
apprendre »**.

Ce jeu-ci est un jeu d'arène où l'on pose des bombes pour éliminer les autres,
dans la tradition du genre né dans les années 80. Il a trois rôles :

1. être un jeu auquel on a vraiment envie de rejouer entre amis, « excellent »
   dans son rendu 3D ;
2. poser le socle commun d'Ollaga (la salle p2p, la coquille de l'application)
   qui resservira au jeu suivant, une course tout-terrain ;
3. être un terrain d'apprentissage : l'auteur est développeur de métier
   (JavaScript, Vue) mais pas dans le jeu vidéo, et il veut **lire et
   comprendre** le code produit.

## 2. Objectifs, non-objectifs, anti-objectifs

### Objectifs de la première version

- Une partie de 1 à 4 joueurs, depuis un navigateur d'ordinateur, sans rien
  installer : l'hôte crée une salle, envoie un lien, les autres rejoignent.
- Les règles classiques du genre, et seulement elles (« pas d'extra »).
- Un salon d'attente où l'hôte règle la partie et la lance ; retour au salon
  après chaque partie.
- Celui qui arrive pendant une partie la regarde en attendant la suivante.
- Un compteur de victoires et de défaites par joueur, pour la soirée.
- Un joueur déconnecté peut récupérer son personnage.
- Des adversaires pilotés par l'ordinateur, très simples, pour tester seul.
- Une première ambiance soignée : le donjon.
- Le jeu n'est téléchargé que lorsqu'on l'ouvre (pas avec la page d'accueil).

### Non-objectifs (volontairement hors de la première version)

- Les extras du genre : coup de pied dans les bombes, gant, détonateur, malus,
  revanche des éliminés.
- Les manches et les matchs en N manches gagnantes.
- Le terrain qui rétrécit en fin de chrono.
- Le téléphone, le tactile. La manette (prévue plus tard).
- Deux joueurs sur le même clavier.
- Les comptes, le classement en ligne, les scores conservés d'une soirée à
  l'autre, les salles publiques, la mise en relation avec des inconnus.
- La reprise de la partie par un autre joueur quand l'hôte s'en va.
- Un relais de secours pour les réseaux difficiles (voir section 3) : on
  l'ajoutera seulement si le besoin se confirme.
- La musique. Les autres ambiances (le sélecteur existe, avec un seul choix).
- Toute optimisation du réseau non justifiée par une mesure (format binaire,
  envoi des seules différences).

### Anti-objectifs (ce qui serait un échec même si « ça marche »)

- Un jeu qui copie l'identité d'un jeu existant : nom, personnage, graphismes,
  musique. On emprunte des mécaniques, jamais une apparence.
- Un code que l'auteur ne peut pas suivre : trop d'abstraction, ou livré par
  gros blocs sans explication.
- Des bibliothèques ajoutées sans en avoir discuté.
- Une page d'accueil qui télécharge tous les jeux.
- Des commandes « pâteuses » pour un invité à 40-80 ms de ping.
- Devoir payer un serveur de jeu, ou demander aux joueurs d'ouvrir un port
  sur leur box.

## 3. Contraintes

**Coût et hébergement.** Tout est gratuit : pages statiques sur GitHub Pages,
annuaire public de PeerJS pour la mise en relation (service gratuit, sans
garantie de disponibilité).

**Réseau.** Les joueurs se parlent en direct (WebRTC). Le test du 2026-12-02 a
montré que cela fonctionne entre un PC derrière une box et un téléphone en 5G,
avec environ 40 ms de ping. Limites connues :

- un joueur derrière un VPN, ou certains réseaux d'entreprise et mobiles, ne
  parvient pas à se connecter sans relais ; consigne en attendant : « coupe ton
  VPN » ;
- le relais fourni par défaut par PeerJS n'existe plus ; le jeu donne donc sa
  propre configuration (serveurs STUN publics, pas de relais) ;
- pas encore testé : deux box de particuliers face à face, et 3-4 joueurs ;
- quiconque connaît le code d'une salle obtient l'adresse IP publique de
  l'hôte : les codes sont longs (8 caractères) et la salle n'existe que tant
  que l'onglet de l'hôte est ouvert.

**Machines visées.** Ordinateurs, navigateurs récents (Chrome, Edge, Firefox),
clavier. Les touches sont lues par leur position physique, pour que ZQSD sur un
clavier AZERTY corresponde à WASD ailleurs.

**Onglet de l'hôte.** Un navigateur ralentit fortement les onglets en
arrière-plan. Comme la partie tourne chez l'hôte, son onglet doit rester
visible. C'est une limite acceptée pour la première version.

**Dépôt public.** Le code est public : aucun secret, aucune donnée personnelle
dans le dépôt.

**Images, modèles, sons.** Uniquement des ressources à licence claire, de
préférence CC0 (domaine public), listées dans un registre des crédits.

**Dépendances.** Le moins possible, chacune justifiée et approuvée par l'auteur
avant installation (liste en section 8).

**Style de code [Auteur].** Bonnes pratiques Vue, composables privilégiés, pas
de sur-ingénierie, code lisible par un humain, « performance first ». Squelette
standard (conventions create-vue, ESLint, Prettier). Composants atomiques :
des props en entrée, des événements en sortie ; seules les vues appellent les
composables. Tout est commenté en français. Le README sert de carte du projet.

**Méthode [Auteur].** S'en tenir aux pratiques éprouvées : spec avant le code,
petites étapes qui laissent chacune le jeu jouable, essai par l'auteur après
chaque étape, un commit par étape. Avancer lentement et expliquer (section 10).

## 4. Les approches envisagées

La question : comment la partie reste-t-elle identique sur tous les écrans ?

| Approche | Principe | Avantages | Inconvénients |
|---|---|---|---|
| **L'hôte arbitre** (retenue) | Le navigateur de l'hôte fait tourner la seule vraie partie. Les invités envoient leurs touches et reçoivent l'état complet 20 à 30 fois par seconde. | Spectateur, arrivée en cours et reconnexion sont simples : il suffit de recevoir l'état suivant. Les bots sont de faux joueurs chez l'hôte. Les écrans ne peuvent pas diverger. | L'invité subit le ping, compensé par l'anticipation locale (section 7). L'hôte n'a aucun délai. Si l'hôte part, la session s'arrête. |
| Tout le monde simule (« lockstep ») | Chaque navigateur fait tourner la même partie ; on n'échange que les touches. | Très peu de données, personne n'est avantagé. | Le jeu va au rythme de la pire connexion. Le calcul doit être identique au bit près partout, sinon les parties divergent en silence. Spectateur et reconnexion demandent quand même d'envoyer l'état complet. |
| Retour arrière (« rollback ») | Chaque écran devine la suite et rejoue en arrière quand il s'est trompé. | La meilleure sensation de jeu. | Le plus difficile à réussir en réseau. Écartée pour un premier jeu ; pourra se greffer sur la première approche si besoin. |

**Choix : l'hôte arbitre**, proposé par Claude et accepté par l'auteur le
2026-12-03. Raison : l'auteur veut un spectateur, la récupération du personnage
après déconnexion et des bots, et c'est la seule approche qui rend les trois
simples. C'est aussi ce que faisait le brouillon de test p2p.

Autres choix de construction comparés :

- **Mise en relation : PeerJS**, plutôt que Trystero. PeerJS a été éprouvé par
  le test de l'auteur ; Trystero n'a pas été essayé sur son réseau. PeerJS est
  enfermé dans un seul module, pour pouvoir être remplacé.
- **Three.js piloté directement**, plutôt qu'une surcouche Vue pour la 3D
  (type TresJS) : une dépendance de moins, et une boucle de jeu à 60 images par
  seconde ne gagne rien à passer par la réactivité de Vue.
- **Pas de routeur ni de magasin d'état** (vue-router, Pinia) : l'adresse de la
  salle tient dans le fragment de l'URL (`#/bombes/CODE`), lu par quelques
  lignes ; l'état partagé vit dans des composables. GitHub Pages ne sachant pas
  rediriger les adresses d'une application, le fragment est la voie simple.

## 5. Les règles du jeu

### 5.1 Le terrain

- Une grille rectangulaire vue de dessus, entourée d'un mur.
- Des **piliers incassables** une case sur deux, en lignes et en colonnes : ils
  dessinent des couloirs. (Cases dont les deux coordonnées sont impaires, en
  comptant à partir de 0 ; la largeur et la hauteur sont donc impaires.)
- Des **blocs cassables** tirés au hasard sur les cases restantes, sauf autour
  des points de départ : chaque départ garde libres sa case et ses deux cases
  voisines, de quoi poser une première bombe et se mettre à l'abri.
- Le **nombre de blocs est exact** : 75 % de ces cases (section 5.7), arrondi,
  soit 76 sur la grille classique ; le hasard ne choisit que leur place. Ce
  n'est pas « chaque case a 75 % de chances », qui donnerait des terrains plus
  ou moins fournis d'une partie à l'autre. **[Claude]**
- Quatre points de départ, un par coin. La place 1 est en haut à gauche, la 2
  en bas à droite, la 3 en haut à droite, la 4 en bas à gauche : à deux, les
  joueurs sont en diagonale. **[Claude]**
- **Taille de la grille : au choix de l'hôte [Auteur]**, parmi 3 ou 4 tailles.
  Tailles proposées **[Claude]** : petite 11 × 9, classique 13 × 11 (par
  défaut), grande 15 × 13.
- Le hasard utilise une **graine** : un nombre tiré par l'hôte à chaque partie,
  qui détermine tout le tirage. Même graine, même terrain : indispensable pour
  rejouer un cas dans un test.

### 5.2 Les joueurs

- **Tous le même personnage ; seule la couleur du casque change [Auteur].**
  La couleur est liée à la place : rouge, bleu, vert, jaune. **[Claude]**
- Déplacement continu (pas case par case), dans quatre directions, sans
  diagonale : si deux touches sont enfoncées, la dernière appuyée l'emporte.
- **Aide au virage** : un joueur légèrement mal aligné devant un couloir y
  glisse au lieu de buter contre le pilier. Sans cela, les déplacements sur
  une grille sont pénibles ; c'est un point de sensation à régler à l'essai.
- Au départ : 1 bombe à la fois, une portée de 2 cases, la vitesse de base.

### 5.3 Les bombes

- On pose une bombe sur la case où l'on se trouve, s'il n'y en a pas déjà une
  et si l'on n'a pas atteint son nombre maximal de bombes posées. « La case où
  l'on se trouve » est celle où se trouve le centre du joueur. **[Claude]**
- Elle explose seule après un délai (la mèche).
- **L'explosion part en croix**, sur la portée du poseur dans chaque direction.
  Un pilier ou le mur l'arrête. Un bloc cassable l'arrête aussi, et il est
  détruit.
  - La portée d'une bombe est celle de son poseur au moment de la pose : un
    bonus ramassé ensuite ne l'allonge pas. **[Claude]**
  - Un bloc détruit disparaît tout de suite, et sa case brûle comme les
    autres : on ne peut pas s'y engouffrer sans mourir. Un bloc arrête toutes
    les explosions du même instant : deux bombes qui explosent ensemble ne
    percent pas deux blocs à la suite. **[Claude]**
- Les flammes restent visibles et mortelles un court instant.
- **Réaction en chaîne** : une bombe touchée par une flamme explose aussitôt.
  Elle n'arrête pas la flamme, qui la traverse et continue. **[Claude]**
- **Une bombe est un obstacle.** Celui qui se trouve sur la case au moment de
  la pose peut en sortir ; dès qu'il en est sorti, elle le bloque comme les
  autres. On peut donc enfermer quelqu'un, ou s'enfermer soi-même.
  - Précisément : une bombe ne gêne pas un joueur qui la chevauche, c'est-à-dire
    qui est à moins d'une case de son centre ; pour tous les autres, sa case est
    fermée comme un pilier. Le poseur est sorti quand il a atteint le centre
    d'une case voisine. Conséquence : un autre joueur qui était à cheval sur la
    case au moment de la pose peut lui aussi la traverser. **[Claude]**
- **Une flamme élimine tout joueur qu'elle touche**, y compris le poseur.
  Elle le touche quand elle brûle sur la case où se trouve son centre : un
  joueur à cheval sur deux cases est épargné tant que son centre n'est pas dans
  la case en feu. C'est le réglage généreux du genre, à juger à l'essai.
  **[Claude]**

### 5.4 Les bonus

Trois bonus, cachés dans une partie des blocs cassables ; ils apparaissent
quand le bloc est détruit et se ramassent en marchant dessus.

| Bonus | Effet |
|---|---|
| Bombe | une bombe de plus posée à la fois |
| Portée | l'explosion va une case plus loin |
| Vitesse | on se déplace plus vite |

- **Le tirage** : les bonus sont tirés à la création de la partie, avec la
  graine, après les blocs. Leur nombre est exact : 35 % des blocs, arrondi
  (27 sur la grille classique). Leur répartition aussi : 40 % de bombes et
  40 % de portées, arrondis, la vitesse reçoit le reste (11, 11 et 5 sur la
  grille classique). **[Claude]**
- Une flamme détruit un bonus resté au sol (sans être arrêtée par lui).
  **[Claude]**
- Un bonus révélé par une explosion n'est pas détruit par cette même
  explosion : il apparaît quand les flammes s'éteignent. **[Claude]**
  Précisément : quand la flamme de la case du bloc détruit s'éteint. Si une
  autre explosion rallume la case entre-temps, le bonus attend ; elle ne le
  détruit pas, puisqu'il n'est pas encore au sol. **[Claude]**
- **Ramasser** : dès que le centre du joueur est sur la case du bonus (la
  même « case du joueur » que pour les flammes), même à l'arrêt. À deux sur
  la case au même instant, le bonus va au joueur de la plus petite place.
  **[Claude]**
- **Au maximum** (voir 5.7), le bonus est ramassé quand même et disparaît
  sans effet. **[Claude]**
- **La vitesse** est une valeur par joueur, en cases par seconde (3,5, puis
  4, 4,5… jusqu'à 6), pas un « niveau ». **[Claude]**
- Les bonus d'un joueur éliminé disparaissent avec lui. **[Claude]**

### 5.5 La fin d'une partie

- **Le dernier survivant gagne.**
- Quand il ne reste qu'un joueur ou aucun, la partie attend un court instant
  avant de conclure. S'il reste un survivant à la fin de ce délai, il gagne ;
  s'il n'en reste aucun, c'est un **nul**. Ce délai évite de déclarer vainqueur
  quelqu'un qui meurt un dixième de seconde plus tard dans la même réaction en
  chaîne. **[Claude]**
- Ce délai ne repart jamais : il court depuis l'instant où il ne reste qu'un
  joueur ou aucun. Si le chrono arrive à zéro pendant le délai, c'est un nul ;
  si les deux tombent au même instant, le survivant gagne. **[Claude]**
- **Une fois le résultat tombé, la partie est figée** : plus rien ne bouge,
  bombes et flammes restent en l'état. Le vainqueur ne peut plus mourir ; les
  bombes d'un joueur éliminé (5.3) n'explosent donc que tant que la partie
  dure. **[Claude]**
- **Quand plus aucun humain n'est en vie, la partie s'arrête** (après le même
  délai), même s'il reste plusieurs bots : personne ne veut regarder des bots
  jouer entre eux. Les bots encore debout sont alors déclarés vainqueurs.
  **[Claude]** Un bot qui tombe pendant le délai ne gagne pas : dans tous les
  cas, les vainqueurs sont les joueurs debout quand le délai finit.
  **[Claude]**
- Deux cas qui n'existent pas pour un joueur. Un bot seul sur le terrain est
  traité comme un entraînement : la partie dure tant qu'il est en vie (c'est
  ce qui permet de vérifier le critère de 6.4). Des bots sans aucun humain :
  la partie s'arrête dès le délai passé, tous vainqueurs ; le salon empêchera
  de la lancer. **[Claude]**
- **Un chrono** : à zéro, la partie s'arrête sur un nul. **[Claude]** (Le
  terrain qui rétrécit, plus intéressant, viendra plus tard.)
- **Seul, sans bot** : c'est un entraînement. Il n'y a pas de vainqueur et rien
  n'est compté. **[Claude]** Il s'arrête comme une partie : quand son joueur
  est éliminé, après le même délai, ou quand le chrono arrive à zéro.
  **[Claude]**
- **Après le résultat** : il reste affiché 3 secondes (5.7), puis c'est le
  retour au salon. Tant que le salon n'existe pas (avant l'étape 6), une
  partie neuve démarre à la place, sur un nouveau terrain. **[Claude]**
- L'hôte peut interrompre une partie et ramener tout le monde au salon ; rien
  n'est alors compté. **[Claude]**

### 5.6 Le compteur

- **Pas de manches ni de match [Auteur]** : les parties s'enchaînent tant que
  le groupe en a envie, et chaque joueur affiche un compteur du type
  « 23 victoires 12 défaites ».
- Une partie avec vainqueur donne une victoire au gagnant (ou aux bots encore
  debout, voir 5.5) et une défaite à chacun des autres participants. Un nul ne
  compte pour personne. **[Claude]**
- **Le compteur suit la personne, pas la place** : il est attaché au jeton du
  joueur (section 6.3). Un joueur qui quitte volontairement la salle perd le
  sien. **[Claude]**
- Les bots ont un compteur comme les autres, effacé quand l'hôte retire le
  bot. **[Claude]**
- Le compteur vit chez l'hôte, le temps de la session. Il n'est pas conservé
  quand la salle se ferme.

### 5.7 Valeurs de réglage de départ

Toutes ces valeurs sont regroupées dans un seul fichier et **se règlent à
l'essai** : ce sont des points de départ **[Claude]**, pas des décisions.

| Réglage | Valeur de départ |
|---|---|
| Vitesse de base | 3,5 cases par seconde |
| Gain par bonus de vitesse | + 0,5 case par seconde, 6 au maximum |
| Bombes | 1 au départ, 8 au maximum |
| Portée | 2 cases au départ, 8 au maximum |
| Mèche | 2,5 secondes |
| Durée des flammes | 0,5 seconde |
| Blocs cassables | 75 % des cases libres, hors zones de départ |
| Blocs contenant un bonus | 35 % |
| Répartition des bonus | bombe 40 %, portée 40 %, vitesse 20 % |
| Chrono | 3 minutes |
| Délai avant de conclure une partie | 1 seconde |
| Affichage du résultat avant le retour au salon | 3 secondes |

## 6. La salle et le déroulement d'une soirée

### 6.1 Parcours

1. **Accueil d'Ollaga** : la liste des jeux (un seul pour l'instant), un champ
   pour le pseudo, « Créer une salle » ou « Rejoindre » avec un code.
2. **Salon d'attente [Auteur]** : les quatre places, les réglages, le lien à
   copier. L'hôte lance la partie.
3. **Partie.**
4. **Résultat** affiché quelques secondes, puis **retour au salon ; l'hôte
   relance [Auteur]**.

Ce que le salon montre, pour fixer les idées (la mise en page se décidera
maquette à l'appui, au moment de le construire) :

```
 Salle K7M2-QX9D            [ Copier le lien ]

 1  ● rouge   Alex (hôte)       23 V · 12 D
 2  ● bleu    Sam               12 V · 23 D
 3  ● vert    Bot 1              0 V · 35 D      [ Retirer ]
 4  ● jaune   — libre —                          [ Ajouter un bot ]

 Grille    ( ) Petite   (•) Classique   ( ) Grande
 Ambiance  (•) Donjon

 En attente : Léa (regarde, jouera à la prochaine partie)

                                    [ Lancer la partie ]
```

### 6.2 Règles de la salle

- **Code** de 8 caractères, sans caractères ambigus (ni 0/O, ni 1/I/L). Le lien
  partagé contient le code : `…/ollaga/#/bombes/K7M2QX9D`.
- **Pseudo** : 1 à 12 caractères, mémorisé dans le navigateur. Comme tout ce
  qui vient d'un autre joueur, il est vérifié et affiché comme du texte, jamais
  interprété.
- **Quatre places [Auteur : 1 à 4 joueurs].** L'hôte occupe la place 1 ; les
  invités prennent la première place libre, dans l'ordre d'arrivée.
- **Une personne n'est pas une place [Claude].** La salle connaît des
  *personnes* (un jeton, un pseudo, un compteur) et quatre *places* (libre,
  occupée par une personne, ou occupée par un bot). Un spectateur est une
  personne sans place. C'est ce modèle que le jeu suivant réutilisera.
- **Quitter volontairement** (bouton « Quitter la salle ») : la place est
  libérée, le jeton oublié, le compteur perdu. En pleine partie, le personnage
  est éliminé sur-le-champ, comme s'il avait été touché. **[Claude]**
- Pas de changement de place ni de roulement organisé à plus de quatre en
  première version : un spectateur joue quand une place se libère. **[Claude]**
- **Réglages de l'hôte [Auteur]** : taille de la grille, ambiance. Les invités
  voient les réglages changer en direct mais ne peuvent pas y toucher.
- **Bots** : l'hôte en ajoute ou en retire sur les places libres.
- **Qui arrive pendant une partie attend et regarde [Auteur]** ; au retour au
  salon, il prend une place libre, avec un compteur à zéro.
- Au-delà de quatre joueurs, les suivants restent spectateurs jusqu'à ce
  qu'une place se libère. Une salle accepte au plus 4 spectateurs. **[Claude]**
- **Si l'hôte s'en va, la session s'arrête** : les invités voient un message
  clair et reviennent à l'accueil.
- Les versions du jeu doivent concorder : un invité dont la page est plus
  ancienne que celle de l'hôte (cache du navigateur) reçoit le message
  « recharge la page » au lieu d'un comportement bizarre. **[Claude]**

### 6.3 Déconnexion et reconnexion

Décision de l'auteur : **pouvoir récupérer son personnage, bloqué en
attendant**.

- Chaque invité garde dans son navigateur un jeton secret, propre à la salle.
  C'est ce jeton, et non la connexion, qui identifie sa place.
- Quand sa connexion tombe en pleine partie, son personnage reste **figé sur
  place et vulnérable** **[Claude]**, avec une marque « déconnecté ».
- Sa page tente de se reconnecter toute seule pendant une minute, puis propose
  un bouton « Réessayer ». Recharger la page (F5) ou rouvrir le lien revient au
  même : le jeton le ramène à sa place.
- S'il revient et que son personnage est vivant, il en reprend le contrôle.
  S'il est mort entre-temps, il regarde jusqu'au retour au salon. **[Claude]**
- Au salon, sa place lui reste réservée, marquée « déconnecté », avec son
  compteur. L'hôte peut **libérer la place** à la main. Si l'hôte lance une
  partie pendant qu'un joueur est déconnecté, ce joueur n'y participe pas.
  **[Claude]**
- Si l'hôte recharge sa page, la session est perdue (voir non-objectifs).

### 6.4 Les bots

Demande de l'auteur : « pas bêtes les IA, mode ultra simple pour tester ».
Ce que « ultra simple » recouvre ci-dessous est la lecture de Claude,
présentée à l'auteur le 2026-12-03 et non contestée. **[Claude]**

- Un bot est un **faux joueur que l'hôte fait tourner**. Il produit des appuis
  de touches, exactement comme un humain : les règles ne font aucune différence
  entre les deux.
- Il sait faire trois choses :
  1. **fuir** : s'il se trouve sur une case qui va être touchée par une
     explosion, il va vers la case sûre la plus proche ;
  2. **avancer** : sinon, il marche vers le bloc cassable le plus proche ;
  3. **poser une bombe** à côté du bloc, seulement s'il a un abri atteignable,
     puis s'y rendre et attendre.
- Il ne chasse pas les joueurs, ne cherche pas les bonus, et il n'y a pas de
  niveaux de difficulté.
- Précisions de l'étape 5, à juger à l'essai **[Claude]** :
  - un bot réfléchit à chaque pas et ne retient rien d'un pas à l'autre ; il
    ne tire rien au sort ;
  - une case est **dangereuse** si l'explosion d'une bombe posée la toucherait,
    quelle que soit la mèche qui lui reste, ou si elle brûle. Le bot ne compte
    pas le temps : la bombe d'un autre, ou une réaction en chaîne, peut le
    prendre de vitesse ;
  - pour fuir, il ne traverse ni bombe ni flamme ; sans case sûre atteignable,
    il ne bouge pas ;
  - pour rejoindre un bloc, il ne passe jamais par une case dangereuse ; sans
    chemin sûr, il attend ;
  - il pose sur la case la plus proche qui touche un bloc et d'où il aura un
    abri, atteignable avec une demi-seconde d'avance sur la mèche ;
  - une bombe à la fois : tant qu'une de ses bombes est posée, il attend à
    l'abri ;
  - il ramasse les bonus sur lesquels il passe, sans les chercher ;
  - arrivé à l'abri, il se cale au centre de sa case.
- En attendant le salon (avant l'étape 6), une partie se joue contre trois
  bots, aux places 2, 3 et 4. **[Claude]**
- Critère vérifiable : un bot seul sur le terrain survit deux minutes, sur un
  lot de graines différentes.

### 6.5 Commandes

- Se déplacer : flèches, ou ZQSD (position physique des touches).
- Poser une bombe : Espace. Une pression, une bombe : tenir la touche n'en pose
  pas d'autres, et une pression faite quand on ne peut pas poser est perdue.
  **[Claude]**
- Échap : menu (l'hôte peut ramener tout le monde au salon ; un invité peut
  quitter la salle).
- Manette : plus tard, avec l'interface que les navigateurs fournissent déjà.

## 7. Comment c'est construit

### 7.1 Les quatre morceaux et la règle qui les sépare

| Morceau | Rôle | Connaît |
|---|---|---|
| **Simulation** | Les règles : à partir de l'état du jeu et des touches, calcule l'état suivant. | Rien d'autre que TypeScript. Ni Vue, ni Three.js, ni réseau, ni horloge, ni page web. |
| **Rendu** | Dessine l'état avec Three.js. | Lit l'état, ne le modifie jamais. |
| **Réseau** | Transporte les touches vers l'hôte et l'état vers les invités. | Ne connaît pas les règles. |
| **Interface** | Accueil, salon, scores, menus, avec Vue. | Parle aux autres par des composables. |

Cette séparation est la pratique la plus constante du métier. Elle permet de
tester les règles sans écran ni réseau, et de changer d'ambiance sans toucher
aux règles.

**La simulation avance à pas fixe** : 60 fois par seconde, toujours de la même
durée, quel que soit le nombre d'images affichées. À état, touches et graine
identiques, elle donne toujours le même résultat. C'est ce qui rend un bug
reproductible.

### 7.2 Vue et la performance

Règle pour concilier « bonnes pratiques Vue » et « performance first » :

- **l'état du jeu n'est pas réactif**. Il change 60 fois par seconde ; le
  rendre réactif ferait travailler Vue pour rien. Les objets Three.js ne sont
  jamais placés dans un `ref` ou un `reactive` ;
- **Vue ne voit qu'un petit résumé** (chrono, joueurs, compteurs, bonus du
  joueur local), mis à jour quand il change, pour afficher les scores par-
  dessus l'image du jeu ;
- un composable fait le lien : il démarre et arrête le jeu avec la vie du
  composant, et expose ce résumé ;
- dans les passages critiques (boucle de jeu, rendu, réseau), quand lisibilité
  et vitesse s'opposent, la vitesse l'emporte et un commentaire dit pourquoi.
  Partout ailleurs, la lisibilité d'abord.

### 7.3 Organisation des dossiers

Un seul projet, squelette create-vue. Indicatif : le détail des fichiers
revient au plan.

```
src/
  main.ts, App.vue
  common/             ce qui est partagé entre les jeux — le strict minimum
    network/          la salle p2p : connexion, places, jetons (PeerJS est ici,
                      et nulle part ailleurs)
    composables/      useRoom, …
    components/       boutons, champs, cartes
    views/            accueil, salon
  games/
    index.ts          la liste des jeux, chacun chargé à la demande
    bombs/
      simulation/     les règles, les réglages, le hasard à graine, les bots
      rendering/      la scène Three.js
      themes/         une ambiance = un fichier de données (dungeon.ts)
      network/        les messages propres au jeu, l'anticipation locale
      composables/    le lien avec Vue
      components/     scores en jeu, réglages du salon propres au jeu
      assets/         les modèles 3D retenus
```

- **Le commun reste minimal [Claude]** : la salle p2p et la coquille de
  l'application. Le reste n'y est déplacé que le jour où un deuxième jeu en a
  besoin. Deviner aujourd'hui ce qui sera commun à un jeu de course, c'est le
  meilleur moyen de se tromper.
- **Chargement à la demande [Auteur : projet « chunké »]** : la page d'accueil
  ne contient que Vue, le commun et PeerJS. Three.js et le jeu sont téléchargés
  quand on entre dans une salle ; le salon en profite pour les charger pendant
  que les joueurs arrivent.

### 7.4 Le réseau

**Chez l'hôte** : la simulation tourne à 60 pas par seconde ; l'état complet
est envoyé à tous 30 fois par seconde. Une grille de 13 × 11 cases, quatre
joueurs et quelques bombes tiennent en un à deux kilo-octets : envoyer tout
l'état à chaque fois est le plus simple et suffit largement. Le format est du
JSON.

**Chez l'invité** : ses touches partent vers l'hôte dès qu'elles changent.

- **Anticipation locale** : son propre personnage bouge tout de suite sur son
  écran, avec la même fonction de déplacement que la simulation, sans attendre
  la réponse de l'hôte. Quand l'état de l'hôte arrive, l'invité corrige sa
  position en douceur s'il s'était trompé. Sans cela, on sent le ping à chaque
  pas : l'auteur l'a constaté sur le brouillon à 40 ms.
- **Les autres joueurs** sont affichés avec un léger retard, en glissant d'un
  état reçu au suivant, pour un mouvement fluide.
- **Ses bombes** apparaissent quand l'hôte les confirme. C'est le compromis de
  la première version ; on jugera à l'essai s'il faut aussi les anticiper.

**Le transport** est une petite interface (envoyer, recevoir, connecté,
déconnecté) avec deux réalisations : PeerJS pour de vrai, et une version « en
mémoire » qui relie un hôte et des invités dans la même page. La seconde sert
aux tests : elle permet de vérifier le protocole, l'anticipation et la
reconnexion sans dépendre d'internet, et d'y simuler du retard.

**Méfiance.** Tout message reçu d'un pair est vérifié (type, bornes) avant
usage, des deux côtés. Un message invalide est ignoré.

**Canal.** La première version utilise un seul canal fiable et ordonné.
Envoyer les états sur un canal « sans garantie » éviterait qu'un paquet perdu
retarde les suivants : c'est l'amélioration à essayer en premier si l'on
observe des saccades, pas avant.

### 7.5 Le rendu et l'ambiance « donjon »

- **Caméra** fixe, vue de dessus légèrement inclinée, qui cadre tout le terrain
  quelle que soit la taille de la grille et de la fenêtre.
- **Une ambiance est une donnée** : quels modèles pour le sol, le pilier, le
  bloc cassable et le mur, quelles lumières, quelles couleurs. **Elle ne change
  jamais les règles.** Le salon propose un sélecteur d'ambiance **[Auteur :
  3-4 choix au final]** qui n'a qu'une entrée en première version **[Claude]**.
- **Première ambiance : le donjon [Auteur]**, avec les kits gratuits de
  KayKit (licence CC0, format glTF) :
  - décor : Dungeon Pack — dalles de sol, piliers de pierre pour l'incassable,
    caisses et tonneaux pour le cassable, murs et torches pour la bordure ;
  - personnage : le chevalier du pack Adventurers. Vérifié dans le fichier de
    la version 1.0 : le casque est une pièce séparée (`Knight_Helmet`), donc
    on peut le teinter par joueur ; les animations utiles existent (`Idle`,
    `Walking_A`, `Running_A`, `Death_A`, `Cheer`). À revérifier sur la version
    courante au téléchargement.
- **Bombes, flammes et bonus sont fabriqués en code [Claude]** (formes simples,
  matière lumineuse, lumière) : aucun kit ne les fournit dans ce style, et cela
  donne au jeu une identité propre. Les explosions éclairent le donjon.
- **Lisibilité avant tout** : sol, incassable, cassable, bombe, flamme, bonus
  et joueurs doivent se distinguer d'un coup d'œil. Les obstacles ne doivent
  pas cacher la case qui se trouve derrière eux. Le choix final des pièces se
  fait à l'œil, par l'auteur.
- **Performance** : les pièces répétées (sol, piliers, blocs) sont dessinées en
  une seule passe par type de pièce (`InstancedMesh`) ; le nombre de lumières
  dynamiques est plafonné ; le fichier du chevalier (3,5 Mo avec ses 76
  animations) est élagué pour ne garder que celles qui servent. Cible : 60
  images par seconde stables sur un ordinateur portable ordinaire. La machine
  de l'auteur est trop puissante pour en juger : il faudra une machine de
  référence plus modeste avant l'étape du donjon (section 14). En attendant,
  on reste sobre : pas d'ombres calculées en temps réel par défaut.
  **[Claude]**
- **Sons** : quelques bruitages (pose, explosion, bonus, élimination, victoire)
  dans une étape tardive, écrits en code plutôt qu'enregistrés, et jugés à
  l'oreille par l'auteur. **[Claude]**

### 7.6 Mise en ligne

GitHub Pages sert aujourd'hui les fichiers du dépôt tels quels. Une application
Vite doit être **construite** avant d'être publiée : une action GitHub s'en
charge à chaque envoi sur la branche principale. Cela demande à l'auteur un
réglage, une seule fois, dans les paramètres du dépôt (source de Pages :
« GitHub Actions »). Le brouillon de test p2p reste accessible tant que la
vraie salle ne le remplace pas.

## 8. Dépendances proposées

Rien n'est installé tant que l'auteur n'a pas approuvé cette liste. Versions
relevées sur le registre npm le 2026-12-03.

**Dans le jeu livré aux joueurs**

| Paquet | Version | Pourquoi |
|---|---|---|
| `vue` | 3.5 | accueil, salon, scores, menus |
| `three` | 0.187 | le rendu 3D ; son chargeur de fichiers glTF est fourni avec |
| `peerjs` | 1.5 | la mise en relation p2p, éprouvée par le test |

**Pour développer seulement (rien n'arrive chez les joueurs)**

| Paquet | Version | Pourquoi |
|---|---|---|
| `vite`, `@vitejs/plugin-vue` | 8.4, 6.1 | serveur de développement, construction, découpage en morceaux |
| `typescript`, `vue-tsc` | 7.0, 3.3 | typage et vérification des types |
| `@types/three` | 0.187 | les types de Three.js, qui ne sont pas fournis avec lui |
| `eslint`, `prettier` et leurs réglages create-vue | 10, 3 | squelette standard |
| `vitest` | 5.1 | tests des règles du jeu |

**Plus tard, à proposer le moment venu** : un outil pour élaguer le modèle du
chevalier (glTF-Transform, utilisé ponctuellement), un générateur de bruitages
en code (ZzFX, environ 1 Ko), éventuellement un pilote de navigateur pour des
vérifications automatiques.

**Écartés** : vue-router, Pinia, surcouche Vue pour Three.js, moteur physique,
bibliothèque d'entités, kit de composants d'interface, bibliothèque audio.

## 9. Comment on vérifie

- **Tests automatiques des règles** : propagation d'une explosion, réaction en
  chaîne, destruction d'un bloc et apparition du bonus, ramassage, élimination,
  victoire et nul avec le délai, chrono, bombe-obstacle, terrain généré avec
  ses zones de départ libres, survie d'un bot. Un test doit pouvoir échouer.
- **Tests du réseau en mémoire** : un hôte et des invités dans le même
  programme, avec du retard simulé ; arrivée en cours de partie, coupure puis
  retour d'un invité.
- **Un crochet de test dans la page**, en développement seulement : lire l'état
  du jeu en texte, avancer l'horloge pas à pas, injecter des touches. Il permet
  à Claude de vérifier une étape dans le navigateur avant de la présenter.
- **L'essai par l'auteur** après chaque étape : les sensations, la lisibilité,
  l'allure et le son se jugent par un humain.
- **Un vrai test réseau, le plus tôt possible** : deux box de particuliers,
  puis 3-4 joueurs. Il se fait avec le brouillon de test p2p déjà en ligne,
  sans attendre la vraie salle, dès qu'un ami a cinq minutes, et au plus tard
  avant l'étape 6 (section 11). S'il échoue, la question du relais se pose
  avant de construire la salle, pas après. **[Claude]** Avant tout test
  réseau, vérifier qu'aucun VPN n'est actif.

## 10. Façon de travailler

Demande de l'auteur : « coder lentement et m'informer, ou alors un artefact
(non partagé car projet perso) bien vulgarisé ».

- **Une petite étape à la fois.** Avant : ce qui va être écrit et pourquoi.
  Après : ce qui a été écrit, fichier par fichier, et par où commencer la
  lecture. Puis on s'arrête : l'auteur lit, essaie, réagit. Un commit par
  étape, avec son accord.
- **Une page d'explication privée [Claude]**, tenue à jour à chaque étape :
  schémas et explications des notions propres au jeu vidéo (boucle de jeu, pas
  fixe, synchronisation, anticipation, scène 3D). Elle n'est jamais partagée.
  Elle ne répète pas les bases du développement, que l'auteur connaît.
- **Dans le dépôt** : un README qui sert de carte (« je veux changer X → va
  dans Y ») avec un glossaire, un registre des crédits, et un fichier de
  consignes court pour Claude, fait de règles nées de vrais problèmes.

## 11. Ordre indicatif des étapes

Le plan détaillé viendra après l'accord sur ce document. Ordre proposé
**[Claude]**, chaque étape laissant quelque chose de jouable ou de visible :

1. Squelette du projet, mise en ligne automatique, accueil, jeu chargé à la
   demande.
2. Un terrain et un joueur qui s'y déplace, seul, avec des formes simples.
3. Bombes, explosions, blocs, élimination.
4. Bonus, fin de partie, chrono.
5. Bots : dès ce moment, l'auteur peut faire une vraie partie seul.
6. La salle commune : créer, rejoindre, places, pseudos, réglages, lancement,
   retour au salon, compteur.
7. La partie en réseau : touches vers l'hôte, état vers les invités,
   spectateur.
8. Anticipation locale chez l'invité.
9. Déconnexion et reconnexion.
10. L'ambiance donjon : modèles, chevalier animé, casques, lumières.
11. Bruitages et finitions.

Les formes simples des étapes 2 à 9 sont volontaires : on règle d'abord les
sensations et le réseau, on habille ensuite. L'ordre peut changer si l'auteur
préfère voir le donjon plus tôt.

## 12. Les choix de Claude, à vérifier

Tout ce qui suit a été rempli par Claude, pas décidé par l'auteur.

**Règles**

1. Trois tailles de grille : 11 × 9, 13 × 11 (défaut), 15 × 13.
2. Couleur du casque liée à la place (rouge, bleu, vert, jaune), places 1 et 2
   en diagonale.
3. Un chrono de 3 minutes qui se termine par un nul.
4. Un délai d'une seconde avant de conclure une partie.
5. Compteur : victoire au gagnant, défaite aux autres participants, un nul ne
   compte pour personne ; les bots ont un compteur.
6. Seul sans bot : entraînement, rien n'est compté.
7. L'hôte peut interrompre une partie.
8. Une flamme détruit un bonus au sol sans être arrêtée ; les bonus d'un
   éliminé disparaissent.
9. Toutes les valeurs de réglage de la section 5.7.
9 bis. La partie s'arrête quand plus aucun humain n'est en vie ; les bots
   encore debout gagnent.
9 ter. Ce que savent faire les bots (section 6.4) : fuir, avancer vers un
   bloc, poser une bombe et s'abriter ; ils ne chassent pas.
9 quater. Les précisions de l'étape 3, acceptées avec son plan le 5 décembre
   2026 et à juger à l'essai : un nombre de blocs exact (5.1) ; la case d'un
   joueur est celle de son centre, pour poser comme pour être touché par une
   flamme ; une bombe laisse passer qui la chevauche ; la portée d'une bombe
   est fixée à la pose ; une flamme traverse une bombe ; un bloc détruit
   disparaît tout de suite et arrête toutes les explosions du même instant
   (5.3) ; une pression d'Espace, une bombe (6.5).
9 quinquies. Les précisions de l'étape 4, acceptées avec son plan le 9 décembre
   2026 et à juger à l'essai : des bonus tirés à la création, après les blocs,
   en nombre et en répartition exacts ; un bonus qui attend que sa case
   s'éteigne ; ramasser par la case du centre, même au maximum, la plus petite
   place d'abord ; la vitesse en cases par seconde (5.4) ; un délai qui ne
   repart pas, et le chrono qui l'emporte sauf au même instant ; une partie
   figée une fois le résultat tombé ; un entraînement qui s'arrête comme une
   partie ; une partie neuve après le résultat, en attendant le salon (5.5).
9 sexies. Les précisions de l'étape 5, acceptées avec son plan le 10 décembre
   2026 et à juger à l'essai : un bot sans mémoire ni hasard ; le danger sans
   compter le temps ; une bombe à la fois, avec un abri atteignable une
   demi-seconde avant l'explosion ; le calage au centre de la case (6.4) ; les
   vainqueurs sont les joueurs debout à la fin du délai ; un bot seul vaut un
   entraînement (5.5) ; trois bots en attendant le salon.

**Salle**

10. Au plus 4 spectateurs en plus des 4 joueurs.
10 bis. Personnes et places séparées ; le compteur suit la personne ; quitter
   volontairement libère la place et efface le compteur ; pas de roulement
   organisé à plus de quatre.
11. Déconnecté : personnage figé et vulnérable ; place réservée au salon
    jusqu'à ce que l'hôte la libère ; le déconnecté ne participe pas à une
    partie lancée sans lui.
12. Vérification que tout le monde a la même version du jeu.
13. Pas de bouton pour exclure un joueur (le code de la salle est privé).

**Construction**

14. Le commun limité à la salle p2p et à la coquille.
15. Pas de routeur, pas de magasin d'état ; la salle dans le fragment de l'URL.
16. Simulation dans la page de l'hôte, onglet visible obligatoire.
17. État complet en JSON, 30 fois par seconde, sur un canal fiable.
18. Bombes, flammes et bonus fabriqués en code.
19. Une seule ambiance en première version.
20. Bruitages en fin de parcours, pas de musique.
21. L'ordre des étapes de la section 11.
22. Une page d'explication privée en plus des explications au fil de l'eau.
23. Le test réseau entre deux box fait avec le brouillon, avant l'étape 6.
24. Pas d'ombres en temps réel par défaut, faute de machine de référence.

## 13. Ce qui est laissé au constructeur

- Le détail des fichiers dans chaque dossier, les noms, les types.
- Le format exact des messages réseau et de l'état.
- La technique de l'anticipation locale et de la correction en douceur.
- La technique d'éclairage et d'ombres, choisie mesures à l'appui.
- Le choix précis des pièces du donjon, soumis à l'œil de l'auteur.
- La liste détaillée des tests.
- Les valeurs de réglage, à ajuster avec l'auteur à l'essai.

## 14. Questions ouvertes

- Le nom du jeu.
- Faut-il un relais de secours ? À décider après le test entre deux box. Un
  relais demande des identifiants, qu'on ne peut pas ranger dans un dépôt
  public ni dans une page statique : ce serait un vrai sujet à part.
- Sur quelle machine modeste mesurer les performances (un portable sans carte
  graphique dédiée, celui d'un ami) ?
- Changer de place ou céder la sienne à un spectateur, si le groupe dépasse
  quatre.
- La suite, une chose à la fois, après avoir joué : terrain qui rétrécit, coup
  de pied, manette, deuxième ambiance, musique.

## Glossaire

- **Hôte** : le joueur qui crée la salle ; son navigateur fait tourner la
  partie.
- **Pas de simulation** : une petite avancée du jeu, de durée fixe (1/60 s).
- **État** : tout ce qu'il faut pour décrire la partie à un instant donné
  (terrain, joueurs, bombes, flammes, bonus, chrono).
- **Anticipation locale** : afficher tout de suite l'effet de ses propres
  touches, sans attendre la confirmation de l'hôte.
- **Graine** : le nombre de départ d'un tirage au hasard reproductible.
- **Ping** : le temps d'un aller-retour entre deux joueurs.
- **STUN** : un service public qui indique à un navigateur son adresse vue
  d'internet, pour que deux joueurs puissent se joindre en direct.
- **Relais (TURN)** : un serveur par lequel passent les données quand deux
  réseaux refusent de se parler en direct.
- **Kit** : un ensemble de modèles 3D d'un même artiste, dans un même style.
- **glTF / GLB** : le format standard des modèles 3D sur le web.
- **CC0** : domaine public ; utilisation libre, sans obligation de citer.
- **Morceau (chunk)** : une partie du programme téléchargée seulement quand on
  en a besoin.
