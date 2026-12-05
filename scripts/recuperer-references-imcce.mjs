// Récupère les éphémérides solaires de l'IMCCE (service Miriade rts) pour chaque
// lieu et chaque date de tests/references/lieux-test.json, et enregistre la
// requête, la date d'appel et la réponse brute. Aucune valeur n'est saisie à la main.
//
// Données : IMCCE, Observatoire de Paris, service Miriade. Leurs conditions de
// réutilisation n'ont pas été vérifiées : à confirmer avant de publier le
// dépôt (voir docs/sources-et-licences.md).
//
// Usage : node scripts/recuperer-references-imcce.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const BASE = 'https://ssp.imcce.fr/webservices/miriade/api/rts.php';
const racine = new URL('../tests/references/', import.meta.url);
const { lieux, dates } = JSON.parse(await readFile(new URL('lieux-test.json', racine), 'utf8'));

// La date demandée à l'IMCCE est une date UTC. Pour un lieu très à l'est
// (Nouméa), le jour civil local commence la veille en UTC : on demande donc
// trois jours (veille, jour, lendemain) et le test choisit l'événement voulu.
function veille(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

const sortie = { source: BASE, convention: 'UTC (tz=0), centre du Soleil, réfraction IMCCE', appels: [] };
for (const lieu of lieux) {
  for (const { date } of dates) {
    const signe = lieu.latitude >= 0 ? '%2B' : '';
    const params = [
      '-body=11',
      `-ep=${veille(date)}`,
      '-nbd=3',
      `-observer=${lieu.longitude}%20${signe}${lieu.latitude}%200`,
      '-tz=0',
      '-twilight=1',
      '-mime=json',
      '-extrap=1',
      '-fmt=timerep:sexagesimal,time:second',
      '-from=course-du-soleil',
    ];
    const url = `${BASE}?${params.join('&')}`;
    const reponse = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    const brut = await reponse.text();
    if (!reponse.ok) throw new Error(`IMCCE ${reponse.status} pour ${lieu.id} ${date} : ${brut}`);
    sortie.appels.push({ lieu: lieu.id, date, url, appeleLe: new Date().toISOString(), http: reponse.status, reponse: JSON.parse(brut) });
    await new Promise((r) => setTimeout(r, 300));
  }
}
await mkdir(racine, { recursive: true });
await writeFile(new URL('imcce-2026.json', racine), JSON.stringify(sortie, null, 1) + '\n');
console.log(`${sortie.appels.length} appels enregistrés dans tests/references/imcce-2026.json`);
