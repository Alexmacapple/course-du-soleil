// Point d'entrée : routage par ancre, rendu des écrans et gestion des actions.

import './styles.css';

import { type CleHoraire, type Reglages } from '../moteur/horaires';
import { aujourdhui, chargerEtat, dateSaisieValide, decalerDate, decisionMinuteur, enregistrerEtat, estLieuParDefaut, type Etat } from './etat';
import { compteARebours, ecranAujourdhui } from './ecrans/aujourdhui';
import { cleValide, ecranCalcul } from './ecrans/calcul';
import { ecranComparaison } from './ecrans/comparaison';
import { ecranMois } from './ecrans/mois';
import { ecranReglages, optionsFuseaux, resultatsRecherche } from './ecrans/reglages';
import { echapper } from './html';
import { activerInstallation } from './installation';
import { fuseauLePlusProche, lieuDepuisCommune, lireAjustement, lireNombreTexte, prochaineDepuis, rechercherCommunes, type Commune } from './presentation';

const fuseauAppareil = Intl.DateTimeFormat().resolvedOptions().timeZone;
const contenu = document.getElementById('contenu') as HTMLElement;
const initial = chargerEtat();
const etat: Etat = initial;
let communes: Commune[] | null = null;
let chargementCommunes: Promise<Commune[]> | null = null;
// Ce que montrait l'écran Aujourd'hui au dernier rendu, pour le minuteur.
let jourAuRendu = '';
let prochaineAuRendu: string | null = null;
// null au premier affichage : le focus reste en haut de page (lien d'évitement en premier).
let routePrecedente: string | null = null;

type Route = { ecran: 'aujourdhui' | 'calcul' | 'comparaison' | 'mois' | 'reglages'; cle?: CleHoraire };

