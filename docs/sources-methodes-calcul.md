# Méthodes de calcul des horaires de prière : faits sourcés

Date de la vérification : 2026-12-05. Statut : « vérifié » = lu dans la source citée pendant cette session ; « non confirmé » = source secondaire seule, source absente ou contradictoire.

Sources principales abrégées :
- PT : https://praytimes.org/docs/calculation (la page /wiki/Calculation_Methods renvoie 404)
- ADH : bibliothèque adhan-js, dépôt https://github.com/batoulapps/adhan-js, fichiers `src/CalculationMethod.ts`, `src/CalculationParameters.ts`, `src/HighLatitudeRule.ts`, `src/PolarCircleResolution.ts`, `src/Madhab.ts`, `src/SolarTime.ts`, `src/PrayerTimes.ts` (via raw.githubusercontent.com/batoulapps/adhan-js/master/src/)
- ALA : API Aladhan, https://api.aladhan.com/v1/methods

## 1. Angles Fajr / Isha par convention

Tous les angles sont en degrés sous l'horizon.

- MWL : Fajr 18, Isha 17. PT, ADH, ALA concordent. Vérifié.
- ISNA : 15 / 15. PT, ALA. ADH l'expose sous le nom NorthAmerica (15 / 15). Vérifié.
- Égypte (EGAS) : 19,5 / 17,5. PT, ADH, ALA. Vérifié.
- Umm al-Qura (Makkah) : Fajr 18,5 ; Isha = 90 min après Maghrib, et 120 min pendant le Ramadan. Règle du Ramadan : vérifiée dans PT uniquement. ADH (UmmAlQura : 18,5 / intervalle 90) et ALA (18,5 / 90 min) n'implémentent aucune règle du Ramadan : aucune occurrence de « ramadan » dans PrayerTimes.ts, CalculationParameters.ts, SolarTime.ts, Madhab.ts, PolarCircleResolution.ts, Shafaq.ts, HighLatitudeRule.ts (grep exécuté). La règle des 120 min est donc à ajouter côté application ; elle n'est pas dans ADH. Vérifié pour les valeurs, non confirmé pour une source officielle de l'université Umm al-Qura.
- Karachi : 18 / 18. PT, ADH, ALA. Vérifié.
- Téhéran (Institut de géophysique) : Fajr 17,7, Isha 14 (PT précise en note que l'Isha n'est pas définie explicitement pour cette méthode). ALA ajoute Maghrib 4,5° et minuit selon Jafari. ADH : 17,7 / 14 avec un 4e argument non étiqueté (4,5), sa signification n'est pas confirmée par le code lu. Vérifié pour 17,7 / 14.
- Jafari (Leva, Qom) : 16 / 14, Maghrib 4°. ALA id 0 ; PT : Leva 16 / 14. Vérifié.
- Golfe (ALA id 8) : Fajr 19,5, Isha 90 min après Maghrib. Vérifié (ALA). Absent de PT.
- Dubaï : ADH et ALA (id 16, marqué « experimental ») : 18,2 / 18,2. ADH ajoute des ajustements en minutes (sunrise -3, dhuhr +3, asr +3, maghrib +3). Vérifié ; statut expérimental côté ALA.
- Singapour (MUIS) : 20 / 18. PT, ADH, ALA. ADH ajoute dhuhr +1 et arrondi à la minute supérieure. Vérifié.
- Turquie (Diyanet) : 18 / 17 selon ADH et ALA (id 13, marqué « experimental »). ADH ajoute des décalages (sunrise -7, dhuhr +5, asr +4, maghrib +7). Absent de PT. Vérifié pour les valeurs ; Diyanet n'a pas été consulté directement : non confirmé auprès de l'institution.
- Autres, pour mémoire (ALA) : Koweït 18 / 17,5 ; Qatar 18 / 90 min ; Tunisie 18 / 18 ; Algérie 18 / 17 ; Maroc 19 / 17 ; Russie 16 / 15 ; JAKIM 20 / 18 ; Kemenag 20 / 18 ; Portugal 18 / 77 min ; Jordanie 18 / 18.
- Remarque : PT cite pour Singapour « Islamic Religious Council of Singapore » (20 / 18) ; les noms d'institution varient selon les sources.

