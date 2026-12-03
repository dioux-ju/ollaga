<script setup lang="ts">
// Racine du jeu de bombes : c'est ce composant que le registre télécharge à la demande.
// Provisoire : il n'affiche qu'un titre. La scène 3D arrive à la tâche suivante.
import { ADRESSE_ACCUEIL } from '@/common/adresse'
</script>

<template>
  <div class="bombes">
    <h1>Bombes</h1>
    <a :href="ADRESSE_ACCUEIL">Retour à l'accueil</a>
  </div>
</template>

<style scoped>
.bombes {
  flex: 1;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.5rem;
}
</style>
