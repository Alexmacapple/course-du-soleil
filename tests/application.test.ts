// Défauts de l'application relevés par le contre-audit (ShipGuard, zones z03
// et z04). Les écrans rendent une chaîne HTML : on la teste sans navigateur.
import { describe, expect, it } from 'vitest';

import { calculerHoraires } from '../src/moteur/horaires';
import { compteARebours, ecranAujourdhui, resumeReglages } from '../src/app/ecrans/aujourdhui';
import { ecranCalcul } from '../src/app/ecrans/calcul';
import { ecranComparaison } from '../src/app/ecrans/comparaison';
import { ecranMois } from '../src/app/ecrans/mois';
import { ecranReglages } from '../src/app/ecrans/reglages';
import { decisionMinuteur, estLieuParDefaut, LIEU_PAR_DEFAUT, lireEtat, dateSaisieValide, type Etat } from '../src/app/etat';
import { construireJour, fuseauLePlusProche, lireAjustement, lireNombreTexte, mentions, prochaineDepuis, rechercherCommunes, type Commune, type LieuNomme } from '../src/app/presentation';

const texte = (b: { html: string }) => b.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const oslo: LieuNomme = { nom: 'Oslo', latitude: 59.9139, longitude: 10.7522, altitude: 0, fuseau: 'Europe/Oslo' };
const paris: LieuNomme = { ...LIEU_PAR_DEFAUT };
const etat = (e: Partial<Etat> = {}): Etat => ({ lieu: paris, reglages: {}, nomsArabes: false, date: '2026-06-21', ...e });

describe('lecture de l’état stocké (z03-003, z03-004)', () => {
  it('lieu sans latitude : lieu par défaut, pas de boucle', () => {
    const e = lireEtat(JSON.stringify({ lieu: { nom: 'X', longitude: 2, altitude: 0, fuseau: 'Europe/Paris' } }));
    expect(e.lieu).toEqual(LIEU_PAR_DEFAUT);
  });
  it('fuseau inconnu : lieu par défaut', () => {
    expect(lireEtat(JSON.stringify({ lieu: { nom: 'X', latitude: 1, longitude: 2, altitude: 0, fuseau: 'Mars/Olympus' } })).lieu).toEqual(LIEU_PAR_DEFAUT);
  });
  it('réglages invalides écartés un par un, valides conservés', () => {
    const e = lireEtat(JSON.stringify({ reglages: { methode: 'inconnue', asr: 'hanafite', ajustementsMinutes: { fajr: 'abc', isha: 3, dhohr: 500 } } }));
    expect(e.reglages.methode).toBeUndefined();
    expect(e.reglages.asr).toBe('hanafite');
    expect(e.reglages.ajustementsMinutes).toEqual({ isha: 3 });
  });
  it('JSON illisible : valeurs par défaut', () => {
    expect(lireEtat('{oups').lieu).toEqual(LIEU_PAR_DEFAUT);
  });
  it('lieu valide conservé', () => {
    expect(lireEtat(JSON.stringify({ lieu: oslo })).lieu).toEqual(oslo);
  });
});

describe('note « lieu par défaut » (z03-009)', () => {
  it('reconnue après un aller-retour par le stockage', () => {
    expect(estLieuParDefaut(JSON.parse(JSON.stringify(LIEU_PAR_DEFAUT)))).toBe(true);
    expect(estLieuParDefaut(oslo)).toBe(false);
  });
});

