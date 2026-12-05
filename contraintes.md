# Contraintes et décisions : course-du-soleil

Cadrage établi le 2026-12-05 par un entretien de questions-réponses entre Alex et Claude (skill `grilling`, questions Q1 à Q20). Chaque bloc donne la décision, sa source (numéro de question) et sa conséquence. Les faits sourcés sont dans [le rapport de sources](docs/sources-methodes-calcul.md).

## Objectif

Une application pour Alex et sa famille, qui calcule les horaires de prière et montre comment chacun est obtenu (outil pédagogique). Pas de diffusion grand public visée. Source : Q1.

## Calcul

### Couverture géographique

Moteur valable pour toute latitude, pôles compris. La France (métropole et outre-mer, huit fuseaux de UTC−10 à UTC+12) sert de référence et de jeu de test. Source : Q2.

### Méthode par défaut et alternatives

- Par défaut : Fajr et Isha à 15° sous l'horizon (méthode ISNA, vérifiée dans PrayTimes, adhan-js et Aladhan). Source : Q3.
- Autres méthodes disponibles dans les réglages (12° UOIF, 18°/17° MWL, Égypte, Umm al-Qura, etc.) et sur un écran de comparaison. Source : Q3 bis.
- Conséquence calculée : à 15°, Fajr et Isha existent toute l'année dans toute la métropole (Dunkerque, 51° N : dépression minimale de 15,5° au solstice). Au-delà d'environ 51,5° N, la règle de haute latitude s'applique.
- Les angles attribués à l'UOIF et à la Grande Mosquée de Paris ne sont confirmés par aucune source officielle : les présenter comme « conventions rapportées ».

### Hautes latitudes

- Par défaut : proportion selon l'angle (α/60, soit un quart de nuit à 15°). Source : Q4.
- Zone polaire, sans coucher ou sans lever du soleil : latitude la plus proche où le calcul existe.
- Milieu de la nuit, septième de la nuit et latitude la plus proche restent sélectionnables.
- Tout horaire issu d'une règle de repli porte un marqueur visible (« horaire estimé, règle 1/4 de nuit »).
- Attention : `HighLatitudeRule.recommended()` d'adhan-js ne renvoie jamais la règle angulaire. Le témoin de test doit être réglé explicitement sur `TwilightAngle`.

### Horaires produits

Fajr, Chourouq, Dhohr, Asr, Maghrib, Isha, plus Imsak, milieu de la nuit et dernier tiers de la nuit. Asr chafiite par défaut (ombre = 1 × hauteur + ombre de midi), hanafite en option (2 ×). Source : Q5.

### Marges de précaution

Aucune par défaut : l'horaire affiché est l'horaire astronomique. Un ajustement en minutes, prière par prière, est disponible ; l'écran l'indique (« calculé + 3 min »). Source : Q6.

### Altitude

