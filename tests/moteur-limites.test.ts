// Cas limites relevés par le contre-audit (ShipGuard, zone z01) : chaque test
// reproduit un défaut observé avant correction.
import { describe, expect, test } from 'vitest';
import { instantAltitude } from '../src/moteur/evenements';
import { calculerHoraires, CLES_HORAIRES, type Lieu } from '../src/moteur/horaires';

function dateLocale(instant: number, fuseau: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: fuseau, year: 'numeric', month: '2-digit', day: '2-digit' }).format(instant);
}

const PRIERES_DU_JOUR = ['fajr', 'chourouq', 'dhohr', 'asr', 'maghrib', 'isha'] as const;

describe('jour civil pris dans le fuseau du lieu', () => {
  const cas: [string, Lieu][] = [
    ['Uvea, Wallis-et-Futuna (UTC+12, longitude ouest)', { latitude: -13.2846, longitude: -176.2065, altitude: 0, fuseau: 'Pacific/Wallis' }],
    ['Kiritimati (UTC+14, longitude ouest)', { latitude: 1.87, longitude: -157.4, altitude: 0, fuseau: 'Pacific/Kiritimati' }],
    ['Nouméa (témoin ordinaire)', { latitude: -22.2758, longitude: 166.458, altitude: 0, fuseau: 'Pacific/Noumea' }],
  ];
  for (const [nom, lieu] of cas) {
    test(`${nom} : les prières du 21 juin tombent le 21 juin`, () => {
      const jour = calculerHoraires(lieu, '2026-06-21');
      for (const cle of PRIERES_DU_JOUR) expect(dateLocale(jour.horaires[cle].instant, lieu.fuseau), cle).toBe('2026-06-21');
    });
  }
});

describe('Asr quand le Soleil reste au ras de l’horizon', () => {
  const tromso: Lieu = { latitude: 69.6492, longitude: 18.9553, altitude: 0, fuseau: 'Europe/Oslo' };
  test('Tromsø le 23 novembre : pas d’exception, Asr estimé entre Dhohr et Maghrib', () => {
    const h = calculerHoraires(tromso, '2026-11-23').horaires;
    expect(h.asr.statut).toBe('estime');
    expect(h.asr.instant).toBeGreaterThan(h.dhohr.instant);
    expect(h.asr.instant).toBeLessThan(h.maghrib.instant);
  });
  test('Tromsø le 25 novembre : latitude de repli = la plus proche où l’Asr existe, au pas de 0,5°', () => {
    const jour = calculerHoraires(tromso, '2026-11-25').horaires;
    // Le Soleil se lève encore : seul l'Asr est estimé, pas toute la journée.
    expect(jour.maghrib.statut).toBe('astronomique');
    const asr = jour.asr;
    const repli = asr.latitudeDeRepli as number;
    // Deux pas de 0,5° sont nécessaires ce jour-là : la boucle de repli est exercée.
    expect(repli).toBeCloseTo(tromso.latitude - 1, 6);
    const a = calculerHoraires({ ...tromso, latitude: repli }, '2026-11-25').horaires.asr;
    expect(a.statut).toBe('astronomique');
    expect(Math.abs(a.instant - asr.instant)).toBeLessThan(1000);
    // Un pas plus près du lieu, l'Asr n'existe pas encore.
    const plusPres = Math.min(repli + 0.5, tromso.latitude);
    expect(calculerHoraires({ ...tromso, latitude: plusPres }, '2026-11-25').horaires.asr.statut).toBe('estime');
  });
  test('tous les jours de 2026 de 64° à 72° se calculent sans exception', () => {
    for (let lat = 64; lat <= 72; lat += 0.5) {
      for (let j = 0; j < 365; j += 1) {
        const date = new Date(Date.UTC(2026, 0, 1 + j)).toISOString().slice(0, 10);
        expect(() => calculerHoraires({ latitude: lat, longitude: 20, altitude: 0, fuseau: 'Europe/Oslo' }, date), `${lat}° ${date}`).not.toThrow();
      }
    }
  });
});

describe('événement existant le jour où il réapparaît', () => {
  test('58,5° N le 6 mai 2026 : le crépuscule à −15° existe au matin (force brute)', () => {
    const position = { latitude: 58.5, longitude: 0 };
    expect(instantAltitude(position, '2026-05-06', -15, 'matin')).not.toBeNull();
  });
});

describe('correction d’altitude', () => {
  // À 1 000 m, l'horizon abaissé (−0,83° − 1,10°) n'est pas atteint : le Soleil
  // ne se couche pas pour l'observateur ; on retombe sur le coucher au niveau
  // de la mer, sans prétendre l'avoir corrigé.
  const haut: Lieu = { latitude: 69.6492, longitude: 18.9553, altitude: 1000, fuseau: 'Europe/Oslo' };
  test('Tromsø à 1 000 m le 14 mai : correction non annoncée quand elle est impossible', () => {
    const h = calculerHoraires(haut, '2026-05-14').horaires;
    expect(instantAltitude({ latitude: haut.latitude, longitude: haut.longitude }, '2026-05-14', -50 / 60 - 0.0347 * Math.sqrt(1000), 'soir')).toBeNull();
    expect(h.maghrib.correctionAltitudeMetres).toBeUndefined();
    expect(h.maghrib.etapes.some((e) => e.cle === 'altitudeObservateur')).toBe(false);
    expect(h.maghrib.etapes.some((e) => e.cle === 'correctionAltitudeImpossible')).toBe(true);
  });
  test('Tromsø à 1 000 m le 12 mai : correction appliquée et annoncée', () => {
    const h = calculerHoraires(haut, '2026-05-12').horaires;
    expect(h.maghrib.correctionAltitudeMetres).toBe(1000);
  });
});

describe('entrées invalides', () => {
  test('latitude non numérique : erreur immédiate, pas de boucle sans fin', () => {
    expect(() => calculerHoraires({ latitude: Number.NaN, longitude: 2, altitude: 0, fuseau: 'Europe/Paris' }, '2026-06-21')).toThrow(RangeError);
  });
  test('latitude hors bornes : erreur', () => {
    expect(() => calculerHoraires({ latitude: 95, longitude: 2, altitude: 0, fuseau: 'Europe/Paris' }, '2026-06-21')).toThrow(RangeError);
  });
});

describe('Imsak', () => {
  test('suit l’ajustement de Fajr : l’écart affiché reste de 10 min', () => {
    const h = calculerHoraires({ latitude: 48.8566, longitude: 2.3522, altitude: 0, fuseau: 'Europe/Paris' }, '2026-03-20', { ajustementsMinutes: { fajr: 3 } }).horaires;
    expect(h.fajr.instant - h.imsak.instant).toBe(10 * 60_000);
  });
  test('reprend la latitude de repli de Fajr', () => {
    const h = calculerHoraires({ latitude: 59.9139, longitude: 10.7522, altitude: 0, fuseau: 'Europe/Oslo' }, '2026-06-21', { regleHauteLatitude: 'latitude-proche' }).horaires;
    expect(h.fajr.latitudeDeRepli).toBeDefined();
    expect(h.imsak.latitudeDeRepli).toBe(h.fajr.latitudeDeRepli);
  });
});

test('toutes les clés restent présentes', () => {
  const h = calculerHoraires({ latitude: 48.8566, longitude: 2.3522, altitude: 0, fuseau: 'Europe/Paris' }, '2026-03-20').horaires;
  expect(Object.keys(h).sort()).toEqual([...CLES_HORAIRES].sort());
});
