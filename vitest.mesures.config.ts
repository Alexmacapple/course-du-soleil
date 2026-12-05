import { defineConfig } from 'vitest/config';

// Mesures chiffrées qui alimentent docs/rapport-validation-moteur.md (pas des tests).
export default defineConfig({ test: { include: ['scripts/**/*.mesure.ts'] } });
