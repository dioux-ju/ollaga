// Tests de la vue d'un jeu : ce qu'elle affiche selon la façon dont le chargement se termine.
import { describe, expect, it, vi } from 'vitest'

import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

import { chargerJeu, type ResultatChargement } from '@/jeux/chargement'
import VueJeu from '../VueJeu.vue'

// Le chargement est doublé : chaque test décide de la réponse, sans rien télécharger.
vi.mock('@/jeux/chargement')

/** Un jeu de remplacement, reconnaissable à son texte. */
const JeuFactice = defineComponent({
  render: () => h('p', 'Jeu factice'),
})

describe('VueJeu', () => {
  it("propose de recharger la page quand le jeu n'a pas pu être chargé", async () => {
    // C'est ce qui arrive à un onglet resté ouvert pendant une mise en ligne :
    // le morceau du jeu a changé de nom, son téléchargement échoue.
    vi.mocked(chargerJeu).mockResolvedValueOnce({ etat: 'erreur' })

    const vue = mount(VueJeu, { props: { jeu: 'bombes' } })
    await flushPromises()

    expect(vue.text()).toContain("Le jeu n'a pas pu être chargé.")
    expect(vue.get('button').text()).toBe('Recharger la page')
  })

  it("ignore une réponse arrivée trop tard, quand l'adresse a déjà changé", async () => {
    // Le premier chargement ne répond que lorsque le test le décide.
    let repondreAuPremier!: (resultat: ResultatChargement) => void
    vi.mocked(chargerJeu)
      .mockReturnValueOnce(
        new Promise((resoudre) => {
          repondreAuPremier = resoudre
        }),
      )
      .mockResolvedValueOnce({ etat: 'introuvable' })

    const vue = mount(VueJeu, { props: { jeu: 'lent' } })
    await vue.setProps({ jeu: 'inconnu' })
    await flushPromises()
    expect(vue.text()).toContain("Ce jeu n'existe pas.")

    // La réponse du premier jeu arrive enfin : elle ne doit pas remplacer l'affichage.
    repondreAuPremier({ etat: 'pret', composant: JeuFactice })
    await flushPromises()

    expect(vue.text()).toContain("Ce jeu n'existe pas.")
    expect(vue.text()).not.toContain('Jeu factice')
  })
})
