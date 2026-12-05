// Instants où le centre du Soleil passe au méridien ou atteint une altitude
// donnée, pour un jour civil et un lieu. Méthode : angle horaire (Meeus,
// chapitre 15, éq. 15.1) recalculé par itération à l'instant même de
// l'événement, jusqu'à stabilité à moins d'une demi-seconde.

import { jourJulienEphemerides, positionSoleil } from './astronomie';

export type Position = { latitude: number; longitude: number };
export type Cote = 'matin' | 'soir';

/**
 * Altitude du centre du Soleil au lever et au coucher : réfraction
 * horizontale de 34′ et demi-diamètre de 16′, soit −50′ (Meeus, p. 102 ;
 * même valeur dans adhan-js et PrayTimes). Le choix contre la valeur IMCCE
 * (36,6′ de réfraction) est mesuré dans docs/rapport-validation-moteur.md.
 */
export const HORIZON_STANDARD = -50 / 60;

/** Abaissement de l'horizon dû à l'altitude de l'observateur, en degrés (formule de PrayTimes). */
export function abaissementHorizon(altitudeMetres: number): number {
  return altitudeMetres > 0 ? 0.0347 * Math.sqrt(altitudeMetres) : 0;
}

export type DetailEvenement = {
  /** Instant de l'événement, en millisecondes Unix (UTC). */
  instant: number;
  /** Altitude visée, en degrés. */
  altitude: number;
  /** Déclinaison du Soleil à l'instant de l'événement. */
  declinaison: number;
  /** Équation du temps à l'instant de l'événement, en minutes. */
  equationDuTempsMinutes: number;
  /** Angle horaire de l'événement, en degrés (0 pour le passage au méridien). */
  angleHoraire: number;
  /** Instant du passage au méridien associé. */
  transit: number;
  /** Nombre d'itérations jusqu'à convergence. */
  iterations: number;
};

const RAD = Math.PI / 180;
const HEURE_MS = 3_600_000;
const ITERATIONS_MAX = 12;

/** Midi UTC du jour civil, décalé de la longitude : point de départ des itérations. */
function midiMoyenLocal(position: Position, date: string): number {
  return Date.parse(`${date}T12:00:00Z`) - (position.longitude / 15) * HEURE_MS;
}

function transitAvecEquation(position: Position, date: string, equationMinutes: number): number {
  return midiMoyenLocal(position, date) - equationMinutes * 60_000;
}

export function passageMeridien(position: Position, date: string): DetailEvenement {
  let t = midiMoyenLocal(position, date);
  let iterations = 0;
  let soleil;
  do {
    iterations += 1;
    soleil = positionSoleil(jourJulienEphemerides(t));
    const suivant = transitAvecEquation(position, date, soleil.equationDuTempsMinutes);
    const ecart = Math.abs(suivant - t);
    t = suivant;
    if (ecart < 500) break;
  } while (iterations < ITERATIONS_MAX);
  // Déclinaison et équation du temps prises à l'instant final du passage.
  soleil = positionSoleil(jourJulienEphemerides(t));
  return {
    instant: t,
    altitude: 90 - Math.abs(position.latitude - soleil.declinaison),
    declinaison: soleil.declinaison,
    equationDuTempsMinutes: soleil.equationDuTempsMinutes,
    angleHoraire: 0,
    transit: t,
    iterations,
  };
}

/** cos H = (sin h − sin φ sin δ) / (cos φ cos δ) ; null si le Soleil n'atteint pas l'altitude. */
export function angleHoraire(latitude: number, declinaison: number, altitude: number): number | null {
  const phi = latitude * RAD;
  const delta = declinaison * RAD;
  const cosH = (Math.sin(altitude * RAD) - Math.sin(phi) * Math.sin(delta)) / (Math.cos(phi) * Math.cos(delta));
  if (cosH < -1 || cosH > 1 || Number.isNaN(cosH)) return null;
  return Math.acos(cosH) / RAD;
}

/**
 * Instant où le centre du Soleil atteint `altitude` le matin (montant) ou le
 * soir (descendant) du jour civil `date`. Renvoie null si le Soleil n'atteint
 * pas cette altitude ce jour-là (soleil de minuit, nuit polaire, nuit trop claire).
 */
export function instantAltitude(position: Position, date: string, altitude: number, cote: Cote): DetailEvenement | null {
  const signe = cote === 'matin' ? -1 : 1;
  const midi = passageMeridien(position, date).instant;
  let t = midi;
  // Le jour où l'événement réapparaît, il tombe près du minuit solaire : la
  // déclinaison de midi peut le déclarer inexistant à tort. On refait alors
  // une seule fois l'itération en partant de ce minuit solaire.
  let relance = false;
  for (let iterations = 1; iterations <= ITERATIONS_MAX; iterations += 1) {
    const soleil = positionSoleil(jourJulienEphemerides(t));
    const h = angleHoraire(position.latitude, soleil.declinaison, altitude);
    if (h === null) {
      if (relance) return null;
      relance = true;
      t = midi + signe * 12 * HEURE_MS;
      continue;
    }
    const transit = transitAvecEquation(position, date, soleil.equationDuTempsMinutes);
    const suivant = transit + signe * (h / 15) * HEURE_MS;
    const ecart = Math.abs(suivant - t);
    t = suivant;
    if (ecart < 500) {
      return {
        instant: t,
        altitude,
        declinaison: soleil.declinaison,
        equationDuTempsMinutes: soleil.equationDuTempsMinutes,
        angleHoraire: h,
        transit,
        iterations,
      };
    }
  }
  return null;
}
