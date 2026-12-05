import { METHODES } from '../../moteur/methodes';
import { formaterDateLongue, type Etat } from '../etat';
import { html, type Brut } from '../html';
import { construireJour, formaterHeure, formaterNombre, prochaineDepuis, resumeAjustements, NOMS, type Ligne } from '../presentation';

export const LIBELLES_REGLE: Record<string, string> = {
  angle: 'proportion de l’angle (angle ÷ 60 de la nuit)',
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
  const regle = r.regleHauteLatitude ?? 'angle';
  const fraction = (a: number) => `${formaterNombre(a, 1).replace(',0', '')}/60`;
  const libelleRegle = regle === 'angle' ? `proportion de l’angle (Fajr ${fraction(methode.angleFajr)}${methode.angleIsha !== null ? `, Isha ${fraction(methode.angleIsha)}` : ''} de la nuit)` : (LIBELLES_REGLE[regle] ?? '');
  const ajustements = resumeAjustements(r);
  return html`<p class="resume-reglages">Méthode : ${methode.nom}. Asr : école ${r.asr === 'hanafite' ? 'hanafite' : 'chafiite'}. Hautes latitudes : ${libelleRegle}${r.applicationHauteLatitude === 'plafond' && regle !== 'latitude-proche' ? ', appliquée aussi en plafond' : ''}.${ajustements ? ` Ajustements : ${ajustements}.` : ''} <a href="#/reglages">Modifier les réglages</a></p>`;
}

export function blocLieu(etat: Etat): Brut {
  const { lieu } = etat;
  return html`<p class="lieu"><span class="lieu-nom">${lieu.nom}</span>${lieu.detail ? html` <span class="lieu-detail">(${lieu.detail})</span>` : ''}, fuseau ${lieu.fuseau}. <a href="#/reglages">Changer de lieu</a></p>
  ${lieu.altitudeInconnue ? html`<p class="note">Altitude inconnue pour cette commune : lever et coucher calculés au niveau de la mer.</p>` : ''}`;
}

export function navigationDate(etat: Etat, cible: string): Brut {
  return html`<div class="navigation-date" role="group" aria-label="Choix du jour">
    <label class="champ-date">Jour <input type="date" name="date" data-action="choisir-date" value="${etat.date}" aria-describedby="aide-date erreur-date" required /></label>
    <span class="aide" id="aide-date">Au clavier, validez la date avec Entrée.</span>
    <p class="erreur" id="erreur-date"></p>
    <button type="button" data-action="jour-precedent">Jour précédent</button>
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
  // Arrondi vers le haut : « dans 0 min » n'apparaît jamais avant l'heure.
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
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

/** Le fuseau de l'appareil est accepté pour la symétrie des appels ; l'heure annoncée est celle du lieu. */
export function compteARebours(etat: Etat, maintenant: number, _fuseauAppareil?: string): string {
  const p = prochaineDepuis(etat.lieu, etat.date, etat.reglages, maintenant);
  if (!p) return 'Toutes les prières du jour sont passées.';
  return `Prochaine prière : ${NOMS[p.cle].fr}${p.veille ? ' de la veille' : ''} à ${formaterHeure(p.instant, etat.lieu.fuseau)}, dans ${duree(p.instant - maintenant)}.`;
}

export function ecranAujourdhui(etat: Etat, maintenant: number, estAujourdhui: boolean, fuseauAppareil: string): Brut {
  const { lignes } = construireJour(etat.lieu, etat.date, etat.reglages, fuseauAppareil);
  // Isha de la veille encore à venir après minuit : aucune ligne du jour n'est la prochaine.
  const p = estAujourdhui ? prochaineDepuis(etat.lieu, etat.date, etat.reglages, maintenant) : null;
  const prochaine = p && !p.veille ? p.cle : null;
  return html`<h1 tabindex="-1">Horaires du ${formaterDateLongue(etat.date)}</h1>
    ${blocLieu(etat)}
    ${estAujourdhui ? html`<p class="prochaine-priere" data-compte-a-rebours>${compteARebours(etat, maintenant, fuseauAppareil)}</p>` : ''}
    ${navigationDate(etat, 'aujourdhui')}
    <ol class="horaires">${lignes.map((l) => ligneHoraire(l, etat.nomsArabes, l.cle === prochaine))}</ol>
    ${resumeReglages(etat)}`;
}
