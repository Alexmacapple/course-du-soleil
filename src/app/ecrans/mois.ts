import { calculerHoraires, type CleHoraire } from '../../moteur/horaires';
import { type Etat } from '../etat';
import { html, type Brut } from '../html';
import { dateDansFuseau, formaterHeure, resumeAjustements } from '../presentation';
import { resumeReglages } from './aujourdhui';

const COLONNES: [CleHoraire, string][] = [
  ['imsak', 'Imsak'],
  ['fajr', 'Fajr'],
  ['chourouq', 'Chourouq'],
  ['dhohr', 'Dhohr'],
  ['asr', 'Asr'],
  ['maghrib', 'Maghrib'],
  ['isha', 'Isha'],
];

function joursDuMois(mois: string): string[] {
  const [a, m] = mois.split('-').map(Number) as [number, number];
  const n = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${mois}-${String(i + 1).padStart(2, '0')}`);
}

export function ecranMois(etat: Etat): Brut {
  const mois = etat.date.slice(0, 7);
  const nomMois = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${mois}-15T12:00:00Z`));
  const formatJour = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
  let estimes = false;
  let lendemain = false;
  const lignes = joursDuMois(mois).map((date) => {
    const h = calculerHoraires(etat.lieu, date, etat.reglages).horaires;
    const cellules = COLONNES.map(([cle, nom]) => {
      const x = h[cle];
      if (x.statut === 'estime') estimes = true;
      const apresMinuit = dateDansFuseau(x.arrondi, etat.lieu.fuseau) > date;
      if (apresMinuit) lendemain = true;
      return html`<td role="cell"><span class="nom-colonne" aria-hidden="true">${nom}</span>${formaterHeure(x.arrondi, etat.lieu.fuseau)}${x.statut === 'estime' ? html`<span aria-hidden="true">*</span><span class="visuellement-cache"> (estimé)</span>` : ''}${apresMinuit ? html`<span aria-hidden="true">+1</span><span class="visuellement-cache"> (le lendemain)</span>` : ''}</td>`;
    });
    const choisi = date === etat.date;
    return html`<tr role="row"${choisi ? html` class="actuelle" aria-current="date"` : ''}><th scope="row" role="rowheader">${formatJour.format(new Date(`${date}T12:00:00Z`))}${choisi ? html` <span class="marque-jour">(jour choisi)</span>` : ''}</th>${cellules}</tr>`;
  });
  const ajustements = resumeAjustements(etat.reglages);
  return html`<h1 tabindex="-1">Horaires de ${nomMois}</h1>
    <p class="lieu"><span class="lieu-nom">${etat.lieu.nom}</span>${etat.lieu.detail ? ` (${etat.lieu.detail})` : ''}, heures du fuseau ${etat.lieu.fuseau}.</p>
    ${etat.lieu.altitudeInconnue ? html`<p class="note">Altitude inconnue pour cette commune : lever et coucher calculés au niveau de la mer.</p>` : ''}
    <div class="actions-mois">
      <label class="champ-date">Mois <input type="month" name="mois" data-action="choisir-mois" value="${mois}" placeholder="AAAA-MM" pattern="[0-9]{4}-[0-9]{2}" aria-describedby="format-mois erreur-mois" required /></label>
      <span class="aide" id="format-mois">Format : année et mois, par exemple 2026-06 ; au clavier, validez avec Entrée.</span>
    <p class="erreur" id="erreur-mois"></p>
      <button type="button" data-action="imprimer">Imprimer le mois</button>
    </div>
    <table class="tableau-mois tableau-empilable" role="table">
      <caption id="titre-mois">Horaires de prière de ${nomMois}, ${etat.lieu.nom}</caption>
      <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Jour</th>${COLONNES.map(([, nom]) => html`<th scope="col" role="columnheader">${nom}</th>`)}</tr></thead>
      <tbody role="rowgroup">${lignes}</tbody>
    </table>
    ${estimes ? html`<p class="note">* Horaire estimé (règle de haute latitude ou zone polaire). Le détail du calcul de chaque jour indique la règle appliquée.</p>` : ''}
    ${lendemain ? html`<p class="note">+1 : l’horaire tombe après minuit, le lendemain.</p>` : ''}
    ${ajustements ? html`<p class="note">Ajustements appliqués : ${ajustements}.</p>` : ''}
    ${resumeReglages(etat)}`;
}
