// Matrice lieu × date × horaire : moteur, IMCCE, adhan-js, écarts en secondes.
// Produit docs/mesures/matrice-validation.csv et docs/mesures/synthese-validation.txt.
import { writeFileSync } from 'node:fs';

import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PolarCircleResolution, PrayerTimes, Rounding } from 'adhan';
import { it } from 'vitest';

import { instantAltitude, passageMeridien } from '../src/moteur/evenements';
import { calculerHoraires, type CleHoraire } from '../src/moteur/horaires';
import { DATES, LIEUX, instantsImcce, plusProcheImcce, transitImcce, type EvenementImcce } from '../tests/references/imcce';

const CENTRE_IMCCE = -36.6 / 60;
const iso = (t: number | null): string => (t === null ? '' : new Date(t).toISOString().replace('.000Z', 'Z'));
const ecart = (a: number | null, b: number | null): string => (a === null || b === null ? '' : ((a - b) / 1000).toFixed(1));

function adhan(latitude: number, longitude: number, date: string): PrayerTimes {
  const p = CalculationMethod.NorthAmerica();
  p.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  p.madhab = Madhab.Shafi;
  p.polarCircleResolution = PolarCircleResolution.AqrabBalad;
  p.rounding = Rounding.None;
  p.methodAdjustments.dhuhr = 0;
  const [a, m, j] = date.split('-').map(Number) as [number, number, number];
  return new PrayerTimes(new Coordinates(latitude, longitude), new Date(a, m - 1, j), p);
}

it('matrice de validation', () => {
  const lignes = ['lieu;date;controle;moteur_utc;reference_utc;ecart_s;statut_moteur'];
  const absImcce: number[] = [];
  const absAdhan: number[] = [];
  const nonExistants: string[] = [];

  for (const l of LIEUX) {
    for (const d of DATES) {
      // IMCCE : même définition que l'IMCCE (centre du Soleil, crépuscules géométriques).
      const imcce: [string, EvenementImcce, number | null][] = [
        ['IMCCE lever (centre)', 'rising', instantAltitude(l, d, CENTRE_IMCCE, 'matin')?.instant ?? null],
        ['IMCCE passage au méridien', 'transit-sup', passageMeridien(l, d).instant],
        ['IMCCE coucher (centre)', 'setting', instantAltitude(l, d, CENTRE_IMCCE, 'soir')?.instant ?? null],
        ['IMCCE aube -12°', 'dawn-nautical', instantAltitude(l, d, -12, 'matin')?.instant ?? null],
        ['IMCCE crépuscule -12°', 'dusk-nautical', instantAltitude(l, d, -12, 'soir')?.instant ?? null],
        ['IMCCE aube -18°', 'dawn-astronomical', instantAltitude(l, d, -18, 'matin')?.instant ?? null],
        ['IMCCE crépuscule -18°', 'dusk-astronomical', instantAltitude(l, d, -18, 'soir')?.instant ?? null],
      ];
      for (const [nom, ev, moteur] of imcce) {
        const ref = moteur === null ? null : plusProcheImcce(l.id, d, ev, moteur);
        if (moteur === null) nonExistants.push(`${l.id} ${d} ${nom}`);
        if (moteur !== null && ref !== null) absImcce.push(Math.abs(moteur - ref) / 1000);
        const imcceExiste = instantsImcce(l.id, d, ev).some((t) => Math.abs(t - transitImcce(l.id, d)) < 12 * 3_600_000);
        const statut = moteur === null ? `inexistant (IMCCE : ${imcceExiste ? 'EXISTE, désaccord' : 'inexistant'})` : 'astronomique';
        lignes.push(`${l.id};${d};${nom};${iso(moteur)};${iso(ref)};${ecart(moteur, ref)};${statut}`);
      }

      // adhan-js : horaires de prière, même méthode, mode plafond.
      const jour = calculerHoraires({ ...l, altitude: 0 }, d, { applicationHauteLatitude: 'plafond', nuitPourFajr: 'suivante' });
      const t = adhan(l.latitude, l.longitude, d);
      const paires: [CleHoraire, number][] = [
        ['fajr', t.fajr.getTime()],
        ['chourouq', t.sunrise.getTime()],
        ['dhohr', t.dhuhr.getTime()],
        ['asr', t.asr.getTime()],
        ['maghrib', t.maghrib.getTime()],
        ['isha', t.isha.getTime()],
      ];
      for (const [cle, ref] of paires) {
        const h = jour.horaires[cle];
        const e = Math.abs(h.instant - ref) / 1000;
        if (cle !== 'asr') absAdhan.push(e);
        lignes.push(`${l.id};${d};adhan-js ${cle}${cle === 'asr' ? ' (écart de convention, voir rapport)' : ''};${iso(h.instant)};${iso(ref)};${ecart(h.instant, ref)};${h.statut}${h.regle ? ` (${h.regle})` : ''}`);
      }
    }
  }

  // Impact des deux choix soumis à Alex : mode d'application et nuit de Fajr.
  const impacts: string[] = [];
  for (const l of LIEUX) {
    for (const d of DATES) {
      const defaut = calculerHoraires({ ...l, altitude: 0 }, d).horaires;
      const plafond = calculerHoraires({ ...l, altitude: 0 }, d, { applicationHauteLatitude: 'plafond' }).horaires;
      const suivante = calculerHoraires({ ...l, altitude: 0 }, d, { nuitPourFajr: 'suivante' }).horaires;
      const dfp = (plafond.fajr.instant - defaut.fajr.instant) / 60_000;
      const dip = (plafond.isha.instant - defaut.isha.instant) / 60_000;
      const dns = (suivante.fajr.instant - defaut.fajr.instant) / 1000;
      if (dfp !== 0 || dip !== 0 || dns !== 0) impacts.push(`${l.id} ${d} : plafond Fajr ${dfp.toFixed(0)} min, Isha ${dip.toFixed(0)} min ; nuit suivante Fajr ${dns.toFixed(0)} s`);
    }
  }

  writeFileSync('docs/mesures/matrice-validation.csv', lignes.join('\n') + '\n');
  const max = (x: number[]): string => Math.max(...x).toFixed(1);
  const moy = (x: number[]): string => (x.reduce((a, b) => a + b, 0) / x.length).toFixed(1);
  writeFileSync(
    'docs/mesures/synthese-validation.txt',
    [
      `IMCCE : ${absImcce.length} comparaisons, écart max ${max(absImcce)} s, moyen ${moy(absImcce)} s`,
      `adhan-js (hors Asr) : ${absAdhan.length} comparaisons, écart max ${max(absAdhan)} s, moyen ${moy(absAdhan)} s`,
      `Événements inexistants dans le moteur (et absents chez l'IMCCE) : ${nonExistants.length}`,
      ...nonExistants.map((x) => `  - ${x}`),
      `Impacts des choix à trancher (${impacts.length} cas) :`,
      ...impacts.map((x) => `  - ${x}`),
    ].join('\n') + '\n',
  );
});
