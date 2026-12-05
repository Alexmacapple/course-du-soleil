# Sources et licences des données

Inventaire des données tierces enregistrées dans le dépôt, à relire avant de le rendre public.

## Données embarquées dans l'application

- `public/donnees/communes.json` : API Géo (geo.api.gouv.fr, d'après le Code officiel géographique de l'INSEE et Admin Express de l'IGN) et altimétrie IGN (RGE ALTI). Licence Ouverte Etalab 2.0, qui autorise la réutilisation avec mention de la source ; la mention figure dans le champ `sources` du fichier. Construit par `scripts/construire-communes.mjs`.

## Données de test

- `tests/references/imcce-2026.json` : éphémérides de l'IMCCE (Observatoire de Paris), service Miriade, récupérées par `scripts/recuperer-references-imcce.mjs`. **Conditions de réutilisation non vérifiées.** À confirmer auprès de l'IMCCE avant de publier le dépôt ; à défaut, retirer ce fichier du dépôt public et le régénérer localement avec le script.

## Dépendance de test

- `adhan` 4.4.6 (adhan-js), licence MIT d'après son `package.json` : témoin de comparaison dans les tests, absent de l'application construite.

## Fuseaux horaires des Terres australes

- Crozet : `Indian/Reunion` (UTC+4), d'après le commentaire du fichier `africa` de la base tz relayé sur la liste tz@iana.org.
- Îles Éparses : `Indian/Mayotte` (UTC+3). Hypothèse : aucune source officielle trouvée ; territoire sans population permanente.
