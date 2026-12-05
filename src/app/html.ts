// Gabarit HTML qui échappe toute valeur interpolée, sauf celles marquées `brut`.

const BRUT = Symbol('brut');
export type Brut = { [BRUT]: true; html: string };

export function brut(html: string): Brut {
  return { [BRUT]: true, html };
}

function estBrut(x: unknown): x is Brut {
  return typeof x === 'object' && x !== null && BRUT in x;
}

export function echapper(texte: string): string {
  return texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

type Valeur = string | number | Brut | null | undefined | false | Valeur[];

function rendre(v: Valeur): string {
  if (v === null || v === undefined || v === false) return '';
  if (Array.isArray(v)) return v.map(rendre).join('');
  if (estBrut(v)) return v.html;
  return echapper(String(v));
}

export function html(morceaux: TemplateStringsArray, ...valeurs: Valeur[]): Brut {
  let sortie = '';
  morceaux.forEach((m, i) => {
    sortie += m;
    if (i < valeurs.length) sortie += rendre(valeurs[i] as Valeur);
  });
  return brut(sortie);
}
