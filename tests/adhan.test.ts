import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PolarCircleResolution, PrayerTimes, Rounding } from 'adhan';
import { describe, expect, it } from 'vitest';

import { jourJulienEphemerides, positionSoleil } from '../src/moteur/astronomie';
import { instantAltitude } from '../src/moteur/evenements';
import { calculerHoraires } from '../src/moteur/horaires';
import { DATES, LIEUX } from './references/imcce';

const TOLERANCE_MS = 60_000;
const RAD = Math.PI / 180;

/**
 * adhan-js calcule l'ombre de l'Asr avec la déclinaison de 0 h UT ; le moteur,
 * avec celle du passage au méridien (définition : « ombre de midi »). L'écart
 * atteint 250 s à Tromsø (docs/mesures/asr-declinaison.txt). On compare donc
 * adhan-js à l'Asr du moteur recalculé avec sa convention.
 */
function asrConventionAdhan(latitude: number, longitude: number, date: string): number {
  const delta = positionSoleil(jourJulienEphemerides(Date.parse(`${date}T00:00:00Z`))).declinaison;
  const altitude = Math.atan(1 / (1 + Math.tan(Math.abs(latitude - delta) * RAD))) / RAD;
  const asr = instantAltitude({ latitude, longitude }, date, altitude, 'soir');
  if (!asr) throw new Error('Asr introuvable');
  return asr.instant;
}

/** Témoin adhan-js réglé comme le moteur : 15°/15°, règle angulaire, Asr chafiite, latitude la plus proche, sans arrondi. */
function temoin(latitude: number, longitude: number, date: string): PrayerTimes {
  const parametres = CalculationMethod.NorthAmerica();
  parametres.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  parametres.madhab = Madhab.Shafi;
  parametres.polarCircleResolution = PolarCircleResolution.AqrabBalad;
  parametres.rounding = Rounding.None;
  // NorthAmerica ajoute d'office 1 min de précaution à Dhohr : neutralisé, car
  // le moteur n'ajoute aucune marge par défaut (contraintes.md, Q6).
  parametres.methodAdjustments.dhuhr = 0;
  const [a, m, j] = date.split('-').map(Number) as [number, number, number];
  return new PrayerTimes(new Coordinates(latitude, longitude), new Date(a, m - 1, j), parametres);
}

const CORRESPONDANCE = [
  ['fajr', 'fajr'],
  ['chourouq', 'sunrise'],
  ['dhohr', 'dhuhr'],
  ['asr', 'asr'],
  ['maghrib', 'maghrib'],
  ['isha', 'isha'],
] as const;

describe('moteur contre adhan-js (même méthode, mode plafond)', () => {
  for (const lieu of LIEUX) {
    for (const date of DATES) {
      for (const [cle, cleAdhan] of CORRESPONDANCE) {
        it(`should match adhan-js ${cle} within 60 s for ${lieu.id} ${date}`, () => {
          // Arrange
          const reference = temoin(lieu.latitude, lieu.longitude, date)[cleAdhan].getTime();
          // Act
          const jour = calculerHoraires({ ...lieu, altitude: 0 }, date, { applicationHauteLatitude: 'plafond', nuitPourFajr: 'suivante' });
          const calcul = cle === 'asr' ? asrConventionAdhan(jour.latitudeUtilisee, lieu.longitude, date) : jour.horaires[cle].instant;
          // Assert
          expect(Math.abs(calcul - reference)).toBeLessThanOrEqual(TOLERANCE_MS);
        });
      }
    }
  }
});
