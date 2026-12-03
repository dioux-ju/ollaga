/**
 * BROUILLON JETABLE — test de faisabilité p2p pour Ollaga.
 *
 * Modèle testé (celui envisagé pour le premier jeu) :
 *  - le navigateur de l'HÔTE fait tourner la partie (60 pas par seconde) ;
 *  - les INVITÉS n'envoient que leurs touches et reçoivent les positions.
 * Il n'y a aucune anticipation côté invité : le délai ressenti = le vrai délai réseau.
 *
 * `Peer` est fourni par le script PeerJS chargé dans index.html.
 */

/* global Peer */

// ───────────────────────── Réglages ─────────────────────────

const LARGEUR = 640
const HAUTEUR = 480
const TAILLE = 32 // côté d'un carré, en pixels
const VITESSE = 4 // pixels par pas de simulation
const PAS_MS = 1000 / 60 // durée d'un pas de simulation
const MAX_JOUEURS = 4
const PREFIXE_SALLE = 'ollaga-spike-' // évite les collisions avec d'autres applis PeerJS
const DELAI_ECHEC_MS = 20000 // au-delà, on considère que la connexion a échoué
const VERSION = 'v2' // affichée dans le titre, pour vérifier qu'on a bien la dernière page
// Noms lisibles des types d'adresses que le navigateur propose pour être joint.
const NOMS_ADRESSES = { host: 'locale', srflx: 'publique', prflx: 'publique', relay: 'relais' }
const COULEURS = ['#ff5d5d', '#4da3ff', '#5fd97a', '#ffd24d']
const DEPARTS = [
  [80, 80],
  [528, 80],
  [80, 368],
  [528, 368],
]

// Touches → bits. `code` désigne la position physique : KeyW est la touche Z en AZERTY.
const GAUCHE = 1
const DROITE = 2
const HAUT = 4
const BAS = 8
const TOUCHES = {
  ArrowLeft: GAUCHE,
  KeyA: GAUCHE,
  ArrowRight: DROITE,
  KeyD: DROITE,
  ArrowUp: HAUT,
  KeyW: HAUT,
  ArrowDown: BAS,
  KeyS: BAS,
}

// ───────────────────────── État ─────────────────────────

/** Positions connues, par numéro de joueur : { x, y } (côté hôte, c'est la vérité). */
const joueurs = new Map()
/** Positions affichées, lissées vers `joueurs` pour masquer les saccades réseau. */
const affichage = new Map()
/** Dernières touches reçues de chaque joueur (hôte uniquement). */
const entrees = new Map()
/** Connexions ouvertes : numéro de joueur → { conn, ping, chemin } (hôte) ou 0 → hôte (invité). */
const liens = new Map()

let role = null // 'hote' | 'invite'
let monNumero = 0 // l'hôte est toujours le joueur 0
let codeSalle = ''
let messageEtat = 'Pas encore connecté.'
let touchesClavier = 0
let cibleDoigt = null // { x, y } tant qu'un doigt / la souris est maintenu sur le terrain
let diagInvite = '' // (invité) où en est la recherche d'un chemin vers l'hôte
/** (hôte) tentatives de connexion pas encore abouties : connexion → texte de diagnostic. */
const tentatives = new Map()

const elEtat = document.getElementById('status')
const elCode = document.getElementById('code')
const elCreer = document.getElementById('create')
const elRejoindre = document.getElementById('join')
const elDirect = document.getElementById('directOnly')
const canvas = document.getElementById('game')
const ctx = canvas.getContext('2d')

// ───────────────────────── Entrées locales ─────────────────────────

window.addEventListener('keydown', (e) => {
  const bit = TOUCHES[e.code]
  if (!bit || e.target === elCode) return
  touchesClavier |= bit
  e.preventDefault()
})
window.addEventListener('keyup', (e) => {
  const bit = TOUCHES[e.code]
  if (bit) touchesClavier &= ~bit
})
window.addEventListener('blur', () => (touchesClavier = 0))