describe('minuteur de l’écran Aujourd’hui (z03-001, z03-002, z04-007)', () => {
  it('passage de minuit : on suit le nouveau jour', () => {
    expect(decisionMinuteur({ dateAffichee: '2026-06-21', jourAuRendu: '2026-06-21', jourCourant: '2026-06-22', prochaineAuRendu: null, prochaineCourante: 'fajr' })).toEqual({ action: 'rendre', date: '2026-06-22' });
  });
  it('jour consulté autre qu’aujourd’hui : on ne le change pas à minuit', () => {
    expect(decisionMinuteur({ dateAffichee: '2026-07-01', jourAuRendu: '2026-06-21', jourCourant: '2026-06-22', prochaineAuRendu: null, prochaineCourante: 'fajr' }).action).toBe('rien');
  });
  it('prière passée : la liste est rendue de nouveau', () => {
    expect(decisionMinuteur({ dateAffichee: '2026-06-21', jourAuRendu: '2026-06-21', jourCourant: '2026-06-21', prochaineAuRendu: 'asr', prochaineCourante: 'maghrib' })).toEqual({ action: 'rendre', date: '2026-06-21' });
  });
  it('rien de changé : seul le texte du compte à rebours', () => {
    expect(decisionMinuteur({ dateAffichee: '2026-06-21', jourAuRendu: '2026-06-21', jourCourant: '2026-06-21', prochaineAuRendu: 'asr', prochaineCourante: 'asr' }).action).toBe('texte');
  });
});

describe('saisies (z03-010, z03-013, z04-006)', () => {
  it('nombres : décimal français et signe moins typographique, ni hexadécimal ni exposant', () => {
    expect(lireNombreTexte('−12,5')).toBe(-12.5);
    expect(lireNombreTexte(' 48.85 ')).toBe(48.85);
    expect(lireNombreTexte('0x2F')).toBeNaN();
    expect(lireNombreTexte('1e2')).toBeNaN();
    expect(lireNombreTexte('')).toBeNull();
  });
  it('ajustement : entier de −60 à 60, sinon invalide', () => {
    expect(lireAjustement('3')).toBe(3);
    expect(lireAjustement('-60')).toBe(-60);
    expect(lireAjustement('90')).toBeNull();
    expect(lireAjustement('2.5')).toBeNull();
    expect(lireAjustement('abc')).toBeNull();
    expect(lireAjustement('')).toBe(0);
  });
  it('date saisie : années 1900 à 2199 seulement (saisie de l’année en cours)', () => {
    expect(dateSaisieValide('2026-06-21')).toBe(true);
    expect(dateSaisieValide('0002-06-21')).toBe(false);
    expect(dateSaisieValide('0202-06-21')).toBe(false);
    expect(dateSaisieValide('2026-02-30')).toBe(false);
  });
});

describe('recherche et fuseau (z03-006, z03-008)', () => {
  const communes: Commune[] = [
    ['Œuilly', '02566', '02', '02160', 49.43, 3.69, 100, 'Europe/Paris'],
    ['Paris', '75056', '75', '75001', 48.8564, 2.3525, 35, 'Europe/Paris'],
    ['Nouméa', '98818', '988', '98800', -22.2758, 166.458, 0, 'Pacific/Noumea'],
  ] as unknown as Commune[];
  it('« oeuilly » trouve Œuilly', () => {
    expect(rechercherCommunes(communes, 'oeuilly').map((c) => c[0])).toEqual(['Œuilly']);
  });
  it('fuseau proposé : celui de la commune la plus proche', () => {
    expect(fuseauLePlusProche(communes, 48.9, 2.3)).toBe('Europe/Paris');
    expect(fuseauLePlusProche(communes, -22, 166)).toBe('Pacific/Noumea');
  });
  it('aucune commune à moins de 300 km : pas de proposition', () => {
    expect(fuseauLePlusProche(communes, 40.4, -3.7)).toBeNull();
  });
});

