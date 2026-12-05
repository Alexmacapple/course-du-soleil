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
- [ ] Décision d'Alex : mode `si-inexistant` (Q4, défaut actuel) ou `plafond` (adhan-js, PrayTimes)

## Goal 2 : application

- [ ] Base des communes (INSEE, IGN) : source, licence, poids
- [ ] PWA hors ligne : écrans Aujourd'hui, Calcul détaillé, Comparaison, Réglages, Mois
- [ ] Contrôle d'accessibilité WCAG 2.2 AA sur le rendu réel
- [ ] Création du dépôt GitHub public et de GitHub Pages (après accord d'Alex)
