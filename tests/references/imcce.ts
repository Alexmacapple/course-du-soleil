// Lecture des réponses IMCCE enregistrées par scripts/recuperer-references-imcce.mjs.
import imcce from './imcce-2026.json';
import lieuxTest from './lieux-test.json';

export type LieuTest = (typeof lieuxTest.lieux)[number];
export type EvenementImcce = 'rising' | 'setting' | 'transit-sup' | 'dawn-nautical' | 'dusk-nautical' | 'dawn-astronomical' | 'dusk-astronomical';

type JourImcce = Record<string, unknown> & { date: string };

export const LIEUX: LieuTest[] = lieuxTest.lieux;
export const DATES: string[] = lieuxTest.dates.map((d) => d.date);

function versMs(jour: string, heure: string): number {
  const [h, m, s] = heure.split(':').map(Number) as [number, number, number];
  return Date.parse(`${jour}T00:00:00Z`) + ((h * 60 + m) * 60 + s) * 1000;
}

/** Tous les instants IMCCE d'un événement, sur les trois jours demandés (veille, jour, lendemain). */
export function instantsImcce(lieu: string, date: string, evenement: EvenementImcce): number[] {
  const appel = imcce.appels.find((a) => a.lieu === lieu && a.date === date);
  if (!appel) throw new Error(`Aucun appel IMCCE pour ${lieu} ${date}`);
  const jours = (appel.reponse as Record<string, JourImcce[]>)['11'] ?? [];
  const resultat: number[] = [];
  for (const jour of jours) {
    const valeurs = jour[evenement] as { hour: string }[] | null;
    for (const v of valeurs ?? []) resultat.push(versMs(jour.date, v.hour));
  }
  return resultat;
}

/** L'instant IMCCE le plus proche d'un instant donné, ou null s'il n'y en a aucun à moins de 12 h. */
export function plusProcheImcce(lieu: string, date: string, evenement: EvenementImcce, instant: number): number | null {
  let meilleur: number | null = null;
  for (const t of instantsImcce(lieu, date, evenement)) {
    if (Math.abs(t - instant) < 12 * 3_600_000 && (meilleur === null || Math.abs(t - instant) < Math.abs(meilleur - instant))) meilleur = t;
  }
  return meilleur;
}
