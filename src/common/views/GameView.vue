<script setup lang="ts">
// Vue d'un jeu : télécharge le jeu que l'adresse demande, puis l'affiche.
// Tant qu'il n'est pas là, ou s'il ne peut pas l'être, elle affiche un message à la place.
import { shallowRef, watch } from 'vue'

import { HOME_ADDRESS } from '@/common/address'
import ScreenMessage from '@/common/components/ScreenMessage.vue'
import { loadGame, type LoadResult } from '@/games/loading'

const props = defineProps<{
  /** Identifiant du jeu demandé par l'adresse. Rien ne garantit qu'un tel jeu existe. */
  game: string
}>()

/** Ce que la vue affiche : l'attente, ou l'une des trois issues du chargement. */
type Display = { status: 'loading' } | LoadResult

// shallowRef et non ref : cette valeur contient un composant Vue, et Vue ne doit pas
// rendre un composant réactif « en profondeur » (inutile, coûteux, et signalé par un avertissement).
const display = shallowRef<Display>({ status: 'loading' })

/** Numéro de la demande la plus récente, pour reconnaître une réponse arrivée trop tard. */
let lastRequest = 0

watch(
  () => props.game,
  async (game) => {
    const request = ++lastRequest
    display.value = { status: 'loading' }

    const result = await loadGame(game)

    // Si l'adresse a encore changé pendant le téléchargement, cette réponse est périmée :
    // une demande plus récente est en cours, c'est elle qui décidera de l'affichage.
    if (request === lastRequest) display.value = result
  },
  { immediate: true },
)

/** Ramène à l'accueil en changeant le fragment de l'URL. */
function goHome(): void {
  window.location.hash = HOME_ADDRESS
}

/** Recharge la page, pour récupérer la dernière version du site. */
function reloadPage(): void {
  window.location.reload()
}
</script>

<template>
  <component :is="display.component" v-if="display.status === 'ready'" />

  <ScreenMessage v-else-if="display.status === 'loading'" title="Chargement du jeu…" />

  <ScreenMessage
    v-else-if="display.status === 'notFound'"
    title="Ce jeu n'existe pas."
    action-label="Retour à l'accueil"
    @action="goHome"
  />

  <ScreenMessage
    v-else
    title="Le jeu n'a pas pu être chargé."
    text="Une nouvelle version vient peut-être d'être mise en ligne."
    action-label="Recharger la page"
    @action="reloadPage"
  />
</template>
