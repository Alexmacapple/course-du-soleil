import { CLES_HORAIRES } from '../../moteur/horaires';
import { METHODES, type CleMethode } from '../../moteur/methodes';
import { type Etat } from '../etat';
import { html, type Brut } from '../html';
import { formaterNombre, fuseauxDisponibles, NOMS, suggererFuseaux, type Commune } from '../presentation';
import { LIBELLES_REGLE } from './aujourdhui';

type Option = { valeur: string; libelle: string; aide?: string };

function radios(nom: string, legende: string, options: Option[], actuelle: string, desactive = false): Brut {
  return html`<fieldset class="groupe" data-groupe="${nom}"${desactive ? html` disabled` : ''}>
    <legend>${legende}</legend>
    ${options.map(
      (o, i) => html`<div class="choix">
        <input type="radio" id="${nom}-${i}" name="${nom}" value="${o.valeur}" data-reglage="${nom}"${o.valeur === actuelle ? html` checked` : ''}${o.aide ? html` aria-describedby="${nom}-${i}-aide"` : ''} />
        <label for="${nom}-${i}">${o.libelle}</label>
        ${o.aide ? html`<p class="aide" id="${nom}-${i}-aide">${o.aide}</p>` : ''}
      </div>`,
    )}
  </fieldset>`;
}

export function resultatsRecherche(communes: Commune[], requete: string): Brut {
  if (!requete.trim()) return html``;
  if (communes.length === 0) return html`<p>Aucune commune trouvée.</p>`;
  return html`<ul class="resultats">${communes.map(
    (c) => html`<li><button type="button" data-action="choisir-commune" data-code="${c[1]}">${c[0]} <span class="lieu-detail">(${c[3].split(' ')[0]}, département ${c[2]})</span></button></li>`,
  )}</ul>`;
}

/** Fuseaux proposés : celui de la commune la plus proche en tête, puis tri par la longitude. */
export function optionsFuseaux(longitude: number | null, actuel: string, propose: string | null = null): Brut {
  const tries = longitude === null ? fuseauxDisponibles() : suggererFuseaux(longitude, Date.now());
  const zones = propose ? [propose, ...tries.filter((z) => z !== propose)] : tries;
  // Tant que la personne n'a pas choisi, aucun fuseau n'est présélectionné : ni
  // la longitude (Madrid n'est pas à l'heure de Casablanca) ni la commune
  // française la plus proche (Jersey, Londres) ne donnent l'heure légale.
  const aucun = actuel === '' ? html`<option value="" selected>Choisissez le fuseau du lieu</option>` : '';
  const libelle = (z: string) => (z === propose ? `${z} (fuseau de la commune française la plus proche)` : z);
  return html`${aucun}${zones.map((z) => html`<option value="${z}"${z === actuel ? html` selected` : ''}>${libelle(z)}</option>`)}`;
}

