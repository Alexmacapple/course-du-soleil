import { describe, expect, it } from 'vitest';
import { jourJulien, positionSoleil } from '../src/moteur/astronomie';

// Exemple 25.a de Jean Meeus, « Astronomical Algorithms », 2e éd. :
// 13 octobre 1992 à 0 h TD, JDE = 2448908,5.
describe('position du Soleil (Meeus, exemple 25.a)', () => {
  const jde = 2448908.5;
  const p = positionSoleil(jde);

  it('should match mean longitude and mean anomaly', () => {
    expect(p.longitudeMoyenne).toBeCloseTo(201.8072, 3);
    expect(p.anomalieMoyenne).toBeCloseTo(278.99397, 3);
  });

  it('should match equation of centre and apparent longitude', () => {
    expect(p.equationDuCentre).toBeCloseTo(-1.89732, 4);
    expect(p.longitudeApparente).toBeCloseTo(199.90895, 3);
  });

  it('should match apparent right ascension and declination', () => {
    expect(p.ascensionDroite).toBeCloseTo(198.38083, 3);
    expect(p.declinaison).toBeCloseTo(-7.78507, 3);
  });

  it('should keep equation of time within physical bounds', () => {
    expect(Math.abs(p.equationDuTempsMinutes)).toBeLessThan(17);
    // mi-octobre : le Soleil vrai est en avance d'environ un quart d'heure
    // Meeus, exemple 28.b : E = 13 min 42,6 s le 13 octobre 1992 à 0 h TD
    expect(p.equationDuTempsMinutes).toBeCloseTo(13 + 42.6 / 60, 1);
  });
});

describe('jour julien', () => {
  it('should return 2451545.0 for J2000.0', () => {
    expect(jourJulien(Date.UTC(2000, 0, 1, 12))).toBeCloseTo(2451545.0, 9);
  });
  it('should return 2440587.5 for the Unix epoch', () => {
    expect(jourJulien(0)).toBe(2440587.5);
  });
});
