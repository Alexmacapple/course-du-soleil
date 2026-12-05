import { defineConfig } from 'vite';

// Chemins relatifs : l'application fonctionne sous n'importe quel sous-chemin (GitHub Pages).
export default defineConfig({ base: './', build: { outDir: 'dist', emptyOutDir: true } });