/** Convertit un évènement pointeur en coordonnées du terrain (le canvas est redimensionné en CSS). */
function positionPointeur(e) {
  const r = canvas.getBoundingClientRect()
  return {
    x: ((e.clientX - r.left) / r.width) * LARGEUR,
    y: ((e.clientY - r.top) / r.height) * HAUTEUR,
  }
}
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId)
  cibleDoigt = positionPointeur(e)
})
canvas.addEventListener('pointermove', (e) => {
  if (cibleDoigt) cibleDoigt = positionPointeur(e)
})
canvas.addEventListener('pointerup', () => (cibleDoigt = null))
canvas.addEventListener('pointercancel', () => (cibleDoigt = null))

/** Touches du joueur local : clavier, plus « aller vers le doigt » si le terrain est touché. */
function lireEntreeLocale() {
  let bits = touchesClavier
  const moi = joueurs.get(monNumero)
  if (cibleDoigt && moi) {
    const dx = cibleDoigt.x - (moi.x + TAILLE / 2)
    const dy = cibleDoigt.y - (moi.y + TAILLE / 2)
    if (dx < -8) bits |= GAUCHE
    if (dx > 8) bits |= DROITE
    if (dy < -8) bits |= HAUT
    if (dy > 8) bits |= BAS
  }
  return bits
}

// ───────────────────────── Réseau : commun ─────────────────────────

/** Options PeerJS. « Direct uniquement » retire les relais : seul un serveur d'annuaire (STUN) reste. */
function optionsPeer() {
  if (!elDirect.checked) return {}
  return { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } }
}

/** Code de salle : 4 lettres, sans I ni O (trop proches de 1 et 0). */
function nouveauCode() {
  const lettres = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  let code = ''
  for (let i = 0; i < 4; i++) code += lettres[Math.floor(Math.random() * lettres.length)]
  return code
}

/** Traduit les erreurs PeerJS les plus courantes. */
function texteErreur(err) {
  const types = {
    'peer-unavailable': 'Aucune salle ouverte avec ce code.',
    'unavailable-id': 'Ce code de salle est déjà pris, réessaie.',
    network: 'Serveur de mise en relation injoignable (réseau ?).',
    'server-error': 'Le serveur de mise en relation a un souci.',
    'browser-incompatible': "Ce navigateur ne gère pas le p2p (WebRTC).",
  }
  return types[err.type] ?? `Erreur : ${err.type ?? err.message}`
}

/**
 * Regarde par où passe réellement la connexion : en direct, ou via un relais.
 * C'est LA réponse que ce test cherche.
 */
async function decrireChemin(conn) {
  const pc = conn.peerConnection
  if (!pc) return 'chemin inconnu'
  const stats = await pc.getStats()
  let paire = null
  stats.forEach((r) => {
    if (r.type === 'transport' && r.selectedCandidatePairId) paire = stats.get(r.selectedCandidatePairId)
  })
  if (!paire) {
    stats.forEach((r) => {
      if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') paire = r
    })
  }
  if (!paire) return 'chemin inconnu'
  const ici = stats.get(paire.localCandidateId)
  const labas = stats.get(paire.remoteCandidateId)
  if (!ici || !labas) return 'chemin inconnu'
  const relais = ici.candidateType === 'relay' || labas.candidateType === 'relay'
  const adresse = ici.address ?? ici.ip ?? ''
  const famille = adresse.includes(':') ? 'IPv6' : adresse.includes('.local') || !adresse ? 'IP masquée' : 'IPv4'
  const detail = `${ici.candidateType}→${labas.candidateType}, ${ici.protocol}, ${famille}`
  return `${relais ? 'VIA UN RELAIS' : 'EN DIRECT'} (${detail})`
}

/**
 * Dit où en est une tentative de connexion : l'état de la négociation, et les adresses
 * que chaque côté a proposées. Sert à comprendre POURQUOI une connexion échoue.
 *  - « locale »   : adresse sur le réseau de la maison (ne sert qu'entre appareils du même réseau)
 *  - « publique » : adresse vue depuis internet, trouvée grâce au serveur d'annuaire (STUN)
 *  - « relais »   : adresse d'un serveur relais (TURN), le plan B quand le direct ne passe pas
 */
