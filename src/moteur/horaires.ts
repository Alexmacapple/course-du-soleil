// Horaires de prière d'un jour civil pour un lieu, avec le détail de chaque
// calcul. Les décisions appliquées sont celles de contraintes.md (Q3 à Q11).

import { jourJulien } from './astronomie';
import { HORIZON_STANDARD, abaissementHorizon, instantAltitude, passageMeridien, type DetailEvenement, type Position } from './evenements';
import { METHODES, type CleMethode } from './methodes';

export const CLES_HORAIRES = ['imsak', 'fajr', 'chourouq', 'dhohr', 'asr', 'maghrib', 'isha', 'milieuNuit', 'dernierTiers'] as const;
export type CleHoraire = (typeof CLES_HORAIRES)[number];

/** Horaires qui ouvrent une période (arrondi à la minute supérieure) ; les autres la ferment (minute inférieure). */
const DEBUTS: ReadonlySet<CleHoraire> = new Set(['fajr', 'dhohr', 'asr', 'maghrib', 'isha', 'dernierTiers']);

export type Lieu = Position & { altitude: number; fuseau: string };

export type RegleHauteLatitude = 'angle' | 'milieu-nuit' | 'septieme' | 'latitude-proche';

export type Reglages = {
  methode: CleMethode;
  asr: 'chafiite' | 'hanafite';
  regleHauteLatitude: RegleHauteLatitude;
  /**
   * « si-inexistant » (décision Q4) : la règle ne remplace que l'horaire qui
   * n'existe pas. « plafond » (adhan-js, PrayTimes) : elle le remplace aussi
   * quand il tombe au-delà de la limite.
   */
  applicationHauteLatitude: 'si-inexistant' | 'plafond';
  /** Nuit servant à la règle de Fajr : « precedente » (la nuit que Fajr termine) ou « suivante » (adhan-js). */
  nuitPourFajr: 'precedente' | 'suivante';
  imsakMinutes: number;
  ajustementsMinutes: Partial<Record<CleHoraire, number>>;
};

export const REGLAGES_PAR_DEFAUT: Reglages = {
  methode: 'isna',
  asr: 'chafiite',
  regleHauteLatitude: 'angle',
  applicationHauteLatitude: 'si-inexistant',
  nuitPourFajr: 'precedente',
  imsakMinutes: 10,
  ajustementsMinutes: {},
};

export type Etape = {
  cle: string;
  libelle: string;
  valeur: number;
  unite: 'jour-julien' | 'degre' | 'minute' | 'instant' | 'metre' | 'fraction';
};

export type Statut = 'astronomique' | 'estime';
export type Regle = RegleHauteLatitude | 'polaire';

export type Horaire = {
  cle: CleHoraire;
  /** Instant final avant arrondi (ajustement utilisateur compris), ms UTC. */
  instant: number;
  /** Instant arrondi à la minute dans le sens de la prudence, ms UTC. */
  arrondi: number;
  statut: Statut;
  regle?: Regle;
  latitudeDeRepli?: number;
  ajustementMinutes: number;
  correctionAltitudeMetres?: number;
  etapes: Etape[];
};

export type JourHoraires = {
  date: string;
  lieu: Lieu;
  reglages: Reglages;
  /** Latitude effectivement utilisée : différente de celle du lieu en zone polaire. */
  latitudeUtilisee: number;
  horaires: Record<CleHoraire, Horaire>;
};

const MINUTE_MS = 60_000;
const PAS_LATITUDE = 0.5;
const RAD = Math.PI / 180;

