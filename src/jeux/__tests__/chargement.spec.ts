// Tests du chargement d'un jeu : réussite, jeu inconnu, morceau impossible à télécharger.
import { describe, it, expect, vi, afterEach } from 'vitest'

import { chargerJeu } from '../chargement'
import type { DescriptionJeu } from '../index'

/** Un composant factice : seul compte le fait de retrouver exactement celui-ci à l'arrivée. */
const composantFactice = { render: () => null }

/** L'erreur qu'un navigateur produit quand un morceau n'existe plus sur le serveur. */
const erreurDeTelechargement = new Error('Failed to fetch dynamically imported module')

/** Un faux registre, pour ne dépendre d'aucun vrai jeu. */
const jeux: DescriptionJeu[] = [
  {
    id: 'ok',
    nom: 'Ok',
    description: '',
    charger: async () => ({ default: composantFactice }),
  },
  {
    id: 'casse',
    nom: 'Cassé',
    description: '',
    charger: async () => {
      throw erreurDeTelechargement
    },
  },
]

afterEach(() => {
  vi.restoreAllMocks()
})

describe('chargerJeu', () => {
  it('rend le composant du jeu demandé', async () => {
    expect(await chargerJeu('ok', jeux)).toEqual({ etat: 'pret', composant: composantFactice })
  })

  it("signale un jeu qui n'existe pas", async () => {
    expect(await chargerJeu('inconnu', jeux)).toEqual({ etat: 'introuvable' })
  })

  it('signale un morceau impossible à télécharger, sans lever d’erreur', async () => {
    // Cas réel : un onglet resté ouvert pendant une mise en ligne demande un fichier renommé.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await chargerJeu('casse', jeux)).toEqual({ etat: 'erreur' })
  })

  it("laisse une trace de l'erreur dans la console", async () => {
    const trace = vi.spyOn(console, 'error').mockImplementation(() => {})
    await chargerJeu('casse', jeux)
    expect(trace).toHaveBeenCalledWith(expect.any(String), erreurDeTelechargement)
  })
})
