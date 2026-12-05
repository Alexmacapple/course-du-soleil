# Course du Soleil

Heures de l'aube au coucher du Soleil, calculées sur l'appareil pour toute latitude, hors ligne, chaque calcul détaillé.

**[Ouvrir l'application](https://alexmacapple.github.io/course-du-soleil/)** : https://alexmacapple.github.io/course-du-soleil/

---

## Vue d'ensemble

- Cinq écrans : Aujourd'hui, Comparaison des méthodes, Mois (imprimable), Réglages, et le détail du calcul de chaque horaire.
- Lieu : 35 014 communes françaises avec leur altitude, ou des coordonnées et un fuseau saisis pour un lieu à l'étranger.
- Calcul : algorithmes astronomiques de Jean Meeus, validés contre les éphémérides de l'IMCCE (Observatoire de Paris) ; règles des hautes latitudes jusqu'aux zones polaires.
- Accessibilité visée : WCAG 2.2 AA, thème clair et sombre.

## Installation sur téléphone ou tablette

Ouvrir l'application une fois avec une connexion, puis toucher le bouton « Installer l'application » en bas de page :

- Android, et ordinateur avec Chrome ou Edge : la fenêtre d'installation du système s'ouvre ;
- iPhone et iPad : Apple ne permet pas à un site de s'installer lui-même ; le bouton rappelle les deux gestes dans Safari (Partager, puis « Sur l'écran d'accueil »).

Le bouton n'apparaît que si l'installation est possible, et disparaît une fois l'application installée.

L'application s'ouvre ensuite en plein écran et fonctionne sans connexion. Internet ne sert qu'aux mises à jour.

## Développement

```bash
npm ci --ignore-scripts
npm test          # tests du moteur et de l'application
npm run build     # construction dans dist/
npm run apercu    # serveur local sur http://127.0.0.1:4173/
```

Chaque push sur `main` teste, construit et publie sur GitHub Pages (`.github/workflows/pages.yml`).

Les 294 tests de comparaison à l'IMCCE sont sautés sans le fichier de référence, absent du dépôt : `node scripts/recuperer-references-imcce.mjs` le régénère en local.

## Documentation

- Décisions et contraintes : `contraintes.md`
- Sources, données et licences : `docs/sources-et-licences.md`
- Méthodes de calcul et leurs sources : `docs/sources-methodes-calcul.md`
- Validation du moteur et de l'application : `docs/rapport-validation-moteur.md`, `docs/rapport-validation-application.md`
- Contre-audit indépendant : `docs/rapport-contre-audit.md`

## Licence

Domaine public : [CC0 1.0 Universel](LICENSE). Chacun peut copier, modifier et réutiliser le projet, même commercialement, sans autorisation ni mention.

Exception : la base des communes (`public/donnees/communes.json`) vient de l'API Géo et de l'IGN, sous [Licence Ouverte Etalab 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) : la réutiliser impose de citer sa source, indiquée dans le fichier. Détail : `docs/sources-et-licences.md`.

---

Date de création : 2026-12-05
Dernière mise à jour : 2026-12-05
