<script setup lang="ts">
// Composant atomique : un message qui occupe toute la place disponible, avec un bouton facultatif.
// Sert aux états d'attente et d'erreur (chargement, jeu introuvable, 3D indisponible…).
defineProps<{
  /** Le message principal. */
  title: string
  /** Une précision affichée sous le titre (facultative). */
  text?: string
  /** Libellé du bouton. Sans libellé, il n'y a pas de bouton. */
  actionLabel?: string
}>()

defineEmits<{
  /** Le bouton a été cliqué. C'est au parent de décider quoi faire. */
  action: []
}>()
</script>

<template>
  <section class="message">
    <h1 class="message__title">{{ title }}</h1>
    <p v-if="text" class="message__text">{{ text }}</p>
    <button v-if="actionLabel" class="message__button" type="button" @click="$emit('action')">
      {{ actionLabel }}
    </button>
  </section>
</template>

<style scoped>
.message {
  flex: 1;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.75rem;
  padding: 1.5rem;
  text-align: center;
}

.message__title {
  margin: 0;
  font-size: 1.5rem;
}

.message__text {
  margin: 0;
  color: var(--text-muted);
}

.message__button {
  padding: 0.5rem 1.25rem;
  border: 0;
  border-radius: 0.5rem;
  background: var(--accent);
  color: var(--text-on-accent);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.message__button:hover,
.message__button:focus-visible {
  filter: brightness(1.1);
}
</style>
