<script setup lang="ts">
// Composant atomique : la carte qui présente un jeu sur l'accueil.
// Il ne sait rien du registre ni des adresses : tout lui arrive par ses props.
defineProps<{
  /** Nom du jeu. */
  nom: string
  /** Courte description affichée sous le nom. */
  description: string
  /** Adresse où mène le bouton « Jouer » (un fragment, par exemple `#/bombes`). */
  lien: string
}>()
</script>

<template>
  <article class="carte">
    <h2 class="carte__nom">{{ nom }}</h2>
    <p class="carte__description">{{ description }}</p>
    <a class="carte__lien" :href="lien">Jouer</a>
  </article>
</template>

<style scoped>
.carte {
  display: grid;
  gap: 0.75rem;
  padding: 1.25rem;
  border: 1px solid var(--bordure);
  border-radius: 0.75rem;
  background: var(--fond-carte);
}

.carte__nom {
  margin: 0;
  font-size: 1.25rem;
}

.carte__description {
  margin: 0;
  color: var(--texte-discret);
}

/* Un lien, pour que le clic droit et « ouvrir dans un nouvel onglet » fonctionnent,
   mais habillé comme un bouton. */
.carte__lien {
  justify-self: start;
  padding: 0.5rem 1.25rem;
  border-radius: 0.5rem;
  background: var(--accent);
  color: var(--texte-sur-accent);
  font-weight: 600;
  text-decoration: none;
}

.carte__lien:hover,
.carte__lien:focus-visible {
  filter: brightness(1.1);
}
</style>
