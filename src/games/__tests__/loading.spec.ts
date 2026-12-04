// Tests du chargement d'un jeu : réussite, jeu inconnu, morceau impossible à télécharger.
import { describe, it, expect, vi, afterEach } from 'vitest'

import { loadGame } from '../loading'
import type { GameDescription } from '../index'

/** Un composant factice : seul compte le fait de retrouver exactement celui-ci à l'arrivée. */
const fakeComponent = { render: () => null }

/** L'erreur qu'un navigateur produit quand un morceau n'existe plus sur le serveur. */
const downloadError = new Error('Failed to fetch dynamically imported module')

/** Un faux registre, pour ne dépendre d'aucun vrai jeu. */
const games: GameDescription[] = [
  {
    id: 'ok',
    name: 'Ok',
    description: '',
    load: async () => ({ default: fakeComponent }),
  },
  {
    id: 'casse',
    name: 'Cassé',
    description: '',
    load: async () => {
      throw downloadError
    },
  },
]

afterEach(() => {
  vi.restoreAllMocks()
})

describe('loadGame', () => {
  it('rend le composant du jeu demandé', async () => {
    expect(await loadGame('ok', games)).toEqual({ status: 'ready', component: fakeComponent })
  })

  it("signale un jeu qui n'existe pas", async () => {
    expect(await loadGame('inconnu', games)).toEqual({ status: 'notFound' })
  })

  it('signale un morceau impossible à télécharger, sans lever d’erreur', async () => {
    // Cas réel : un onglet resté ouvert pendant une mise en ligne demande un fichier renommé.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await loadGame('casse', games)).toEqual({ status: 'error' })
  })

  it("laisse une trace de l'erreur dans la console", async () => {
    const trace = vi.spyOn(console, 'error').mockImplementation(() => {})
    await loadGame('casse', games)
    expect(trace).toHaveBeenCalledWith(expect.any(String), downloadError)
  })
})
