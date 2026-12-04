<script setup lang="ts">
// Accueil d'Ollaga : présente le site et la liste des jeux.
// Lire le registre ne télécharge aucun jeu : on n'y prend que les noms et les descriptions.
import { gameAddress } from '@/common/address'
import GameCard from '@/common/components/GameCard.vue'
import { GAMES } from '@/games'
</script>

<template>
  <div class="home">
    <header class="home__header">
      <h1 class="home__title">Ollaga</h1>
      <p class="home__subtitle">Des jeux rétro à plusieurs, directement dans le navigateur.</p>
    </header>

    <ul class="home__games">
      <li v-for="game in GAMES" :key="game.id">
        <GameCard :name="game.name" :description="game.description" :link="gameAddress(game.id)" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.home {
  flex: 1;
  width: min(100%, 40rem);
  margin: 0 auto;
  padding: 3rem 1.5rem;
  display: grid;
  align-content: start;
  gap: 2.5rem;
}

.home__header {
  text-align: center;
}

.home__title {
  margin: 0;
  font-size: 3rem;
  letter-spacing: 0.05em;
}

.home__subtitle {
  margin: 0.5rem 0 0;
  color: var(--text-muted);
}

.home__games {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 1rem;
}
</style>
