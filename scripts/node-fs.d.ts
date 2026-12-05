// Seule fonction de Node utilisée par les scripts de mesure : déclarée ici
// pour que tsc les vérifie sans dépendre de @types/node.
declare module 'node:fs' {
  export function writeFileSync(chemin: string, donnees: string): void;
}
