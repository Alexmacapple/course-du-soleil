#!/usr/bin/env bash
# Test négatif : fausse l'angle ISNA (15° -> 14°) et vérifie que la suite
# échoue. Le fichier d'origine est toujours restauré, même en cas d'erreur.
# Code de sortie 0 = la suite a bien détecté le moteur faussé.
set -euo pipefail
cd "$(dirname "$0")/.."

cible="src/moteur/methodes.ts"
sauvegarde="$(mktemp)"
journal="$(mktemp)"
cp "$cible" "$sauvegarde"
trap 'cp "$sauvegarde" "$cible"; rm -f "$sauvegarde" "$journal"' EXIT

perl -0pi -e "s/isna: \{ cle: 'isna', nom: 'ISNA \(Amérique du Nord\), 15° \/ 15°', angleFajr: 15, angleIsha: 15/isna: { cle: 'isna', nom: 'ISNA (Amérique du Nord), 15° \/ 15°', angleFajr: 14, angleIsha: 14/" "$cible"
if ! grep -q "angleFajr: 14, angleIsha: 14" "$cible"; then
  echo "ÉCHEC : la falsification n'a pas été appliquée" >&2
  exit 2
fi

# Seuls des tests exécutés et en échec comptent comme détection : une panne
# de l'outillage (npx absent, erreur de configuration) n'en est pas une.
npx vitest run > "$journal" 2>&1 || true
bilan="$(grep -E '^ +Tests +' "$journal" || true)"
if [ -z "$bilan" ]; then
  echo "ERREUR : vitest n'a exécuté aucun test, détection impossible à établir" >&2
  tail -20 "$journal" >&2
  exit 2
fi
if ! printf '%s\n' "$bilan" | grep -Eq '[1-9][0-9]* failed'; then
  echo "ÉCHEC : la suite passe avec un moteur faussé" >&2
  echo "$bilan" >&2
  exit 1
fi
echo "OK : la suite échoue avec un moteur faussé à 14°"
echo "$bilan"
