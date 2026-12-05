// Écrit dist/sw.js après la construction : liste exhaustive des fichiers de
// dist/ à mettre en cache, et nom de cache dérivé de leur contenu (une
// nouvelle version remplace l'ancienne sans intervention).
//
// Usage (après vite build) : node scripts/generer-service-worker.mjs
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));

function lister(dossier) {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? lister(chemin) : [chemin];
  });
}

const fichiers = lister(dist)
  .map((f) => relative(dist, f).split('\\').join('/'))
  .filter((f) => f !== 'sw.js' && !f.endsWith('.DS_Store'))
  .sort();
const empreinte = createHash('sha256');
for (const f of fichiers) empreinte.update(f).update(readFileSync(join(dist, f)));
const version = empreinte.digest('hex').slice(0, 12);
const ressources = ['./', ...fichiers.map((f) => `./${f}`)];

const code = `// Généré par scripts/generer-service-worker.mjs : ne pas éditer.
const CACHE = 'course-du-soleil-${version}';
const RESSOURCES = ${JSON.stringify(ressources, null, 2)};

// Pas de skipWaiting : une nouvelle version attend la fermeture des onglets
// ouverts. Activée en cours de chargement, elle effacerait le cache de
// l'ancienne page, dont les fichiers (noms à empreinte) n'existent plus.
self.addEventListener('install', (evenement) => {
  // cache: 'reload' : on lit le serveur, pas le cache HTTP du navigateur, qui
  // pourrait rendre un index.html de la version précédente.
  evenement.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(RESSOURCES.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (evenement) => {
  evenement.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((c) => c.startsWith('course-du-soleil-') && c !== CACHE).map((c) => caches.delete(c)))).then(() => self.clients.claim()),
  );
});

// Cache d'abord : l'application ne fait aucune requête réseau une fois installée.
self.addEventListener('fetch', (evenement) => {
  if (evenement.request.method !== 'GET') return;
  const url = new URL(evenement.request.url);
  if (url.origin !== self.location.origin) return;
  evenement.respondWith(
    // ignoreVary : un script de module envoie un en-tête Origin absent de la
    // requête de mise en cache ; avec « Vary: Origin », il ne serait jamais trouvé.
    caches.match(evenement.request, { ignoreSearch: true, ignoreVary: true }).then((reponse) => {
      if (reponse) return reponse;
      if (evenement.request.mode !== 'navigate') return fetch(evenement.request);
      // Navigation absente du cache : la page d'accueil en cache, sinon le réseau.
      return caches.match('./index.html', { ignoreVary: true }).then((accueil) => accueil ?? fetch(evenement.request));
    }),
  );
});
`;
writeFileSync(join(dist, 'sw.js'), code);
console.log(`sw.js : ${ressources.length} ressources, cache course-du-soleil-${version}`);