describe('libellés de la règle de haute latitude (z04-002, z04-003, z04-011)', () => {
  it('le résumé donne les angles de la méthode choisie', () => {
    const t = texte(resumeReglages(etat({ reglages: { methode: 'mwl' } })));
    expect(t).not.toContain('15°');
    expect(t).toContain('18/60');
    expect(t).toContain('17/60');
  });
  it('le mode plafond est le mode par défaut, coché et signalé comme tel', () => {
    const h = ecranReglages(etat()).html;
    expect(h).toMatch(/value="plafond"[^>]*checked/);
    expect(h).not.toMatch(/value="si-inexistant"[^>]*checked/);
    expect(texte(ecranReglages(etat()))).toMatch(/PrayTimes\) \(par défaut\)/);
  });
  it('r1-z04-009 : le choix d’application est désactivé avec la latitude la plus proche, actif sinon', () => {
    const groupe = /<fieldset[^>]*data-groupe="applicationHauteLatitude"[^>]*>/;
    expect(ecranReglages(etat({ reglages: { regleHauteLatitude: 'latitude-proche' } })).html.match(groupe)?.[0]).toContain(' disabled');
    expect(ecranReglages(etat()).html.match(groupe)?.[0]).not.toContain('disabled');
  });
  it('l’aide du mode plafond n’avance pas un chiffre propre à ISNA', () => {
    expect(texte(ecranReglages(etat()))).not.toContain('28 minutes');
  });
  it('mode plafond : l’explication de la portion de nuit ne dit pas « n’existe pas »', () => {
    const t = texte(ecranCalcul(etat({ lieu: oslo, date: '2026-04-20', reglages: { applicationHauteLatitude: 'plafond' } }), 'isha', 'Europe/Oslo'));
    const jour = calculerHoraires(oslo, '2026-04-20', { applicationHauteLatitude: 'plafond' });
    expect(jour.horaires.isha.statut).toBe('estime');
    expect(t).not.toContain('quand l’horaire astronomique n’existe pas');
  });
});

describe('tableaux sans défilement horizontal, lisibles empilés sur mobile', () => {
  for (const [nom, rendu, colonnes] of [
    ['Mois', () => ecranMois(etat()).html, 7],
    ['Comparaison', () => ecranComparaison(etat()).html, 4],
  ] as const) {
    it(`${nom} : plus de zone de défilement, rôles de tableau explicites`, () => {
      const h = rendu();
      expect(h).not.toContain('defilement-tableau');
      expect(h).toMatch(/<table[^>]*role="table"/);
      expect(h).toMatch(/<th[^>]*scope="col"[^>]*role="columnheader"/);
      expect(h).toMatch(/<th[^>]*scope="row"[^>]*role="rowheader"/);
      expect(h).toMatch(/<td role="cell">/);
    });
    it(`${nom} : chaque cellule porte son nom de colonne, caché aux lecteurs d’écran`, () => {
      const h = rendu();
      const premiereLigne = h.split('<tbody')[1]!.split('</tr>')[0]!;
      expect(premiereLigne.match(/<span class="nom-colonne" aria-hidden="true">/g)).toHaveLength(colonnes);
    });
  }
});

describe('écran Mois (z04-001, z04-004, z04-014, z04-015)', () => {
  it('plafond à Paris en juin : la note n’affirme pas que l’angle n’est pas atteint', () => {
    const t = texte(ecranMois(etat({ reglages: { applicationHauteLatitude: 'plafond' } })));
    expect(t).toContain('estimé');
    expect(t).not.toContain('n’atteint pas l’angle');
  });
  it('ajustements signalés', () => {
    expect(texte(ecranMois(etat({ reglages: { ajustementsMinutes: { fajr: 3 } } })))).toContain('Fajr + 3 min');
  });
  it('jour choisi signalé autrement que par la couleur', () => {
    expect(ecranMois(etat()).html).toMatch(/aria-current="date"/);
    expect(texte(ecranMois(etat()))).toContain('jour choisi');
  });
  it('altitude inconnue signalée', () => {
    expect(texte(ecranMois(etat({ lieu: { ...paris, altitudeInconnue: true, altitude: 0 } })))).toContain('Altitude inconnue');
  });
});

describe('comparaison (z04-004, z04-010)', () => {
  it('Isha estimé marqué dans le paragraphe du mode', () => {
    const t = texte(ecranComparaison(etat({ lieu: oslo, date: '2026-06-21' })));
    const paragraphe = t.slice(t.indexOf('Application de la règle'));
    expect(paragraphe).toContain('estimé');
  });
  it('ajustements signalés', () => {
    expect(texte(ecranComparaison(etat({ reglages: { ajustementsMinutes: { isha: -2 } } })))).toContain('Isha − 2 min');
  });
});

