// Construit public/donnees/communes.json, la base des communes embarquée.
//
// Sources (Licence Ouverte Etalab 2.0) :
// - communes, codes postaux et position de la mairie (à défaut, centre
//   géométrique) : API Géo (geo.api.gouv.fr),
//   d'après le Code officiel géographique de l'INSEE et Admin Express de l'IGN ;
// - altitude de ce point : service d'altimétrie de l'IGN (Géoplateforme),
//   ressource ign_rge_alti_wld. Sans donnée (−99 999 : Nouvelle-Calédonie,
//   Polynésie, Wallis-et-Futuna, Terres australes, Clipperton, hors de la
//   couverture), l'altitude est null : calcul au niveau de la mer, signalé à
//   l'écran. Un relief mondial (Copernicus) a été écarté : dans le Pacifique,
//   67 points sur 84 sont le centre géométrique de la commune, souvent en
//   montagne (Hitiaa O Te Ra : 1 396 m pour un village du littoral).
//
// Les lots de 1 000 points donnent ± 2 m par rapport à une requête point par
// point (mesuré le 2026-12-05) : effet inférieur à la seconde sur les horaires.
//
// Usage : node scripts/construire-communes.mjs
import { mkdir, rename, writeFile } from 'node:fs/promises';

const API_GEO = 'https://geo.api.gouv.fr/communes?fields=nom,code,codesPostaux,centre,mairie,codeDepartement&type=commune-actuelle,arrondissement-municipal&format=json';
const API_ALTI = 'https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json';
const LOT = 1000;

// Fuseau IANA par département ou collectivité ; les exceptions par commune suivent.
const FUSEAUX = {
  971: 'America/Guadeloupe',
  972: 'America/Martinique',
  973: 'America/Cayenne',
  974: 'Indian/Reunion',
  975: 'America/Miquelon',
  976: 'Indian/Mayotte',
  977: 'America/St_Barthelemy',
  978: 'America/Marigot',
  984: 'Indian/Kerguelen',
  986: 'Pacific/Wallis',
  987: 'Pacific/Tahiti',
  988: 'Pacific/Noumea',
  989: 'Etc/GMT+8',
};
// Marquises (UTC−9:30) et Gambier (UTC−9). Terres australes : Terre-Adélie ;
// Crozet à UTC+4 comme La Réunion (commentaire du fichier « africa » de la
// base tz, relayé sur la liste tz@iana.org) ; Îles Éparses du canal du
// Mozambique à UTC+3 comme Mayotte (hypothèse : aucune source officielle trouvée).
const FUSEAUX_COMMUNES = [
  [/^(Nuku-Hiva|Ua-Pou|Ua-Huka|Hiva-Oa|Tahuata|Fatu-Hiva)$/i, 'Pacific/Marquesas'],
  [/^Gambier$/i, 'Pacific/Gambier'],
  [/Ad[ée]lie/i, 'Antarctica/DumontDUrville'],
  [/^Archipel des Crozet$/i, 'Indian/Reunion', '984'],
  [/^[ÎI]les [ÉE]parses/i, 'Indian/Mayotte', '984'],
];

// Position retenue quand ni la mairie ni le centre ne représentent le lieu
// habité : le centre du district de Terre-Adélie est à 1 000 km à l'intérieur
// du continent ; la base Dumont-d'Urville est sur la côte.
const POSITIONS = {
  98414: [140.0014, -66.6628],
};

