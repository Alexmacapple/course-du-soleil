// Position apparente du Soleil, d'après Jean Meeus, « Astronomical Algorithms »
// (2e éd., 1998) : chapitre 25 (méthode de précision 0,01°) et chapitre 28
// (équation du temps, formule de Smart, éq. 28.3). Tous les angles sont en degrés.

export type PositionSoleil = {
  /** Siècles juliens depuis J2000.0 (temps terrestre). */
  siecles: number;
  /** L0 : longitude moyenne géométrique (éq. 25.2). */
  longitudeMoyenne: number;
  /** M : anomalie moyenne (éq. 25.3). */
  anomalieMoyenne: number;
  /** e : excentricité de l'orbite terrestre (éq. 25.4). */
  excentricite: number;
  /** C : équation du centre. */
  equationDuCentre: number;
  /** λ : longitude apparente (nutation et aberration incluses). */
  longitudeApparente: number;
  /** ε : obliquité de l'écliptique corrigée. */
  obliquite: number;
  /** α : ascension droite apparente, entre 0 et 360°. */
  ascensionDroite: number;
  /** δ : déclinaison apparente. */
  declinaison: number;
  /** E : temps solaire vrai moins temps solaire moyen, en minutes. */
  equationDuTempsMinutes: number;
};

const RAD = Math.PI / 180;
const JOUR_MS = 86_400_000;
/** Jour julien de l'époque Unix (1970-01-01 0 h UTC). */
const JJ_EPOQUE_UNIX = 2440587.5;
/**
 * ΔT = TT − UT, en secondes. Valeur 2026 d'environ 69 s (IERS, Bulletin A) ;
 * son effet sur la position du Soleil est inférieur à 0,001°, donc sans
 * conséquence à la minute.
 */
export const DELTA_T_SECONDES = 69;

export function normaliserDegres(x: number): number {
  const r = x % 360;
  return r < 0 ? r + 360 : r;
}

/** Jour julien (UT) d'un instant exprimé en millisecondes Unix. */
export function jourJulien(ms: number): number {
  return ms / JOUR_MS + JJ_EPOQUE_UNIX;
}

/** Jour julien des éphémérides (TT) d'un instant Unix. */
export function jourJulienEphemerides(ms: number): number {
  return jourJulien(ms) + DELTA_T_SECONDES / 86_400;
}

export function positionSoleil(jde: number): PositionSoleil {
  const t = (jde - 2451545.0) / 36525;
  const l0 = normaliserDegres(280.46646 + 36000.76983 * t + 0.0003032 * t * t);
  const m = normaliserDegres(357.52911 + 35999.05029 * t - 0.0001537 * t * t);
  const e = 0.016708634 - 0.000042037 * t - 0.0000001267 * t * t;
  const mr = m * RAD;
  const c =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(mr) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * mr) +
    0.000289 * Math.sin(3 * mr);
  const longitudeVraie = l0 + c;
  const omega = (125.04 - 1934.136 * t) * RAD;
  const lambda = normaliserDegres(longitudeVraie - 0.00569 - 0.00478 * Math.sin(omega));
  const epsilon0 = 23 + 26 / 60 + (21.448 - 46.815 * t - 0.00059 * t * t + 0.001813 * t * t * t) / 3600;
  const epsilon = epsilon0 + 0.00256 * Math.cos(omega);

  const lr = lambda * RAD;
  const er = epsilon * RAD;
  const alpha = normaliserDegres(Math.atan2(Math.cos(er) * Math.sin(lr), Math.cos(lr)) / RAD);
  const delta = Math.asin(Math.sin(er) * Math.sin(lr)) / RAD;

  // Équation du temps (éq. 28.3), résultat en radians converti en minutes.
  const y = Math.tan(er / 2) ** 2;
  const l0r = l0 * RAD;
  const eRad =
    y * Math.sin(2 * l0r) -
    2 * e * Math.sin(mr) +
    4 * e * y * Math.sin(mr) * Math.cos(2 * l0r) -
    0.5 * y * y * Math.sin(4 * l0r) -
    1.25 * e * e * Math.sin(2 * mr);
  const equationDuTempsMinutes = (eRad / RAD) * 4;

  return {
    siecles: t,
    longitudeMoyenne: l0,
    anomalieMoyenne: m,
    excentricite: e,
    equationDuCentre: c,
    longitudeApparente: lambda,
    obliquite: epsilon,
    ascensionDroite: alpha,
    declinaison: delta,
    equationDuTempsMinutes,
  };
}
