// Règles de contraintes.md qu'aucun test ne protégeait (contre-audit
// ShipGuard, zone z02). Chaque attendu est recalculé ici depuis la définition,
// sans réutiliser la combinaison faite par calculerHoraires.
import { describe, expect, it } from 'vitest';

import { construireJour } from '../src/app/presentation';
import { jourJulienEphemerides, positionSoleil } from '../src/moteur/astronomie';
import { HORIZON_STANDARD, instantAltitude, passageMeridien } from '../src/moteur/evenements';
import { calculerHoraires, CLES_HORAIRES, type Lieu } from '../src/moteur/horaires';
import { METHODES, type CleMethode } from '../src/moteur/methodes';

const MIN = 60_000;
const RAD = Math.PI / 180;
const paris: Lieu = { latitude: 48.8566, longitude: 2.3522, altitude: 0, fuseau: 'Europe/Paris' };
const oslo: Lieu = { latitude: 59.9139, longitude: 10.7522, altitude: 0, fuseau: 'Europe/Oslo' };
const pos = (l: Lieu) => ({ latitude: l.latitude, longitude: l.longitude });
const veille = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const lendemain = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const evt = (l: Lieu, d: string, alt: number, cote: 'matin' | 'soir') => {
  const e = instantAltitude(pos(l), d, alt, cote);
  if (!e) throw new Error(`événement absent ${d} ${alt}`);
  return e.instant;
};

/** Hauteur vraie du centre du Soleil, par le temps sidéral (Meeus 12.4), indépendante de instantAltitude. */
function hauteurSoleil(l: Lieu, ms: number): number {
  const jd = ms / 86_400_000 + 2440587.5;
  const t = (jd - 2451545) / 36525;
  const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * t * t;
  const s = positionSoleil(jourJulienEphemerides(ms));
  const H = (gmst + l.longitude - s.ascensionDroite) * RAD;
  const p = l.latitude * RAD;
  const d = s.declinaison * RAD;
  return Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H)) / RAD;
}

describe('ajustements en minutes (Q6)', () => {
  for (const cle of CLES_HORAIRES) {
    it(`décale ${cle} de 3 min, heure arrondie comprise`, () => {
      const sans = calculerHoraires(paris, '2026-03-20').horaires[cle];
      const avec = calculerHoraires(paris, '2026-03-20', { ajustementsMinutes: { [cle]: 3 } }).horaires[cle];
      expect(avec.instant - sans.instant).toBe(3 * MIN);
      expect(avec.arrondi - sans.arrondi).toBe(3 * MIN);
      expect(avec.ajustementMinutes).toBe(3);
    });
  }
});

describe('correction d’altitude (Q7 bis) : horizon −50′ − 0,0347 × √h', () => {
  const chamonix: Lieu = { latitude: 45.9237, longitude: 6.8693, altitude: 1036, fuseau: 'Europe/Paris' };
  it('Chourouq et Maghrib à Chamonix, 1 036 m', () => {
    const h = calculerHoraires(chamonix, '2026-06-21').horaires;
    const horizon = HORIZON_STANDARD - 0.0347 * Math.sqrt(1036);
    expect(Math.abs(h.chourouq.instant - evt(chamonix, '2026-06-21', horizon, 'matin'))).toBeLessThan(1000);
    expect(Math.abs(h.maghrib.instant - evt(chamonix, '2026-06-21', horizon, 'soir'))).toBeLessThan(1000);
  });
});

// Valeurs de docs/sources-methodes-calcul.md, recopiées ici pour ne pas
// relire la table qu'on vérifie.
const ANGLES: Record<CleMethode, { angleFajr: number; angleIsha: number | null; ishaIntervalleMinutes: number | null }> = {
  isna: { angleFajr: 15, angleIsha: 15, ishaIntervalleMinutes: null },
  uoif: { angleFajr: 12, angleIsha: 12, ishaIntervalleMinutes: null },
  mwl: { angleFajr: 18, angleIsha: 17, ishaIntervalleMinutes: null },
  egypte: { angleFajr: 19.5, angleIsha: 17.5, ishaIntervalleMinutes: null },
  karachi: { angleFajr: 18, angleIsha: 18, ishaIntervalleMinutes: null },
  'umm-al-qura': { angleFajr: 18.5, angleIsha: null, ishaIntervalleMinutes: 90 },
};

