import { describe, expect, it } from 'vitest';

import { jourJulien, jourJulienEphemerides, positionSoleil } from '../src/moteur/astronomie';
import { passageMeridien } from '../src/moteur/evenements';
import { CLES_HORAIRES, calculerHoraires, type Lieu } from '../src/moteur/horaires';
import { LIEUX } from './references/imcce';

const RAD = Math.PI / 180;

/** Altitude du Soleil par le temps sidéral (Meeus, éq. 12.4 et 13.6) : méthode indépendante de l'angle horaire du moteur. */
function altitudeParTempsSideral(latitude: number, longitude: number, instant: number): number {
  const s = positionSoleil(jourJulienEphemerides(instant));
  const jd = jourJulien(instant);
  const t = (jd - 2451545) / 36525;
  const tempsSideral = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * t * t;
  const h = (tempsSideral + longitude - s.ascensionDroite) * RAD;
  return Math.asin(Math.sin(latitude * RAD) * Math.sin(s.declinaison * RAD) + Math.cos(latitude * RAD) * Math.cos(s.declinaison * RAD) * Math.cos(h)) / RAD;
}

const paris: Lieu = { latitude: 48.8566, longitude: 2.3522, altitude: 0, fuseau: 'Europe/Paris' };
const tromso: Lieu = { latitude: 69.6492, longitude: 18.9553, altitude: 0, fuseau: 'Europe/Oslo' };
const oslo: Lieu = { latitude: 59.9139, longitude: 10.7522, altitude: 0, fuseau: 'Europe/Oslo' };

describe('calculerHoraires', () => {
  it('should return every prayer time in chronological order for Paris', () => {
    // Act
    const jour = calculerHoraires(paris, '2026-03-20');
    // Assert
    const h = jour.horaires;
    const ordre = [h.imsak, h.fajr, h.chourouq, h.dhohr, h.asr, h.maghrib, h.isha, h.milieuNuit, h.dernierTiers].map((x) => x.instant);
    expect([...ordre].sort((a, b) => a - b)).toEqual(ordre);
    expect(Object.keys(h).sort()).toEqual([...CLES_HORAIRES].sort());
  });

  it('should use 15 degrees by default and mark Paris times as astronomical outside summer', () => {
    const jour = calculerHoraires(paris, '2026-03-20');
    expect(jour.reglages.methode).toBe('isna');
    for (const cle of CLES_HORAIRES) expect(jour.horaires[cle].statut).toBe('astronomique');
  });

  it('should keep Imsak ten minutes before Fajr', () => {
    const { horaires } = calculerHoraires(paris, '2026-03-20');
    expect(horaires.fajr.instant - horaires.imsak.instant).toBe(10 * 60_000);
  });

  it('should round starts up and ends down to the minute', () => {
    const { horaires } = calculerHoraires(paris, '2026-03-20');
    for (const cle of ['fajr', 'dhohr', 'asr', 'maghrib', 'isha', 'dernierTiers'] as const) {
      const x = horaires[cle];
      expect(x.arrondi % 60_000).toBe(0);
      expect(x.arrondi).toBeGreaterThanOrEqual(x.instant);
      expect(x.arrondi - x.instant).toBeLessThan(60_000);
    }
    for (const cle of ['chourouq', 'imsak', 'milieuNuit'] as const) {
      const x = horaires[cle];
      expect(x.arrondi % 60_000).toBe(0);
      expect(x.arrondi).toBeLessThanOrEqual(x.instant);
      expect(x.instant - x.arrondi).toBeLessThan(60_000);
    }
  });

  it('should make Asr later with the Hanafi school', () => {
    const chafiite = calculerHoraires(paris, '2026-03-20').horaires.asr.instant;
    const hanafite = calculerHoraires(paris, '2026-03-20', { asr: 'hanafite' }).horaires.asr.instant;
    expect(hanafite - chafiite).toBeGreaterThan(30 * 60_000);
  });

  for (const ecole of ['chafiite', 'hanafite'] as const) {
    it(`should place ${ecole} Asr where the shadow equals k heights plus the noon shadow`, () => {
      for (const lieu of LIEUX.filter((l) => Math.abs(l.latitude) < 60)) {
        for (const date of ['2026-03-20', '2026-06-21', '2026-12-21']) {
          // Arrange
          const k = ecole === 'hanafite' ? 2 : 1;
          const delta = passageMeridien(lieu, date).declinaison;
          // Act
          const asr = calculerHoraires({ ...lieu, altitude: 0 }, date, { asr: ecole }).horaires.asr.instant;
          // Assert : ombre / hauteur = cot(altitude) = k + tan|φ − δ midi|.
          // Tolérance 0,005 : ce rapport varie d'environ 0,06 par minute à l'heure de l'Asr, soit environ 5 s.
          const ombre = 1 / Math.tan(altitudeParTempsSideral(lieu.latitude, lieu.longitude, asr) * RAD);
          expect(ombre).toBeCloseTo(k + Math.tan(Math.abs(lieu.latitude - delta) * RAD), 2);
        }
      }
    });
  }

  it('should move Fajr later with the 12 degree UOIF convention', () => {
    const isna = calculerHoraires(paris, '2026-03-20').horaires.fajr.instant;
    const uoif = calculerHoraires(paris, '2026-03-20', { methode: 'uoif' }).horaires.fajr.instant;
    expect(uoif).toBeGreaterThan(isna);
  });

  it('should set Isha 90 minutes after Maghrib for Umm al-Qura', () => {
    const { horaires } = calculerHoraires(paris, '2026-03-20', { methode: 'umm-al-qura' });
    expect(horaires.isha.instant - horaires.maghrib.instant).toBe(90 * 60_000);
  });

  it('should apply altitude only to Chourouq and Maghrib', () => {
    const bas = calculerHoraires(paris, '2026-03-20').horaires;
    const haut = calculerHoraires({ ...paris, altitude: 1500 }, '2026-03-20').horaires;
    expect(bas.chourouq.instant - haut.chourouq.instant).toBeGreaterThan(60_000);
    expect(haut.maghrib.instant - bas.maghrib.instant).toBeGreaterThan(60_000);
    expect(haut.chourouq.correctionAltitudeMetres).toBe(1500);
    for (const cle of ['fajr', 'dhohr', 'asr', 'isha'] as const) {
      expect(haut[cle].instant).toBe(bas[cle].instant);
      expect(haut[cle].correctionAltitudeMetres).toBeUndefined();
    }
  });

  it('should add user adjustments in minutes and report them', () => {
    const sans = calculerHoraires(paris, '2026-03-20').horaires.maghrib;
    const avec = calculerHoraires(paris, '2026-03-20', { ajustementsMinutes: { maghrib: 3 } }).horaires.maghrib;
    expect(avec.instant - sans.instant).toBe(3 * 60_000);
    expect(avec.ajustementMinutes).toBe(3);
  });

  it('should expose the calculation steps of each time', () => {
    const { horaires } = calculerHoraires(paris, '2026-03-20');
    const libelles = horaires.fajr.etapes.map((e) => e.cle);
    expect(libelles).toEqual(expect.arrayContaining(['jourJulien', 'declinaison', 'equationDuTemps', 'transit', 'angleHoraire', 'instantCalcule', 'arrondi']));
  });
});

