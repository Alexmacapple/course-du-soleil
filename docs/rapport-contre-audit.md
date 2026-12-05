# Rapport du contre-audit (2026-12-05)

Base auditée : commit `9a79698` (goal 2). Corrections : commits `039b4e7` et `d959b0b`, fusionnés dans `main` ; reliquats traités le 2026-12-05 (section « Constats ShipGuard partiellement corrigés »).

## Verdict

Deux contre-audits indépendants ont relevé 3 bloquants, 6 importants et 7 mineurs (Fable), et 66 constats (ShipGuard : 3 hauts, 28 moyens, 35 bas). Tous sont corrigés, sauf la décision I5, laissée à Alex, et six constats ShipGuard partiellement corrigés (liste plus bas). Vérification indépendante du lot : voir la section du même nom.

## Preuves du lot

- `npx tsc --noEmit` : code de sortie 0.
- `npx vitest run` : 677 tests réussis sur 677.
- `bash scripts/test-negatif.sh` : 85 échecs détectés sur le moteur faussé, code de sortie 0.
- Balayage de l'existence des événements (71 540 cas) : 0 faux « inexistant » (80 avant), 0 faux positif.
- Mutations : chaque test de règle ajouté a été prouvé par une mutation qui le fait échouer (angles des méthodes, nuit milieu-nuit, septième, latitude la plus proche, décalage de jour IMCCE, équation du temps).
- Accesslint sur les cinq écrans (aujourd'hui, mois, réglages, comparaison, calcul) : aucune violation.

## Constats Fable

- B1, Asr introuvable la veille de la nuit polaire : l'Asr est estimé à la latitude la plus proche où sa hauteur est atteinte. Test rouge puis vert dans `tests/moteur-limites.test.ts`.
- B2, jour civil décalé à Wallis-et-Futuna : le jour astronomique est choisi d'après le fuseau. Test rouge puis vert.
- B3, fuseau faux à la saisie de coordonnées : aucun fuseau n'est présélectionné, le choix est obligatoire ; le fuseau de la commune française la plus proche (moins de 300 km) est proposé en tête de liste avec sa mention. Une première version le présélectionnait : la vérification indépendante a montré l'erreur pour Londres, Jersey (`Europe/Paris`, une heure d'écart) et Terre-Neuve (`America/Miquelon`, 30 min). Chrome : Madrid et Jersey sans présélection, erreur et focus sur la liste si aucun choix, `Europe/Jersey` enregistré une fois choisi.
- I1, page vide après mise à jour du service worker : installation avec `cache: 'reload'`. Banc local avec `Cache-Control: max-age=600`, version A puis B : le nouveau cache contient l'index de B, qui se charge après réouverture.
- I2, application figée sur la veille après minuit : passage de minuit vérifié dans Chrome, horloge simulée du 20 au 21 juin.
- I3, Isha après minuit : bandeau « Isha de la veille à 0 h 23 » et mention « Tombe le lendemain, après minuit ».
- I4, saisie de date au clavier : la date s'applique à Entrée ou à la sortie du champ. Chrome, vraies touches : « 15031999 » puis Entrée donne le 15 mars 1999, focus conservé, titre annoncé ; « 25122026 » puis Tab donne le 25 décembre 2026.
- I5, sauts de 70 à 96 min en mode « si-inexistant » : corrigé par décision d'Alex du 2026-12-05, `plafond` devient le mode par défaut (voir `contraintes.md`).
- I6, 5 falsifications sur 11 non détectées : tests de règles ajoutés (`tests/regles-contrat.test.ts`), toutes les mutations tuées.
- M1 à M7 : état stocké validé champ par champ ; Imsak qui suit l'ajustement de Fajr ; recherche (St, Ste, œ, plusieurs codes postaux, mention des 20 premiers résultats) ; bandeau et étiquette cohérents ; heure de l'appareil avec « la veille » ou « le lendemain » ; Isha d'Umm al-Qura depuis le Maghrib affiché ; Terres australes (voir `docs/sources-et-licences.md`).

## Constats ShipGuard partiellement corrigés

- r1-z03-012 : la zone d'annonce est vidée puis réécrite ; non vérifié avec VoiceOver (accord d'Alex requis).
- r1-z04-005 : `inputmode` retiré des coordonnées ; non vérifié sur un iPhone réel.
- r1-z04-009 : corrigé le 2026-12-05 ; le groupe est désactivé (`fieldset disabled`) avec la latitude la plus proche. Test de rendu rouge puis vert ; bascule et rechargement vérifiés dans Chrome.
- r1-z05-004 : corrigé le 2026-12-05 ; Éparses à UTC+3 d'après le décret n° 2017-292 (lu dans une reproduction, pas sur Légifrance).
- r1-z05-005 : 20 communes retrouvées par reprise point par point (base reconstruite, seules ces 20 altitudes changent) ; 90 restent au niveau de la mer (Pacifique, Terres australes, Clipperton), hors couverture IGN, signalé à l'écran. Relief Copernicus écarté (centres géométriques en montagne).
- r1-z05-012 : conditions trouvées le 2026-12-05 ; la reproduction des données demande l'autorisation du LTE. Fichier retiré du suivi Git (décision d'Alex) ; historique à purger avant publication.

Détail des 66 constats : `visual-tests/_results/audit-results.json` du projet principal (non versionné).

## Non vérifié

- VoiceOver (accord d'Alex requis).
- Safari, Firefox et appareils mobiles réels : tests faits dans Chrome seulement.
- Mise à jour du service worker sur GitHub Pages réel : banc local équivalent seulement.

## Vérification indépendante

Agent Opus qui n'a pas écrit les corrections, en lecture seule, sur une copie. Rapport complet : `verification-independante.md` du bloc-notes de session (volatile).

- Constats Fable : 14 corrigés, B3 partiellement (régression du fuseau proposé, corrigée depuis), I5 hors verdict.
- Constats ShipGuard hauts et moyens : 29 corrigés, 2 partiellement (z03-006 = B3 ; z04-006 : saisie rejetée par le navigateur enregistrée comme 0, corrigée depuis).
- Rejeux : 263 530 calculs sans exception de −90° à 90° ; 2 184 horaires justes à Wallis ; 188 100 cas de choix du jour sur 418 fuseaux ; 98 550 cas d'existence des crépuscules contre une référence indépendante, 0 désaccord ; 302 139 horaires comparés avant et après, seuls changent ceux que le lot devait changer.
- Mutations : 8 sur 12 détectées. Les 4 survivantes (latitude de repli de l'Asr annoncée, pas de repli sauté, altitude négative et Imsak de 600 min acceptés dans l'état stocké) sont maintenant détectées par des tests ajoutés, rejouées une à une.
- Défauts mineurs corrigés depuis, vérifiés dans Chrome : bandeau « Prochaine prière » qui revient à minuit quand le jour consulté devient aujourd'hui ; date invalide signalée (message, `aria-invalid`) au lieu d'être ignorée ; écrans Mois et Calcul qui suivent le passage de minuit.
- Non couvert par un test automatique : minuteur, saisie de date et `remplacerContenu` dans `main.ts` (vérifiés dans Chrome seulement).
