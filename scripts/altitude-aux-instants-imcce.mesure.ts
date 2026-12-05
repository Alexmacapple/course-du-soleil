// Altitude du centre du Soleil (modèle du moteur) aux instants de lever et coucher IMCCE.
import { writeFileSync } from 'node:fs';

import { it } from 'vitest';

import { jourJulienEphemerides, positionSoleil, jourJulien } from '../src/moteur/astronomie';
import { instantsImcce, LIEUX, DATES } from '../tests/references/imcce';

const RAD = Math.PI / 180;
function altitude(lat: number, lon: number, t: number): number {
  const s = positionSoleil(jourJulienEphemerides(t));
  const jd = jourJulien(t);
  const T = (jd - 2451545) / 36525;
  const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T;
  const H = (gmst + lon - s.ascensionDroite) * RAD;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(s.declinaison * RAD) + Math.cos(lat * RAD) * Math.cos(s.declinaison * RAD) * Math.cos(H)) / RAD;
}
it('altitude aux instants IMCCE', () => {
  const lignes: string[] = [];
  for (const l of LIEUX) for (const d of DATES) for (const ev of ['rising', 'setting', 'dawn-nautical', 'transit-sup'] as const) {
    const ts = instantsImcce(l.id, d, ev);
    const t = ts[1] ?? ts[0];
    if (t === undefined) continue;
    lignes.push(`${l.id} ${d} ${ev} ${new Date(t).toISOString()} alt=${(altitude(l.latitude, l.longitude, t) * 60).toFixed(1)}′`);
  }
  writeFileSync('docs/mesures/altitude-aux-instants-imcce.txt', lignes.join('\n') + '\n');
});