describe('écran Calcul (z04-012, z04-013, z04-017)', () => {
  it('l’instant estimé reçoit l’explication de la règle, pas celle du calcul', () => {
    const h = calculerHoraires(oslo, '2026-06-21').horaires.isha;
    expect(h.etapes.some((e) => e.cle === 'instantCalculeEstime')).toBe(true);
    expect(texte(ecranCalcul(etat({ lieu: oslo }), 'isha', 'Europe/Oslo'))).toContain('Résultat de la règle de haute latitude');
  });
  it('facteur d’ombre entier affiché sans décimales', () => {
    expect(texte(ecranCalcul(etat(), 'asr', 'Europe/Paris'))).toMatch(/Facteur d’ombre k : 1 /);
  });
  it('horaire ajusté : pas présenté comme « horaire astronomique » seul', () => {
    const t = texte(ecranCalcul(etat({ reglages: { ajustementsMinutes: { maghrib: 3 } } }), 'maghrib', 'Europe/Paris'));
    expect(t).not.toContain('(horaire astronomique).');
    expect(t).toContain('ajusté');
  });
});

describe('écran Aujourd’hui (z04-008, z04-016)', () => {
  it('horaire tombant après minuit : « le lendemain »', () => {
    const tromso: LieuNomme = { nom: 'Tromsø', latitude: 69.6492, longitude: 18.9553, altitude: 0, fuseau: 'Europe/Oslo' };
    const jour = calculerHoraires(tromso, '2026-07-25');
    expect(new Date(jour.horaires.isha.arrondi).getUTCDate()).not.toBe(24);
    const m = mentions(jour.horaires.milieuNuit, jour);
    expect(m.join(' ')).toContain('le lendemain');
  });
  it('compte à rebours arrondi vers le haut : jamais « dans 0 min » avant l’heure', () => {
    const e = etat();
    const asr = calculerHoraires(paris, '2026-06-21').horaires.asr.arrondi;
    expect(compteARebours(e, asr - 20_000, 'Europe/Paris')).toContain('dans 1 min');
  });
  it('l’écran se rend avec un lieu valide', () => {
    expect(ecranAujourdhui(etat(), Date.UTC(2026, 5, 21, 10), true, 'Europe/Paris').html).toContain('Prochaine prière');
  });
});

describe('constats propres au contre-audit Fable', () => {
  it('I3 : à 0 h 05 le 21 juin à Paris, la prochaine prière est l’Isha de la veille', () => {
    // Mode « si-inexistant » : l'Isha astronomique de juin tombe après minuit (en mode plafond, avant).
    const reglages = { applicationHauteLatitude: 'si-inexistant' } as const;
    const isha20 = calculerHoraires(paris, '2026-06-20', reglages).horaires.isha.arrondi;
    const maintenant = Date.UTC(2026, 5, 20, 22, 5);
    expect(isha20).toBeGreaterThan(maintenant);
    const p = prochaineDepuis(paris, '2026-06-21', reglages, maintenant);
    expect(p).toEqual({ cle: 'isha', instant: isha20, veille: true });
    expect(compteARebours(etat({ date: '2026-06-21', reglages }), maintenant, 'Europe/Paris')).toContain('Isha de la veille');
  });
  it('I3 : en journée, prochaine prière du jour', () => {
    const p = prochaineDepuis(paris, '2026-06-21', {}, Date.UTC(2026, 5, 21, 10));
    expect(p?.cle).toBe('dhohr');
    expect(p?.veille).toBe(false);
  });
  it('M3 : « St Denis » et « Ste Marie » trouvent les communes en Saint et Sainte', () => {
    const communes = [
      ['Saint-Denis', '93066', '93', '93200', 48.93, 2.35, 30, 'Europe/Paris'],
      ['Sainte-Marie', '97418', '974', '97438', -20.9, 55.55, 20, 'Indian/Reunion'],
      ['Stenay', '55502', '55', '55700', 49.49, 5.19, 170, 'Europe/Paris'],
    ] as unknown as Commune[];
    expect(rechercherCommunes(communes, 'St Denis').map((c) => c[0])).toEqual(['Saint-Denis']);
    expect(rechercherCommunes(communes, 'ste marie').map((c) => c[0])).toEqual(['Sainte-Marie']);
    expect(rechercherCommunes(communes, 'sten').map((c) => c[0])).toEqual(['Stenay']);
  });
  it('M5 : l’heure de l’appareil précise le jour quand il diffère', () => {
    const noumea: LieuNomme = { nom: 'Nouméa', latitude: -22.2758, longitude: 166.458, altitude: 0, fuseau: 'Pacific/Noumea' };
    const fajr = construireJour(noumea, '2026-06-21', {}, 'Europe/Paris').lignes.find((l) => l.cle === 'fajr');
    expect(fajr?.heureAppareil).toMatch(/la veille$/);
  });
  it('M6 : Isha d’Umm al-Qura à 90 min du Maghrib affiché, altitude comprise', () => {
    const tignes: LieuNomme = { nom: 'Tignes', latitude: 45.4683, longitude: 6.9056, altitude: 2094, fuseau: 'Europe/Paris' };
    const h = calculerHoraires(tignes, '2026-12-05', { methode: 'umm-al-qura' }).horaires;
    expect(h.isha.instant - h.maghrib.instant).toBe(90 * 60_000);
  });
});

