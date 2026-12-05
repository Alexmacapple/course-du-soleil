// Vérifie que l'écart d'Asr avec adhan-js à Tromsø vient de l'instant où la
// déclinaison est prise : passage au méridien (moteur) ou 0 h UT (adhan-js).
import { writeFileSync } from 'node:fs';

import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PolarCircleResolution, PrayerTimes, Rounding } from 'adhan';
import { it } from 'vitest';

import { jourJulienEphemerides, positionSoleil } from '../src/moteur/astronomie';
import { instantAltitude } from '../src/moteur/evenements';
import { calculerHoraires } from '../src/moteur/horaires';
import { DATES, LIEUX } from '../tests/references/imcce';

const RAD = Math.PI / 180;
it('asr et déclinaison', () => {
  const lignes: string[] = [];
  for (const l of LIEUX) for (const d of DATES) {
    const p = CalculationMethod.NorthAmerica();
    p.highLatitudeRule = HighLatitudeRule.TwilightAngle; p.madhab = Madhab.Shafi; p.polarCircleResolution = PolarCircleResolution.AqrabBalad; p.rounding = Rounding.None;
    const [a, m, j] = d.split('-').map(Number) as [number, number, number];
    const adhan = new PrayerTimes(new Coordinates(l.latitude, l.longitude), new Date(a, m - 1, j), p).asr.getTime();
    const jour = calculerHoraires({ ...l, altitude: 0 }, d, { applicationHauteLatitude: 'plafond', nuitPourFajr: 'suivante' });
    const lat = jour.latitudeUtilisee;
    const delta0h = positionSoleil(jourJulienEphemerides(Date.parse(`${d}T00:00:00Z`))).declinaison;
    const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - delta0h) * RAD))) / RAD;
    const variante = instantAltitude({ latitude: lat, longitude: l.longitude }, d, alt, 'soir');
    lignes.push(`${l.id} ${d} moteur-adhan=${((jour.horaires.asr.instant - adhan) / 1000).toFixed(1)} s  variante(δ à 0 h UT)-adhan=${variante ? ((variante.instant - adhan) / 1000).toFixed(1) : 'null'} s`);
  }
  writeFileSync('docs/mesures/asr-declinaison.txt', lignes.join('\n') + '\n');
});