function fuseau(commune) {
  // Une exception ne vaut que dans sa collectivité : « Le Crozet » (Loire) reste à Paris.
  for (const [motif, tz, departement] of FUSEAUX_COMMUNES) if (motif.test(commune.nom) && (!departement || commune.codeDepartement === departement)) return tz;
  return FUSEAUX[commune.codeDepartement] ?? 'Europe/Paris';
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const DELAI_MS = 60_000;

/**
 * fetch avec délai d'expiration et nouvelles tentatives sur erreur réseau ou
 * réponse 5xx : une panne passagère ne fait pas perdre toute la construction.
 */
async function appeler(url, options = {}, tentative = 1) {
  try {
    const reponse = await fetch(url, { ...options, signal: AbortSignal.timeout(DELAI_MS) });
    if (reponse.status >= 500 && tentative < 4) throw new Error(`HTTP ${reponse.status}`);
    return reponse;
  } catch (erreur) {
    if (tentative >= 4) throw erreur;
    console.error(`\nNouvelle tentative (${tentative}) après : ${erreur.message}`);
    await pause(2000 * 2 ** tentative);
    return appeler(url, options, tentative + 1);
  }
}

async function altitudes(points, tentative = 1) {
  await pause(250);
  const reponse = await appeler(API_ALTI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lon: points.map((p) => p[0]).join('|'),
      lat: points.map((p) => p[1]).join('|'),
      resource: 'ign_rge_alti_wld',
      zonly: 'true',
    }),
  });
  if (!reponse.ok) {
    const texte = await reponse.text();
    // Limite de débit : nouvelle tentative après une attente croissante.
    if (reponse.status === 429 && tentative <= 5) {
      await pause(2000 * 2 ** tentative);
      return altitudes(points, tentative + 1);
    }
    // Lot trop étendu géographiquement pour le service : on le coupe en deux.
    if (texte.includes('ROK4_TOO_MUCH_TILES') && points.length > 1) {
      const milieu = Math.ceil(points.length / 2);
      return [...(await altitudes(points.slice(0, milieu))), ...(await altitudes(points.slice(milieu)))];
    }
    throw new Error(`Altimétrie IGN ${reponse.status} : ${texte}`);
  }
  const { elevations } = await reponse.json();
  if (elevations.length !== points.length) throw new Error(`Altimétrie IGN : ${elevations.length} valeurs pour ${points.length} points`);
  const resultats = elevations.map((z) => (z < -1000 ? null : Math.max(0, Math.round(z))));
  // Dans un lot de 1 000 points, le service rend −99 999 pour certains points
  // couverts (Calvi, Bonifacio, Port-Louis) qu'il résout seul : on les
  // redemande un par un (mesuré le 2026-12-05 : 20 communes sur 110).
  if (points.length > 1) for (const [j, z] of resultats.entries()) if (z === null) resultats[j] = (await altitudes([points[j]]))[0];
  return resultats;
}

const reponse = await appeler(API_GEO);
if (!reponse.ok) throw new Error(`API Géo ${reponse.status}`);
const communes = await reponse.json();

const resultat = [];
for (let i = 0; i < communes.length; i += LOT) {
  const lot = communes.slice(i, i + LOT);
  // La mairie représente le lieu habité ; le centre géométrique peut tomber en
  // montagne (Chamonix : 1 816 m au centre, environ 1 035 m à la mairie).
  const point = (c) => {
    if (POSITIONS[c.code]) return POSITIONS[c.code];
    const p = c.mairie ?? c.centre;
    if (!p?.coordinates) throw new Error(`Commune ${c.code} (${c.nom}) sans mairie ni centre : position inconnue`);
    return p.coordinates;
  };
  const alt = await altitudes(lot.map(point));
  lot.forEach((c, j) => {
    const [lon, lat] = point(c);
    // [nom, code INSEE, département, codes postaux séparés par une espace, latitude, longitude, altitude, fuseau]
    resultat.push([c.nom, c.code, c.codeDepartement, (c.codesPostaux ?? []).join(' '), Number(lat.toFixed(4)), Number(lon.toFixed(4)), alt[j], fuseau(c)]);
  });
  process.stdout.write(`\r${Math.min(i + LOT, communes.length)} / ${communes.length}`);
  await new Promise((r) => setTimeout(r, 200));
}

const sortie = {
  genereLe: new Date().toISOString(),
  sources: [
    { nom: 'API Géo (INSEE, IGN Admin Express)', url: 'https://geo.api.gouv.fr', licence: 'Licence Ouverte Etalab 2.0' },
    { nom: 'Altimétrie IGN, RGE ALTI', url: 'https://data.geopf.fr/altimetrie', licence: 'Licence Ouverte Etalab 2.0' },
  ],
  colonnes: ['nom', 'code', 'departement', 'codesPostaux', 'latitude', 'longitude', 'altitude', 'fuseau'],
  communes: resultat,
};
await mkdir(new URL('../public/donnees/', import.meta.url), { recursive: true });
// Écriture dans un fichier temporaire puis renommage : une interruption ne
// laisse jamais une base tronquée.
const cible = new URL('../public/donnees/communes.json', import.meta.url);
const temporaire = new URL('../public/donnees/communes.json.tmp', import.meta.url);
await writeFile(temporaire, JSON.stringify(sortie));
await rename(temporaire, cible);
const sansAltitude = resultat.filter((c) => c[6] === null).length;
console.log(`\n${resultat.length} communes écrites, ${sansAltitude} sans altitude IGN`);
