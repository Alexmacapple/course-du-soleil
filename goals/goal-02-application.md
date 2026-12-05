# Goal 2 : application web installable

```text
Contexte : /Users/alex/Claude/projets-actifs/horaires-priere/, dépôt Git autonome local, branche main. Le Goal 1 est accepté : le moteur de src/moteur/ et sa suite de tests font foi et ne changent que par un test rouge préalable.

Mission : livrer une application web installable (PWA), entièrement hors ligne, qui affiche les horaires calculés par le moteur et rend chaque calcul compréhensible.

Livrable attendu :
Une application qui se construit en fichiers statiques déployables sur GitHub Pages, et docs/rapport-validation-application.md.

Sources de départ :
- contraintes.md (écrans, choix du lieu, fuseau, arrondi, accessibilité)
- docs/rapport-validation-moteur.md

Contraintes non négociables :
- Cinq écrans : Aujourd'hui, Calcul détaillé, Comparaison des méthodes, Réglages, Mois imprimable. Rien de plus.
- Choix du lieu : recherche des communes françaises (base embarquée, sources publiques INSEE et IGN citées avec leur licence) et saisie de coordonnées avec fuseau choisi et altitude saisie. Ni géolocalisation, ni favoris, ni Qibla, ni calendrier hégirien, ni notifications.
- Aucune requête réseau après le premier chargement ; aucun traceur, aucune police ou ressource tierce.
- Pas de DSFR. WCAG 2.2 AA ; thème clair et sombre selon le système.
- Tout horaire ajusté, corrigé d'altitude ou estimé porte une mention visible et lisible par un lecteur d'écran.
- Interface en français.

Preuves obligatoires :
- Captures de chaque écran en clair et en sombre, mobile et bureau.
- Journal réseau en mode hors ligne après installation : zéro requête échouée.
- Audit automatique d'accessibilité sur chaque écran, et parcours au clavier et avec VoiceOver sur l'écran Aujourd'hui.
- Concordance : pour trois communes et trois dates, horaires affichés identiques à ceux du moteur.

Question à trancher :
L'application est-elle utilisable hors ligne par un membre de la famille non technicien, sans qu'un horaire estimé puisse passer pour exact ?

Critères d'acceptation :
- Build reproductible, exit 0 ; suite du moteur toujours verte.
- Zéro violation d'accessibilité bloquante sur les cinq écrans.
- L'application fonctionne avion activé après installation.
- Le mois imprimé tient sur une page A4.

Si échec : consigner le blocage dans le rapport et s'arrêter ; ne pas créer de dépôt GitHub ni publier : cette étape exige l'accord explicite d'Alex.
```
