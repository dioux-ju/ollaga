// Le hasard à graine.
//
// Un ordinateur ne sait pas tirer au sort : il calcule. Un générateur de hasard part d'un
// nombre, la graine, et le transforme encore et encore par un calcul qui brouille ses chiffres.
// La suite obtenue a l'air imprévisible, mais elle est entièrement fixée par la graine : la
// même graine redonne exactement la même suite.
//
// C'est ce qu'il faut à la simulation. `Math.random` donnerait un terrain différent à chaque
// fois : impossible à rejouer dans un test, et différent chez l'hôte et chez les invités. Avec
// une graine, il suffit de transmettre un seul nombre pour que tout le monde tire le même
// terrain.
//
// Limite connue : le tirage garde sa position dans la suite dans une variable à lui, hors de
// l'état de la partie. Cela suffit tant que le hasard ne sert qu'à créer la partie. Le jour où
// il servira en cours de partie, sa position devra entrer dans l'état.

/** Un tirage : rend un nombre de 0 (compris) à 1 (exclu). */
export type Random = () => number

/**
 * Crée un tirage reproductible : la même graine donne toujours la même suite de nombres.
 *
 * L'algorithme s'appelle « mulberry32 ». Il est dans le domaine public, tient en quelques
 * lignes et suffit largement pour un jeu. Il ne faut pas s'en servir pour de la sécurité : qui
 * connaît la graine connaît toute la suite.
 *
 * Il calcule sur des entiers de 32 bits, c'est-à-dire de 0 à 4 294 967 295.
 *
 * @param seed la graine, un entier
 */
export function createRandom(seed: number): Random {
  // La position dans la suite. `>>> 0` transforme un nombre en entier de 32 bits sans signe :
  // c'est la façon habituelle de l'écrire en JavaScript.
  let a = seed >>> 0

  return () => {
    // On avance d'un grand pas fixe à chaque tirage. Quand le total dépasse 32 bits, `>>> 0`
    // n'en garde que les 32 bits du bas : le compteur fait le tour et repart du début.
    a = (a + 0x6d2b79f5) >>> 0

    // Puis on brouille ce compteur, pour que deux positions voisines donnent des résultats
    // sans rapport. Deux outils :
    //  - `t ^ (t >>> 15)` décale les bits de 15 crans vers la droite et les combine à
    //    l'original (« ou exclusif ») : les bits du haut viennent perturber ceux du bas ;
    //  - `Math.imul` multiplie deux entiers en ne gardant que les 32 bits du bas du résultat.
    //    Une multiplication ordinaire perdrait en précision sur d'aussi grands nombres.
    // `t | 1` et `t | 61` forcent quelques bits à 1 : le multiplicateur n'est jamais nul.
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)

    // Un dernier brassage, puis on ramène l'entier entre 0 et 1 en le divisant par
    // 4 294 967 296, le nombre de valeurs possibles. Le résultat n'atteint donc jamais 1.
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Tire un entier de 0 (compris) à `max` (exclu). */
export function randomInt(random: Random, max: number): number {
  return Math.floor(random() * max)
}
