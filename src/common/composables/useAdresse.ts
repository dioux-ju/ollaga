// L'adresse courante de la page, sous forme réactive.
//
// Composable « singleton » : la valeur est créée une seule fois, au niveau du module,
// et toute l'application partage la même. C'est suffisant ici, pas besoin de magasin d'état.
import { readonly, ref, type Ref } from 'vue'

import { lireAdresse, type Adresse } from '../adresse'

/** L'adresse courante, lue une première fois au chargement de ce fichier. */
const adresse = ref<Adresse>(lireAdresse(window.location.hash))

/** Vrai dès que l'écouteur du navigateur est en place. */
let ecouteEnPlace = false

/**
 * Donne l'adresse courante de la page ; elle se met à jour quand le fragment de l'URL change
 * (clic sur un lien `#/…`, boutons précédent et suivant du navigateur, saisie à la main).
 *
 * @returns `adresse`, en lecture seule : pour changer de page, on change le fragment
 * (un lien, ou `location.hash`), on ne modifie jamais cette valeur directement.
 */
export function useAdresse(): { adresse: Readonly<Ref<Adresse>> } {
  if (!ecouteEnPlace) {
    // Un seul écouteur pour toute l'application. Il n'est jamais retiré : il doit vivre
    // aussi longtemps que la page elle-même, il n'y a donc rien à nettoyer.
    window.addEventListener('hashchange', () => {
      adresse.value = lireAdresse(window.location.hash)
    })
    ecouteEnPlace = true
  }

  return { adresse: readonly(adresse) }
}
