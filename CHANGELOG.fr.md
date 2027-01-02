# Journal des modifications

Les changements notables du projet, traduits depuis [CHANGELOG.md](CHANGELOG.md). Les versions antérieures à la 2.1.0-beta.1 ne sont décrites qu'en anglais.

Le format suit [Keep a Changelog](https://keepachangelog.com/)
et les numéros suivent le [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changements

- systeminformation passe de la 6.2.1 à la 6.7.1
- Sous Linux, la vitesse du processeur sur la page Données est maintenant sa fréquence de base, et non plus son horloge au lancement, quand le système la donne
- Sous Windows, Metrx utilise beaucoup moins le processeur : les infos du GPU qui ne changent pas sont gardées au lieu d'être relues à chaque mesure. La charge, la température et les autres valeurs restent en direct. Linux fonctionne maintenant de la même façon, comme le Mac le faisait déjà
- Mises à jour : le téléchargement s'affiche avec une barre de progression

### Corrections

- Mises à jour : la progression s'affiche aussi quand un téléchargement précédent a été interrompu. Avant, seule l'icône tournait

### Nouveautés

- Page Données : la mémoire compressée sur Mac et Linux, et sous Linux la part du temps où les programmes ont attendu le processeur ou la mémoire pendant les 10 dernières secondes

### Corrections

- Le nom des processeurs Intel de 11e génération et plus récents ne commence plus par « Gen Intel »

## [3.0.0] - 2026-12-31

### Changements

- Nouvelle apparence pour toute l'app, en turquoise, autour d'une puce avec un œil. Les thèmes clair et sombre la suivent tous les deux
- Nouvelle icône : une puce turquoise avec un œil, pour l'app, la zone de notification, la barre des menus sur Mac et l'installeur Windows
- Sur Mac, la fenêtre de l'image disque a un fond aux mêmes couleurs, avec une flèche de Metrx vers le dossier Applications
- Sous Windows, la première et la dernière page de l'installeur montrent la puce de Metrx au lieu de l'image par défaut
- Le menu passe dans la barre du haut, en icônes avec leur nom au survol, et la barre du bas disparaît. Le réglage du menu latéral reste, et À propos s'ouvre maintenant en un clic
- Au survol de la puce, en haut de l'app, une bulle dit comment va chaque machine, d'après les seuils choisis pour chaque graphique
- Graphiques : la valeur actuelle est dans une étiquette et la courbe arrive sur une colonne de broches, qui situe la valeur sur l'échelle
- Mode édition : chaque tuile peut être masquée, et une barre en bas de la fenêtre remplace le menu rond, avec chaque action écrite en toutes lettres quand la fenêtre est assez large
- Données : les composants sont en onglets, les lignes sont plus compactes et la barre d'outils reste en place quand la page défile
- Sondes : les compteurs et les actions tiennent sur une ligne, et toutes les tuiles se voient sans défiler à la taille de fenêtre par défaut
- Une sonde que la machine ne remonte pas est masquée par défaut sur l'accueil, comme avec « Masquer cette tuile ». Active-la dans la page Sondes pour l'afficher
- Données et Sondes : les clés de systeminformation sont masquées par défaut, et chaque page a son interrupteur pour les afficher. Sondes n'en avait pas. Si tu les gardais affichées dans Données, réactive l'interrupteur
- À propos est centré dans la fenêtre
- Paramètres : ils sont rangés en Général, Apparence, Graphiques, Mesures, Mises à jour et Réinitialisation, avec les onglets sur le côté quand la fenêtre est assez large. Seules les options défilent, les onglets restent en place
- Une tuile garde sa courbe quand elle est fusionnée, défusionnée, ou masquée puis réaffichée
- Metrx utilise moins le processeur : les chiffres se posent plus vite après chaque mesure, et les graphiques ne se redessinent plus quand la fenêtre est cachée. Ils gardent toutes les mesures faites entre-temps
- Sur Mac, le nom du GPU est lu une seule fois au lieu de l'être à chaque mesure. Sa température reste en direct
- Au survol du bouton de mise à jour, une bulle donne la version actuelle et son canal, et ceux de la nouvelle version quand elle est prête à être installée

### Nouveautés

- Mode dashboard (Paramètres, onglet Graphiques) : toutes les tuiles se partagent la hauteur de la fenêtre et l'accueil ne défile plus. Quand la place manque, des colonnes s'ajoutent, puis les tuiles ne gardent que l'essentiel : la courbe et la valeur, puis la valeur seule
- Mode édition : chaque tuile a sa taille, en largeur et en hauteur, avec ou sans le mode dashboard. Les tuiles voisines remplissent la place restante
- Outils d'un graphique : « Afficher la valeur » masque la valeur actuelle, pour ne garder que la courbe. Dans un graphique fusionné, les icônes restent, avec leur couleur
- Les sondes d'une autre machine équipée de Metrx peuvent s'afficher sur l'accueil, à côté de celles de cette machine. Active le partage sur l'autre machine (Paramètres, onglet Réseau), puis ajoute-la depuis la page Sondes avec le code qu'elle affiche. Données montre toutes ses valeurs, et la bulle de la puce dit comment elle va. Quand elle s'éteint, ses tuiles restent en place avec leur courbe, marquées hors ligne. La connexion reste sur le réseau local et elle est chiffrée, et le partage est désactivé par défaut
- Dans la page Sondes, une coche décide si chaque sonde affichée est partagée avec les autres machines. Elle ne se voit que quand le partage est actif, et elle est cochée par défaut. Une sonde décochée ou masquée n'est jamais envoyée
- Chaque autre machine a sa couleur, la même partout, tirée de son nom. Tu peux en choisir une autre dans son onglet, page Sondes. Ses tuiles portent une icône à cette couleur, barrée quand la machine est hors ligne, et son nom s'affiche au survol
- Graphiques : chaque valeur actuelle a une icône selon le type de mesure, et chaque mesure d'un graphique fusionné a son étiquette
- Graphiques fusionnés : au survol du minimum, de la moyenne et du maximum, une bulle donne ceux de chaque mesure
- Paramètres : « Noms dans le menu » affiche le nom des pages dans la barre du haut
- Paramètres : un graphique en direct montre l'effet des réglages des graphiques et des mesures sans quitter la page

### Corrections

- Les tuiles ne sursautent plus à l'ouverture du mode édition : chaque valeur garde sa place exacte
- Mises à jour : le pourcentage du téléchargement avance, au lieu de rester à sa première valeur
- La valeur affichée ne passe plus par un nombre faux quand son unité change, par exemple de 680 MHz à 1,4 GHz
- Fusionner deux mesures du même GPU affiche leurs deux courbes, au lieu de les mélanger en une seule
- Un thème choisi dans les paramètres ne change plus quand le système passe du clair au sombre
- Sur Mac, la fenêtre de l'image disque affiche de grandes icônes, avec Metrx à gauche et le dossier Applications où le glisser à droite
- Sous Windows, la désinstallation de Metrx ne laisse plus de trace de son lancement au démarrage, même s'il a été lancé en administrateur
- L'icône du bouton de mise à jour est centrée quand la fenêtre est étroite

## [2.1.0] - 2026-12-24

### Changements

- Les canaux de mise à jour s'appellent maintenant Stable, Beta et Alpha, au lieu de Live, Preview et Nightly. Le canal déjà choisi ne change pas
- systeminformation passe de la 6.0.0-beta.21 à la 6.2.1, la version 6 stable
- Sur Mac avec Apple Silicon, l'horloge du processeur est maintenant la fréquence mesurée, et non plus la fréquence nominale
- Sur Mac avec Apple Silicon, la température du processeur est maintenant la moyenne de ses capteurs, et non plus celle du plus chaud, qui reste disponible comme maximum sur la page Données. La température du chipset n'est plus remontée
- Sous Windows, la page Données indique maintenant les cœurs performance et efficacité du processeur
- Le minimum, le maximum et la moyenne au-dessus des graphiques ne répètent plus l'unité déjà affichée avec la valeur actuelle, pour gagner de la place. L'unité reste quand le multiple est différent (GHz et MHz, Go et Mo) (#103)
- Les cartes des pages Données et Sondes sont réparties en colonnes équilibrées, sans espace vide sous les plus courtes
- Paramètres : un onglet par section, avec les réglages sur une seule colonne (#100)

### Nouveautés

- Sous Linux, la carte Mémoire de la page Données affiche l'activité du swap, en pages lues et écrites dans le swap par seconde
- Quand la mise à jour automatique est activée, Metrx cherche une nouvelle version toutes les 6 heures tant qu'il reste ouvert (par exemple caché dans la barre des menus), et tout de suite quand le réglage est activé (#80)
- Nouveau réglage « Fréquence des courbes » : les courbes peuvent avancer moins vite que les données, qui continuent de rafraîchir les valeurs sous les graphiques à la « Fréquence de rafraîchissement ». La plus lente des deux s'applique aux courbes (#72)
- Les graphiques RAM et VRAM du GPU peuvent maintenant être fusionnés : la VRAM s'affiche en octets, comme la RAM (#78)
- Les graphiques d'horloge du processeur et du GPU peuvent maintenant être fusionnés : les deux s'affichent en hertz (MHz, GHz)
- Page « Données » repensée : elle montre toutes les valeurs que remonte systeminformation, dans trois vues. Synthèse donne l'essentiel de chaque composant, Tableau réunit toutes les valeurs avec leur unité, et Détaillée affiche une carte par source de systeminformation, avec des graphiques par cœur. Recherche, filtres par composant, clés de la bibliothèque affichées ou masquées, et copie en JSON
- Page « Sondes » repensée : choix des tuiles affichées sur l'accueil, avec la valeur actuelle de chacune, des compteurs, et les boutons « Masquer les non disponibles » et « Tout afficher »
- Les métriques ne sont collectées que pour les tuiles affichées sur l'accueil, et toutes tant que la page Données ou Sondes est ouverte
- Page Sondes : un interrupteur sur chaque groupe affiche ou masque toutes ses tuiles à la fois, par exemple pour un GPU virtuel qui ne remonte rien (#37, #83)

### Corrections

- Sous Windows, la tuile RAM et les valeurs de mémoire de la page Données restaient figées à leur valeur du lancement de Metrx : elles suivent maintenant la mémoire utilisée, comme le Gestionnaire des tâches (#110)
- Sous Windows, le socket du processeur s'affichait toujours « FP6 », à cause d'un bug de systeminformation (#108)
- Cartes graphiques NVIDIA : une valeur que la carte ne remonte pas (par exemple la vitesse du ventilateur sur beaucoup de portables) s'affiche comme non disponible au lieu de 0
- Graphique de l'horloge du processeur : quand l'horloge dépasse la fréquence maximale annoncée, ou quand aucune n'est annoncée, la plus haute fréquence lue depuis le lancement de Metrx devient le maximum du graphique et de ses seuils, au lieu de couper la courbe (#109)
- Les graduations d'un axe utilisent toutes le même multiple : 500 MHz s'affiche « 0,5 » sous le « 1 » de 1 GHz, au lieu de « 500 » (#109)
- Les lignes de seuil d'un graphique suivent maintenant son échelle, par exemple après une fusion de graphiques
- Sur la page Données, « Masquer les clés » masque aussi les noms des fonctions de systeminformation sous le titre des cartes (vues Synthèse et Détaillée) et sur les lignes de source de la vue Tableau (#105)
- L'échelle verticale d'un graphique fusionné couvre maintenant toutes ses séries (par exemple 32 Go de RAM avec 8 Go de VRAM)
- Les statistiques affichaient l'horloge du processeur en MHz au lieu de GHz
- L'infobulle des graphiques ignorait la précision des valeurs (52,3 °C dans l'infobulle, 52 °C sous le graphique)
- Les unités s'affichent sous forme de symboles, dans la langue de l'application : o / B pour les octets, Hz, W, °C, %
- La fenêtre de fusion proposait des graphiques absents de l'accueil, comme la VRAM d'un GPU qui ne la remonte pas : fusionner un graphique avec l'un d'eux le faisait disparaître
- Ouvrir Metrx juste après le démarrage de l'ordinateur affichait une erreur de mise à jour, car le réseau n'était pas encore prêt : la vérification automatique attend maintenant que le réseau soit connecté et que le DNS trouve GitHub, réessaie en silence chaque minute (5 fois au plus) si elle échoue encore, et seule une vérification manuelle affiche les erreurs
- Les métriques que le matériel ne remonte pas affichaient 0 : leur tuile indique maintenant « Non disponible » et peut être masquée depuis la tuile ou la page Sondes (utilisation, température, horloge, vitesse du ventilateur et VRAM utilisée des GPU autres que NVIDIA, température du processeur sans capteur)
- La pastille de couleur des valeurs sous les graphiques était écrasée quand la valeur était longue (Go, GHz, W)
- Changer de thème met maintenant à jour les graphiques tout de suite, sans recharger l'application (#81)
- Les tailles de mémoire étaient calculées en base 1000, et 16 Go de RAM s'affichaient 17,18 Go : la RAM, la VRAM et les caches utilisent maintenant la base 1024, comme macOS et Windows, avec des graduations rondes (4 Go, 8 Go…)
- La tuile RAM comptait le cache des fichiers comme de la mémoire utilisée, et semblait presque toujours pleine sur macOS : elle affiche maintenant la mémoire réellement active (`active`, hors cache), comme la synthèse de la page Données. Toutes les valeurs de mémoire restent listées sur la page Données
- Le minimum, le maximum et la moyenne au-dessus des graphiques comparaient des valeurs déjà converties dans des unités différentes (900 MHz et 4,4 GHz donnaient un minimum de 4,4) : ils sont maintenant calculés sur les valeurs brutes et affichés avec leur unité, dans l'ordre minimum, maximum, moyenne. Une valeur que le matériel ne remonte pas ne compte plus comme 0
- Le graphique de l'horloge du processeur était toujours proche de ses seuils d'alerte : son échelle et ses seuils utilisent maintenant la fréquence maximale du processeur, et non plus la plus haute fréquence de la lecture en cours (#79)
