#!/usr/bin/env bash
# Test négatif : fausse l'angle ISNA (15° -> 14°) et vérifie que la suite
# échoue. Le fichier d'origine est toujours restauré, même en cas d'erreur.
# Code de sortie 0 = la suite a bien détecté le moteur faussé.
set -euo pipefail
cd "$(dirname "$0")/.."

cible="src/moteur/methodes.ts"
sauvegarde="$(mktemp)"
cp "$cible" "$sauvegarde"
trap 'cp "$sauvegarde" "$cible"; rm -f "$sauvegarde"' EXIT

perl -0pi -e "s/isna: \{ cle: 'isna', nom: 'ISNA \(Amérique du Nord\), 15° \/ 15°', angleFajr: 15, angleIsha: 15/isna: { cle: 'isna', nom: 'ISNA (Amérique du Nord), 15° \/ 15°', angleFajr: 14, angleIsha: 14/" "$cible"
if ! grep -q "angleFajr: 14, angleIsha: 14" "$cible"; then
  echo "ÉCHEC : la falsification n'a pas été appliquée" >&2
  exit 2
fi

journal="$(mktemp)"
if npx vitest run > "$journal" 2>&1; then
  echo "ÉCHEC : la suite passe avec un moteur faussé" >&2
  exit 1
fi
echo "OK : la suite échoue avec un moteur faussé à 14°"
grep -E "Tests " "$journal"
rm -f "$journal"
