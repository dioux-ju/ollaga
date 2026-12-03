// Tests du composable useAdresse : l'adresse réactive suit le fragment de l'URL.
import { describe, it, expect } from 'vitest'

import { useAdresse } from '../useAdresse'

/** Change le fragment comme le ferait un clic sur un lien, et prévient la page tout de suite. */
function allerA(fragment: string): void {
  window.location.hash = fragment
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

describe('useAdresse', () => {
  it("part de l'accueil quand l'URL n'a pas de fragment", () => {
    const { adresse } = useAdresse()
    expect(adresse.value).toEqual({ page: 'accueil' })
  })

  it('suit un changement de fragment', () => {
    const { adresse } = useAdresse()
    allerA('#/bombes')
    expect(adresse.value).toEqual({ page: 'jeu', jeu: 'bombes' })
    allerA('#/')
    expect(adresse.value).toEqual({ page: 'accueil' })
  })

  it('partage la même adresse entre tous les appels', () => {
    const premier = useAdresse()
    const second = useAdresse()
    allerA('#/bombes')
    expect(premier.adresse.value).toEqual({ page: 'jeu', jeu: 'bombes' })
    expect(second.adresse.value).toEqual({ page: 'jeu', jeu: 'bombes' })
    allerA('#/')
  })
})
