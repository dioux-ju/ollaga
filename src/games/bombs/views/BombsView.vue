<script setup lang="ts">
// Vue du jeu de bombes : une toile, sur laquelle le jeu dessine ; par-dessus, le tableau de
// bord, le résultat quand la partie est finie, et un lien de retour.
// Tout le jeu est démarré et arrêté par le composable useBombsGame.
import { computed, useTemplateRef } from 'vue'

import { HOME_ADDRESS } from '@/common/address'
import ScreenMessage from '@/common/components/ScreenMessage.vue'
import MatchHud from '@/games/bombs/components/MatchHud.vue'
import { useBombsGame } from '@/games/bombs/composables/useBombsGame'
import { type Outcome } from '@/games/bombs/summary'

/** Le titre affiché pour chaque issue. */
const OUTCOME_TITLES: Record<Outcome, string> = {
  win: 'Victoire !',
  loss: 'Défaite',
  tie: 'Match nul',
  training: 'Entraînement terminé',
}

/** La toile : la balise canvas sur laquelle Three.js dessine. */
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')

const { error, summary } = useBombsGame(canvas)

/** Le titre du résultat à afficher ; nul tant que la partie dure. */
const resultTitle = computed(() => {
  const outcome = summary.value?.outcome
  return outcome ? OUTCOME_TITLES[outcome] : null
})
</script>

<template>
  <div class="bombs">
    <canvas v-if="error === null" ref="canvas" class="bombs__canvas"></canvas>
    <ScreenMessage v-else title="L'affichage 3D n'a pas pu démarrer." :text="error" />

    <!-- Le résultat : un voile sur l'image figée. Il est placé avant le tableau de bord et le
         lien, qui restent donc au-dessus de lui : lisible pour l'un, cliquable pour l'autre. -->
    <div v-if="resultTitle !== null" class="bombs__result" role="status">
      <ScreenMessage :title="resultTitle" text="Nouvelle partie dans un instant…" />
    </div>

    <!-- Les props sont passées une par une : le résumé contient aussi l'issue de la partie,
         qui ne regarde pas le tableau de bord. -->
    <MatchHud
      v-if="summary"
      class="bombs__hud"
      :seconds-left="summary.secondsLeft"
      :bomb-capacity="summary.bombCapacity"
      :range="summary.range"
      :speed="summary.speed"
    />

    <a class="bombs__back" :href="HOME_ADDRESS">Retour à l'accueil</a>
  </div>
</template>

<style scoped>
/* Le jeu prend toute la place que la page lui laisse. « position: relative » sert de repère
   à la toile et au lien, posés par-dessus. */
.bombs {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* La toile remplit exactement la zone du jeu. Sa taille à l'écran est décidée ici, en CSS ;
   le nombre de pixels réellement dessinés est réglé par la scène (voir gameScene.ts). */
.bombs__canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

/* Le voile du résultat couvre toute l'image, qu'on devine encore dessous. « display: flex »
   laisse le message prendre toute la place et se centrer. */
.bombs__result {
  position: absolute;
  inset: 0;
  display: flex;
  background: color-mix(in srgb, var(--background) 70%, transparent);
}

/* Le lien de retour flotte au-dessus de l'image, en haut à gauche. */
.bombs__back {
  position: absolute;
  top: 1rem;
  left: 1rem;
}

/* Le tableau de bord flotte en haut, au centre. */
.bombs__hud {
  position: absolute;
  top: 0.75rem;
  left: 50%;
  transform: translateX(-50%);
  max-width: calc(100% - 1rem);
}

/* Sur un écran étroit, il n'y a pas la place à côté du lien de retour : il passe dessous. */
@media (max-width: 45rem) {
  .bombs__hud {
    top: 3rem;
  }
}
</style>
