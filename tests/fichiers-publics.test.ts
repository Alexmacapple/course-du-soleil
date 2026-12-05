import { describe, expect, it } from 'vitest';

// Sans robots.txt, le serveur rend la page d'accueil à cette adresse :
// Lighthouse et les robots d'indexation lisent alors du HTML.
const fichiers = import.meta.glob<string>('../public/robots.txt', { query: '?raw', import: 'default', eager: true });

describe('robots.txt', () => {
  const contenu = fichiers['../public/robots.txt'];

  it('existe dans public/, copié tel quel à la racine du site', () => {
    expect(contenu).toBeTypeOf('string');
  });

  it('ne contient que des directives valides, pas de HTML', () => {
    const lignes = (contenu ?? '').split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('#'));
    expect(lignes.length).toBeGreaterThan(0);
    for (const ligne of lignes) expect(ligne).toMatch(/^(User-agent|Allow|Disallow): ?\S*$/);
  });
});

// Même cause pour llms.txt : Lighthouse exige un titre de niveau 1 et des liens.
const llms = import.meta.glob<string>('../public/llms.txt', { query: '?raw', import: 'default', eager: true });

describe('llms.txt', () => {
  const contenu = llms['../public/llms.txt'] ?? '';

  it('commence par un titre Markdown de niveau 1', () => {
    expect(contenu.split('\n')[0]).toMatch(/^# \S/);
  });

  it('contient des liens Markdown, sans HTML', () => {
    expect(contenu).toMatch(/\[[^\]]+\]\([^)]+\)/);
    expect(contenu).not.toContain('<html');
  });
});
