<script setup lang="ts">
// Racine de l'application : affiche la vue que l'adresse demande, et le pied de page.
// Il n'y a pas de routeur : deux vues suffisent, choisies d'après le fragment de l'URL.
import { useAdresse } from '@/common/composables/useAdresse'
import VueAccueil from '@/common/views/VueAccueil.vue'
import VueJeu from '@/common/views/VueJeu.vue'

const { adresse } = useAdresse()

/** Numéro de version affiché en pied de page (injecté par Vite, voir vite.config.ts). */
const version = __VERSION_APP__
</script>

<template>
  <main class="page">
    <VueAccueil v-if="adresse.page === 'accueil'" />
    <VueJeu v-else :jeu="adresse.jeu" />
  </main>
  <footer class="pied">Ollaga v{{ version }}</footer>
</template>

<style scoped>
/* La vue occupe toute la hauteur disponible ; c'est elle qui décide de sa mise en page. */
.page {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* Pied de page discret : il sert surtout à vérifier quelle version est en ligne. */
.pied {
  padding: 0.75rem;
  text-align: center;
  font-size: 0.8rem;
  color: var(--texte-discret);
}
</style>
