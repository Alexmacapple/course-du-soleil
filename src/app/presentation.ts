// Transformation des résultats du moteur en textes affichés, sans DOM :
// testable et partagée par tous les écrans.

import { calculerHoraires, CLES_HORAIRES, type CleHoraire, type Horaire, type JourHoraires, type Lieu, type Reglages } from '../moteur/horaires';
import { METHODES } from '../moteur/methodes';

/** [nom, code INSEE, département, code postal, latitude, longitude, altitude, fuseau] */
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
    return {
      cle,
      nom: NOMS[cle].fr,
      nomArabe: NOMS[cle].ar,
      priere: NOMS[cle].priere,
      heure: formaterHeure(h.arrondi, lieu.fuseau),
      heureAppareil: differe ? formaterHeure(h.arrondi, fuseauAppareil) : undefined,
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

function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

const index = new WeakMap<Commune[], string[]>();

/** Communes dont le nom commence par (puis contient) la requête, ou dont le code postal commence par elle. */
export function rechercherCommunes(communes: Commune[], requete: string, limite = 20): Commune[] {
  const q = normaliser(requete);
  if (!q) return [];
  let noms = index.get(communes);
  if (!noms) {
    noms = communes.map((c) => normaliser(c[0]));
    index.set(communes, noms);
  }
  if (/^\d+$/.test(q)) return communes.filter((c) => c[3].startsWith(q) || c[1] === q).slice(0, limite);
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
export function suggererFuseaux(longitude: number, instant: number): string[] {
  const solaire = (longitude / 15) * 60;
  const zones = Intl.supportedValuesOf('timeZone');
  return zones
    .map((z) => ({ z, ecart: Math.abs(decalageMinutes(z, instant) - solaire) }))
    .sort((a, b) => a.ecart - b.ecart || a.z.localeCompare(b.z))
    .map((x) => x.z);
}

export function lieuDepuisCommune(c: Commune): LieuNomme {
  return {
    nom: c[0],
    detail: `${c[3]}, département ${c[2]}`,
    latitude: c[4],
    longitude: c[5],
    altitude: c[6] ?? 0,
    altitudeInconnue: c[6] === null,
    fuseau: c[7],
  };
}
