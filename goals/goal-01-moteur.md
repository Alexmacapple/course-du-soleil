# Goal 1 : moteur de calcul prouvé

```text
Contexte : /Users/alex/Claude/projets-actifs/horaires-priere/, dépôt Git autonome local, branche main, sans remote. Le dépôt parent ~/Claude ignore ce dossier. Ne rien modifier hors de ce dossier, sauf todo.md, lessons.md et contraintes.md du projet.

Mission : livrer un moteur TypeScript de calcul des horaires de prière (algorithmes de Meeus) dont la justesse est prouvée contre deux références indépendantes, l'IMCCE et adhan-js, et qui expose chaque étape intermédiaire du calcul.

Livrable attendu :
src/moteur/ (code), tests/ (suite exécutable), docs/rapport-validation-moteur.md (verdict chiffré).

Sources de départ :
- contraintes.md (décisions Q1 à Q20 : elles font foi)
- docs/sources-methodes-calcul.md (angles, règles, conventions sourcées)
- API IMCCE Miriade rts : https://ssp.imcce.fr/webservices/miriade/api/rts

Contraintes non négociables :
- Toute décision de contraintes.md est respectée ; un écart exige une ligne motivée dans le rapport.
- adhan-js n'apparaît que dans les dépendances de développement et les tests, jamais dans le code livré.
- Les valeurs de référence IMCCE sont obtenues par appels réels, enregistrées avec la requête, la date d'appel et la réponse brute ; aucune valeur saisie de mémoire.
- Dépendances : versions exactes, publiées depuis au moins 7 jours, installation avec scripts désactivés.
- TDD : chaque comportement est couvert par un test vu en échec avant le code.
- Une règle de repli (haute latitude, polaire) produit toujours un indicateur machine lisible ; jamais un horaire « estimé » présenté comme astronomique.
- Si l'IMCCE ne répond pas pour 2026, marquer Unknown, documenter la tentative et valider contre une autre source primaire nommée, sans élargir la tolérance.

Preuves obligatoires :
- Sortie complète de la suite de tests et code de sortie.
- Matrice lieu × date × horaire : valeur moteur, IMCCE, adhan-js, écart en secondes.
- Lieux : Paris, Dunkerque, Marseille, Saint-Denis (Réunion), Nouméa, Cayenne, Tromsø ; dates : deux solstices, deux équinoxes, les deux changements d'heure 2026.
- Écart mesuré entre la convention IMCCE (réfraction 36,6') et -0,8333°, et convention retenue.
- Test négatif : un moteur volontairement faussé (angle 14°) fait échouer la suite.

Question à trancher :
Le moteur tient-il ± 1 minute partout, ou quelles combinaisons lieu, date et horaire en sortent, et pourquoi ?

Critères d'acceptation :
- Suite verte, exit 0, et test négatif rouge.
- 100 % des lever et coucher à ± 60 s de l'IMCCE, hors cas documentés comme Unknown.
- 100 % des horaires de prière à ± 60 s d'adhan-js réglé sur la même méthode (15°/15°, TwilightAngle, Shafi).
- Tromsø en été et en hiver produit des horaires marqués comme estimés, sans exception ni NaN.

Si échec : arrêter au premier écart non expliqué, consigner le diagnostic dans le rapport, ne pas élargir la tolérance.
```
