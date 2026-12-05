// Bouton d'installation : une seule commande, dont l'effet dépend de ce que
// l'appareil permet (fenêtre du système, gestes Safari, ou rien).
import { describe, expect, it } from 'vitest';

import { AIDE_IOS, estAppareilApple, modeInstallation } from '../src/app/installation';

describe('mode du bouton d’installation', () => {
  it('application déjà ouverte en mode installé : bouton masqué', () => {
    expect(modeInstallation({ installee: true, invitePrete: true, apple: false })).toBe('masque');
    expect(modeInstallation({ installee: true, invitePrete: false, apple: true })).toBe('masque');
  });
  it('fenêtre d’installation offerte par le navigateur : invite du système', () => {
    expect(modeInstallation({ installee: false, invitePrete: true, apple: false })).toBe('invite');
  });
  it('iPhone ou iPad sans invite : gestes Safari', () => {
    expect(modeInstallation({ installee: false, invitePrete: false, apple: true })).toBe('gestes');
  });
  it('ni invite ni appareil Apple mobile : bouton masqué, pas de promesse vide', () => {
    expect(modeInstallation({ installee: false, invitePrete: false, apple: false })).toBe('masque');
  });
});

describe('reconnaissance des iPhone et iPad', () => {
  it('iPhone et iPad déclarés', () => {
    expect(estAppareilApple('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 'iPhone', 5)).toBe(true);
    expect(estAppareilApple('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)', 'iPad', 5)).toBe(true);
  });
  it('iPad qui se présente comme un Mac : reconnu par l’écran tactile', () => {
    expect(estAppareilApple('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5)).toBe(true);
  });
  it('Mac sans écran tactile et Android : non', () => {
    expect(estAppareilApple('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0)).toBe(false);
    expect(estAppareilApple('Mozilla/5.0 (Linux; Android 15; Pixel 9)', 'Linux armv8l', 5)).toBe(false);
  });
});

describe('aide pour iPhone et iPad', () => {
  it('nomme les deux gestes de Safari', () => {
    expect(AIDE_IOS).toContain('Partager');
    expect(AIDE_IOS).toContain('Sur l’écran d’accueil');
  });
});