async function diagnostiquer(conn) {
  const pc = conn.peerConnection
  if (!pc) return 'négociation pas encore commencée'
  const stats = await pc.getStats()
  const compter = (type) => {
    const total = {}
    stats.forEach((r) => {
      if (r.type !== type) return
      const adresse = r.address ?? r.ip ?? ''
      const famille = adresse.includes(':') ? ' IPv6' : /^\d+\./.test(adresse) ? ' IPv4' : ''
      const cle = `${NOMS_ADRESSES[r.candidateType] ?? r.candidateType}${famille}`
      total[cle] = (total[cle] ?? 0) + 1
    })
    const liste = Object.entries(total).map(([cle, n]) => `${cle} ×${n}`)
    return liste.length ? liste.join(', ') : 'aucune'
  }
  return `état « ${pc.iceConnectionState} » · adresses ici : ${compter('local-candidate')} · adresses en face : ${compter('remote-candidate')}`
}

/** Branche sur une connexion ouverte : mesure du délai (ping) et suivi du chemin. */
function suivreLien(numero, conn) {
  const lien = { conn, ping: null, chemin: 'analyse du chemin…', detail: '' }
  liens.set(numero, lien)
  const minuterie = setInterval(async () => {
    if (!conn.open) return
    conn.send({ t: 'ping', ts: performance.now() })
    lien.chemin = await decrireChemin(conn).catch(() => 'chemin inconnu')
    lien.detail = await diagnostiquer(conn).catch(() => '')
  }, 1000)
  conn.on('close', () => clearInterval(minuterie))
  return lien
}

/** Messages communs aux deux rôles. Renvoie true si le message a été traité. */
function traiterPing(lien, msg) {
  if (msg.t === 'ping') {
    lien.conn.send({ t: 'pong', ts: msg.ts })
    return true
  }
  if (msg.t === 'pong') {
    lien.ping = Math.round(performance.now() - msg.ts)
    return true
  }
  return false
}

// ───────────────────────── Réseau : hôte ─────────────────────────

function creerSalle() {
  role = 'hote'
  monNumero = 0
  codeSalle = nouveauCode()
  verrouillerLobby()
  messageEtat = 'Ouverture de la salle…'

  const peer = new Peer(PREFIXE_SALLE + codeSalle, optionsPeer())
  window.__ollaga = { peer } // pour inspecter depuis la console
  peer.on('open', () => {
    messageEtat = ''
    ajouterJoueur(0)
    demarrerSimulation()
  })
  peer.on('error', (err) => (messageEtat = texteErreur(err)))
  peer.on('connection', (conn) => {
    // Tant que la liaison n'est pas ouverte, on affiche où en est la négociation.
    tentatives.set(conn, 'négociation en cours…')
    const suivi = setInterval(async () => {
      const texte = await diagnostiquer(conn).catch(() => 'diagnostic indisponible')
      if (!conn.open && tentatives.has(conn)) tentatives.set(conn, texte)
    }, 1000)
    setTimeout(() => clearInterval(suivi), 60000)
    conn.on('open', () => {
      clearInterval(suivi)
      tentatives.delete(conn)
      const numero = prochainNumeroLibre()
      if (numero === null) {
        conn.send({ t: 'plein' })
        setTimeout(() => conn.close(), 200)
        return
      }
      const lien = suivreLien(numero, conn)
      ajouterJoueur(numero)
      conn.send({ t: 'bienvenue', numero })
      conn.on('data', (msg) => {
        if (traiterPing(lien, msg)) return
        if (msg.t === 'touches') entrees.set(numero, msg.bits | 0)
      })
      conn.on('close', () => retirerJoueur(numero))
    })
  })
}

function prochainNumeroLibre() {
  for (let n = 1; n < MAX_JOUEURS; n++) if (!joueurs.has(n)) return n
  return null
}

