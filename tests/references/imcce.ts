// Lecture des réponses IMCCE enregistrées par scripts/recuperer-references-imcce.mjs.
// Le fichier imcce-2026.json n'est pas versionné : sa reproduction demande
// l'autorisation de l'IMCCE (docs/sources-et-licences.md). Sans lui, les
// tests IMCCE sont sautés ; `node scripts/recuperer-references-imcce.mjs` le
// régénère.
import lieuxTest from './lieux-test.json';

type FichierImcce = { appels: { lieu: string; date: string; reponse: unknown }[] };
const fichiers = import.meta.glob<FichierImcce>('./imcce-2026.json', { eager: true, import: 'default' });
const imcce: FichierImcce = fichiers['./imcce-2026.json'] ?? { appels: [] };

/** Vrai si les réponses IMCCE ont été régénérées localement. */
export const IMCCE_DISPONIBLE = imcce.appels.length > 0;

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

/** Passage au méridien IMCCE du jour `date` lui-même (pas de la veille ni du lendemain). */
export function transitImcce(lieu: string, date: string): number {
  const appel = imcce.appels.find((a) => a.lieu === lieu && a.date === date);
  const jour = ((appel?.reponse as Record<string, JourImcce[]>)?.['11'] ?? []).find((j) => j.date === date);
  const valeurs = (jour?.['transit-sup'] as { hour: string }[] | null) ?? [];
  if (valeurs.length !== 1) throw new Error(`Passage IMCCE introuvable pour ${lieu} ${date}`);
  return versMs(date, valeurs[0]!.hour);
}

/**
 * L'instant IMCCE le plus proche d'un instant donné, parmi ceux qui tombent à
 * moins de 12 h du passage au méridien IMCCE du jour demandé : un moteur
 * décalé d'un jour ne peut donc pas s'apparier avec la veille ou le lendemain.
 */
export function plusProcheImcce(lieu: string, date: string, evenement: EvenementImcce, instant: number): number | null {
  const midi = transitImcce(lieu, date);
  let meilleur: number | null = null;
  for (const t of instantsImcce(lieu, date, evenement)) {
    if (Math.abs(t - midi) >= 12 * 3_600_000) continue;
    if (meilleur === null || Math.abs(t - instant) < Math.abs(meilleur - instant)) meilleur = t;
  }
  return meilleur;
}
