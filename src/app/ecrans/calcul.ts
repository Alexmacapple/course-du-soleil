import { CLES_HORAIRES, type CleHoraire, type Etape } from '../../moteur/horaires';
import { formaterDateLongue, type Etat } from '../etat';
import { html, type Brut } from '../html';
import { construireJour, formaterHeure, formaterNombre, NOMS } from '../presentation';
import { blocLieu, listeMentions, navigationDate, nomHoraire } from './aujourdhui';

/** Explication en langage courant de chaque étape, par clé d'étape. */
const EXPLICATIONS: Record<string, string> = {
  jourJulien: 'Compteur continu de jours utilisé en astronomie : il évite les irrégularités du calendrier.',
  declinaison: 'Hauteur du Soleil par rapport à l’équateur céleste : positive en été boréal, négative en hiver.',
  equationDuTemps: 'Avance ou retard du Soleil réel sur un Soleil fictif régulier, dû à l’orbite elliptique et à l’inclinaison de la Terre.',
  transit: 'Instant où le Soleil passe au plus haut, plein sud ou plein nord : c’est Dhohr.',
  altitudeVisee: 'Hauteur du centre du Soleil qui définit l’horaire : sous l’horizon pour l’aube et la nuit, au-dessus pour l’Asr.',
  angleHoraire: 'Angle parcouru par le Soleil entre le passage au méridien et l’horaire ; 15° valent une heure.',
  instantCalcule: 'Résultat du calcul, à la seconde.',
  instantCalculeEstime: 'Résultat de la règle de haute latitude.',
  arrondi: 'Arrondi dans le sens de la prudence : on ne commence pas trop tôt, on ne termine pas trop tard.',
  ajustement: 'Minutes ajoutées ou retirées dans les réglages.',
  dureeNuit: 'Temps entre le coucher et le lever du Soleil.',
  portionNuit: 'Part de la nuit retenue par la règle de haute latitude.',
  latitudeDeRepli: 'Latitude la plus proche, vers l’équateur, où le Soleil atteint la hauteur voulue.',
  correctionAltitudeImpossible: 'À cette altitude, le Soleil ne passe pas sous l’horizon abaissé ce jour-là : l’horaire est celui du niveau de la mer.',
  latitudePolaire: 'En zone polaire, sans lever ou sans coucher, le calcul se fait à la latitude la plus proche où ils existent.',
  longueurOmbre: 'L’Asr commence quand l’ombre d’un objet vaut k fois sa hauteur, plus son ombre de midi.',
  altitudeObservateur: 'L’horizon s’abaisse avec l’altitude : le Soleil se lève plus tôt et se couche plus tard.',
  intervalle: 'Délai fixe après le coucher, propre à cette méthode.',
  fajr: 'Horaire de Fajr de ce jour.',
  avance: 'L’Imsak précède Fajr de ce délai.',
  coucher: 'Coucher du Soleil de ce jour.',
  leverLendemain: 'Lever du Soleil du lendemain.',
  fraction: 'Fraction de la nuit écoulée depuis le coucher.',
};

function valeur(e: Etape, fuseau: string): string {
  switch (e.unite) {
    case 'instant':
      return `${formaterHeure(e.valeur, fuseau, true)} (heure du lieu)`;
    case 'degre':
      return `${formaterNombre(e.valeur, 4)}°`;
    case 'minute':
      return `${formaterNombre(e.valeur, 2)} min`;
    case 'jour-julien':
      return formaterNombre(e.valeur, 5);
    case 'metre':
      return `${formaterNombre(e.valeur)} m`;
    case 'fraction':
      return formaterNombre(e.valeur, Number.isInteger(e.valeur) ? 0 : 4);
  }
}

export function cleValide(x: string | undefined): x is CleHoraire {
  return (CLES_HORAIRES as readonly string[]).includes(x ?? '');
}

export function ecranCalcul(etat: Etat, cle: CleHoraire, fuseauAppareil: string): Brut {
  const { lignes } = construireJour(etat.lieu, etat.date, etat.reglages, fuseauAppareil);
  const ligne = lignes.find((l) => l.cle === cle);
  if (!ligne) return html`<h1 tabindex="-1">Horaire inconnu</h1>`;
  const h = ligne.horaire;
  return html`<h1 tabindex="-1">Détail du calcul : ${nomHoraire(ligne, etat.nomsArabes)}, ${formaterDateLongue(etat.date)}</h1>
    ${blocLieu(etat)}
    ${navigationDate(etat, `calcul/${cle}`)}
    <nav aria-label="Autres horaires" class="autres-horaires"><ul>${CLES_HORAIRES.map((c) => html`<li><a href="#/calcul/${c}"${c === cle ? html` aria-current="page"` : ''}>${NOMS[c].fr}</a></li>`)}</ul></nav>
    <p class="resultat">Résultat : <strong>${ligne.heure}</strong> (${h.statut === 'estime' ? 'horaire estimé' : 'horaire astronomique'}${h.ajustementMinutes !== 0 ? `, ajusté de ${h.ajustementMinutes > 0 ? '+' : '−'} ${Math.abs(h.ajustementMinutes)} min` : ''}).</p>
    ${listeMentions(ligne.mentions)}
    <h2>Étapes du calcul</h2>
    <p>Position du Soleil d’après Jean Meeus, <cite>Astronomical Algorithms</cite>, chapitres 15, 25 et 28. Les instants sont recalculés jusqu’à stabilité à moins d’une demi-seconde.</p>
    <ol class="etapes">${h.etapes.map(
      (e) => html`<li><span class="etape-libelle">${e.libelle}</span> : <span class="etape-valeur">${valeur(e, etat.lieu.fuseau)}</span>${EXPLICATIONS[e.cle] ? html`<span class="etape-explication">${EXPLICATIONS[e.cle] as string}</span>` : ''}</li>`,
    )}</ol>`;
}
