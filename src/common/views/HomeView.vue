<script setup lang="ts">
// Accueil d'Ollaga : présente le site et la liste des jeux.
// Lire le registre ne télécharge aucun jeu : on n'y prend que les noms et les descriptions.
import { adresseDuJeu } from '@/common/address'
import CarteJeu from '@/common/components/GameCard.vue'
import { JEUX } from '@/games'
</script>

<template>
  <div class="accueil">
    <header class="accueil__entete">
      <h1 class="accueil__titre">Ollaga</h1>
      <p class="accueil__sous-titre">Des jeux rétro à plusieurs, directement dans le navigateur.</p>
    </header>

    <ul class="accueil__jeux">
      <li v-for="jeu in JEUX" :key="jeu.id">
        <CarteJeu :nom="jeu.nom" :description="jeu.description" :lien="adresseDuJeu(jeu.id)" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.accueil {
  flex: 1;
  width: min(100%, 40rem);
  margin: 0 auto;
  padding: 3rem 1.5rem;
  display: grid;
  align-content: start;
  gap: 2.5rem;
}

.accueil__entete {
  text-align: center;
}

.accueil__titre {
  margin: 0;
  font-size: 3rem;
  letter-spacing: 0.05em;
}

.accueil__sous-titre {
  margin: 0.5rem 0 0;
  color: var(--texte-discret);
}

.accueil__jeux {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 1rem;
}
</style>