export function ecranReglages(etat: Etat): Brut {
  const r = etat.reglages;
  const { lieu } = etat;
  return html`<h1 tabindex="-1">Réglages</h1>
    <p id="etat-reglages" role="status" class="statut"></p>

    <section aria-labelledby="titre-lieu" id="lieu">
      <h2 id="titre-lieu">Lieu</h2>
      <p>Lieu actuel : <strong>${lieu.nom}</strong>${lieu.detail ? ` (${lieu.detail})` : ''}, latitude ${formaterNombre(lieu.latitude, 4)}°, longitude ${formaterNombre(lieu.longitude, 4)}°, altitude ${lieu.altitudeInconnue ? 'inconnue (niveau de la mer)' : `${formaterNombre(lieu.altitude)} m`}, fuseau ${lieu.fuseau}.</p>
      <h3>Rechercher une commune française</h3>
      <div class="champ">
        <label for="recherche-commune">Nom de la commune ou code postal</label>
        <input type="search" id="recherche-commune" data-action="rechercher" autocomplete="off" spellcheck="false" aria-describedby="nombre-resultats" />
      </div>
      <p id="nombre-resultats" role="status" class="statut"></p>
      <div id="resultats-recherche"></div>

      <h3>Ou saisir des coordonnées</h3>
      <form id="formulaire-coordonnees" novalidate>
        <p class="aide">Pour un lieu hors de France. Degrés décimaux : latitude négative au sud, longitude négative à l’ouest.</p>
        <div class="champ"><label for="coord-nom">Nom du lieu (facultatif)</label><input id="coord-nom" name="nom" autocomplete="off" /></div>
        <div class="champ"><label for="coord-latitude">Latitude, de −90 à 90 (obligatoire)</label><input id="coord-latitude" name="latitude" autocomplete="off" required aria-describedby="erreur-latitude" /><p class="erreur" id="erreur-latitude"></p></div>
        <div class="champ"><label for="coord-longitude">Longitude, de −180 à 180 (obligatoire)</label><input id="coord-longitude" name="longitude" autocomplete="off" required aria-describedby="aide-longitude erreur-longitude" data-action="longitude" /><p class="aide" id="aide-longitude">Le fuseau de la commune française la plus proche est proposé en premier ; ailleurs, les fuseaux se trient selon la longitude. Vérifiez-le avant de valider.</p><p class="erreur" id="erreur-longitude"></p></div>
        <div class="champ"><label for="coord-altitude">Altitude en mètres (facultatif, 0 par défaut)</label><input id="coord-altitude" name="altitude" inputmode="numeric" aria-describedby="erreur-altitude" /><p class="erreur" id="erreur-altitude"></p></div>
        <div class="champ"><label for="coord-fuseau">Fuseau horaire (obligatoire)</label><select id="coord-fuseau" name="fuseau" required aria-describedby="erreur-fuseau">${optionsFuseaux(null, lieu.fuseau)}</select><p class="erreur" id="erreur-fuseau"></p></div>
        <button type="submit">Utiliser ces coordonnées</button>
      </form>
    </section>

    <section aria-labelledby="titre-calcul">
      <h2 id="titre-calcul">Calcul</h2>
      ${radios(
        'methode',
        'Méthode (angles de Fajr et d’Isha)',
        (Object.keys(METHODES) as CleMethode[]).map((cle) => ({ valeur: cle, libelle: METHODES[cle].nom + (cle === 'isna' ? ' (par défaut)' : ''), aide: METHODES[cle].note })),
        r.methode ?? 'isna',
      )}
      ${radios(
        'asr',
        'Asr',
        [
          { valeur: 'chafiite', libelle: 'École chafiite, malikite et hanbalite (par défaut)', aide: 'L’ombre égale la hauteur de l’objet, plus son ombre de midi.' },
          { valeur: 'hanafite', libelle: 'École hanafite', aide: 'L’ombre vaut deux fois la hauteur de l’objet, plus son ombre de midi.' },
        ],
        r.asr ?? 'chafiite',
      )}
      ${radios(
        'regleHauteLatitude',
        'Règle quand Fajr ou Isha n’existe pas (hautes latitudes)',
        Object.entries(LIBELLES_REGLE).map(([valeur, libelle]) => ({ valeur, libelle: libelle + (valeur === 'angle' ? ' (par défaut)' : '') })),
        r.regleHauteLatitude ?? 'angle',
      )}
      ${radios(
        'applicationHauteLatitude',
        'Application de cette règle (sans effet avec la latitude la plus proche)',
        [
          { valeur: 'si-inexistant', libelle: 'Seulement quand l’horaire n’existe pas' },
          { valeur: 'plafond', libelle: 'Aussi quand l’horaire tombe au-delà de la limite (usage d’adhan et PrayTimes) (par défaut)', aide: 'En été aux latitudes de la France, Fajr devient plus tardif et Isha plus précoce ; l’écart dépend de la méthode, voir l’écran Comparaison.' },
        ],
        r.applicationHauteLatitude ?? 'plafond',
        r.regleHauteLatitude === 'latitude-proche',
      )}
    </section>

    <section aria-labelledby="titre-ajustements">
      <h2 id="titre-ajustements">Ajustements en minutes</h2>
      <p class="aide">Pour caler un horaire sur le calendrier de votre mosquée : nombre entier de −60 à 60. L’écran l’indique toujours (« calculé + 3 min »). L’Imsak suit l’ajustement de Fajr.</p>
      <div class="grille-ajustements">${CLES_HORAIRES.filter((c) => c !== 'imsak').map(
        (cle) => html`<div class="champ"><label for="ajustement-${cle}">${NOMS[cle].fr}</label><input type="number" id="ajustement-${cle}" name="ajustement-${cle}" min="-60" max="60" step="1" value="${r.ajustementsMinutes?.[cle] ?? 0}" data-ajustement="${cle}" aria-describedby="erreur-ajustement-${cle}" /><p class="erreur" id="erreur-ajustement-${cle}"></p></div>`,
      )}</div>
    </section>

    <section aria-labelledby="titre-affichage">
      <h2 id="titre-affichage">Affichage</h2>
      <div class="choix"><input type="checkbox" id="noms-arabes" data-action="noms-arabes"${etat.nomsArabes ? html` checked` : ''} /><label for="noms-arabes">Afficher aussi les noms des prières en arabe</label></div>
    </section>`;
}