describe('hautes latitudes', () => {
  it('should estimate Fajr and Isha in Oslo in June and say so', () => {
    const { horaires } = calculerHoraires(oslo, '2026-06-21');
    for (const cle of ['fajr', 'isha'] as const) {
      expect(horaires[cle].statut).toBe('estime');
      expect(horaires[cle].regle).toBe('angle');
    }
    expect(horaires.maghrib.statut).toBe('astronomique');
  });

  it('should cap Fajr in Paris in default (ceiling) mode but keep it astronomical in « si-inexistant » mode', () => {
    const defaut = calculerHoraires(paris, '2026-06-21').horaires.fajr;
    const siInexistant = calculerHoraires(paris, '2026-06-21', { applicationHauteLatitude: 'si-inexistant' }).horaires.fajr;
    expect(defaut.statut).toBe('estime');
    expect(siInexistant.statut).toBe('astronomique');
    expect(defaut.instant).toBeGreaterThan(siInexistant.instant);
  });

  // Décision d'Alex du 2026-12-05 (I5) : pas de saut de 70 à 96 min d'un jour à l'autre avec une méthode à 18°.
  for (const [veille, jour] of [['2026-06-12', '2026-06-13'], ['2026-06-30', '2026-07-01']] as const) {
    it(`should not jump between ${veille} and ${jour} in Paris with MWL 18° by default`, () => {
      const a = calculerHoraires(paris, veille, { methode: 'mwl' }).horaires.fajr.instant;
      const b = calculerHoraires(paris, jour, { methode: 'mwl' }).horaires.fajr.instant;
      expect(Math.abs(b - a - 86_400_000) / 60_000).toBeLessThan(5);
    });
  }

  for (const date of ['2026-06-21', '2026-12-21']) {
    it(`should resolve Tromsø ${date} with the nearest latitude, without NaN`, () => {
      const jour = calculerHoraires(tromso, date);
      expect(jour.latitudeUtilisee).toBeLessThan(tromso.latitude);
      for (const cle of CLES_HORAIRES) {
        expect(Number.isFinite(jour.horaires[cle].instant)).toBe(true);
        if (cle !== 'dhohr') expect(jour.horaires[cle].statut).toBe('estime');
      }
      expect(jour.horaires.dhohr.statut).toBe('astronomique');
    });
  }

  it('should support the middle of the night and one seventh rules', () => {
    const milieu = calculerHoraires(oslo, '2026-06-21', { regleHauteLatitude: 'milieu-nuit' }).horaires;
    const septieme = calculerHoraires(oslo, '2026-06-21', { regleHauteLatitude: 'septieme' }).horaires;
    expect(milieu.isha.instant).toBeGreaterThan(septieme.isha.instant);
    expect(milieu.isha.regle).toBe('milieu-nuit');
  });

  it('should find a nearest latitude for Fajr with the nearest latitude rule', () => {
    const { horaires } = calculerHoraires(oslo, '2026-06-21', { regleHauteLatitude: 'latitude-proche' });
    expect(horaires.fajr.statut).toBe('estime');
    expect(horaires.fajr.regle).toBe('latitude-proche');
    expect(horaires.fajr.latitudeDeRepli).toBeLessThan(oslo.latitude);
  });
});
