<script setup lang="ts">
// Vue du jeu de bombes. Pour l'instant, elle n'affiche qu'une scène de démonstration
// (un cube qui tourne) : de quoi vérifier que la 3D fonctionne avant de construire le jeu.
import { useTemplateRef } from 'vue'

import { ADRESSE_ACCUEIL } from '@/common/adresse'
import MessageEcran from '@/common/components/MessageEcran.vue'
import { useSceneDemo } from '@/jeux/bombes/composables/useSceneDemo'

/** La toile : la balise canvas sur laquelle Three.js dessine. */
const toile = useTemplateRef<HTMLCanvasElement>('toile')

const { erreur } = useSceneDemo(toile)
</script>

<template>
  <div class="bombes">
    <canvas v-if="erreur === null" ref="toile" class="bombes__toile"></canvas>
    <MessageEcran v-else titre="L'affichage 3D n'a pas pu démarrer." :texte="erreur" />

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
   le nombre de pixels réellement dessinés est réglé par la scène (voir sceneDemo.ts). */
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