Appliquée automatiquement (abaissement de l'horizon ≈ 0,0347° × √h), à Chourouq et Maghrib seulement. Fajr, Isha, Dhohr et Asr ne sont pas corrigés. L'écran indique « corrigé pour N m ». Le relief (vallées, montagnes) n'est pas modélisé. Source : Q7, Q7 bis.

### Fuseau horaire

Horaires affichés dans l'heure du lieu, avec l'heure du téléphone à côté quand elle diffère. Règles de fuseau et d'heure d'été : base IANA du navigateur (`Intl`). Source : Q8.

### Algorithme et preuve

- Algorithmes de Jean Meeus (*Astronomical Algorithms*), implémentés dans notre propre moteur, chaque étape exposée (date julienne, déclinaison, équation du temps, angle horaire). Source : Q9, Q10.
- adhan-js sert uniquement de témoin dans les tests, jamais dans l'application.
- Critère d'acceptation : lever et coucher à ± 1 minute de l'IMCCE ; horaires de prière à ± 1 minute d'adhan-js réglé sur la même méthode.
- Lieux test : Paris, Dunkerque, Marseille, Saint-Denis de La Réunion, Nouméa, Cayenne, Tromsø ; dates incluant les deux solstices et les deux changements d'heure.

### Arrondi

Vers la minute supérieure pour les débuts (Fajr, Dhohr, Asr, Maghrib, Isha), vers la minute inférieure pour les fins (Chourouq, Imsak). Les secondes restent visibles dans l'écran de calcul détaillé. Source : Q11.

### Hors périmètre de la première version

Qibla et calendrier hégirien exclus. Source : Q12. Rappels de prière exclus (Q13). Courbe annuelle reportée (Q18).

## Application

### Forme et hébergement

- Application web installable (PWA), fonctionnant hors ligne, en TypeScript. Source : Q14.
- Aucune notification ni rappel. Source : Q13.
- Hébergement GitHub Pages, code public, dépôt `course-du-soleil` (nom choisi par Alex le 2026-12-05, à la place de `horaires-priere`, pour un nom moins connoté). La création du dépôt GitHub attend un accord explicite d'Alex. Source : Q15, Q20.
- Aucun serveur, aucune donnée personnelle envoyée.

### Choix du lieu

- Recherche d'une commune française par nom, base embarquée (sources INSEE et IGN, avec coordonnées et altitude). Source : Q16.
- Saisie de coordonnées pour un lieu hors de France : fuseau choisi dans une liste suggérée d'après la longitude, altitude saisie à la main (0 m par défaut). Source : Q16 bis, Q17.
- Pas de géolocalisation ni de lieux favoris dans cette version.

### Écrans

1. Aujourd'hui : horaires du jour, prochaine prière et temps restant.
2. Calcul détaillé d'un horaire.
3. Comparaison des méthodes pour un jour et un lieu.
4. Réglages.
5. Mois imprimable.

Source : Q18, Q18 bis.

### Design et accessibilité

Design sobre propre à l'application, sans DSFR (réservé aux services de l'État). WCAG 2.2 AA, thème clair et sombre selon le système, lecture au clavier et avec VoiceOver. Noms des prières en français, arabe en option. Source : Q19.

## Contraintes découvertes pendant le goal 1 (2026-12-05)

Source : `docs/rapport-validation-moteur.md`.

- L'IMCCE (Miriade `rts`, paramètre `-body=11`, observateur « longitude latitude altitude ») répond pour 2026 malgré sa documentation.
- L'IMCCE date le lever et le coucher au centre du Soleil (−36,6′). Les horaires de prière gardent le bord supérieur (−50′) : Chourouq et Maghrib diffèrent de 1 à 3 min du lever et du coucher publiés par l'IMCCE.
- adhan-js NorthAmerica ajoute 1 min à Dhohr et prend la déclinaison de 0 h UT pour l'Asr : à neutraliser ou à recalculer dans toute comparaison.
- Mode d'application de la règle de haute latitude (`si-inexistant` contre `plafond`) : jusqu'à 71 min d'écart au solstice à Dunkerque. Décision d'Alex du 2026-12-05 : `plafond` par défaut (voir la section du contre-audit).

## Points à vérifier au démarrage du goal 2

- Poids réel de la base des communes, et source exacte de l'altitude (IGN) : vérifié le 2026-12-05, voir ci-dessous.
- Règle d'Isha du Ramadan pour Umm al-Qura (120 min) : documentée par PrayTimes seulement, absente d'adhan-js, non implémentée.

## Contraintes découvertes pendant le goal 2 (2026-12-05)