## 2. France

- « Muslims of France » : 12 / 12 dans PT. Vérifié (PT).
- ALA id 12 « Union Organization Islamic de France » (UOIF) : 12 / 12. Vérifié (ALA).
- Muslim Pro (centre d'aide, https://support.muslimpro.com/hc/en-us/articles/204983270-Does-the-Muslim-Pro-application-use-12-15-or-18-angles-for-prayer-times-in-France) : UOIF 12°, Grande Mosquée de Paris 18°, « certaines autres mosquées » 15°. Source secondaire (éditeur d'application) : non confirmé.
- Grande Mosquée de Paris : 18° d'après Muslim Pro. Al-Kanz indique que la mosquée de Paris a choisi 18° « jusqu'à il y a peu » ; des sites tiers (Al Muslim Plus, Bladi) l'associent à 12°. Aucune source officielle (grandemosqueedeparis.fr) lue : non confirmé, sources contradictoires.
- CFCM : FivePrayer le présente comme rattachant la méthode UOIF à lui, sans angle précis. Aucune source primaire : non confirmé.
- Mosquée de Lyon : aucune méthode publiée trouvée ; le recteur renvoie au site de la mosquée (Lyon Capitale). Non confirmé. Des calendriers tiers de Lyon utilisent 12° (Bladi, Algérie360) ou 15° (Oumma).
- Débat 12 / 15 / 18 : documenté par des sources secondaires. Al-Kanz (https://www.al-kanz.org) refuse de publier à 12° et utilise 15° pour la sécurité du jeûne (Fajr trop tardif) ; l'article d'Argenteuil (https://abargenteuil.fr/blog/ligue-islamique-mondiale-horaire-priere/) conteste aussi 12° pour le même motif. Exemple chiffré cité par une source pour Paris le 15 juillet 2015 : Fajr 4 h 27 à 12° contre 3 h 35 à 18° ; Isha 23 h 25 à 12° contre 0 h 18 à 18°. Ces chiffres n'ont pas été recalculés : non confirmé. Position du débat : réel, mais aucun texte primaire (fatwa, communiqué du CFCM ou de l'UOIF) lu.
- Pour le tableau de calendriersolaire.com : incohérences relevées par la recherche, ne pas l'utiliser.

## 3. Hautes latitudes

- Milieu de la nuit (MiddleOfTheNight) : nuit divisée en deux ; Fajr et Isha à la mi-nuit pendant ces périodes (PT). ADH : portions 1/2. Vérifié.
- Septième de la nuit (OneSeventh) : Isha après le 1er septième, Fajr au début du 7e (PT). ADH SeventhOfTheNight : 1/7. Vérifié.
- Basée sur l'angle (AngleBased) : t = α/60 ; Isha après la 1re portion t (exemple PT : 15° donne le premier quart). ADH TwilightAngle : fajrAngle/60 et ishaAngle/60 (CalculationParameters.ts, lignes 81-88). Vérifié.
- Règle recommandée par ADH : `HighLatitudeRule.recommended()` renvoie SeventhOfTheNight si |latitude| > 48, sinon MiddleOfTheNight ; TwilightAngle n'est jamais renvoyée. Vérifié (HighLatitudeRule.ts, lecture par extraction).
- Latitude la plus proche : ADH `PolarCircleResolution.AqrabBalad` (par défaut) substitue la latitude utilisable la plus proche ; `AqrabYaum` utilise le jour le plus proche valide (PrayerTimes.ts, PolarCircleResolution.ts). Vérifié. Implémenté dans ADH, non documenté dans la page PT lue.
- Ville la plus proche : non trouvée dans ADH ni dans PT : non confirmé pour ces bibliothèques. L'API Aladhan expose probablement un paramètre `latitudeAdjustmentMethod`, mais la page lue (https://aladhan.com/calculation-methods) ne le décrit pas : non confirmé.
- Note : à la latitude de la France (41 à 51° N), 48° est dépassé dans le nord ; la règle recommandée par ADH change donc selon la région. À valider si une règle unique est souhaitée.

## 4. Asr

- Standard (chaféite, malékite, jafarite, hanbalite) : ombre = 1 × hauteur de l'objet + ombre de midi. Hanafite : 2 × + ombre de midi. Source : https://praytimes.org/docs/calculation. Vérifié.
- ADH : `Madhab.Shafi` renvoie 1 et `Madhab.Hanafi` renvoie 2 (Madhab.ts, lignes 8-16), Shafi par défaut. Vérifié.

## 5. Éphémérides françaises et convention lever / coucher

- Service en ligne IMCCE / Observatoire de Paris : calculateur de lever et coucher du Soleil et de la Lune, https://ssp.imcce.fr/forms/visibility (lien donné par https://observatoiredeparis.psl.eu/lever-et-coucher-du-soleil.html). Vérifié (existence du lien) ; le formulaire lui-même n'a pas été exécuté.
- API Miriade `rts` (lever, passage, coucher du Soleil, de la Lune, des planètes) : https://ssp.imcce.fr/webservices/miriade/api/rts.php?[paramètres] ; paramètres -body, -ep, -nbd, -step, -observer, -twilight, -tz, -mime, -extrap, -fmt, -from (https://ssp.imcce.fr/webservices/miriade/api/rts). Vérifié.
- Contrainte importante : la plage de dates valide indiquée est du 1951-01-01 au 2024-12-31 (JJ 2433647,0 à 2460676,0), soit antérieure à la date du jour (2026-12-05) sur la page lue. L'extrapolation (-extrap) existe, mais non testée : non confirmé pour 2026 ou après. Tester par un appel réel avant de s'appuyer sur cette API.
- Observateur : code IAU ou « lat, lon, alt » en degrés décimaux WGS84, longitude négative vers l'ouest ; exemple Observatoire de Paris : -observer=%2B48.836477778, 2.336524278, 67.0. Vérifié.
- Convention IMCCE (Connaissance des temps / note « lever_coucher_soleil.pdf », https://www.imcce.fr/newsletter/medias/2024/12/docs/lever_coucher_soleil.pdf) : instants où le centre du Soleil se lève et se couche à Paris, avec réfraction horizontale de 36,6' ; rayon apparent du Soleil d'environ 16' ; le Soleil est donc géométriquement sous l'horizon à ces instants. Vérifié (texte extrait du PDF). Sauf indication contraire, la valeur numérique de l'altitude du centre n'est pas donnée dans l'extrait lu ; 36,6' + 16' = 52,6' (environ -0,877°) est un calcul, non un chiffre de la source.
- Autre convention répandue : PT utilise -0,833° (Lever = Midi - T(0,833), réfraction atmosphérique). Vérifié. ADH utilise -50/60 = -0,8333° (réfraction 34' + demi-diamètre 16', d'après Astronomical Algorithms p. 101, commentaire de SolarTime.ts ligne 40-45). Vérifié.
- Écart de convention : IMCCE (36,6' pour la réfraction) et ADH (34') diffèrent de 2,6' environ en altitude, soit de l'ordre de quelques dizaines de secondes sur l'heure du lever ou du coucher à Paris : ordre de grandeur non mesuré, à vérifier par comparaison avec l'API rts.
- La page Observatoire de Paris ne contient aucun énoncé de convention : non confirmé de ce côté.

## Lacunes

- Aucune source primaire française lue (UOIF / Musulmans de France, Grande Mosquée de Paris, CFCM, Mosquée de Lyon) : le 12° de l'UOIF est attesté par PT et ALA (conventions de bibliothèques), pas par l'organisation elle-même.
- Règle du Ramadan Umm al-Qura : valeur 120 min lue chez PT, aucune source officielle.
- Plage de validité de Miriade rts à confirmer pour 2026.
- Débat 12 / 15 / 18 : sources secondaires seulement.
