<script setup lang="ts">
// Racine de l'application : affiche la vue que l'adresse demande, et le pied de page.
// Il n'y a pas de routeur : deux vues suffisent, choisies d'après le fragment de l'URL.
import { useAddress } from '@/common/composables/useAddress'
import HomeView from '@/common/views/HomeView.vue'
import GameView from '@/common/views/GameView.vue'

const { address } = useAddress()

/** Numéro de version affiché en pied de page (injecté par Vite, voir vite.config.ts). */
const version = __APP_VERSION__
</script>

<template>
  <main class="page">
    <HomeView v-if="address.page === 'home'" />
    <GameView v-else :game="address.game" />
  </main>
  <footer class="footer">Ollaga v{{ version }}</footer>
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
.footer {
  padding: 0.75rem;
  text-align: center;
  font-size: 0.8rem;
  color: var(--text-muted);
}
</style>
