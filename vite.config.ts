import { defineConfig } from 'vite';

// Chemins relatifs : l'application fonctionne sous n'importe quel sous-chemin (GitHub Pages).
// appType 'mpa' : le routage passe par le fragment (#/mois), le serveur local n'a donc pas à
// rendre la page d'accueil pour une adresse inconnue. Il répond 404, comme GitHub Pages :
// robots.txt, llms.txt ou ai-catalog.json absents ne sont plus lus comme du HTML.
export default defineConfig({ base: './', appType: 'mpa', build: { outDir: 'dist', emptyOutDir: true } });
