import { describe, expect, it } from 'vitest';

import { passageMeridien, instantAltitude } from '../src/moteur/evenements';
import { DATES, IMCCE_DISPONIBLE, LIEUX, instantsImcce, plusProcheImcce, transitImcce, type EvenementImcce } from './references/imcce';

const TOLERANCE_MS = 60_000;
/**
 * L'IMCCE date le lever et le coucher au passage du centre du Soleil à
 * l'horizon apparent (réfraction 36,6′, sans demi-diamètre). On compare le
 * moteur à cette même définition ; la convention des horaires de prière
 * (bord supérieur, −50′) est un choix distinct, mesuré dans le rapport.
 */
const CENTRE_IMCCE = -36.6 / 60;

type Cas = { evenement: EvenementImcce; altitude: number; cote: 'matin' | 'soir' };
const CAS: Cas[] = [
  { evenement: 'rising', altitude: CENTRE_IMCCE, cote: 'matin' },
  { evenement: 'setting', altitude: CENTRE_IMCCE, cote: 'soir' },
  { evenement: 'dawn-nautical', altitude: -12, cote: 'matin' },
  { evenement: 'dusk-nautical', altitude: -12, cote: 'soir' },
  { evenement: 'dawn-astronomical', altitude: -18, cote: 'matin' },
  { evenement: 'dusk-astronomical', altitude: -18, cote: 'soir' },
];

// Sauté sans le fichier IMCCE non versionné : voir tests/references/imcce.ts.
describe.skipIf(!IMCCE_DISPONIBLE)('moteur contre IMCCE (Miriade rts, 2026)', () => {
  for (const lieu of LIEUX) {
    for (const date of DATES) {
      it(`should match IMCCE transit within 60 s for ${lieu.id} ${date}`, () => {
        // Arrange
        const position = { latitude: lieu.latitude, longitude: lieu.longitude };
        // Act
        const transit = passageMeridien(position, date).instant;
        const reference = transitImcce(lieu.id, date);
        // Assert
        expect(Math.abs(transit - reference)).toBeLessThanOrEqual(TOLERANCE_MS);
      });

      for (const cas of CAS) {
        it(`should agree with IMCCE on ${cas.evenement} for ${lieu.id} ${date}`, () => {
          // Arrange
          const position = { latitude: lieu.latitude, longitude: lieu.longitude };
          // Act
          const calcul = instantAltitude(position, date, cas.altitude, cas.cote);
          // Assert : même existence, puis écart d'au plus 60 s
          if (calcul === null) {
            const midi = transitImcce(lieu.id, date);
            const autour = instantsImcce(lieu.id, date, cas.evenement).filter((t) => Math.abs(t - midi) < 12 * 3_600_000);
            expect(autour).toEqual([]);
            return;
          }
          const reference = plusProcheImcce(lieu.id, date, cas.evenement, calcul.instant);
          expect(reference).not.toBeNull();
          expect(Math.abs(calcul.instant - (reference as number))).toBeLessThanOrEqual(TOLERANCE_MS);
        });
      }
    }
  }
});
