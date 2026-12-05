// Mesure l'écart lever et coucher entre le moteur et l'IMCCE selon la convention d'horizon.
import { writeFileSync } from 'node:fs';

import { it } from 'vitest';

import { instantAltitude } from '../src/moteur/evenements';
import { DATES, LIEUX, plusProcheImcce } from '../tests/references/imcce';

it('convention d horizon', () => {
  const lignes: string[] = [];
  for (const [nom, h0] of [['-50′ (Meeus, adhan-js)', -50 / 60], ['-52,6′ (36,6′ IMCCE + 16′)', -52.6 / 60]] as const) {
    const ecarts: number[] = [];
    const ecartes: string[] = [];
    for (const l of LIEUX) for (const d of DATES) for (const [ev, c] of [['rising', 'matin'], ['setting', 'soir']] as const) {
      const r = instantAltitude(l, d, h0, c);
      if (!r) {
        ecartes.push(`${l.id} ${d} ${ev} (moteur : inexistant)`);
        continue;
      }
      const ref = plusProcheImcce(l.id, d, ev, r.instant);
      if (ref !== null) ecarts.push((r.instant - ref) / 1000);
      else ecartes.push(`${l.id} ${d} ${ev} (IMCCE : inexistant)`);
    }
    const abs = ecarts.map(Math.abs);
    lignes.push(` ${nom} : n=${ecarts.length} min=${Math.min(...ecarts).toFixed(1)} s max=${Math.max(...ecarts).toFixed(1)} s |max|=${Math.max(...abs).toFixed(1)} s moyenne |e|=${(abs.reduce((a, b) => a + b, 0) / abs.length).toFixed(1)} s ; écartés : ${ecartes.length ? ecartes.join(', ') : 'aucun'}`);
  }
  writeFileSync('docs/mesures/convention-horizon.txt', lignes.join('\n') + '\n');
});
