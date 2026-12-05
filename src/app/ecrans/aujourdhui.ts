import { METHODES } from '../../moteur/methodes';
import { formaterDateLongue, type Etat } from '../etat';
import { html, type Brut } from '../html';
import { construireJour, prochainePriere, NOMS, type Ligne } from '../presentation';

export const LIBELLES_REGLE: Record<string, string> = {
  angle: 'proportion de l’angle (15° : un quart de la nuit)',
  'milieu-nuit': 'milieu de la nuit',
  septieme: 'septième de la nuit',
  'latitude-proche': 'latitude la plus proche',
};

export function nomHoraire(ligne: { nom: string; nomArabe: string }, arabe: boolean): Brut {
  return html`${ligne.nom}${arabe ? html` <span class="arabe" lang="ar" dir="rtl">${ligne.nomArabe}</span>` : ''}`;
}

export function resumeReglages(etat: Etat): Brut {
  const r = etat.reglages;
  const methode = METHODES[r.methode ?? 'isna'];
  return html`<p class="resume-reglages">Méthode : ${methode.nom}. Asr : école ${r.asr === 'hanafite' ? 'hanafite' : 'chafiite'}. Hautes latitudes : ${LIBELLES_REGLE[r.regleHauteLatitude ?? 'angle'] ?? ''}${r.applicationHauteLatitude === 'plafond' ? ', appliquée aussi en plafond' : ''}. <a href="#/reglages">Modifier les réglages</a></p>`;
}

export function blocLieu(etat: Etat): Brut {
  const { lieu } = etat;
  return html`<p class="lieu"><span class="lieu-nom">${lieu.nom}</span>${lieu.detail ? html` <span class="lieu-detail">(${lieu.detail})</span>` : ''}, fuseau ${lieu.fuseau}. <a href="#/reglages">Changer de lieu</a></p>
  ${lieu.altitudeInconnue ? html`<p class="note">Altitude inconnue pour cette commune : lever et coucher calculés au niveau de la mer.</p>` : ''}`;
}

export function navigationDate(etat: Etat, cible: string): Brut {
  return html`<div class="navigation-date" role="group" aria-label="Choix du jour">
    <button type="button" data-action="jour-precedent">Jour précédent</button>
    <label class="champ-date">Jour <input type="date" name="date" data-action="choisir-date" value="${etat.date}" required /></label>
    <button type="button" data-action="jour-suivant">Jour suivant</button>
    <button type="button" data-action="aujourdhui" data-cible="${cible}">Aujourd’hui</button>
  </div>`;
}

/** Seul un horaire estimé reçoit le style d'avertissement ; ajustement et altitude sont des précisions. */
export function listeMentions(mentions: string[]): Brut | '' {
  if (!mentions.length) return '';
  return html`<ul class="mentions">${mentions.map((m) => html`<li class="${m.startsWith('Horaire estimé') ? 'avertissement' : 'precision'}">${m}</li>`)}</ul>`;
}

function duree(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}

function ligneHoraire(l: Ligne, arabe: boolean, prochaine: boolean): Brut {
  return html`<li class="horaire${l.priere ? '' : ' secondaire'}${prochaine ? ' prochaine' : ''}">
    <span class="horaire-nom">${nomHoraire(l, arabe)}${prochaine ? html` <span class="etiquette">Prochaine prière</span>` : ''}</span>
    <span class="horaire-heure">${l.heure}</span>
    ${l.heureAppareil ? html`<span class="horaire-appareil">soit ${l.heureAppareil} à l’heure de cet appareil</span>` : ''}
    ${listeMentions(l.mentions)}
    <a class="lien-calcul" href="#/calcul/${l.cle}">Détail du calcul<span class="visuellement-cache"> : ${NOMS[l.cle].fr}</span></a>
  </li>`;
}

export function compteARebours(etat: Etat, maintenant: number, fuseauAppareil: string): string {
  const { jour, lignes } = construireJour(etat.lieu, etat.date, etat.reglages, fuseauAppareil);
  const cle = prochainePriere(jour, maintenant);
  if (!cle) return 'Toutes les prières du jour sont passées.';
  const l = lignes.find((x) => x.cle === cle);
  return `Prochaine prière : ${NOMS[cle].fr} à ${l?.heure ?? ''}, dans ${duree(jour.horaires[cle].arrondi - maintenant)}.`;
}

export function ecranAujourdhui(etat: Etat, maintenant: number, estAujourdhui: boolean, fuseauAppareil: string): Brut {
  const { jour, lignes } = construireJour(etat.lieu, etat.date, etat.reglages, fuseauAppareil);
  const prochaine = estAujourdhui ? prochainePriere(jour, maintenant) : null;
  return html`<h1 tabindex="-1">Horaires du ${formaterDateLongue(etat.date)}</h1>
    ${blocLieu(etat)}
    ${navigationDate(etat, 'aujourdhui')}
    ${estAujourdhui ? html`<p class="prochaine-priere" data-compte-a-rebours>${compteARebours(etat, maintenant, fuseauAppareil)}</p>` : ''}
    <ol class="horaires">${lignes.map((l) => ligneHoraire(l, etat.nomsArabes, l.cle === prochaine))}</ol>
    ${resumeReglages(etat)}`;
}
