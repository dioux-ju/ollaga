<script setup lang="ts">
// Vue d'un jeu : télécharge le jeu que l'adresse demande, puis l'affiche.
// Tant qu'il n'est pas là, ou s'il ne peut pas l'être, elle affiche un message à la place.
import { shallowRef, watch } from 'vue'

import { ADRESSE_ACCUEIL } from '@/common/adresse'
import MessageEcran from '@/common/components/MessageEcran.vue'
import { chargerJeu, type ResultatChargement } from '@/jeux/chargement'

const props = defineProps<{
  /** Identifiant du jeu demandé par l'adresse. Rien ne garantit qu'un tel jeu existe. */
  jeu: string
}>()

/** Ce que la vue affiche : l'attente, ou l'une des trois issues du chargement. */
type Affichage = { etat: 'chargement' } | ResultatChargement

// shallowRef et non ref : cette valeur contient un composant Vue, et Vue ne doit pas
// rendre un composant réactif « en profondeur » (inutile, coûteux, et signalé par un avertissement).
const affichage = shallowRef<Affichage>({ etat: 'chargement' })

/** Numéro de la demande la plus récente, pour reconnaître une réponse arrivée trop tard. */
let derniereDemande = 0

watch(
  () => props.jeu,
  async (jeu) => {
    const demande = ++derniereDemande
    affichage.value = { etat: 'chargement' }

    const resultat = await chargerJeu(jeu)

    // Si l'adresse a encore changé pendant le téléchargement, cette réponse est périmée :
    // une demande plus récente est en cours, c'est elle qui décidera de l'affichage.
    if (demande === derniereDemande) affichage.value = resultat
  },
  { immediate: true },
)

/** Ramène à l'accueil en changeant le fragment de l'URL. */
function retournerAccueil(): void {
  window.location.hash = ADRESSE_ACCUEIL
}

/** Recharge la page, pour récupérer la dernière version du site. */
function rechargerPage(): void {
  window.location.reload()
}
</script>

<template>
  <component :is="affichage.composant" v-if="affichage.etat === 'pret'" />

  <MessageEcran v-else-if="affichage.etat === 'chargement'" titre="Chargement du jeu…" />

  <MessageEcran
    v-else-if="affichage.etat === 'introuvable'"
    titre="Ce jeu n'existe pas."
    libelle-action="Retour à l'accueil"
    @action="retournerAccueil"
  />

  <MessageEcran
    v-else
    titre="Le jeu n'a pas pu être chargé."
    texte="Une nouvelle version vient peut-être d'être mise en ligne."
    libelle-action="Recharger la page"
    @action="rechargerPage"
  />
</template>