describe('angles des méthodes (Paris, équinoxe : tous les crépuscules existent)', () => {
  it('la table couvre exactement les méthodes proposées', () => {
    expect(Object.keys(METHODES).sort()).toEqual(Object.keys(ANGLES).sort());
  });
  for (const cle of Object.keys(ANGLES) as CleMethode[]) {
    const m = ANGLES[cle];
    it(`${cle} : Fajr à −${m.angleFajr}°, Isha ${m.angleIsha === null ? `à Maghrib + ${m.ishaIntervalleMinutes} min` : `à −${m.angleIsha}°`}`, () => {
      const h = calculerHoraires(paris, '2026-03-20', { methode: cle }).horaires;
      expect(Math.abs(h.fajr.instant - evt(paris, '2026-03-20', -m.angleFajr, 'matin'))).toBeLessThan(1000);
      const isha = m.angleIsha === null ? evt(paris, '2026-03-20', HORIZON_STANDARD, 'soir') + (m.ishaIntervalleMinutes ?? 0) * MIN : evt(paris, '2026-03-20', -m.angleIsha, 'soir');
      expect(Math.abs(h.isha.instant - isha)).toBeLessThan(1000);
    });
  }
});

// Le 20 mai, 15° n'est pas atteint à Oslo et les nuits précédente et suivante
// diffèrent de plusieurs minutes (au solstice, de quelques secondes seulement).
describe('règles de haute latitude (Oslo, 20 mai : 15° jamais atteint)', () => {
  const date = '2026-05-20';
  it('les deux nuits diffèrent d’au moins 3 min ce jour-là', () => {
    expect(Math.abs(leverLendemain() - coucher() - (lever() - coucherVeille()))).toBeGreaterThan(3 * MIN);
  });
  const coucher = () => evt(oslo, date, HORIZON_STANDARD, 'soir');
  const lever = () => evt(oslo, date, HORIZON_STANDARD, 'matin');
  const coucherVeille = () => evt(oslo, veille(date), HORIZON_STANDARD, 'soir');
  const leverLendemain = () => evt(oslo, lendemain(date), HORIZON_STANDARD, 'matin');
  const cas = [
    ['angle', 15 / 60],
    ['milieu-nuit', 1 / 2],
    ['septieme', 1 / 7],
  ] as const;
  for (const [regle, portion] of cas) {
    it(`${regle} : Isha = coucher + ${portion.toFixed(4)} × nuit suivante, Fajr = lever − portion × nuit précédente`, () => {
      const h = calculerHoraires(oslo, date, { regleHauteLatitude: regle }).horaires;
      expect(h.isha.statut).toBe('estime');
      expect(Math.abs(h.isha.instant - (coucher() + portion * (leverLendemain() - coucher())))).toBeLessThan(1000);
      // Nuit de référence de Fajr par défaut : « precedente », celle que Fajr termine.
      expect(Math.abs(h.fajr.instant - (lever() - portion * (lever() - coucherVeille())))).toBeLessThan(1000);
      expect(h.imsak.statut).toBe('estime');
    });
  }
  it('nuit « suivante » : Fajr = lever − portion × nuit suivante', () => {
    const h = calculerHoraires(oslo, date, { regleHauteLatitude: 'milieu-nuit', nuitPourFajr: 'suivante' }).horaires;
    expect(Math.abs(h.fajr.instant - (lever() - (leverLendemain() - coucher()) / 2))).toBeLessThan(1000);
  });
  it('latitude la plus proche : première latitude, par pas de 0,5° vers l’équateur, où 15° est atteint', () => {
    const h = calculerHoraires(oslo, date, { regleHauteLatitude: 'latitude-proche' }).horaires;
    const repli = h.isha.latitudeDeRepli as number;
    expect(repli).toBeLessThan(oslo.latitude);
    const pas = (oslo.latitude - repli) / 0.5;
    expect(Math.abs(pas - Math.round(pas))).toBeLessThan(1e-9);
    expect(instantAltitude({ ...pos(oslo), latitude: repli }, date, -15, 'soir')).not.toBeNull();
    expect(instantAltitude({ ...pos(oslo), latitude: repli + 0.5 }, date, -15, 'soir')).toBeNull();
    expect(Math.abs(h.isha.instant - evt({ ...oslo, latitude: repli }, date, -15, 'soir'))).toBeLessThan(1000);
  });
});

