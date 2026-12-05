// Transformation des résultats du moteur en textes affichés, sans DOM :
// testable et partagée par tous les écrans.

import { calculerHoraires, CLES_HORAIRES, type CleHoraire, type Horaire, type JourHoraires, type Lieu, type Reglages } from '../moteur/horaires';
import { METHODES } from '../moteur/methodes';

/** [nom, code INSEE, département, codes postaux séparés par une espace, latitude, longitude, altitude, fuseau] */
export type Commune = [string, string, string, string, number, number, number | null, string];

export type LieuNomme = Lieu & { nom: string; detail?: string; altitudeInconnue?: boolean };

export const NOMS: Record<CleHoraire, { fr: string; ar: string; priere: boolean }> = {
  imsak: { fr: 'Imsak', ar: 'الإمساك', priere: false },
  fajr: { fr: 'Fajr', ar: 'الفجر', priere: true },
  chourouq: { fr: 'Chourouq (lever du soleil)', ar: 'الشروق', priere: false },
  dhohr: { fr: 'Dhohr', ar: 'الظهر', priere: true },
  asr: { fr: 'Asr', ar: 'العصر', priere: true },
  maghrib: { fr: 'Maghrib', ar: 'المغرب', priere: true },
  isha: { fr: 'Isha', ar: 'العشاء', priere: true },
  milieuNuit: { fr: 'Milieu de la nuit', ar: 'منتصف الليل', priere: false },
  dernierTiers: { fr: 'Dernier tiers de la nuit', ar: 'الثلث الأخير', priere: false },
};

const PRIERES: CleHoraire[] = ['fajr', 'dhohr', 'asr', 'maghrib', 'isha'];
const ESPACE_FINE = ' ';

const formateurs = new Map<string, Intl.DateTimeFormat>();
function formateur(fuseau: string, secondes: boolean): Intl.DateTimeFormat {
  const cle = `${fuseau}|${secondes}`;
  let f = formateurs.get(cle);
  if (!f) {
    f = new Intl.DateTimeFormat('fr-FR', { timeZone: fuseau, hour: 'numeric', minute: '2-digit', second: secondes ? '2-digit' : undefined, hourCycle: 'h23' });
    formateurs.set(cle, f);
  }
  return f;
}

/** « 5 h 48 » (ou « 5 h 48 min 20 s ») dans le fuseau donné. */
export function formaterHeure(instant: number, fuseau: string, secondes = false): string {
  const parties = formateur(fuseau, secondes).formatToParts(instant);
  const v = (type: string): string => parties.find((p) => p.type === type)?.value ?? '';
  const base = `${Number(v('hour'))} h ${v('minute')}`;
  return secondes ? `${base} min ${v('second')} s` : base;
}

/** Date civile AAAA-MM-JJ d'un instant dans un fuseau. */
export function dateDansFuseau(instant: number, fuseau: string): string {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: fuseau, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(instant);
  const v = (t: string): string => p.find((x) => x.type === t)?.value ?? '';
  return `${v('year')}-${v('month')}-${v('day')}`;
}

