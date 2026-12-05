# Sources et licences des données

Inventaire des données tierces enregistrées dans le dépôt.

## Licence du projet

Code, documentation, icônes et mesures publiées : CC0 1.0 Universel, domaine public (`LICENSE`, texte officiel de Creative Commons, identique à celui de GitHub), choix d'Alex du 2026-12-05. Exception : `public/donnees/communes.json` reste sous Licence Ouverte Etalab 2.0 (section suivante), qui impose de citer la source à chaque réutilisation.

## Données embarquées dans l'application

- `public/donnees/communes.json` : API Géo (geo.api.gouv.fr, d'après le Code officiel géographique de l'INSEE et Admin Express de l'IGN) et altimétrie IGN (RGE ALTI). Licence Ouverte Etalab 2.0, qui autorise la réutilisation avec mention de la source ; la mention figure dans le champ `sources` du fichier. Construit par `scripts/construire-communes.mjs`.

## Données de test

- `tests/references/imcce-2026.json` : éphémérides de l'IMCCE (Observatoire de Paris), service Miriade, récupérées par `scripts/recuperer-references-imcce.mjs`. **Publication non autorisée en l'état** (recherche du 2026-12-05) :
  - les mentions légales de l'IMCCE (https://www.imcce.fr/mentions-legales) permettent d'utiliser ses données « as an example to illustrate documents if the source is clearly identified », mais renvoient toute reproduction de données à une demande d'autorisation (formulaire des mentions légales) et réservent l'usage professionnel ou commercial ;
  - la page Miriade (https://ssp.imcce.fr/webservices/miriade/) ne donne aucune licence, seulement le remerciement « This research has made use of LTE's Miriade VO tool. » ; `ssp.imcce.fr/terms/` répond 404 ;
  - le service voisin OPALE du même laboratoire (LTE, ex-IMCCE) publie ses données sous Licence Ouverte 2.0, ce qui ne s'étend pas à Miriade.
  Décision d'Alex du 2026-12-05 : le fichier est retiré du suivi Git et ignoré (`.gitignore`). Il reste sur le poste de développement ; ailleurs, `node scripts/recuperer-references-imcce.mjs` le régénère. Sans lui, les 294 tests IMCCE sont sautés (affiché dans le résultat de Vitest), les 387 autres passent.
  Même traitement pour les deux mesures qui reproduisent des heures de l'IMCCE : `docs/mesures/matrice-validation.csv` et `docs/mesures/altitude-aux-instants-imcce.txt`, ignorés, régénérés par leurs scripts `scripts/*.mesure.ts` à partir du fichier ci-dessus. Les mesures publiées (`synthese-validation.txt`, `convention-horizon.txt`) ne donnent que des statistiques d'écart.
  Historique : les trois fichiers ont été retirés de tout l'historique Git le 2026-12-05, avant la publication (sauvegarde de l'historique antérieur hors dépôt, sur le poste d'Alex).

## Dépendance de test

- `adhan` 4.4.6 (adhan-js), licence MIT d'après son `package.json` : témoin de comparaison dans les tests, absent de l'application construite.

## Fuseaux horaires des Terres australes

- Crozet : `Indian/Reunion` (UTC+4), d'après le commentaire du fichier `africa` de la base tz relayé sur la liste tz@iana.org ; concorde avec le décret n° 2017-292 (Crozet à UTC+4).
- Îles Éparses (Europa, Bassas da India, Juan de Nova, Glorieuses, Tromelin) : `Indian/Mayotte` (UTC+3), heure légale fixée par le décret n° 2017-292 du 6 mars 2017 relatif au temps légal français, art. 4, III, 3° (« en ajoutant trois heures au temps légal de base »). Vérifié sur Légifrance le 2026-12-05 (https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000034154759, article 4, III : Crozet + 4 h, Îles Éparses + 3 h, Kerguelen, Saint-Paul et Amsterdam + 5 h, Terre Adélie + 10 h). Légifrance refuse les accès automatisés : texte lu par extraction de la page, pas en copie octet à octet ; aucune version consolidée ni modification signalée. Les fuseaux de `scripts/construire-communes.mjs` concordent. L'heure pratiquée par les détachements, notamment à Tromelin, n'est pas établie.
