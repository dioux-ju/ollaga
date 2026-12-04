// Configuration de Vite : le serveur de développement et la construction du site.
import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// Le numéro de version est lu dans package.json : une seule source de vérité.
// Il est affiché en pied de page, ce qui permet de voir d'un coup d'œil si une
// mise en ligne est bien arrivée jusqu'au navigateur.
const paquet = JSON.parse(
  readFileSync(fileURLToPath(new URL('./package.json', import.meta.url)), 'utf8'),
) as { version: string }

// https://vite.dev/config/
export default defineConfig({
  // Le site est publié dans un sous-dossier (https://<compte>.github.io/ollaga/) :
  // toutes les adresses de fichiers doivent partir de là, pas de la racine.
  base: '/ollaga/',
  plugins: [vue(), vueDevTools()],
  // Mot remplacé par sa valeur au moment de la construction (déclaré dans env.d.ts).
  define: {
    __VERSION_APP__: JSON.stringify(paquet.version),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // Vite avertit quand un morceau dépasse 500 ko. Le morceau du jeu en pèse un peu plus de 540
    // (136 ko une fois compressé), presque entièrement Three.js, et il n'est téléchargé que
    // lorsqu'on ouvre le jeu : c'est connu et accepté. Le seuil est relevé, pas supprimé, pour
    // que l'avertissement revienne si ce morceau se met à grossir pour une autre raison.
    chunkSizeWarningLimit: 700,
  },
})