- Base des communes : API Géo `geo.api.gouv.fr` (point de la mairie, centre géométrique en repli) et altimétrie IGN `data.geopf.fr`, Licence Ouverte Etalab 2.0. 35 014 communes, 90 sans altitude (Pacifique, Terres australes, Clipperton : calcul au niveau de la mer, signalé à l'écran). Le service IGN rend −99 999 pour certains points dans un lot de 1 000 mais les résout seuls : reprise point par point (20 communes, 2026-12-05). Relief mondial Copernicus écarté : dans le Pacifique, 67 points sur 84 sont le centre géométrique, souvent en montagne. Le centre géométrique est inutilisable en montagne (Chamonix : 1 816 m contre 1 036 m à la mairie).
- Service worker : rechercher en cache avec `ignoreVary: true`, car un script de module envoie `Origin` et certains serveurs répondent `Vary: Origin`. Pas de `skipWaiting` : une nouvelle version attend la fermeture des onglets.
- Routage par ancre : toute ancre interne (`#contenu`) est lue comme une route ; un lien interne doit déplacer le focus sans changer l'adresse.
- Accesslint n'audite que le thème clair : les contrastes du thème sombre se vérifient à part (calcul WCAG des couples de couleurs).

## Décisions et contraintes du contre-audit (2026-12-05)

Prises par Claude pendant les corrections, réversibles, à confirmer par Alex.

- Jour civil : le jour affiché est celui du fuseau du lieu. Le moteur choisit le jour astronomique dont le midi solaire tombe ce jour-là (Wallis-et-Futuna, UTC+12 à longitude ouest). Source : constat B2 du contre-audit Fable, r1-z01-001 de ShipGuard. Confirmé par Alex le 2026-12-05.
- Asr quand le Soleil reste au ras de l'horizon (un jour par an au nord de 66,6°) : horaire estimé à la latitude la plus proche où la hauteur de l'Asr est atteinte, comme la règle polaire. Avant : exception et écran vide. Confirmé par Alex le 2026-12-05.
- Correction d'altitude impossible (horizon abaissé jamais atteint, Tromsø à 1 000 m en mai) : horaire du niveau de la mer, sans mention « corrigé ». Confirmé par Alex le 2026-12-05.
- Imsak : Fajr affiché moins 10 min, ajustement de Fajr compris ; pas d'ajustement propre à l'Imsak. Confirmé par Alex le 2026-12-05.
- Isha d'Umm al-Qura : 90 min après le Maghrib affiché, corrigé de l'altitude. Confirmé par Alex le 2026-12-05.
- Prochaine prière : un Isha de la veille qui tombe après minuit reste la prochaine prière tant qu'il n'est pas entré. Confirmé par Alex le 2026-12-05.
- Fuseau d'un lieu saisi en coordonnées : jamais présélectionné, choix obligatoire. Le fuseau de la commune française la plus proche (moins de 300 km) est seulement proposé en tête de liste : ni la longitude ni la distance ne donnent l'heure légale (Jersey, à 25 km de la Manche, n'est pas à l'heure de Paris). Confirmé par Alex le 2026-12-05.
- Saisie d'une date au clavier : appliquée à Entrée ou à la sortie du champ. Chrome relance la saisie du segment à chaque modification du DOM voisin, ce qui rendait la saisie impossible. Confirmé par Alex le 2026-12-05.
- Terres australes : Crozet en `Indian/Reunion` (UTC+4, source base tz) ; Îles Éparses en `Indian/Mayotte` (UTC+3, décret n° 2017-292, art. 4, lu dans une reproduction) ; Terre-Adélie placée à la base Dumont-d'Urville. Confirmé par Alex le 2026-12-05 ; décret à relire sur Légifrance avant publication.
- Données IMCCE de test : publication soumise à l'autorisation du LTE (Observatoire de Paris) d'après les mentions légales de l'IMCCE. Décision d'Alex du 2026-12-05 : fichier retiré du suivi Git, régénérable par script, tests IMCCE sautés en son absence. L'historique antérieur le contient encore : à purger avant publication (`docs/sources-et-licences.md`).
- Mode par défaut à haute latitude : `plafond`, décision d'Alex du 2026-12-05 (remplace le choix initial Q4). Raison : en mode « si-inexistant », avec une méthode à 17° ou plus, Fajr ou Isha saute de 70 à 96 min d'un jour au suivant en métropole (mesure Fable, I5 ; Paris avec la Ligue islamique mondiale : Fajr 01:55 le 12 juin, 03:25 le 13). Conséquence acceptée : en été dans la moitié nord, Fajr et Isha affichés sont estimés même quand l'heure astronomique existe, y compris avec ISNA 15° (Paris le 21 juin : 28 min d'écart, Dunkerque 71 min). « Si-inexistant » reste disponible dans les réglages.