describe('fuseau sans commune proche (B3 Fable)', () => {
  it('aucun fuseau présélectionné, choix obligatoire', async () => {
    const { optionsFuseaux } = await import('../src/app/ecrans/reglages');
    const h = optionsFuseaux(-3.7, '', null).html;
    expect(h.startsWith('<option value="" selected>')).toBe(true);
    expect((h.match(/ selected/g) ?? []).length).toBe(1);
  });
  it('commune proche (Jersey, Londres) : son fuseau proposé en tête, jamais présélectionné', async () => {
    const { optionsFuseaux } = await import('../src/app/ecrans/reglages');
    const h = optionsFuseaux(-2.1, '', 'Europe/Paris').html;
    expect(h.startsWith('<option value="" selected>')).toBe(true);
    expect(h).toMatch(/^<option value="" selected>[^<]*<\/option><option value="Europe\/Paris">Europe\/Paris \(fuseau de la commune française la plus proche\)<\/option>/);
    expect((h.match(/ selected/g) ?? []).length).toBe(1);
  });
  it('choix fait par la personne : gardé sélectionné', async () => {
    const { optionsFuseaux } = await import('../src/app/ecrans/reglages');
    const h = optionsFuseaux(-0.1, 'Europe/London', 'Europe/Paris').html;
    expect(h).toContain('<option value="Europe/London" selected>');
    expect(h).not.toContain('<option value="" selected>');
  });
  it('état stocké : altitude négative refusée', () => {
    expect(lireEtat(JSON.stringify({ lieu: { nom: 'X', latitude: 1, longitude: 2, altitude: -5, fuseau: 'Europe/Paris' } })).lieu).toEqual(LIEU_PAR_DEFAUT);
  });
  it('état stocké : avance de l’Imsak hors de 0 à 60 refusée', () => {
    const defaut = lireEtat('{}').reglages.imsakMinutes;
    expect(lireEtat(JSON.stringify({ reglages: { imsakMinutes: 600 } })).reglages.imsakMinutes).toBe(defaut);
    expect(lireEtat(JSON.stringify({ reglages: { imsakMinutes: 61 } })).reglages.imsakMinutes).toBe(defaut);
    expect(lireEtat(JSON.stringify({ reglages: { imsakMinutes: 60 } })).reglages.imsakMinutes).toBe(60);
  });
});

describe('minuteur : jour consulté qui devient aujourd’hui (vérification indépendante)', () => {
  it('on regardait demain ; à minuit, demain devient aujourd’hui : nouveau rendu pour le bandeau', () => {
    expect(decisionMinuteur({ dateAffichee: '2026-06-21', jourAuRendu: '2026-06-20', jourCourant: '2026-06-21', prochaineAuRendu: null, prochaineCourante: 'fajr' })).toEqual({ action: 'rendre', date: '2026-06-21' });
  });
  it('on regardait un autre jour : rien ne change à minuit', () => {
    expect(decisionMinuteur({ dateAffichee: '2026-07-14', jourAuRendu: '2026-06-20', jourCourant: '2026-06-21', prochaineAuRendu: null, prochaineCourante: null })).toEqual({ action: 'rien', date: '2026-07-14' });
  });
});
