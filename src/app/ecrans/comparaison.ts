import { calculerHoraires, type Horaire } from '../../moteur/horaires';
import { METHODES, type CleMethode } from '../../moteur/methodes';
import { formaterDateLongue, type Etat } from '../etat';
import { html, type Brut } from '../html';
import { formaterHeure, resumeAjustements } from '../presentation';
import { blocLieu, navigationDate } from './aujourdhui';

function ecart(a: Horaire, b: Horaire): string {
  const minutes = Math.round((a.arrondi - b.arrondi) / 60_000);
  if (minutes === 0) return 'identique';
  return `${minutes > 0 ? '+' : '−'} ${Math.abs(minutes)} min`;
}

function cellule(h: Horaire, fuseau: string): Brut {
  return html`${formaterHeure(h.arrondi, fuseau)}${h.statut === 'estime' ? html` <span class="estime">(estimé)</span>` : ''}`;
}

export function ecranComparaison(etat: Etat): Brut {
  const { lieu, date } = etat;
  const actuelle: CleMethode = etat.reglages.methode ?? 'isna';
  const reference = calculerHoraires(lieu, date, etat.reglages).horaires;
  const lignes = (Object.keys(METHODES) as CleMethode[]).map((cle) => ({ cle, h: calculerHoraires(lieu, date, { ...etat.reglages, methode: cle }).horaires }));
  const autreAsr = calculerHoraires(lieu, date, { ...etat.reglages, asr: etat.reglages.asr === 'hanafite' ? 'chafiite' : 'hanafite' }).horaires.asr;
  const autreMode = calculerHoraires(lieu, date, { ...etat.reglages, applicationHauteLatitude: etat.reglages.applicationHauteLatitude === 'plafond' ? 'si-inexistant' : 'plafond' }).horaires;
  return html`<h1 tabindex="-1">Comparaison des méthodes, ${formaterDateLongue(date)}</h1>
    ${blocLieu(etat)}
    ${navigationDate(etat, 'comparaison')}
    <p>Chaque convention fixe la profondeur du Soleil sous l’horizon qui marque l’aube (Fajr) et la nuit (Isha). Les écarts se lisent par rapport à votre réglage actuel.</p>
    ${resumeAjustements(etat.reglages) ? html`<p class="note">Ajustements appliqués à toutes les méthodes : ${resumeAjustements(etat.reglages)}.</p>` : ''}
    <table class="tableau-methodes tableau-empilable" role="table">
      <caption id="titre-methodes">Fajr et Isha selon la méthode, ${lieu.nom}</caption>
      <thead role="rowgroup"><tr role="row">${['Méthode', 'Fajr', 'Écart Fajr', 'Isha', 'Écart Isha'].map((nom) => html`<th scope="col" role="columnheader">${nom}</th>`)}</tr></thead>
      <tbody role="rowgroup">${lignes.map(
        ({ cle, h }) => html`<tr role="row"${cle === actuelle ? html` class="actuelle"` : ''}>
          <th scope="row" role="rowheader">${METHODES[cle].nom}${cle === actuelle ? ' (réglage actuel)' : ''}</th>
          ${[
            ['Fajr', cellule(h.fajr, lieu.fuseau)],
            ['Écart Fajr', ecart(h.fajr, reference.fajr)],
            ['Isha', cellule(h.isha, lieu.fuseau)],
            ['Écart Isha', ecart(h.isha, reference.isha)],
          ].map(([nom, valeur]) => html`<td role="cell"><span class="nom-colonne" aria-hidden="true">${nom}</span>${valeur}</td>`)}
        </tr>`,
      )}</tbody>
    </table>
    <h2>Asr selon l’école</h2>
    <p>École ${etat.reglages.asr === 'hanafite' ? 'hanafite (réglage actuel)' : 'chafiite (réglage actuel)'} : ${cellule(reference.asr, lieu.fuseau)}. École ${etat.reglages.asr === 'hanafite' ? 'chafiite' : 'hanafite'} : ${cellule(autreAsr, lieu.fuseau)}, soit ${ecart(autreAsr, reference.asr)}.</p>
    <h2>Application de la règle de haute latitude</h2>
    <p>Mode ${etat.reglages.applicationHauteLatitude === 'plafond' ? '« plafond » (actuel)' : '« si l’horaire n’existe pas » (actuel)'} : Fajr ${cellule(reference.fajr, lieu.fuseau)}, Isha ${cellule(reference.isha, lieu.fuseau)}. Autre mode : Fajr ${cellule(autreMode.fajr, lieu.fuseau)} (${ecart(autreMode.fajr, reference.fajr)}), Isha ${cellule(autreMode.isha, lieu.fuseau)} (${ecart(autreMode.isha, reference.isha)}).</p>`;
}
