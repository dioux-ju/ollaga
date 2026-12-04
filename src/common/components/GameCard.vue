<script setup lang="ts">
// Composant atomique : la carte qui présente un jeu sur l'accueil.
// Il ne sait rien du registre ni des adresses : tout lui arrive par ses props.
defineProps<{
  /** Nom du jeu. */
  name: string
  /** Courte description affichée sous le nom. */
  description: string
  /** Adresse où mène le bouton « Jouer » (un fragment, par exemple `#/bombes`). */
  link: string
}>()
</script>

<template>
  <article class="card">
    <h2 class="card__name">{{ name }}</h2>
    <p class="card__description">{{ description }}</p>
    <a class="card__link" :href="link">Jouer</a>
  </article>
</template>

<style scoped>
.card {
  display: grid;
  gap: 0.75rem;
  padding: 1.25rem;
  border: 1px solid var(--border);
  border-radius: 0.75rem;
  background: var(--background-card);
}

.card__name {
  margin: 0;
  font-size: 1.25rem;
}

.card__description {
  margin: 0;
  color: var(--text-muted);
}

/* Un lien, pour que le clic droit et « ouvrir dans un nouvel onglet » fonctionnent,
   mais habillé comme un bouton. */
.card__link {
  justify-self: start;
  padding: 0.5rem 1.25rem;
  border-radius: 0.5rem;
  background: var(--accent);
  color: var(--text-on-accent);
  font-weight: 600;
  text-decoration: none;
}

.card__link:hover,
.card__link:focus-visible {
  filter: brightness(1.1);
}
</style>
