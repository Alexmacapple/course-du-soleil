# À faire : course-du-soleil

## Cadrage

- [x] Entretien de cadrage (Q1 à Q20), 2026-12-05 : voir `contraintes.md`
- [x] Vérification des angles et règles sur sources : `docs/sources-methodes-calcul.md`
- [x] Goals rédigés : `goals/goal-01-moteur.md`, `goals/goal-02-application.md`

## Goal 1 : moteur (accepté le 2026-12-05)

- [x] API `rts` de l'IMCCE testée pour 2026 : elle répond
- [x] Écart de convention IMCCE / adhan-js mesuré : différence de définition (centre contre bord supérieur)
- [x] Jeu de cas test (7 lieux, 6 dates) avec références IMCCE et adhan-js
- [x] Moteur Meeus en TypeScript, étapes exposées, développé en TDD : 570 tests, test négatif rouge
- [x] Décision d'Alex (2026-12-05) : mode `plafond` par défaut, comme adhan-js et PrayTimes

## Goal 2 : application

- [x] Base des communes : API Géo (point de la mairie) et altimétrie IGN, Licence Ouverte 2.0, 35 014 communes, 2,5 Mo (706 Ko compressé)
- [x] PWA hors ligne, cinq écrans : `docs/rapport-validation-application.md`
- [x] Contrôle d'accessibilité sur rendu réel (accesslint, contrastes calculés, clavier)
- [ ] Test VoiceOver de l'écran Aujourd'hui : attend l'accord explicite d'Alex
- [x] Contre-audit indépendant (Fable et ShipGuard), puis corrections : `docs/rapport-contre-audit.md`, commits `039b4e7` et `d959b0b` sur `main`
- [x] Données IMCCE de test retirées du suivi Git (décision d'Alex, 2026-12-05)
- [ ] Avant publication : historique sans le fichier IMCCE (`docs/sources-et-licences.md`)
- [x] Décisions du contre-audit confirmées par Alex, 2026-12-05 (`contraintes.md`, dernière section)
- [ ] Avant publication : relire sur Légifrance le décret n° 2017-292, art. 4 (fuseau des Îles Éparses)
- [ ] Création du dépôt GitHub public et de GitHub Pages (après accord d'Alex)
