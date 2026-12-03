<script setup lang="ts">
// Racine de l'application.
// Pour l'instant : le nom du site et son numéro de version.
// À la tâche 3, elle choisira la vue à afficher selon l'adresse de la page.

/** Numéro de version affiché en pied de page (injecté par Vite, voir vite.config.ts). */
const version = __VERSION_APP__
</script>

<template>
  <main class="page">
    <h1>Ollaga</h1>
  </main>
  <footer class="pied">Ollaga v{{ version }}</footer>
</template>

<style scoped>
/* Le contenu occupe toute la hauteur disponible et se centre. */
.page {
  flex: 1;
  display: grid;
  place-items: center;
}

/* Pied de page discret : il sert surtout à vérifier quelle version est en ligne. */
.pied {
  padding: 0.75rem;
  text-align: center;
  font-size: 0.8rem;
  color: var(--texte-discret);
}
</style>
