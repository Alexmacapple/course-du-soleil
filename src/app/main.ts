// Point d'entrée : routage par ancre, rendu des écrans et gestion des actions.

import './styles.css';

import { type CleHoraire, type Reglages } from '../moteur/horaires';
import { aujourdhui, chargerEtat, decalerDate, enregistrerEtat, LIEU_PAR_DEFAUT, type Etat } from './etat';
import { compteARebours, ecranAujourdhui } from './ecrans/aujourdhui';
import { cleValide, ecranCalcul } from './ecrans/calcul';
import { ecranComparaison } from './ecrans/comparaison';
import { ecranMois } from './ecrans/mois';
import { ecranReglages, optionsFuseaux, resultatsRecherche } from './ecrans/reglages';
import { lieuDepuisCommune, rechercherCommunes, type Commune } from './presentation';

const fuseauAppareil = Intl.DateTimeFormat().resolvedOptions().timeZone;
const contenu = document.getElementById('contenu') as HTMLElement;
const initial = chargerEtat();
const etat: Etat = initial;
let communes: Commune[] | null = null;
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

function rendre(): void {
  const route = lireRoute();
  const maintenant = Date.now();
  const estAujourdhui = etat.date === aujourdhui(etat.lieu);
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
  contenu.innerHTML = vue.html;
  if (etat.lieu === LIEU_PAR_DEFAUT && route.ecran === 'aujourdhui') {
    contenu.querySelector('.lieu')?.insertAdjacentHTML('afterend', '<p class="note">Lieu par défaut : Paris. <a href="#/reglages">Choisissez votre commune</a>.</p>');
  }
  document.title = `${TITRES[route.ecran]} – Horaires de prière`;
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

/** Rendu après une action, en rendant le focus à l'élément équivalent. */
function rendreEnGardantLeFocus(): void {
  const actif = document.activeElement as HTMLElement | null;
  const selecteur = actif?.dataset.action ? `[data-action="${actif.dataset.action}"]` : actif?.id ? `#${CSS.escape(actif.id)}` : null;
  rendre();
  if (selecteur) contenu.querySelector<HTMLElement>(selecteur)?.focus();
  // Le focus reste sur la commande : le nouveau titre est annoncé à part.
  const annonce = document.getElementById('annonce');
  if (annonce) annonce.textContent = contenu.querySelector('h1')?.textContent ?? '';
}

function changerReglages(modif: Partial<Reglages>, message = 'Réglage enregistré.'): void {
  etat.reglages = { ...etat.reglages, ...modif };
  enregistrerEtat(etat);
  const statut = document.getElementById('etat-reglages');
  if (statut) statut.textContent = message;
}

async function chargerCommunes(): Promise<Commune[]> {
  if (communes) return communes;
  const reponse = await fetch('./donnees/communes.json');
  if (!reponse.ok) throw new Error(`Base des communes indisponible (${reponse.status})`);
  const donnees = (await reponse.json()) as { communes: Commune[] };
  communes = donnees.communes;
  return communes;
}

let delaiRecherche: number | undefined;
async function rechercher(requete: string): Promise<void> {
  const zone = document.getElementById('resultats-recherche');
  const nombre = document.getElementById('nombre-resultats');
  if (!zone || !nombre) return;
  try {
    const liste = await chargerCommunes();
    const resultats = rechercherCommunes(liste, requete);
    zone.innerHTML = resultatsRecherche(resultats, requete).html;
    nombre.textContent = requete.trim() ? `${resultats.length === 20 ? '20 premières communes' : `${resultats.length} commune${resultats.length > 1 ? 's' : ''}`} trouvée${resultats.length > 1 ? 's' : ''}.` : '';
  } catch (erreur) {
    nombre.textContent = erreur instanceof Error ? erreur.message : 'Recherche impossible.';
  }
}

function lireNombre(champ: HTMLInputElement): number | null {
  const texte = champ.value.trim().replace(',', '.').replace('−', '-');
  if (texte === '') return null;
  const n = Number(texte);
  return Number.isFinite(n) ? n : NaN;
}

function signalerErreur(champ: HTMLInputElement, message: string): boolean {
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
  const ok = [
    signalerErreur(champ('latitude'), lat === null ? 'Saisissez une latitude.' : Number.isNaN(lat) || lat < -90 || lat > 90 ? 'La latitude doit être un nombre entre −90 et 90.' : ''),
    signalerErreur(champ('longitude'), lon === null ? 'Saisissez une longitude.' : Number.isNaN(lon) || lon < -180 || lon > 180 ? 'La longitude doit être un nombre entre −180 et 180.' : ''),
    signalerErreur(champ('altitude'), alt !== null && (Number.isNaN(alt) || alt < 0 || alt > 9000) ? 'L’altitude doit être un nombre de mètres entre 0 et 9 000.' : ''),
  ];
  if (ok.includes(false)) {
    formulaire.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }
  const nom = champ('nom').value.trim();
  const fuseau = (formulaire.elements.namedItem('fuseau') as HTMLSelectElement).value;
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
  } else if (cible.dataset.ajustement) {
    const n = Math.max(-60, Math.min(60, Math.round(Number(cible.value) || 0)));
    changerReglages({ ajustementsMinutes: { ...etat.reglages.ajustementsMinutes, [cible.dataset.ajustement]: n } }, 'Ajustement enregistré.');
  } else if (cible.dataset.action === 'noms-arabes') {
    etat.nomsArabes = cible.checked;
    enregistrerEtat(etat);
    const statut = document.getElementById('etat-reglages');
    if (statut) statut.textContent = 'Réglage enregistré.';
  } else if (cible.dataset.action === 'choisir-date' && /^\d{4}-\d{2}-\d{2}$/.test(cible.value)) {
    etat.date = cible.value;
    rendreEnGardantLeFocus();
  } else if (cible.dataset.action === 'choisir-mois' && /^\d{4}-\d{2}$/.test(cible.value)) {
    etat.date = `${cible.value}-01`;
    rendreEnGardantLeFocus();
  }
});

document.addEventListener('input', (evenement) => {
  const cible = evenement.target as HTMLInputElement;
  if (cible.dataset.action === 'rechercher') {
    window.clearTimeout(delaiRecherche);
    delaiRecherche = window.setTimeout(() => void rechercher(cible.value), 200);
  } else if (cible.dataset.action === 'longitude') {
    const lon = lireNombre(cible);
    const select = document.getElementById('coord-fuseau') as HTMLSelectElement | null;
    if (select && lon !== null && !Number.isNaN(lon) && lon >= -180 && lon <= 180) {
      select.innerHTML = optionsFuseaux(lon, '').html;
    }
  }
});

document.addEventListener('submit', (evenement) => {
  const formulaire = evenement.target as HTMLFormElement;
  if (formulaire.id === 'formulaire-coordonnees') {
    evenement.preventDefault();
    validerCoordonnees(formulaire);
  }
});

window.addEventListener('hashchange', rendre);

// Compte à rebours : seul le texte change ; le jour suivant, l'écran est recalculé.
window.setInterval(() => {
  if (lireRoute().ecran !== 'aujourdhui') return;
  const zone = contenu.querySelector('[data-compte-a-rebours]');
  const estAujourdhui = etat.date === aujourdhui(etat.lieu);
  if (zone && estAujourdhui) zone.textContent = compteARebours(etat, Date.now(), fuseauAppareil);
}, 30_000);

rendre();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}