function ajouterJoueur(numero) {
  const [x, y] = DEPARTS[numero]
  joueurs.set(numero, { x, y })
  entrees.set(numero, 0)
}

function retirerJoueur(numero) {
  joueurs.delete(numero)
  affichage.delete(numero)
  entrees.delete(numero)
  liens.delete(numero)
}

/** Un pas de simulation : applique les touches de chacun. Seul l'hôte exécute ceci. */
function simuler() {
  entrees.set(0, lireEntreeLocale())
  for (const [numero, j] of joueurs) {
    const bits = entrees.get(numero) ?? 0
    if (bits & GAUCHE) j.x -= VITESSE
    if (bits & DROITE) j.x += VITESSE
    if (bits & HAUT) j.y -= VITESSE
    if (bits & BAS) j.y += VITESSE
    j.x = Math.max(0, Math.min(LARGEUR - TAILLE, j.x))
    j.y = Math.max(0, Math.min(HAUTEUR - TAILLE, j.y))
  }
}

/**
 * Boucle de l'hôte : pas fixe de 60 Hz, positions envoyées à 30 Hz.
 * On rattrape le temps écoulé, car un onglet masqué n'est réveillé qu'une fois par seconde.
 */
function demarrerSimulation() {
  let dernier = performance.now()
  let reste = 0
  let pas = 0
  let dernierEnvoi = 0
  setInterval(() => {
    const maintenant = performance.now()
    reste += maintenant - dernier
    dernier = maintenant
    let n = 0
    while (reste >= PAS_MS && n < 120) {
      simuler()
      reste -= PAS_MS
      pas++
      n++
    }
    if (reste >= PAS_MS) reste = 0 // trop de retard accumulé : on abandonne le rattrapage
    if (pas - dernierEnvoi >= 2) {
      dernierEnvoi = pas
      const etat = { t: 'etat', j: [...joueurs].map(([numero, j]) => [numero, j.x, j.y]) }
      for (const { conn } of liens.values()) if (conn.open) conn.send(etat)
    }
  }, PAS_MS)
}

// ───────────────────────── Réseau : invité ─────────────────────────

function rejoindreSalle() {
  const code = elCode.value.trim().toUpperCase()
  if (code.length !== 4) {
    messageEtat = 'Le code fait 4 lettres.'
    return
  }
  role = 'invite'
  codeSalle = code
  verrouillerLobby()
  messageEtat = 'Mise en relation…'

  const peer = new Peer(optionsPeer())
  window.__ollaga = { peer }
  let erreur = false
  peer.on('error', (err) => {
    erreur = true
    messageEtat = texteErreur(err)
  })
  const serveurLent = setTimeout(() => {
    if (!peer.open && !erreur) messageEtat = 'Serveur de mise en relation injoignable depuis ce réseau.'
  }, 10000)
  peer.on('open', () => {
    clearTimeout(serveurLent)
    messageEtat = "Serveur de mise en relation joint ✓ — recherche d'un chemin vers l'hôte…"
    const conn = peer.connect(PREFIXE_SALLE + codeSalle, { serialization: 'json' })
    // Tant que la liaison n'est pas ouverte, on affiche où en est la négociation.
    const suivi = setInterval(async () => {
      const texte = await diagnostiquer(conn).catch(() => 'diagnostic indisponible')
      if (!conn.open) diagInvite = texte
    }, 1000)
    const echec = setTimeout(() => {
      if (!conn.open && !erreur) messageEtat = 'ÉCHEC : ces deux réseaux ne parviennent pas à se joindre.'
    }, DELAI_ECHEC_MS)

    conn.on('open', () => {
      clearTimeout(echec)
      clearInterval(suivi)
      diagInvite = ''
      messageEtat = ''
      const lien = suivreLien(0, conn)
      let dernieresTouches = -1
      let dernierEnvoi = 0
      // On n'envoie que les touches : à chaque changement, et au moins 10 fois par seconde.
      const minuterie = setInterval(() => {
        const bits = lireEntreeLocale()
        const maintenant = performance.now()
        if (bits !== dernieresTouches || maintenant - dernierEnvoi > 100) {
          conn.send({ t: 'touches', bits })
          dernieresTouches = bits
          dernierEnvoi = maintenant
        }
      }, PAS_MS)

      conn.on('data', (msg) => {
        if (traiterPing(lien, msg)) return
        if (msg.t === 'bienvenue') monNumero = msg.numero
        if (msg.t === 'plein') messageEtat = 'La salle est pleine (4 joueurs).'
        if (msg.t === 'etat') {
          joueurs.clear()
          for (const [numero, x, y] of msg.j) joueurs.set(numero, { x, y })
          for (const numero of affichage.keys()) if (!joueurs.has(numero)) affichage.delete(numero)
        }
      })
      conn.on('close', () => {
        clearInterval(minuterie)
        liens.delete(0)
        joueurs.clear()
        affichage.clear()
        messageEtat = "Connexion à l'hôte perdue."
      })
    })
  })
}

