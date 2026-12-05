# Rapport de validation de l'application (goal 2)

Date : 2026-12-05. Machine : Mac Studio, Chrome piloté par chrome-devtools, construction `npm run build` (Vite 8.4.0).

## Verdict

Partiel. Les cinq écrans, le mode hors ligne, l'impression A4 et la concordance affichage-moteur sont prouvés sur rendu réel. Le test VoiceOver n'a pas été exécuté : il attend l'accord explicite d'Alex (voir « Non vérifié »).

## Preuves

- Tests : `npx vitest run`, 586 passés, exit 0. Typage : `npx tsc --noEmit`, exit 0. Test négatif (`scripts/test-negatif.sh`, 15° falsifié en 14°) : 82 échecs détectés, exit 0.
- Construction : `dist/` de 3,1 Mo dont `communes.json` 2,5 Mo (706 Ko compressé) ; script principal 35,6 Ko (12,8 Ko compressé).
- Concordance de bout en bout : 3 communes (Chamonix 1 036 m, Nouméa, Dunkerque) × 3 dates (29 mars, 21 juin, 21 décembre 2026), lieu saisi par le vrai formulaire de coordonnées, heures lues dans le DOM et comparées à `calculerHoraires` + `formaterHeure` exécutés sous vitest : 81 heures, 0 écart.
- Hors ligne : service worker installé, serveur `vite preview` arrêté (`curl` exit 7), navigation neuve vers `/?source=test#/mois` : 31 lignes affichées, CSS appliquée. Recherche de commune hors ligne (Nouméa) servie depuis `cache-storage`.
- Mise à jour du service worker : version A installée, version B construite avec d'autres noms de fichiers, rechargement : A s'affiche entièrement depuis `cache-storage`, B en attente.
- Accessibilité automatique : accesslint `audit_live` sur les cinq écrans, aucune violation. Angle mort : thème clair seulement, d'où le calcul séparé des contrastes ci-dessous.
- Contrastes calculés (formule WCAG) pour les 12 couples de couleurs utilisés, dans les deux thèmes : 24 sur 24 au-dessus du seuil (minimum 4,35:1 pour une bordure de champ, seuil 3:1).
- Clavier (vraies touches) : Tab depuis le chargement atteint d'abord « Aller au contenu » ; Entrée place le focus dans le contenu sans changer de route (`#/mois` conservé) ; « Jour suivant » à la touche Entrée change la date et garde le focus ; contour de focus de 3 px.
- Impression : `#/mois` imprimé par Chrome sans tête, 1 page A4, méthode et école indiquées en pied de tableau (`docs/captures/mois-impression-a4.pdf`).
- Captures : `docs/captures/`, cinq écrans en bureau clair et en mobile sombre.

## Défauts trouvés pendant la vérification et corrigés

- Service worker inopérant pour le script : `vite preview` envoie `Vary: Origin` et un script de module envoie `Origin` ; `caches.match` ne trouvait rien et repartait au réseau. Hors ligne, la page aurait été vide. Correctif : `ignoreVary: true`. Preuve : `deliveryType` passé de `cache` à `cache-storage`.
- Mise à jour destructrice : `skipWaiting` activait la nouvelle version pendant le chargement et effaçait le cache de l'ancienne page. Correctif : la nouvelle version attend la fermeture des onglets.
- Focus placé sur le h1 dès le premier affichage : le lien d'évitement et la navigation étaient sautés au premier Tab. Correctif : focus déplacé seulement au changement de route.
- Lien d'évitement interprété comme une route (`#contenu` ramenait à Aujourd'hui) : il déplace maintenant le focus sans changer l'adresse.
- Changement de jour non annoncé aux lecteurs d'écran (focus conservé sur le bouton) : zone `role="status"` permanente qui lit le nouveau titre.
- Note « Lieu par défaut » restée visible après le choix d'une commune : elle dépend maintenant du lieu.
- Élision : « Calcul de Asr », « Détail du calcul de Imsak » ; titres reformulés sans préposition.
- Pictogramme ⚠ lu par les lecteurs d'écran et affiché aussi sur de simples précisions (altitude, ajustement) : réservé aux horaires estimés, masqué aux technologies d'assistance.
- Tableau du mois sur mobile : jours coupés sur deux lignes ; méthode absente de la feuille imprimée.

## Non vérifié

- VoiceOver : le skill `voiceover-testing` exige un accord explicite d'Alex, cité mot pour mot, avant de piloter le lecteur. Non exécuté ; l'annonce de la zone `role="status"` n'est donc prouvée que dans le DOM.
- Les comportements de `src/app/main.ts` (routage, focus, annonce, lien d'évitement) sont vérifiés dans le navigateur, sans test automatisé : le projet n'a pas d'environnement DOM de test.
- Safari, Firefox et l'installation réelle sur téléphone (ajout à l'écran d'accueil) : non testés.
- Le mode hors ligne a été prouvé sur `vite preview`, pas sur GitHub Pages (non publié, accord d'Alex requis).