function lireRoute(): Route {
  const [ecran, cle] = location.hash.replace(/^#\/?/, '').split('/');
  if (ecran === 'calcul' && cleValide(cle)) return { ecran: 'calcul', cle };
  if (ecran === 'comparaison' || ecran === 'mois' || ecran === 'reglages') return { ecran };
  return { ecran: 'aujourdhui' };
}

const TITRES: Record<Route['ecran'], string> = {
  aujourdhui: 'Aujourd’hui',
  calcul: 'Calcul détaillé',
  comparaison: 'Comparaison des méthodes',
  mois: 'Horaires du mois',
  reglages: 'Réglages',
};

/** Clé de la prochaine prière (avec « veille »), pour savoir si la liste doit être rendue de nouveau. */
function prochaineMaintenant(maintenant: number): string | null {
  const p = prochaineDepuis(etat.lieu, etat.date, etat.reglages, maintenant);
  return p ? `${p.cle}${p.veille ? ':veille' : ''}` : null;
}

function rendre(): void {
  const route = lireRoute();
  try {
    rendreRoute(route);
  } catch (erreur) {
    // Un calcul impossible ne doit pas laisser une page vide.
    const detail = erreur instanceof Error ? erreur.message : String(erreur);
    contenu.innerHTML = `<h1 tabindex="-1">Calcul impossible</h1><p>Les horaires n’ont pas pu être calculés pour ce lieu et ce jour (${echapper(detail)}).</p><p><a href="#/reglages">Vérifier le lieu et les réglages</a></p>`;
  }
  document.title = `${TITRES[route.ecran]} – Course du Soleil`;
  for (const lien of document.querySelectorAll<HTMLAnchorElement>('.navigation a')) {
    const actif = lien.dataset.ecran === route.ecran || (route.ecran === 'calcul' && lien.dataset.ecran === 'aujourdhui');
    if (actif) lien.setAttribute('aria-current', 'page');
    else lien.removeAttribute('aria-current');
  }
  const cleRoute = `${route.ecran}/${route.cle ?? ''}`;
  if (cleRoute !== routePrecedente) {
    const premierAffichage = routePrecedente === null;
    routePrecedente = cleRoute;
    if (!premierAffichage) contenu.querySelector<HTMLElement>('h1')?.focus();
  }
}

/**
 * Remplace le contenu de l'écran. Si le focus est dans un champ de date ou de
 * mois, le bloc qui le contient est gardé tel quel : recréé, le champ perdrait
 * le segment en cours de saisie (jour, mois, année) et le focus.
 */
function remplacerContenu(nouveau: string): void {
  const actif = document.activeElement as HTMLElement | null;
  const enSaisie = actif && contenu.contains(actif) && actif.dataset.action?.startsWith('choisir-');
  const garde = enSaisie ? [...contenu.children].find((c) => c.contains(actif)) : undefined;
  if (!garde) {
    contenu.innerHTML = nouveau;
    return;
  }
  const modele = document.createElement('template');
  modele.innerHTML = nouveau;
  const enfants = [...modele.content.children];
  const i = enfants.findIndex((e) => e.tagName === garde.tagName && e.className === garde.className);
  if (i < 0) {
    contenu.innerHTML = nouveau;
    return;
  }
  for (const n of [...contenu.childNodes]) if (n !== garde) n.remove();
  garde.before(...enfants.slice(0, i));
  garde.after(...enfants.slice(i + 1));
}

function rendreRoute(route: Route): void {
  const maintenant = Date.now();
  jourAuRendu = aujourdhui(etat.lieu);
  const estAujourdhui = etat.date === jourAuRendu;
  prochaineAuRendu = estAujourdhui ? prochaineMaintenant(maintenant) : null;
  let vue;
  switch (route.ecran) {
    case 'calcul':
      vue = ecranCalcul(etat, route.cle as CleHoraire, fuseauAppareil);
      break;
    case 'comparaison':
      vue = ecranComparaison(etat);
      break;
    case 'mois':
      vue = ecranMois(etat);
      break;
    case 'reglages':
      vue = ecranReglages(etat);
      break;
    default:
      vue = ecranAujourdhui(etat, maintenant, estAujourdhui, fuseauAppareil);
  }
  remplacerContenu(vue.html);
  if (estLieuParDefaut(etat.lieu) && route.ecran === 'aujourdhui') {
    contenu.querySelector('.lieu')?.insertAdjacentHTML('afterend', '<p class="note">Lieu par défaut : Paris. <a href="#/reglages">Choisissez votre commune</a>.</p>');
  }
}

/** Rendu après une action, en rendant le focus à l'élément équivalent. */
function rendreEnGardantLeFocus(annoncer = true): void {
  const actif = document.activeElement as HTMLElement | null;
  const selecteur = actif?.dataset.action ? `[data-action="${actif.dataset.action}"]` : actif?.id ? `#${CSS.escape(actif.id)}` : null;
  rendre();
  if (selecteur) contenu.querySelector<HTMLElement>(selecteur)?.focus();
  // Le focus reste sur la commande : le nouveau titre est annoncé à part.
  if (annoncer) annoncerStatut('annonce', contenu.querySelector('h1')?.textContent ?? '');
}

/**
 * Écrit dans une zone de statut. Un texte identique au précédent n'est pas
 * toujours relu : on vide la zone, puis on écrit au tour suivant.
 */
function annoncerStatut(id: string, message: string): void {
  const zone = document.getElementById(id);
  if (!zone) return;
  zone.textContent = '';
  window.setTimeout(() => {
    zone.textContent = message;
  }, 50);
}

function changerReglages(modif: Partial<Reglages>, message = 'Réglage enregistré.'): void {
  etat.reglages = { ...etat.reglages, ...modif };
  enregistrerEtat(etat);
  annoncerStatut('etat-reglages', message);
}

/** Un seul téléchargement de la base, partagé par les recherches simultanées. */
function chargerCommunes(): Promise<Commune[]> {
  if (communes) return Promise.resolve(communes);
  chargementCommunes ??= fetch('./donnees/communes.json')
    .then(async (reponse) => {
      if (!reponse.ok) throw new Error(`Base des communes indisponible (${reponse.status})`);
      const donnees = (await reponse.json()) as { communes: Commune[] };
      communes = donnees.communes;
      return communes;
    })
    .catch((erreur: unknown) => {
      chargementCommunes = null;
      throw erreur;
    });
  return chargementCommunes;
}

const LIMITE_RESULTATS = 20;
let delaiRecherche: number | undefined;
let numeroRecherche = 0;
async function rechercher(requete: string): Promise<void> {
  const numero = ++numeroRecherche;
  const zone = document.getElementById('resultats-recherche');
  const nombre = document.getElementById('nombre-resultats');
  if (!zone || !nombre) return;
  try {
    const liste = await chargerCommunes();
    // Une saisie plus récente a pris le relais : on n'affiche pas un résultat périmé.
    if (numero !== numeroRecherche) return;
    const trouvees = rechercherCommunes(liste, requete, LIMITE_RESULTATS + 1);
    const resultats = trouvees.slice(0, LIMITE_RESULTATS);
    const plus = trouvees.length > LIMITE_RESULTATS;
    zone.innerHTML = resultatsRecherche(resultats, requete).html;
    nombre.textContent = requete.trim() ? `${plus ? `${LIMITE_RESULTATS} premières communes affichées` : `${resultats.length} commune${resultats.length > 1 ? 's' : ''} trouvée${resultats.length > 1 ? 's' : ''}`}.` : '';
  } catch (erreur) {
    if (numero === numeroRecherche) nombre.textContent = erreur instanceof Error ? erreur.message : 'Recherche impossible.';
  }
}

function lireNombre(champ: HTMLInputElement): number | null {
  return lireNombreTexte(champ.value);
}

function signalerErreur(champ: HTMLInputElement | HTMLSelectElement, message: string): boolean {
  const zone = document.getElementById(`erreur-${champ.name}`);
  if (zone) zone.textContent = message;
  if (message) champ.setAttribute('aria-invalid', 'true');
  else champ.removeAttribute('aria-invalid');
  return message === '';
}

function validerCoordonnees(formulaire: HTMLFormElement): void {
  const champ = (nom: string): HTMLInputElement => formulaire.elements.namedItem(nom) as HTMLInputElement;
  const lat = lireNombre(champ('latitude'));
  const lon = lireNombre(champ('longitude'));
  const alt = lireNombre(champ('altitude'));
  const selectFuseau = formulaire.elements.namedItem('fuseau') as HTMLSelectElement;
  const ok = [
    signalerErreur(champ('latitude'), lat === null ? 'Saisissez une latitude.' : Number.isNaN(lat) || lat < -90 || lat > 90 ? 'La latitude doit être un nombre entre −90 et 90.' : ''),
    signalerErreur(champ('longitude'), lon === null ? 'Saisissez une longitude.' : Number.isNaN(lon) || lon < -180 || lon > 180 ? 'La longitude doit être un nombre entre −180 et 180.' : ''),
    signalerErreur(champ('altitude'), alt !== null && (Number.isNaN(alt) || alt < 0 || alt > 9000) ? 'L’altitude doit être un nombre de mètres entre 0 et 9 000.' : ''),
    signalerErreur(selectFuseau, selectFuseau.value === '' ? 'Choisissez le fuseau horaire du lieu.' : ''),
  ];
  if (ok.includes(false)) {
    formulaire.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }
  const nom = champ('nom').value.trim();
  const fuseau = selectFuseau.value;
  etat.lieu = { nom: nom || `Coordonnées ${lat}, ${lon}`, latitude: lat as number, longitude: lon as number, altitude: alt ?? 0, fuseau };
  etat.date = aujourdhui(etat.lieu);
  enregistrerEtat(etat);
  location.hash = '#/';
}

document.addEventListener('click', (evenement) => {
  const cible = (evenement.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!cible) return;
  switch (cible.dataset.action) {
    case 'aller-au-contenu':
      // L'ancre #contenu serait lue comme une route : on déplace le focus sans changer d'adresse.
      evenement.preventDefault();
      contenu.focus();
      break;
    case 'jour-precedent':
      etat.date = decalerDate(etat.date, -1);
      rendreEnGardantLeFocus();
      break;
    case 'jour-suivant':
      etat.date = decalerDate(etat.date, 1);
      rendreEnGardantLeFocus();
      break;
    case 'aujourdhui':
      etat.date = aujourdhui(etat.lieu);
      rendreEnGardantLeFocus();
      break;
    case 'imprimer':
      window.print();
      break;
    case 'choisir-commune': {
      const commune = communes?.find((c) => c[1] === cible.dataset.code);
      if (!commune) return;
      etat.lieu = lieuDepuisCommune(commune);
      etat.date = aujourdhui(etat.lieu);
      enregistrerEtat(etat);
      location.hash = '#/';
      break;
    }
  }
});

document.addEventListener('change', (evenement) => {
  const cible = evenement.target as HTMLInputElement;
  if (cible.dataset.reglage && cible.checked) {
    changerReglages({ [cible.dataset.reglage]: cible.value } as Partial<Reglages>);
    // Le choix d'application est sans effet avec la latitude la plus proche (r1-z04-009).
    if (cible.dataset.reglage === 'regleHauteLatitude') {
      const groupe = document.querySelector<HTMLFieldSetElement>('fieldset[data-groupe="applicationHauteLatitude"]');
      if (groupe) groupe.disabled = cible.value === 'latitude-proche';
    }
  } else if (cible.dataset.ajustement) {
    // Saisie que le navigateur rejette (lettres dans un champ numérique) : value
    // vaut alors '' et serait lue comme 0.
    const n = cible.validity?.badInput ? null : lireAjustement(cible.value);
    if (!signalerErreur(cible, n === null ? 'Saisissez un nombre entier de minutes entre −60 et 60.' : '')) {
      annoncerStatut('etat-reglages', 'Ajustement non enregistré : valeur invalide.');
      return;
    }
    changerReglages({ ajustementsMinutes: { ...etat.reglages.ajustementsMinutes, [cible.dataset.ajustement]: n as number } }, 'Ajustement enregistré.');
  } else if (cible.dataset.action === 'noms-arabes') {
    etat.nomsArabes = cible.checked;
    enregistrerEtat(etat);
    annoncerStatut('etat-reglages', 'Réglage enregistré.');
  } else if (cible.dataset.action === 'choisir-date' || cible.dataset.action === 'choisir-mois') {
    // Frappe au clavier : chaque segment déclenche « change » ; rendre l'écran
    // à ce moment casse la saisie. On applique à Entrée ou à la sortie du champ.
    if (performance.now() - derniereFrappeDate < 150) dateEnAttente = true;
    else appliquerDate(cible);
  }
});

let derniereFrappeDate = -Infinity;
let dateEnAttente = false;

function appliquerDate(champ: HTMLInputElement): void {
  dateEnAttente = false;
  const valeur = champ.dataset.action === 'choisir-mois' ? `${champ.value}-01` : champ.value;
  const zone = document.getElementById(`erreur-${champ.name}`);
  if (!dateSaisieValide(valeur)) {
    champ.setAttribute('aria-invalid', 'true');
    if (zone) zone.textContent = champ.name === 'mois' ? 'Mois invalide : saisissez un mois entre 1900 et 2199.' : 'Date invalide : saisissez un jour réel entre 1900 et 2199.';
    return;
  }
  champ.removeAttribute('aria-invalid');
  if (zone) zone.textContent = '';
  if (valeur === etat.date) return;
  etat.date = valeur;
  rendreEnGardantLeFocus();
}

document.addEventListener('keydown', (evenement) => {
  const cible = evenement.target as HTMLInputElement;
  if (cible.dataset?.action !== 'choisir-date' && cible.dataset?.action !== 'choisir-mois') return;
  if (evenement.key === 'Enter') {
    evenement.preventDefault();
    appliquerDate(cible);
  } else {
    derniereFrappeDate = performance.now();
  }
});

document.addEventListener('focusout', (evenement) => {
  const cible = evenement.target as HTMLInputElement;
  if (!dateEnAttente || (cible.dataset?.action !== 'choisir-date' && cible.dataset?.action !== 'choisir-mois')) return;
  // Après le déplacement du focus, pour le rendre à l'élément qui le reçoit.
  window.setTimeout(() => appliquerDate(cible), 0);
});

document.addEventListener('input', (evenement) => {
  const cible = evenement.target as HTMLInputElement;
  if (cible.dataset.action === 'rechercher') {
    window.clearTimeout(delaiRecherche);
    delaiRecherche = window.setTimeout(() => void rechercher(cible.value), 200);
  } else if (cible.dataset.action === 'longitude' || cible.name === 'latitude') {
    window.clearTimeout(delaiFuseaux);
    delaiFuseaux = window.setTimeout(() => void proposerFuseaux(), 200);
  }
});

let delaiFuseaux: number | undefined;
/** Fuseau proposé : celui de la commune la plus proche, puis tri par longitude ; le choix en cours est gardé s'il reste valable. */
async function proposerFuseaux(): Promise<void> {
  const latitude = document.getElementById('coord-latitude') as HTMLInputElement | null;
  const longitude = document.getElementById('coord-longitude') as HTMLInputElement | null;
  const select = document.getElementById('coord-fuseau') as HTMLSelectElement | null;
  if (!latitude || !longitude || !select) return;
  const lat = lireNombre(latitude);
  const lon = lireNombre(longitude);
  if (lon === null || Number.isNaN(lon) || Math.abs(lon) > 180) return;
  let propose: string | null = null;
  if (lat !== null && !Number.isNaN(lat) && Math.abs(lat) <= 90) {
    try {
      propose = fuseauLePlusProche(await chargerCommunes(), lat, lon);
    } catch {
      // Base indisponible : seul le tri par longitude reste.
    }
  }
  const choisi = select.dataset.choixUtilisateur === 'oui' ? select.value : '';
  select.innerHTML = optionsFuseaux(lon, choisi, propose).html;
}

document.addEventListener('change', (evenement) => {
  const cible = evenement.target as HTMLElement;
  if (cible.id === 'coord-fuseau') cible.dataset.choixUtilisateur = 'oui';
});

document.addEventListener('submit', (evenement) => {
  const formulaire = evenement.target as HTMLFormElement;
  if (formulaire.id === 'formulaire-coordonnees') {
    evenement.preventDefault();
    validerCoordonnees(formulaire);
  }
});

window.addEventListener('hashchange', rendre);

// Minuteur : texte du compte à rebours ; nouveau rendu quand la prochaine
// prière change ou qu'on passe minuit (aussi au retour sur l'application).
function tic(): void {
  try {
    const maintenant = Date.now();
    const jourCourant = aujourdhui(etat.lieu);
    const d = decisionMinuteur({
      dateAffichee: etat.date,
      jourAuRendu,
      jourCourant,
      prochaineAuRendu,
      prochaineCourante: etat.date === jourCourant ? prochaineMaintenant(maintenant) : null,
    });
    if (d.action === 'rien') return;
    const dateAvant = etat.date;
    etat.date = d.date;
    if (lireRoute().ecran !== 'aujourdhui') {
      jourAuRendu = jourCourant;
      // Mois et Calcul suivent aussi le nouveau jour, sans voler le focus.
      if (d.date !== dateAvant) rendreEnGardantLeFocus(false);
      return;
    }
    if (d.action === 'rendre') {
      rendreEnGardantLeFocus(false);
      return;
    }
    const zone = contenu.querySelector('[data-compte-a-rebours]');
    if (zone) zone.textContent = compteARebours(etat, maintenant, fuseauAppareil);
  } catch {
    // Le rendu suivant affichera l'erreur.
  }
}
window.setInterval(tic, 30_000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') tic();
});

rendre();

const blocInstallation = document.getElementById('installation');
if (blocInstallation) activerInstallation(blocInstallation, (message) => annoncerStatut('annonce', message));

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}