// ───────────────────────── Affichage ─────────────────────────

function verrouillerLobby() {
  elCreer.disabled = elRejoindre.disabled = elCode.disabled = elDirect.disabled = true
}

function texteLien(lien) {
  const ping = lien.ping === null ? 'ping …' : `ping ${lien.ping} ms`
  return `${lien.chemin} — ${ping}`
}

function majEtat() {
  const lignes = []
  if (role === 'hote' && joueurs.size) {
    lignes.push(`Salle <strong>${codeSalle}</strong> — ${joueurs.size} joueur(s). Tu es le rouge (hôte).`)
    for (const [numero, lien] of liens) {
      lignes.push(`Joueur ${numero + 1} : ${texteLien(lien)}`)
      if (lien.detail) lignes.push(`↳ ${lien.detail}`)
    }
    for (const texte of tentatives.values()) lignes.push(`Tentative d'un invité : ${texte}`)
    if (document.hidden) lignes.push("⚠ Onglet de l'hôte masqué : la partie tourne au ralenti.")
  } else if (role === 'invite' && liens.has(0)) {
    lignes.push(`Connecté à la salle <strong>${codeSalle}</strong> — tu es le joueur ${monNumero + 1}.`)
    lignes.push(`Lien avec l'hôte : ${texteLien(liens.get(0))}`)
    if (liens.get(0).detail) lignes.push(`↳ ${liens.get(0).detail}`)
  }
  if (messageEtat) lignes.push(messageEtat)
  if (diagInvite) lignes.push(`Diagnostic : ${diagInvite}`)
  const html = lignes.join('\n')
  if (elEtat.innerHTML !== html) elEtat.innerHTML = html
}

function dessiner() {
  ctx.clearRect(0, 0, LARGEUR, HAUTEUR)
  for (const [numero, j] of joueurs) {
    // Lissage : la position affichée rejoint la position connue en quelques images.
    const a = affichage.get(numero) ?? { x: j.x, y: j.y }
    const lissage = role === 'hote' ? 1 : 0.35
    a.x += (j.x - a.x) * lissage
    a.y += (j.y - a.y) * lissage
    affichage.set(numero, a)

    ctx.fillStyle = COULEURS[numero]
    ctx.fillRect(Math.round(a.x), Math.round(a.y), TAILLE, TAILLE)
    if (numero === monNumero) {
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.strokeRect(Math.round(a.x) + 1, Math.round(a.y) + 1, TAILLE - 2, TAILLE - 2)
    }
  }
  requestAnimationFrame(dessiner)
}

// ───────────────────────── Démarrage ─────────────────────────

elCreer.addEventListener('click', creerSalle)
elRejoindre.addEventListener('click', rejoindreSalle)
elCode.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') rejoindreSalle()
})
document.querySelector('h1').textContent += ` (${VERSION})`
setInterval(majEtat, 250)
requestAnimationFrame(dessiner)
