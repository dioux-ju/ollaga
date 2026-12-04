<script setup lang="ts">
// Vue du jeu de bombes : une toile, sur laquelle le jeu dessine, et un lien de retour.
// Tout le jeu est démarré et arrêté par le composable useBombsGame.
import { useTemplateRef } from 'vue'

import { ADRESSE_ACCUEIL } from '@/common/address'
import MessageEcran from '@/common/components/ScreenMessage.vue'
import { useBombsGame } from '@/games/bombs/composables/useBombsGame'

/** La toile : la balise canvas sur laquelle Three.js dessine. */
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')

const { error } = useBombsGame(canvas)
</script>

<template>
  <div class="bombes">
    <canvas v-if="error === null" ref="canvas" class="bombes__toile"></canvas>
    <MessageEcran v-else titre="L'affichage 3D n'a pas pu démarrer." :texte="error" />

    <a class="bombes__retour" :href="ADRESSE_ACCUEIL">Retour à l'accueil</a>
  </div>
</template>

<style scoped>
/* Le jeu prend toute la place que la page lui laisse. « position: relative » sert de repère
   à la toile et au lien, posés par-dessus. */
.bombes {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* La toile remplit exactement la zone du jeu. Sa taille à l'écran est décidée ici, en CSS ;
   le nombre de pixels réellement dessinés est réglé par la scène (voir gameScene.ts). */
.bombes__toile {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

/* Le lien de retour flotte au-dessus de l'image, en haut à gauche. */
.bombes__retour {
  position: absolute;
  top: 1rem;
  left: 1rem;
}
</style>
