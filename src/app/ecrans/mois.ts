import { calculerHoraires, type CleHoraire } from '../../moteur/horaires';
import { type Etat } from '../etat';
import { html, type Brut } from '../html';
import { formaterHeure } from '../presentation';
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
  const lignes = joursDuMois(mois).map((date) => {
    const h = calculerHoraires(etat.lieu, date, etat.reglages).horaires;
    const cellules = COLONNES.map(([cle]) => {
      const x = h[cle];
      if (x.statut === 'estime') estimes = true;
      return html`<td>${formaterHeure(x.arrondi, etat.lieu.fuseau)}${x.statut === 'estime' ? html`<span aria-hidden="true">*</span><span class="visuellement-cache"> (estimé)</span>` : ''}</td>`;
    });
    return html`<tr${date === etat.date ? html` class="actuelle"` : ''}><th scope="row">${formatJour.format(new Date(`${date}T12:00:00Z`))}</th>${cellules}</tr>`;
  });
  return html`<h1 tabindex="-1">Horaires de ${nomMois}</h1>
    <p class="lieu"><span class="lieu-nom">${etat.lieu.nom}</span>${etat.lieu.detail ? ` (${etat.lieu.detail})` : ''}, heures du fuseau ${etat.lieu.fuseau}.</p>
    <div class="actions-mois">
      <label class="champ-date">Mois <input type="month" name="mois" data-action="choisir-mois" value="${mois}" required /></label>
      <button type="button" data-action="imprimer">Imprimer le mois</button>
    </div>
    <div class="defilement-tableau" tabindex="0" role="region" aria-labelledby="titre-mois">
    <table class="tableau-mois">
      <caption id="titre-mois">Horaires de prière de ${nomMois}, ${etat.lieu.nom}</caption>
      <thead><tr><th scope="col">Jour</th>${COLONNES.map(([, nom]) => html`<th scope="col">${nom}</th>`)}</tr></thead>
      <tbody>${lignes}</tbody>
    </table>
    </div>
    ${estimes ? html`<p class="note">* Horaire estimé par la règle de haute latitude : le Soleil n’atteint pas l’angle voulu ce jour-là.</p>` : ''}
    ${resumeReglages(etat)}`;
}