describe('milieu de la nuit et dernier tiers', () => {
  it('fractions 1/2 et 2/3 de la nuit coucher → lever du lendemain', () => {
    const h = calculerHoraires(paris, '2026-03-20').horaires;
    const c = evt(paris, '2026-03-20', HORIZON_STANDARD, 'soir');
    const nuit = evt(paris, '2026-03-21', HORIZON_STANDARD, 'matin') - c;
    expect(Math.abs(h.milieuNuit.instant - (c + nuit / 2))).toBeLessThan(1000);
    expect(Math.abs(h.dernierTiers.instant - (c + (2 * nuit) / 3))).toBeLessThan(1000);
  });
});

describe('Asr : ombre = k × hauteur + ombre de midi (déclinaison du passage)', () => {
  const lieux: [string, Lieu, string][] = [
    ['Paris', paris, '2026-06-21'],
    ['Paris', paris, '2026-12-21'],
    ['Nouméa', { latitude: -22.2758, longitude: 166.458, altitude: 0, fuseau: 'Pacific/Noumea' }, '2026-06-21'],
    ['Tromsø', { latitude: 69.6492, longitude: 18.9553, altitude: 0, fuseau: 'Europe/Oslo' }, '2026-03-20'],
  ];
  for (const [nom, lieu, date] of lieux) {
    for (const k of [1, 2] as const) {
      it(`${nom} ${date}, k = ${k} : la hauteur vraie du Soleil à l’Asr donne l’ombre attendue`, () => {
        const asr = calculerHoraires(lieu, date, { asr: k === 2 ? 'hanafite' : 'chafiite' }).horaires.asr;
        const midi = passageMeridien(pos(lieu), date);
        const ombreMidi = 1 / Math.tan(hauteurSoleil(lieu, midi.instant) * RAD);
        const ombre = 1 / Math.tan(hauteurSoleil(lieu, asr.instant) * RAD);
        // ±0,005 de longueur d'ombre, soit quelques secondes aux latitudes moyennes.
        expect(Math.abs(ombre - (k + ombreMidi))).toBeLessThan(0.005);
        expect(asr.instant).toBeGreaterThan(midi.instant);
      });
    }
  }
});

describe('heure de l’appareil (fuseau différent du lieu)', () => {
  it('affichée quand l’appareil est à Paris et le lieu à Nouméa', () => {
    const noumea: Lieu = { latitude: -22.2758, longitude: 166.458, altitude: 0, fuseau: 'Pacific/Noumea' };
    const { lignes, jour } = construireJour(noumea, '2026-06-21', {}, 'Europe/Paris');
    const fajr = lignes.find((l) => l.cle === 'fajr');
    const attendu = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(jour.horaires.fajr.arrondi);
    const v = (t: string) => attendu.find((p) => p.type === t)?.value;
    // Fajr du 21 juin à Nouméa tombe le 20 juin au soir à Paris.
    expect(fajr?.heureAppareil).toBe(`${Number(v('hour'))} h ${v('minute')} la veille`);
  });
  it('absente quand les deux fuseaux coïncident', () => {
    const { lignes } = construireJour(paris, '2026-06-21', {}, 'Europe/Paris');
    expect(lignes.every((l) => l.heureAppareil === undefined)).toBe(true);
  });
});
