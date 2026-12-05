# Rapport de validation du moteur (goal 1)

Date : 2026-12-05. Périmètre : `src/moteur/`, contre l'IMCCE et adhan-js, sur 7 lieux et 6 dates de 2026 (`tests/references/lieux-test.json`).

## Verdict

**Accepté.** Le moteur tient ± 1 minute partout, avec une large marge : écart maximal de 6,8 s contre l'IMCCE et de 6,5 s contre adhan-js. Aucune combinaison lieu, date et horaire ne sort de la tolérance. Un choix reste à trancher par Alex (voir « Décision attendue »).

## Preuves

- Suite complète : `npx vitest run`, 570 tests passés, code de sortie 0. `npx tsc --noEmit` : code de sortie 0.
- Test négatif : `scripts/test-negatif.sh` fausse l'angle ISNA à 14°. La suite échoue alors sur 82 tests, et le script sort en 0 (falsification détectée). Le fichier faussé est restauré à l'identique, empreinte MD5 vérifiée.
- Matrice lieu × date × contrôle : `docs/mesures/matrice-validation.csv` (546 lignes : moteur, référence, écart en secondes, statut). Elle contient les heures de l'IMCCE : hors dépôt public, régénérée en local par `scripts/matrice-validation.mesure.ts` (voir `docs/sources-et-licences.md`).
- Synthèse chiffrée : `docs/mesures/synthese-validation.txt`, régénérée par `npx vitest run --config vitest.mesures.config.ts`.

Les chiffres :

- IMCCE : 280 comparaisons (lever, passage au méridien, coucher, aube et crépuscule à 12° et 18°), écart maximal de 6,8 s, moyen de 1,4 s.
- adhan-js : 210 comparaisons (Fajr, Chourouq, Dhohr, Maghrib, Isha), écart maximal de 6,5 s, moyen de 1,3 s.
- Existence : les 14 événements inexistants dans le moteur (Tromsø en été et en hiver, nuit trop claire à Paris et Dunkerque au solstice) sont aussi absents chez l'IMCCE, et le test vérifie cette concordance.
- Tromsø, aux deux solstices : tous les horaires sont finis, marqués estimés (règle polaire, latitude de substitution) ; seul Dhohr reste astronomique. Testé.

## Références

- L'IMCCE (service Miriade `rts`) répond pour 2026, alors que sa documentation annonce une plage qui s'arrête au 2024-12-31. Les 42 réponses brutes sont enregistrées avec leur URL et leur date d'appel dans `tests/references/imcce-2026.json` (script `scripts/recuperer-references-imcce.mjs`). Ce fichier n'est plus versionné depuis le 2026-12-05 (conditions de l'IMCCE) : le régénérer avec le script.
- adhan-js 4.4.6 sert de témoin, en dépendance de développement seulement.

## Écarts de convention, mesurés et expliqués

### Lever et coucher : centre du Soleil contre bord supérieur

À ses instants de lever et de coucher, l'IMCCE place le centre du Soleil à −36,6′ : la réfraction seule, sans le demi-diamètre (`docs/mesures/altitude-aux-instants-imcce.txt`, hors dépôt public, régénéré par `scripts/altitude-aux-instants-imcce.mesure.ts`). Comparer le moteur à −50′ (bord supérieur) donne jusqu'à 193 s d'écart, et à −52,6′ jusqu'à 229 s (`docs/mesures/convention-horizon.txt`).

Décision : le test IMCCE compare le moteur à la même définition (−36,6′), ce qui valide le calcul. Chourouq et Maghrib gardent −50′, le bord supérieur, convention des horaires de prière, de Meeus et d'adhan-js. Chourouq et Maghrib sont donc plus tôt et plus tard que le « lever » et le « coucher » de l'IMCCE, de 1 à 3 minutes selon la latitude.

### Dhohr : adhan-js ajoute une minute

La méthode NorthAmerica d'adhan-js ajoute d'office 1 minute à Dhohr (`methodAdjustments.dhuhr = 1`). Le témoin la neutralise, car le moteur n'ajoute aucune marge par défaut (Q6).

### Asr : instant de la déclinaison

adhan-js calcule l'ombre avec la déclinaison de 0 h UT ; le moteur avec celle du passage au méridien, conformément à la définition (« ombre de midi »). L'écart atteint 250 s à Tromsø le 25 octobre. Recalculé avec la convention d'adhan-js, il tombe à 11,5 s au plus (`docs/mesures/asr-declinaison.txt`).

Le test adhan compare donc l'Asr dans la convention d'adhan-js. Un test indépendant vérifie la définition : à l'instant de l'Asr, l'altitude recalculée par le temps sidéral donne un rapport ombre/hauteur égal à k + tan|φ − δ midi| à 0,005 près (environ 5 s), pour l'école chafiite comme pour l'école hanafite.

### Nuit utilisée pour Fajr

Le moteur prend la nuit que Fajr termine (veille → jour) ; adhan-js prend la nuit suivante. Le réglage `nuitPourFajr` permet de comparer. Impact mesuré sur les 42 cas : au plus 3 s (Tromsø, 21 juin).

## Décision attendue d'Alex

Ta décision Q4 dit : la règle de haute latitude s'applique **quand l'horaire n'existe pas** (mode `si-inexistant`, réglage par défaut actuel). adhan-js et PrayTimes l'appliquent aussi **quand l'horaire existe mais tombe au-delà de la limite** (mode `plafond`). Avec 15° et un quart de nuit, l'écart est le suivant :

- Paris, 21 juin : en mode plafond, Fajr 28 min plus tard et Isha 28 min plus tôt ;
- Dunkerque, 21 juin : 71 min plus tard et 71 min plus tôt ;
- Tromsø, 29 mars : 54 min et 62 min.

Les deux modes sont codés et testés. Décision d'Alex du 2026-12-05 : la valeur par défaut est `plafond` (voir `contraintes.md`).

## Limites

- ΔT est fixé à 69 s (valeur 2026). Son effet est inférieur à la seconde sur les horaires pour les années proches. Au-delà de 2035, le réévaluer.
- La validation couvre 2026 et 7 lieux. Hors de ces cas, la justesse est déduite de la méthode, pas mesurée.
- L'angle de 15° n'a pas de référence IMCCE, qui publie 6°, 12° et 18°. Le mécanisme des angles est validé à 12° et 18° contre l'IMCCE, et 15° contre adhan-js.
- La règle de 120 min du Ramadan (Umm al-Qura) n'est pas implémentée : le calendrier hégirien est hors périmètre.
