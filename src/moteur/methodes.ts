// Conventions de calcul (angles en degrés sous l'horizon). Valeurs vérifiées
// dans PrayTimes, adhan-js et l'API Aladhan : docs/sources-methodes-calcul.md.

export type CleMethode = 'isna' | 'uoif' | 'mwl' | 'egypte' | 'karachi' | 'umm-al-qura';

export type Methode = {
  cle: CleMethode;
  nom: string;
  angleFajr: number;
  /** Angle d'Isha, ou null si Isha est un délai fixe après Maghrib. */
  angleIsha: number | null;
  ishaIntervalleMinutes: number | null;
  note?: string;
};

export const METHODES: Record<CleMethode, Methode> = {
  isna: { cle: 'isna', nom: 'ISNA (Amérique du Nord), 15° / 15°', angleFajr: 15, angleIsha: 15, ishaIntervalleMinutes: null },
  uoif: {
    cle: 'uoif',
    nom: 'UOIF (Musulmans de France), 12° / 12°',
    angleFajr: 12,
    angleIsha: 12,
    ishaIntervalleMinutes: null,
    note: 'Convention rapportée par PrayTimes et Aladhan, non confirmée par l’organisation elle-même.',
  },
  mwl: { cle: 'mwl', nom: 'Ligue islamique mondiale, 18° / 17°', angleFajr: 18, angleIsha: 17, ishaIntervalleMinutes: null },
  egypte: { cle: 'egypte', nom: 'Autorité égyptienne, 19,5° / 17,5°', angleFajr: 19.5, angleIsha: 17.5, ishaIntervalleMinutes: null },
  karachi: { cle: 'karachi', nom: 'Université de Karachi, 18° / 18°', angleFajr: 18, angleIsha: 18, ishaIntervalleMinutes: null },
  'umm-al-qura': {
    cle: 'umm-al-qura',
    nom: 'Umm al-Qura (La Mecque), 18,5° / Isha 90 min',
    angleFajr: 18.5,
    angleIsha: null,
    ishaIntervalleMinutes: 90,
    note: 'La règle de 120 min pendant le Ramadan n’est pas appliquée (calendrier hégirien hors périmètre).',
  },
};
