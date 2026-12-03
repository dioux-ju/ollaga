<script setup lang="ts">
// Composant atomique : un message qui occupe toute la place disponible, avec un bouton facultatif.
// Sert aux états d'attente et d'erreur (chargement, jeu introuvable, 3D indisponible…).
defineProps<{
  /** Le message principal. */
  titre: string
  /** Une précision affichée sous le titre (facultative). */
  texte?: string
  /** Libellé du bouton. Sans libellé, il n'y a pas de bouton. */
  libelleAction?: string
}>()

defineEmits<{
  /** Le bouton a été cliqué. C'est au parent de décider quoi faire. */
  action: []
}>()
</script>

<template>
  <section class="message">
    <h1 class="message__titre">{{ titre }}</h1>
    <p v-if="texte" class="message__texte">{{ texte }}</p>
    <button v-if="libelleAction" class="message__bouton" type="button" @click="$emit('action')">
      {{ libelleAction }}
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

.message__titre {
  margin: 0;
  font-size: 1.5rem;
}

.message__texte {
  margin: 0;
  color: var(--texte-discret);
}

.message__bouton {
  padding: 0.5rem 1.25rem;
  border: 0;
  border-radius: 0.5rem;
  background: var(--accent);
  color: var(--texte-sur-accent);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.message__bouton:hover,
.message__bouton:focus-visible {
  filter: brightness(1.1);
}
</style>
