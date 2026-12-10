<script setup lang="ts">
// Composant atomique : le tableau de bord de la partie, écrit par-dessus l'image du jeu.
// Il affiche le chrono et les trois valeurs du joueur. Il ne connaît pas la partie : il reçoit
// quatre nombres, et les met en forme.
import { computed } from 'vue'

const props = defineProps<{
  /** Secondes restantes au chrono. */
  secondsLeft: number
  /** Nombre de bombes que le joueur peut avoir posées en même temps. */
  bombCapacity: number
  /** Portée de ses explosions, en cases. */
  range: number
  /** Sa vitesse, en cases par seconde. */
  speed: number
}>()

/** Le chrono, écrit « minutes:secondes », les secondes sur deux chiffres. */
const clock = computed(() => {
  const minutes = Math.floor(props.secondsLeft / 60)
  const seconds = props.secondsLeft % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
})

/** La vitesse, écrite à la française : une virgule, et pas de décimale inutile (« 4 », « 4,5 »). */
const speedText = computed(() => String(props.speed).replace('.', ','))
</script>

<template>
  <ul class="hud">
    <li class="hud__clock">{{ clock }}</li>
    <li class="hud__item">
      Bombes <strong>{{ bombCapacity }}</strong>
    </li>
    <li class="hud__item">
      Portée <strong>{{ range }}</strong>
    </li>
    <li class="hud__item">
      Vitesse <strong>{{ speedText }}</strong>
    </li>
  </ul>
</template>

<style scoped>
/* Une bande sombre, à demi transparente : le texte reste lisible quel que soit le décor
   dessous. « tabular-nums » donne la même largeur à tous les chiffres : le chrono ne tremble
   pas d'une seconde à l'autre. */
.hud {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  margin: 0;
  padding: 0.35rem 0.9rem;
  list-style: none;
  border-radius: 0.5rem;
  background: color-mix(in srgb, var(--background) 80%, transparent);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.hud__clock {
  font-size: 1.25rem;
  font-weight: 700;
}

.hud__item {
  color: var(--text-muted);
}

.hud__item strong {
  color: var(--text);
}

/* Sur un écran étroit, on resserre pour tenir dans la largeur. */
@media (max-width: 30rem) {
  .hud {
    gap: 0.6rem;
    padding: 0.3rem 0.6rem;
    font-size: 0.875rem;
  }

  .hud__clock {
    font-size: 1.05rem;
  }
}
</style>
