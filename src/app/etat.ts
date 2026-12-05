// État de l'application, conservé dans le stockage local de l'appareil.

import { type Reglages } from '../moteur/horaires';
import { dateDansFuseau, type LieuNomme } from './presentation';

export type Etat = {
  lieu: LieuNomme;
  reglages: Partial<Reglages>;
  nomsArabes: boolean;
  /** Jour consulté (non conservé) : par défaut, aujourd'hui dans le fuseau du lieu. */
  date: string;
};

const CLE = 'horaires-priere:v1';

export const LIEU_PAR_DEFAUT: LieuNomme = {
  nom: 'Paris',
  detail: '75001, département 75',
  latitude: 48.8564,
  longitude: 2.3525,
  altitude: 35,
  fuseau: 'Europe/Paris',
};

export function aujourdhui(lieu: LieuNomme): string {
  return dateDansFuseau(Date.now(), lieu.fuseau);
}

export function chargerEtat(): Etat {
  try {
    const brut = localStorage.getItem(CLE);
    if (brut) {
      const lu = JSON.parse(brut) as Partial<Etat>;
      const lieu = lu.lieu ?? LIEU_PAR_DEFAUT;
      return { lieu, reglages: lu.reglages ?? {}, nomsArabes: lu.nomsArabes ?? false, date: aujourdhui(lieu) };
    }
  } catch {
    // Stockage indisponible ou illisible : on repart des valeurs par défaut.
  }
  return { lieu: LIEU_PAR_DEFAUT, reglages: {}, nomsArabes: false, date: aujourdhui(LIEU_PAR_DEFAUT) };
}

export function enregistrerEtat(etat: Etat): void {
  try {
    localStorage.setItem(CLE, JSON.stringify({ lieu: etat.lieu, reglages: etat.reglages, nomsArabes: etat.nomsArabes }));
  } catch {
    // Navigation privée ou quota : les réglages restent valables pour la session.
  }
}

export function decalerDate(date: string, jours: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

export function formaterDateLongue(date: string): string {
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}
