// Les bots : de faux joueurs, joués par l'ordinateur.
//
// Un bot ne touche jamais à la partie. Comme un clavier, il produit une commande : une direction
// ou rien, une bombe ou non. Les règles la jouent ensuite comme celle de n'importe quel joueur
// (voir `advance` dans match.ts) : un bot marche, pose et meurt par le même code qu'un humain.
//
// Un bot ne retient rien d'un pas à l'autre : à chaque pas il regarde la partie telle qu'elle
// est, et décide. Tout ce qu'il sait est dans l'état de la partie. Il ne tire rien au sort : la
// même partie donne toujours la même décision.
import type { Command, MatchState, Player } from './match'

/**
 * La commande de celui qui ne demande rien. Un seul objet, rendu chaque fois qu'un bot n'a rien
 * à faire : personne ne doit le modifier.
 */
const IDLE: Command = { direction: null, bomb: false }

/**
 * Ce que ce bot demande pour le pas à venir.
 *
 * Pour l'instant, rien : il reste où il est. Les deux paramètres serviront dès qu'il saura
 * fuir : la signature est déjà la bonne.
 *
 * @param state la partie, qui n'est pas modifiée
 * @param bot le joueur à faire jouer
 */
// oxlint-disable-next-line no-unused-vars -- provisoire : les paramètres servent dès la tâche « fuir »
export function decideBot(state: MatchState, bot: Player): Command {
  return IDLE
}

/**
 * Écrit dans `commands` la commande de chaque bot, à son rang dans `state.players` : c'est là
 * que `advance` la lira. Les rangs des humains ne sont pas touchés ; c'est à celui qui appelle
 * d'y mettre leurs commandes.
 *
 * Un bot éliminé reçoit la commande vide : sa dernière décision ne reste pas dans la liste.
 */
export function fillBotCommands(state: MatchState, commands: Command[]): void {
  for (let index = 0; index < state.players.length; index++) {
    const player = state.players[index]
    if (player === undefined || !player.bot) continue
    commands[index] = player.alive ? decideBot(state, player) : IDLE
  }
}
