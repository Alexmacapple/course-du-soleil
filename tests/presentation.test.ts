import { describe, expect, it } from 'vitest';

import { formaterHeure, construireJour, prochainePriere, rechercherCommunes, suggererFuseaux, type Commune } from '../src/app/presentation';
import { calculerHoraires, CLES_HORAIRES } from '../src/moteur/horaires';

const paris = { nom: 'Paris', latitude: 48.8564, longitude: 2.3525, altitude: 35, fuseau: 'Europe/Paris' };
const chamonix = { nom: 'Chamonix-Mont-Blanc', latitude: 45.9237, longitude: 6.8693, altitude: 1036, fuseau: 'Europe/Paris' };
const noumea = { nom: 'Nouméa', latitude: -22.3363, longitude: 166.4076, altitude: 0, fuseau: 'Pacific/Noumea' };

describe('formaterHeure', () => {
  it('should format an instant in the place time zone, French style', () => {
    expect(formaterHeure(Date.UTC(2026, 5, 21, 3, 48), 'Europe/Paris')).toBe('5 h 48');
    expect(formaterHeure(Date.UTC(2026, 5, 21, 19, 34), 'Pacific/Noumea')).toBe('6 h 34');
  });

  it('should follow daylight saving time changes in Europe', () => {
    expect(formaterHeure(Date.UTC(2026, 2, 28, 12, 0), 'Europe/Paris')).toBe('13 h 00');
    expect(formaterHeure(Date.UTC(2026, 2, 29, 12, 0), 'Europe/Paris')).toBe('14 h 00');
  });
});

describe('construireJour', () => {
  for (const lieu of [paris, chamonix, noumea]) {
    for (const date of ['2026-03-29', '2026-06-21', '2026-12-21']) {
      it(`should display exactly the engine rounded times for ${lieu.nom} ${date}`, () => {
        // Arrange
        const moteur = calculerHoraires(lieu, date);
        // Act
        const jour = construireJour(lieu, date, {});
        // Assert
        for (const cle of CLES_HORAIRES) {
          const ligne = jour.lignes.find((l) => l.cle === cle);
          expect(ligne?.heure).toBe(formaterHeure(moteur.horaires[cle].arrondi, lieu.fuseau));
        }
      });
    }
  }

  it('should state estimates, adjustments and altitude corrections in words', () => {
    const oslo = { nom: 'Oslo', latitude: 59.9139, longitude: 10.7522, altitude: 0, fuseau: 'Europe/Oslo' };
    const estime = construireJour(oslo, '2026-06-21', {}).lignes.find((l) => l.cle === 'isha');
    expect(estime?.mentions.join(' ')).toContain('Horaire estimé');
    const ajuste = construireJour(paris, '2026-03-20', { ajustementsMinutes: { maghrib: 3 } }).lignes.find((l) => l.cle === 'maghrib');
    expect(ajuste?.mentions).toContain('Calculé + 3 min');
    const altitude = construireJour(chamonix, '2026-03-20', {}).lignes.find((l) => l.cle === 'chourouq');
    expect(altitude?.mentions).toContain('Corrigé pour 1\u202f036 m d’altitude');
  });
});

describe('prochainePriere', () => {
  it('should return the next of the five prayers, or null after Isha', () => {
    const jour = calculerHoraires(paris, '2026-03-20');
    expect(prochainePriere(jour, jour.horaires.dhohr.arrondi - 1)).toBe('dhohr');
    expect(prochainePriere(jour, jour.horaires.chourouq.arrondi + 1)).toBe('dhohr');
    expect(prochainePriere(jour, jour.horaires.isha.arrondi + 1)).toBeNull();
  });
});

describe('rechercherCommunes', () => {
  const communes: Commune[] = [
    ['Saint-Étienne', '42218', '42', '42000', 45.43, 4.39, 520, 'Europe/Paris'],
    ['Saint-Étienne-de-Tinée', '06120', '06', '06660', 44.25, 6.92, 1140, 'Europe/Paris'],
    ["L'Haÿ-les-Roses", '94038', '94', '94240', 48.78, 2.34, 90, 'Europe/Paris'],
    ['Étampes', '91223', '91', '91150', 48.43, 2.16, 80, 'Europe/Paris'],
  ];

  it('should ignore accents, case, hyphens and apostrophes', () => {
    expect(rechercherCommunes(communes, 'saint etienne').map((c) => c[1])).toEqual(['42218', '06120']);
    expect(rechercherCommunes(communes, 'lhay').map((c) => c[1])).toEqual(['94038']);
    expect(rechercherCommunes(communes, 'ETAMP').map((c) => c[1])).toEqual(['91223']);
  });

  it('should find a commune by postal code and return nothing for an empty query', () => {
    expect(rechercherCommunes(communes, '91150').map((c) => c[1])).toEqual(['91223']);
    expect(rechercherCommunes(communes, '  ')).toEqual([]);
  });
});

describe('suggererFuseaux', () => {
  it('should put zones matching the longitude first', () => {
    const fuseaux = suggererFuseaux(18.96, Date.UTC(2026, 0, 15));
    expect(fuseaux.slice(0, 40)).toContain('Europe/Oslo');
    expect(fuseaux.indexOf('Europe/Oslo')).toBeLessThan(fuseaux.indexOf('America/New_York'));
  });
});
