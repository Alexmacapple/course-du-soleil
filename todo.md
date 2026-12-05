# À faire : horaires-priere

## Cadrage

- [x] Entretien de cadrage (Q1 à Q20), 2026-12-05 : voir `contraintes.md`
- [x] Vérification des angles et règles sur sources : `docs/sources-methodes-calcul.md`
- [x] Goals rédigés : `goals/goal-01-moteur.md`, `goals/goal-02-application.md`

## Goal 1 : moteur (accepté le 2026-12-05)

- [x] API `rts` de l'IMCCE testée pour 2026 : elle répond
- [x] Écart de convention IMCCE / adhan-js mesuré : différence de définition (centre contre bord supérieur)
- [x] Jeu de cas test (7 lieux, 6 dates) avec références IMCCE et adhan-js
- [x] Moteur Meeus en TypeScript, étapes exposées, développé en TDD : 570 tests, test négatif rouge
- [ ] Décision d'Alex : mode `si-inexistant` (Q4, défaut actuel) ou `plafond` (adhan-js, PrayTimes) ; mesure des sauts à 17° et plus dans `contraintes.md`

## Goal 2 : application

- [x] Base des communes : API Géo (point de la mairie) et altimétrie IGN, Licence Ouverte 2.0, 35 014 communes, 2,5 Mo (706 Ko compressé)
- [x] PWA hors ligne, cinq écrans : `docs/rapport-validation-application.md`
- [x] Contrôle d'accessibilité sur rendu réel (accesslint, contrastes calculés, clavier)
- [ ] Test VoiceOver de l'écran Aujourd'hui : attend l'accord explicite d'Alex
- [x] Contre-audit indépendant (Fable et ShipGuard), puis corrections : `docs/rapport-contre-audit.md`, commit `039b4e7` sur la branche `fix/contre-audit`
- [ ] Conditions de réutilisation des données IMCCE de test, avant tout dépôt public
- [ ] Confirmer les décisions prises pendant le contre-audit (`contraintes.md`, dernière section)
- [ ] Création du dépôt GitHub public et de GitHub Pages (après accord d'Alex)
