// L'adresse courante de la page, sous forme réactive.
//
// Composable « singleton » : la valeur est créée une seule fois, au niveau du module,
// et toute l'application partage la même. C'est suffisant ici, pas besoin de magasin d'état.
import { readonly, ref, type Ref } from 'vue'

import { readAddress, type Address } from '../address'

/** L'adresse courante, lue une première fois au chargement de ce fichier. */
const address = ref<Address>(readAddress(window.location.hash))

/** Vrai dès que l'écouteur du navigateur est en place. */
let listening = false

/**
 * Donne l'adresse courante de la page ; elle se met à jour quand le fragment de l'URL change
 * (clic sur un lien `#/…`, boutons précédent et suivant du navigateur, saisie à la main).
 *
 * @returns `address`, en lecture seule : pour changer de page, on change le fragment
 * (un lien, ou `location.hash`), on ne modifie jamais cette valeur directement.
 */
export function useAddress(): { address: Readonly<Ref<Address>> } {
  if (!listening) {
    // Un seul écouteur pour toute l'application. Il n'est jamais retiré : il doit vivre
    // aussi longtemps que la page elle-même, il n'y a donc rien à nettoyer.
    window.addEventListener('hashchange', () => {
      address.value = readAddress(window.location.hash)
    })
    listening = true
  }

  return { address: readonly(address) }
}