/** Décalage UTC d'un fuseau à un instant, en minutes. */
export function decalageMinutes(fuseau: string, instant: number): number {
  const nom = new Intl.DateTimeFormat('en-US', { timeZone: fuseau, timeZoneName: 'longOffset' }).formatToParts(instant).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(nom);
  if (!m) return 0;
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

export function formaterNombre(x: number, decimales = 0): string {
  return x.toLocaleString('fr-FR', { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).replace(/\s/g, ESPACE_FINE);
}

function libelleRegle(h: Horaire, jour: JourHoraires): string {
  const angle = h.cle === 'isha' || h.cle === 'milieuNuit' ? METHODES[jour.reglages.methode].angleIsha : METHODES[jour.reglages.methode].angleFajr;
  switch (h.regle) {
    case 'polaire':
      return `zone polaire, calcul à la latitude ${formaterNombre(h.latitudeDeRepli ?? 0, 1)}°`;
    case 'latitude-proche':
      return `latitude la plus proche, ${formaterNombre(h.latitudeDeRepli ?? 0, 1)}°`;
    case 'milieu-nuit':
      return 'milieu de la nuit';
    case 'septieme':
      return 'septième de la nuit';
    default:
      return `${formaterNombre(angle ?? 0, 1).replace(',0', '')}/60 de la nuit`;
  }
}

export function mentions(h: Horaire, jour: JourHoraires): string[] {
  const resultat: string[] = [];
  const jourCivil = dateDansFuseau(h.arrondi, jour.lieu.fuseau);
  if (jourCivil > jour.date) resultat.push('Tombe le lendemain, après minuit');
  else if (jourCivil < jour.date) resultat.push('Tombe la veille, avant minuit');
  if (h.statut === 'estime') resultat.push(`Horaire estimé, règle : ${libelleRegle(h, jour)}`);
  if (h.ajustementMinutes !== 0) resultat.push(`Calculé ${h.ajustementMinutes > 0 ? '+' : '−'} ${Math.abs(h.ajustementMinutes)} min`);
  if (h.correctionAltitudeMetres !== undefined) resultat.push(`Corrigé pour ${formaterNombre(h.correctionAltitudeMetres)} m d’altitude`);
  return resultat;
}

export type Ligne = {
  cle: CleHoraire;
  nom: string;
  nomArabe: string;
  priere: boolean;
  heure: string;
  /** Heure de l'appareil quand son fuseau diffère de celui du lieu. */
  heureAppareil?: string;
  mentions: string[];
  horaire: Horaire;
};

export function construireJour(lieu: Lieu, date: string, reglages: Partial<Reglages>, fuseauAppareil?: string): { jour: JourHoraires; lignes: Ligne[] } {
  const jour = calculerHoraires(lieu, date, reglages);
  const lignes = CLES_HORAIRES.map((cle): Ligne => {
    const h = jour.horaires[cle];
    const differe = fuseauAppareil !== undefined && decalageMinutes(fuseauAppareil, h.arrondi) !== decalageMinutes(lieu.fuseau, h.arrondi);
    const jourLieu = dateDansFuseau(h.arrondi, lieu.fuseau);
    const jourAppareil = fuseauAppareil ? dateDansFuseau(h.arrondi, fuseauAppareil) : jourLieu;
    const precisionJour = jourAppareil < jourLieu ? ' la veille' : jourAppareil > jourLieu ? ' le lendemain' : '';
    return {
      cle,
      nom: NOMS[cle].fr,
      nomArabe: NOMS[cle].ar,
      priere: NOMS[cle].priere,
      heure: formaterHeure(h.arrondi, lieu.fuseau),
      heureAppareil: differe ? `${formaterHeure(h.arrondi, fuseauAppareil as string)}${precisionJour}` : undefined,
      mentions: mentions(h, jour),
      horaire: h,
    };
  });
  return { jour, lignes };
}

/** Prochaine des cinq prières après `maintenant`, ou null après Isha. */
export function prochainePriere(jour: JourHoraires, maintenant: number): CleHoraire | null {
  return PRIERES.find((cle) => jour.horaires[cle].arrondi > maintenant) ?? null;
}

export type Prochaine = { cle: CleHoraire; instant: number; veille: boolean };

/**
 * Prochaine prière vue depuis le jour `date` : une prière de la veille qui
 * tombe après minuit (Isha en juin dans le nord de la France) passe avant
 * celles du jour tant qu'elle n'est pas entrée.
 */
export function prochaineDepuis(lieu: Lieu, date: string, reglages: Partial<Reglages>, maintenant: number): Prochaine | null {
  const veille = new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const h = calculerHoraires(lieu, veille, reglages).horaires;
  const tardive = PRIERES.find((cle) => h[cle].arrondi > maintenant && dateDansFuseau(h[cle].arrondi, lieu.fuseau) === date);
  if (tardive) return { cle: tardive, instant: h[tardive].arrondi, veille: true };
  const jour = calculerHoraires(lieu, date, reglages);
  const cle = prochainePriere(jour, maintenant);
  return cle ? { cle, instant: jour.horaires[cle].arrondi, veille: false } : null;
}

function normaliser(texte: string): string {
  return texte.replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

const index = new WeakMap<Commune[], string[]>();

/** Communes dont le nom commence par (puis contient) la requête, ou dont le code postal commence par elle. */
export function rechercherCommunes(communes: Commune[], requete: string, limite = 20): Commune[] {
  // « St » et « Ste », abréviations courantes de Saint et Sainte.
  const q = normaliser(requete.replace(/(^|[\s-])st(e?)\.?(?=[\s-])/gi, '$1saint$2 '));
  if (!q) return [];
  let noms = index.get(communes);
  if (!noms) {
    noms = communes.map((c) => normaliser(c[0]));
    index.set(communes, noms);
  }
  if (/^\d+$/.test(q)) return communes.filter((c) => c[3].split(' ').some((cp) => cp.startsWith(q)) || c[1] === q).slice(0, limite);
  const exacts: Commune[] = [];
  const prefixes: Commune[] = [];
  const contenus: Commune[] = [];
  noms.forEach((nom, i) => {
    const c = communes[i] as Commune;
    if (nom === q) exacts.push(c);
    else if (nom.startsWith(q)) prefixes.push(c);
    else if (nom.includes(q)) contenus.push(c);
  });
  const parLongueur = (a: Commune, b: Commune): number => a[0].length - b[0].length || a[0].localeCompare(b[0], 'fr');
  return [...exacts, ...prefixes.sort(parLongueur), ...contenus.sort(parLongueur)].slice(0, limite);
}

/** Fuseaux IANA triés par proximité entre leur décalage et l'heure solaire de la longitude. */
/** Fuseaux connus du navigateur ; liste réduite pour un navigateur antérieur à 2022. */
export function fuseauxDisponibles(): string[] {
  if (typeof Intl.supportedValuesOf === 'function') return Intl.supportedValuesOf('timeZone');
  return ['Europe/Paris', 'America/Guadeloupe', 'America/Martinique', 'America/Cayenne', 'Indian/Reunion', 'America/Miquelon', 'Indian/Mayotte', 'America/St_Barthelemy', 'America/Marigot', 'Indian/Kerguelen', 'Pacific/Wallis', 'Pacific/Tahiti', 'Pacific/Marquesas', 'Pacific/Gambier', 'Pacific/Noumea', 'Antarctica/DumontDUrville', 'UTC'];
}

export function suggererFuseaux(longitude: number, instant: number): string[] {
  const solaire = (longitude / 15) * 60;
  const zones = fuseauxDisponibles();
  return zones
    .map((z) => ({ z, ecart: Math.abs(decalageMinutes(z, instant) - solaire) }))
    .sort((a, b) => a.ecart - b.ecart || a.z.localeCompare(b.z))
    .map((x) => x.z);
}

export function lieuDepuisCommune(c: Commune): LieuNomme {
  return {
    nom: c[0],
    detail: `${c[3].split(' ')[0]}, département ${c[2]}`,
    latitude: c[4],
    longitude: c[5],
    altitude: c[6] ?? 0,
    altitudeInconnue: c[6] === null,
    fuseau: c[7],
  };
}

/**
 * Nombre saisi au clavier : décimal à point ou à virgule, signe moins ASCII ou
 * typographique. null si vide, NaN si ce n'est pas un décimal simple
 * (l'hexadécimal et l'exposant que Number() accepterait sont refusés).
 */
export function lireNombreTexte(texte: string): number | null {
  const t = texte.trim().replace(',', '.').replace('−', '-');
  if (t === '') return null;
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t) ? Number(t) : NaN;
}

/** Ajustement en minutes : entier de −60 à 60 ; vide vaut 0 ; null si invalide. */
export function lireAjustement(texte: string): number | null {
  const n = lireNombreTexte(texte);
  if (n === null) return 0;
  return Number.isInteger(n) && Math.abs(n) <= 60 ? n : null;
}

const RAYON_TERRE_KM = 6371;

/**
 * Fuseau de la commune la plus proche des coordonnées, si elle est à moins de
 * `rayonKm` : le fuseau légal ne se déduit pas de la longitude seule (Paris
 * est à l'heure de Berlin, pas à celle d'Abidjan).
 */
export function fuseauLePlusProche(communes: Commune[], latitude: number, longitude: number, rayonKm = 300): string | null {
  const rad = Math.PI / 180;
  let meilleure: Commune | null = null;
  let distance = Infinity;
  for (const c of communes) {
    const dLat = (c[4] - latitude) * rad;
    const dLon = (c[5] - longitude) * rad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(latitude * rad) * Math.cos(c[4] * rad) * Math.sin(dLon / 2) ** 2;
    const d = 2 * RAYON_TERRE_KM * Math.asin(Math.min(1, Math.sqrt(a)));
    if (d < distance) {
      distance = d;
      meilleure = c;
    }
  }
  return meilleure && distance <= rayonKm ? meilleure[7] : null;
}

/** « Fajr + 3 min, Isha − 2 min », ou chaîne vide sans ajustement. */
export function resumeAjustements(reglages: Partial<Reglages>): string {
  return CLES_HORAIRES.filter((c) => (reglages.ajustementsMinutes?.[c] ?? 0) !== 0)
    .map((c) => {
      const n = reglages.ajustementsMinutes?.[c] as number;
      return `${NOMS[c].fr.replace(/ \(.*\)$/, '')} ${n > 0 ? '+' : '−'} ${Math.abs(n)} min`;
    })
    .join(', ');
}
