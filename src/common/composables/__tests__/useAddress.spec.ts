// Tests du composable useAddress : l'adresse réactive suit le fragment de l'URL.
import { describe, it, expect } from 'vitest'

import { useAddress } from '../useAddress'

/** Change le fragment comme le ferait un clic sur un lien, et prévient la page tout de suite. */
function goTo(fragment: string): void {
  window.location.hash = fragment
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

describe('useAddress', () => {
  it("part de l'accueil quand l'URL n'a pas de fragment", () => {
    const { address } = useAddress()
    expect(address.value).toEqual({ page: 'home' })
  })

  it('suit un changement de fragment', () => {
    const { address } = useAddress()
    goTo('#/bombes')
    expect(address.value).toEqual({ page: 'game', game: 'bombes' })
    goTo('#/')
    expect(address.value).toEqual({ page: 'home' })
  })

  it('partage la même adresse entre tous les appels', () => {
    const first = useAddress()
    const second = useAddress()
    goTo('#/bombes')
    expect(first.address.value).toEqual({ page: 'game', game: 'bombes' })
    expect(second.address.value).toEqual({ page: 'game', game: 'bombes' })
    goTo('#/')
  })
})
