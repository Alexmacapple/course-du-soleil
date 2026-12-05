# Leçons : course-du-soleil

- 2026-12-05 : le problème des hautes latitudes commence en France. À 18°, Fajr et Isha n'existent plus en été dès 48° N environ (Paris : dépression minimale de 17,7° au solstice). Toujours calculer 90° − latitude − 23,44° avant de supposer qu'un angle est atteint.
- 2026-12-05 : un écart systématique contre une référence officielle vient souvent d'une définition différente, pas d'une erreur de calcul. Calculer l'altitude du Soleil aux instants de la référence (−36,6′ à l'IMCCE : centre, sans demi-diamètre) avant de toucher au code.
- 2026-12-05 : un témoin de test peut cacher des marges (adhan-js ajoute 1 min à Dhohr) ou une convention propre (déclinaison de 0 h UT pour l'Asr). Lire son code avant d'aligner les réglages.
- 2026-12-05 : les angles « français » (UOIF 12°, Grande Mosquée de Paris 18° ou 12°) ne viennent que de bibliothèques et d'éditeurs d'applications. Ne pas les présenter comme des faits institutionnels.
- 2026-12-05 : un service worker qui « marche » en ligne peut ne rien servir : la requête retombe silencieusement sur le réseau. Prouver le hors-ligne par `deliveryType` (`cache-storage`) ou serveur arrêté, jamais par l'affichage en ligne.
- 2026-12-05 : dans une application à routage par ancre, le lien d'évitement `#contenu` est une route. Tester chaque lien interne depuis un autre écran que l'accueil.
- 2026-12-05 : un test qui relit la table qu'il vérifie (angles des méthodes) ne protège rien : la mutation passe. Recopier les valeurs attendues depuis la source documentaire, puis prouver le test par mutation.
- 2026-12-05 : au solstice, les nuits précédente et suivante ne diffèrent que de quelques secondes ; un test qui doit distinguer deux définitions de la nuit se place loin du solstice.
- 2026-12-05 : dans Chrome, recréer ou modifier le DOM pendant la saisie d'un `input type="date"` relance la saisie du segment et peut faire perdre le focus ; un événement `change` synthétique ne le montre pas. Tester la saisie par de vraies touches.
- 2026-12-05 : une règle par nom de lieu (« Crozet ») attrape aussi les homonymes de métropole. Borner chaque exception à sa collectivité et comparer la base avant et après reconstruction.
- 2026-12-05 : un test de repli qui tombe juste au premier pas n'exerce pas la boucle : choisir un cas qui demande plusieurs pas (Tromsø le 25 novembre, deux pas) et le vérifier par mutation.
- 2026-12-05 : sans `skipWaiting`, une nouvelle version n'apparaît qu'après fermeture de tous les onglets de l'application ; recharger montre l'ancienne. Avant de faire juger un changement visuel à Alex, lui dire de fermer tous les onglets, pas de recharger.
- 2026-12-05 : `vite preview` en mode SPA rend la page d'accueil avec un code 200 pour toute adresse absente : Lighthouse lit alors robots.txt ou llms.txt comme du HTML. Avec un routage par ancre, `appType: 'mpa'` rend un 404, comme GitHub Pages.
- 2026-12-05 : retirer une donnée tierce du dépôt, c'est aussi retirer ses reproductions dérivées (mesures qui recopient les heures de référence). Chercher une valeur témoin dans tous les objets de l'historique, avec un témoin positif sur le disque.
- 2026-12-05 : au survol d'un menu, un second soulignement se lit comme une seconde sélection. Réserver le trait à l'écran courant et signaler le survol par un fond.
