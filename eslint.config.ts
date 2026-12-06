import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginVitest from '@vitest/eslint-plugin'
import pluginOxlint from 'eslint-plugin-oxlint'
import skipFormatting from 'eslint-config-prettier/flat'

// To allow more languages other than `ts` in `.vue` files, uncomment the following lines:
// import { configureVueProject } from '@vue/eslint-config-typescript'
// configureVueProject({ scriptLangs: ['ts', 'tsx'] })
// More info at https://github.com/vuejs/eslint-config-typescript/#advanced-setup

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  // public/ contient des fichiers servis tels quels (dont le brouillon p2p) : on ne les analyse pas.
  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**', '**/public/**']),

  ...pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,

  {
    ...pluginVitest.configs.recommended,
    files: ['src/**/__tests__/*'],
  },

  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  // La simulation doit donner le même résultat partout (page, test, hôte, invité) : elle n'a
  // droit ni à Vue, ni à Three.js, ni à la page, ni à l'horloge, ni au hasard du navigateur.
  {
    name: 'ollaga/pure-simulation',
    files: ['src/games/*/simulation/**/*.ts'],
    ignores: ['**/__tests__/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['vue', 'three', 'three/*'],
              message: 'La simulation reste du TypeScript pur.',
            },
            {
              // Sortir du dossier, c'est pouvoir atteindre la page par un détour : le clavier,
              // le rendu ou une vue. La simulation n'importe que ses propres fichiers (`./…`).
              group: ['../*', '@/*'],
              message: "La simulation n'importe que ses propres fichiers.",
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        'window',
        'document',
        'navigator',
        'performance',
        'Date',
        'setTimeout',
        'setInterval',
        'requestAnimationFrame',
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Le hasard passe par une graine : voir simulation/random.ts.',
        },
      ],
    },
  },

  skipFormatting,
)
