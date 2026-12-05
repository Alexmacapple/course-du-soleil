// État de l'application, conservé dans le stockage local de l'appareil.

import { CLES_HORAIRES, type CleHoraire, type Reglages } from '../moteur/horaires';
import { METHODES } from '../moteur/methodes';
import { dateDansFuseau, type LieuNomme } from './presentation';

export type Etat = {
  lieu: LieuNomme;
  reglages: Partial<Reglages>;
  nomsArabes: boolean;
  /** Jour consulté (non conservé) : par défaut, aujourd'hui dans le fuseau du lieu. */
  date: string;
};

const CLE = 'course-du-soleil:v1';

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

function fuseauValide(f: unknown): f is string {
  if (typeof f !== 'string') return false;
  try {
    new Intl.DateTimeFormat('fr-FR', { timeZone: f });
    return true;
  } catch {
    return false;
  }
}

const fini = (x: unknown, borne: number): x is number => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= borne;

/** Lieu stocké, ou null s'il ne permet pas de calculer (coordonnées, altitude ou fuseau invalides). */
function lireLieu(x: unknown): LieuNomme | null {
  if (typeof x !== 'object' || x === null) return null;
  const l = x as Record<string, unknown>;
  if (!fini(l.latitude, 90) || !fini(l.longitude, 180) || !fini(l.altitude, 9000) || l.altitude < 0 || !fuseauValide(l.fuseau) || typeof l.nom !== 'string') return null;
  return {
    nom: l.nom,
    latitude: l.latitude,
    longitude: l.longitude,
    altitude: l.altitude,
    fuseau: l.fuseau,
    ...(typeof l.detail === 'string' ? { detail: l.detail } : {}),
    ...(l.altitudeInconnue === true ? { altitudeInconnue: true } : {}),
  };
}

const VALEURS: { [K in Exclude<keyof Reglages, 'imsakMinutes' | 'ajustementsMinutes'>]: readonly string[] } = {
  methode: Object.keys(METHODES),
  asr: ['chafiite', 'hanafite'],
  regleHauteLatitude: ['angle', 'milieu-nuit', 'septieme', 'latitude-proche'],
  applicationHauteLatitude: ['si-inexistant', 'plafond'],
  nuitPourFajr: ['precedente', 'suivante'],
};

/** Réglages stockés : chaque valeur invalide est écartée seule, les autres sont gardées. */
function lireReglages(x: unknown): Partial<Reglages> {
  if (typeof x !== 'object' || x === null) return {};
  const brut = x as Record<string, unknown>;
  const r: Record<string, unknown> = {};
  for (const [cle, permises] of Object.entries(VALEURS)) {
    if (typeof brut[cle] === 'string' && permises.includes(brut[cle] as string)) r[cle] = brut[cle];
  }
  if (Number.isInteger(brut.imsakMinutes) && (brut.imsakMinutes as number) >= 0 && (brut.imsakMinutes as number) <= 60) r.imsakMinutes = brut.imsakMinutes;
  if (typeof brut.ajustementsMinutes === 'object' && brut.ajustementsMinutes !== null) {
    const a: Partial<Record<CleHoraire, number>> = {};
    for (const [cle, v] of Object.entries(brut.ajustementsMinutes as Record<string, unknown>)) {
      if ((CLES_HORAIRES as readonly string[]).includes(cle) && Number.isInteger(v) && Math.abs(v as number) <= 60) a[cle as CleHoraire] = v as number;
    }
    r.ajustementsMinutes = a;
  }
  return r as Partial<Reglages>;
}

/** État à partir du texte stocké ; tout ce qui est illisible revient à sa valeur par défaut. */
export function lireEtat(brut: string | null): Etat {
  let lu: Record<string, unknown> = {};
  try {
    const x: unknown = brut ? JSON.parse(brut) : {};
    if (typeof x === 'object' && x !== null) lu = x as Record<string, unknown>;
  } catch {
    // Texte illisible : valeurs par défaut.
  }
  const lieu = lireLieu(lu.lieu) ?? LIEU_PAR_DEFAUT;
  return { lieu, reglages: lireReglages(lu.reglages), nomsArabes: lu.nomsArabes === true, date: aujourdhui(lieu) };
}

export function chargerEtat(): Etat {
  try {
    return lireEtat(localStorage.getItem(CLE));
  } catch {
    // Stockage indisponible : valeurs par défaut.
    return lireEtat(null);
  }
}

export function estLieuParDefaut(lieu: LieuNomme): boolean {
  return lieu.nom === LIEU_PAR_DEFAUT.nom && lieu.latitude === LIEU_PAR_DEFAUT.latitude && lieu.longitude === LIEU_PAR_DEFAUT.longitude && lieu.fuseau === LIEU_PAR_DEFAUT.fuseau;
}

export type EntreeMinuteur = {
  /** Jour affiché par l'écran. */
  dateAffichee: string;
  /** Jour du lieu au moment du dernier rendu. */
  jourAuRendu: string;
  /** Jour du lieu maintenant. */
  jourCourant: string;
  /** Prochaine prière au dernier rendu et maintenant (clé, éventuellement suffixée « :veille »). */
  prochaineAuRendu: string | null;
  prochaineCourante: string | null;
};

/**
 * Ce que fait le minuteur de l'écran Aujourd'hui : suivre le nouveau jour à
 * minuit si l'écran montrait le jour courant, rendre de nouveau la liste
 * quand la prochaine prière change, sinon mettre à jour le seul texte.
 */
export function decisionMinuteur(e: EntreeMinuteur): { action: 'rien' | 'texte' | 'rendre'; date: string } {
  const suivaitAujourdhui = e.dateAffichee === e.jourAuRendu;
  if (e.jourCourant !== e.jourAuRendu) {
    if (suivaitAujourdhui) return { action: 'rendre', date: e.jourCourant };
    // Le jour consulté (demain) devient aujourd'hui : le bandeau doit apparaître.
    return e.dateAffichee === e.jourCourant ? { action: 'rendre', date: e.dateAffichee } : { action: 'rien', date: e.dateAffichee };
  }
  if (!suivaitAujourdhui) return { action: 'rien', date: e.dateAffichee };
  if (e.prochaineCourante !== e.prochaineAuRendu) return { action: 'rendre', date: e.dateAffichee };
  return { action: 'texte', date: e.dateAffichee };
}

/**
 * Date saisie dans le champ : réelle et d'une année de 1900 à 2199. Pendant la
 * frappe de l'année, le navigateur produit 0002, 0020, 0202 : on attend la
 * valeur complète au lieu de recréer le champ à chaque chiffre.
 */
export function dateSaisieValide(valeur: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valeur);
  if (!m) return false;
  const annee = Number(m[1]);
  if (annee < 1900 || annee > 2199) return false;
  const d = new Date(`${valeur}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === valeur;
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