function decalerDate(date: string, jours: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

function versEquateur(latitude: number): number {
  return latitude - Math.sign(latitude) * PAS_LATITUDE;
}

type Soleil = { leverVeille: DetailEvenement | null; coucherVeille: DetailEvenement | null; lever: DetailEvenement | null; coucher: DetailEvenement | null; leverLendemain: DetailEvenement | null };

function leversCouchers(position: Position, date: string): Soleil {
  const veille = decalerDate(date, -1);
  const lendemain = decalerDate(date, 1);
  return {
    leverVeille: instantAltitude(position, veille, HORIZON_STANDARD, 'matin'),
    coucherVeille: instantAltitude(position, veille, HORIZON_STANDARD, 'soir'),
    lever: instantAltitude(position, date, HORIZON_STANDARD, 'matin'),
    coucher: instantAltitude(position, date, HORIZON_STANDARD, 'soir'),
    leverLendemain: instantAltitude(position, lendemain, HORIZON_STANDARD, 'matin'),
  };
}

function complet(s: Soleil): s is { [K in keyof Soleil]: DetailEvenement } {
  return s.coucherVeille !== null && s.lever !== null && s.coucher !== null && s.leverLendemain !== null;
}

function etapesEvenement(detail: DetailEvenement): Etape[] {
  return [
    { cle: 'jourJulien', libelle: 'Jour julien de l’instant', valeur: jourJulien(detail.instant), unite: 'jour-julien' },
    { cle: 'declinaison', libelle: 'Déclinaison du Soleil δ', valeur: detail.declinaison, unite: 'degre' },
    { cle: 'equationDuTemps', libelle: 'Équation du temps E', valeur: detail.equationDuTempsMinutes, unite: 'minute' },
    { cle: 'transit', libelle: 'Passage au méridien', valeur: detail.transit, unite: 'instant' },
    { cle: 'altitudeVisee', libelle: 'Altitude visée du centre du Soleil', valeur: detail.altitude, unite: 'degre' },
    { cle: 'angleHoraire', libelle: 'Angle horaire H', valeur: detail.angleHoraire, unite: 'degre' },
    { cle: 'instantCalcule', libelle: 'Instant astronomique', valeur: detail.instant, unite: 'instant' },
  ];
}

function portionNuit(regle: RegleHauteLatitude, angle: number): number {
  if (regle === 'milieu-nuit') return 1 / 2;
  if (regle === 'septieme') return 1 / 7;
  return angle / 60;
}

type Brut = { instant: number; statut: Statut; regle?: Regle; latitudeDeRepli?: number; correctionAltitudeMetres?: number; etapes: Etape[] };

/**
 * Fajr (matin) ou Isha (soir) par l'angle, avec la règle de haute latitude.
 * `limite` est le lever (Fajr) ou le coucher (Isha) ; `nuit` la durée de la nuit en ms.
 */
function crepuscule(position: Position, date: string, angle: number, cote: 'matin' | 'soir', limite: number, nuit: number, r: Reglages): Brut {
  const astro = instantAltitude(position, date, -angle, cote);
  if (r.regleHauteLatitude === 'latitude-proche') {
    if (astro) return { instant: astro.instant, statut: 'astronomique', etapes: etapesEvenement(astro) };
    let latitude = versEquateur(position.latitude);
    while (Math.abs(latitude) > 0) {
      const repli = instantAltitude({ ...position, latitude }, date, -angle, cote);
      if (repli) return { instant: repli.instant, statut: 'estime', regle: 'latitude-proche', latitudeDeRepli: latitude, etapes: [...etapesEvenement(repli), { cle: 'latitudeDeRepli', libelle: 'Latitude la plus proche où l’angle est atteint', valeur: latitude, unite: 'degre' }] };
      latitude = versEquateur(latitude);
    }
  }
  const portion = portionNuit(r.regleHauteLatitude, angle);
  const sens = cote === 'matin' ? -1 : 1;
  const borne = limite + sens * portion * nuit;
  const depasse = astro !== null && (cote === 'matin' ? astro.instant < borne : astro.instant > borne);
  if (astro && !(r.applicationHauteLatitude === 'plafond' && depasse)) {
    return { instant: astro.instant, statut: 'astronomique', etapes: etapesEvenement(astro) };
  }
  const etapes: Etape[] = [
    ...(astro ? etapesEvenement(astro) : []),
    { cle: 'dureeNuit', libelle: 'Durée de la nuit (coucher → lever)', valeur: nuit / MINUTE_MS, unite: 'minute' },
    { cle: 'portionNuit', libelle: 'Portion de nuit de la règle', valeur: portion, unite: 'fraction' },
    { cle: 'instantCalcule', libelle: 'Instant estimé par la règle', valeur: borne, unite: 'instant' },
  ];
  return { instant: borne, statut: 'estime', regle: r.regleHauteLatitude, etapes };
}

export function calculerHoraires(lieu: Lieu, date: string, reglages: Partial<Reglages> = {}): JourHoraires {
  const r: Reglages = { ...REGLAGES_PAR_DEFAUT, ...reglages, ajustementsMinutes: { ...reglages.ajustementsMinutes } };
  const methode = METHODES[r.methode];

  // Zone polaire : on se rapproche de l'équateur par pas de 0,5° jusqu'à
  // retrouver lever et coucher (règle de la latitude la plus proche).
  let latitude = lieu.latitude;
  let soleil = leversCouchers(lieu, date);
  while (!complet(soleil)) {
    latitude = versEquateur(latitude);
    soleil = leversCouchers({ latitude, longitude: lieu.longitude }, date);
  }
  const polaire = latitude !== lieu.latitude;
  const position: Position = { latitude, longitude: lieu.longitude };
  const { coucherVeille, lever, coucher, leverLendemain } = soleil;

  const nuitSuivante = leverLendemain.instant - coucher.instant;
  const nuitPrecedente = lever.instant - coucherVeille.instant;
  const nuitFajr = r.nuitPourFajr === 'precedente' ? nuitPrecedente : nuitSuivante;

  const bruts = {} as Record<CleHoraire, Brut>;
  bruts.fajr = crepuscule(position, date, methode.angleFajr, 'matin', lever.instant, nuitFajr, r);

  // Lever et coucher affichés : corrigés de l'altitude (Q7 bis).
  const horizon = HORIZON_STANDARD - abaissementHorizon(lieu.altitude);
  const etapeAltitude: Etape[] = lieu.altitude > 0 ? [{ cle: 'altitudeObservateur', libelle: 'Altitude de l’observateur', valeur: lieu.altitude, unite: 'metre' }] : [];
  const correction = lieu.altitude > 0 ? lieu.altitude : undefined;
  const leverAffiche = lieu.altitude > 0 ? (instantAltitude(position, date, horizon, 'matin') ?? lever) : lever;
  const coucherAffiche = lieu.altitude > 0 ? (instantAltitude(position, date, horizon, 'soir') ?? coucher) : coucher;
  bruts.chourouq = { instant: leverAffiche.instant, statut: 'astronomique', correctionAltitudeMetres: correction, etapes: [...etapeAltitude, ...etapesEvenement(leverAffiche)] };
  bruts.maghrib = { instant: coucherAffiche.instant, statut: 'astronomique', correctionAltitudeMetres: correction, etapes: [...etapeAltitude, ...etapesEvenement(coucherAffiche)] };

  const midi = passageMeridien(position, date);
  bruts.dhohr = { instant: midi.instant, statut: 'astronomique', etapes: etapesEvenement(midi).filter((e) => e.cle !== 'altitudeVisee' && e.cle !== 'angleHoraire') };

  // Asr : ombre = k × hauteur + ombre de midi, soit cot(a) = k + tan|φ − δ|.
  const k = r.asr === 'hanafite' ? 2 : 1;
  const altitudeAsr = Math.atan(1 / (k + Math.tan(Math.abs(position.latitude - midi.declinaison) * RAD))) / RAD;
  const asr = instantAltitude(position, date, altitudeAsr, 'soir');
  if (!asr) throw new Error(`Asr introuvable pour ${date} à la latitude ${position.latitude}`);
  bruts.asr = { instant: asr.instant, statut: 'astronomique', etapes: [{ cle: 'longueurOmbre', libelle: 'Facteur d’ombre k', valeur: k, unite: 'fraction' }, ...etapesEvenement(asr)] };

  if (methode.ishaIntervalleMinutes !== null) {
    const instant = coucher.instant + methode.ishaIntervalleMinutes * MINUTE_MS;
    bruts.isha = { instant, statut: 'astronomique', etapes: [...etapesEvenement(coucher), { cle: 'intervalle', libelle: 'Délai fixe après le coucher', valeur: methode.ishaIntervalleMinutes, unite: 'minute' }, { cle: 'instantCalcule', libelle: 'Instant calculé', valeur: instant, unite: 'instant' }] };
  } else {
    bruts.isha = crepuscule(position, date, methode.angleIsha ?? 0, 'soir', coucher.instant, nuitSuivante, r);
  }

  const imsak = bruts.fajr.instant - r.imsakMinutes * MINUTE_MS;
  bruts.imsak = { instant: imsak, statut: bruts.fajr.statut, regle: bruts.fajr.regle, etapes: [{ cle: 'fajr', libelle: 'Fajr', valeur: bruts.fajr.instant, unite: 'instant' }, { cle: 'avance', libelle: 'Avance de l’Imsak', valeur: r.imsakMinutes, unite: 'minute' }, { cle: 'instantCalcule', libelle: 'Instant calculé', valeur: imsak, unite: 'instant' }] };

  const etapesNuit = (fraction: number, instant: number): Etape[] => [
    { cle: 'coucher', libelle: 'Coucher du Soleil', valeur: coucher.instant, unite: 'instant' },
    { cle: 'leverLendemain', libelle: 'Lever du lendemain', valeur: leverLendemain.instant, unite: 'instant' },
    { cle: 'dureeNuit', libelle: 'Durée de la nuit', valeur: nuitSuivante / MINUTE_MS, unite: 'minute' },
    { cle: 'fraction', libelle: 'Fraction de la nuit', valeur: fraction, unite: 'fraction' },
    { cle: 'instantCalcule', libelle: 'Instant calculé', valeur: instant, unite: 'instant' },
  ];
  const milieuNuit = coucher.instant + nuitSuivante / 2;
  const dernierTiers = coucher.instant + (2 * nuitSuivante) / 3;
  bruts.milieuNuit = { instant: milieuNuit, statut: 'astronomique', etapes: etapesNuit(1 / 2, milieuNuit) };
  bruts.dernierTiers = { instant: dernierTiers, statut: 'astronomique', etapes: etapesNuit(2 / 3, dernierTiers) };

  const horaires = {} as Record<CleHoraire, Horaire>;
  for (const cle of CLES_HORAIRES) {
    const b = bruts[cle];
    const ajustementMinutes = r.ajustementsMinutes[cle] ?? 0;
    const instant = b.instant + ajustementMinutes * MINUTE_MS;
    const arrondi = (DEBUTS.has(cle) ? Math.ceil(instant / MINUTE_MS) : Math.floor(instant / MINUTE_MS)) * MINUTE_MS;
    const estimePolaire = polaire && cle !== 'dhohr';
    const etapes: Etape[] = [
      ...(estimePolaire ? [{ cle: 'latitudePolaire', libelle: 'Latitude de substitution (zone polaire)', valeur: latitude, unite: 'degre' as const }] : []),
      ...b.etapes,
      ...(ajustementMinutes !== 0 ? [{ cle: 'ajustement', libelle: 'Ajustement choisi', valeur: ajustementMinutes, unite: 'minute' as const }] : []),
      { cle: 'arrondi', libelle: DEBUTS.has(cle) ? 'Arrondi à la minute supérieure' : 'Arrondi à la minute inférieure', valeur: arrondi, unite: 'instant' },
    ];
    horaires[cle] = {
      cle,
      instant,
      arrondi,
      statut: estimePolaire ? 'estime' : b.statut,
      regle: estimePolaire ? 'polaire' : b.regle,
      latitudeDeRepli: estimePolaire ? latitude : b.latitudeDeRepli,
      ajustementMinutes,
      correctionAltitudeMetres: b.correctionAltitudeMetres,
      etapes,
    };
  }
  return { date, lieu, reglages: r, latitudeUtilisee: latitude, horaires };
}
