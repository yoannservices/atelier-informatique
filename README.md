# Atelier informatique

Version : 1.0.1 (2026-12-25)

Jeu web 3D de détente (créé le 2026-12-21) : on tient une boutique de réparation en 3D. Les 5 étapes de `docs/PLAN.md` sont faites : vieux téléphones, smartphones, tablettes, portables et PC en panne, PC sur mesure, contrats d’entreprises et employés. Depuis le 2026-12-22 : création libre de PC et de téléphones, vendus en vitrine. Publié le 2026-12-22 (demande de Yoann) : https://yoannservices.github.io/atelier-informatique/, mise à jour par `publier.py`, seulement sur demande.

## Lancer

Serveur du site (port 5180, depuis `public\web\`) : `npx --yes http-server . -p 5180 -c-1 -o`, puis http://localhost:5180/loisirs/atelier-informatique/

## Jeu

- Boutique à la première personne : le client entre et attend au comptoir. On lui parle, on prend ou on refuse son appareil (refus sans pénalité). Il sait, ne sait pas, ou se trompe.
- Appareil en main (un seul à la fois) : étagère « À réparer », puis établi (vue rapprochée), puis étagère « Prêts ». Le propriétaire revient alors ; on lui rend l’appareil au comptoir et il paie. Six appareils au plus à la fois.
- « Attendez ici, 2 min » : le client s’assoit sur le banc (mur droit, deux places). Appareil réparé en main, viser le client : il paie et s’en va. Passé 2 minutes il part et repassera comme d’habitude, sans pénalité. Le temps ne court ni en pause ni dans les menus ; il ne part pas si son appareil réparé est déjà en main. Partie rechargée : il est rentré chez lui.
- Ordinateur du comptoir : outils à acheter, modèles déjà réparés.
- Contours à l'établi : jaune-vert = à enlever maintenant (vis, puis nappe, puis pièce), blanc = visé par la souris. Rien n'est entouré tant que la panne n'est ni annoncée par un client sûr de lui, ni trouvée par un essai. Les pièces ne se soulèvent plus au survol.
- Établi : essais (allumer, chargeur, son, multimètre), démontage, pièce d'origine ou neuve, nappes, vis, système.
- Cinq types d’appareils : vieux téléphone (coque vissée), smartphone et tablette (coque collée, caméra, cache des connecteurs ou bouton d’allumage), portable (dix pièces), PC (sept pièces et quatre câbles d’essai).
- Dix-sept pannes : batterie, port, écran, haut-parleur, pilote du son, virus, système, caméra, bouton d’allumage, contacts oxydés, RAM, SSD, ventilateur, pâte thermique, clavier, alimentation, carte graphique.
- Station de chauffe (120 €, réputation 4) : amène smartphones et tablettes. Maintenir sur la coque pour chauffer la colle, cliquer pour l’ôter, maintenir pour la recoller une fois remise.
- Microscope (200 €, réputation 9) : amène les appareils tombés dans l’eau ; montre les contacts oxydés, puis bouton « Nettoyer les contacts » (carte découverte, batterie débranchée).
- Kit portable (240 €, réputation 14) : amène les portables. Poste d’essai (380 €, réputation 20) : amène les PC. Seringue doseuse (160 €) : la dose de pâte s’arrête toute seule.
- PC : brancher secteur, écran, clavier et souris à l’arrière (clic sur chaque câble). Tout câble oublié, dedans ou dehors, donne un symptôme. Ils se débranchent quand on prend le PC en main ; le branchement automatique les remet.
- PC sur mesure (Coin montage, 500 €, réputation 28, après le poste d’essai) : le client donne un usage, un stockage et un budget. « Choisir les pièces » ouvre huit listes ; la commande est refusée si les pièces ne vont pas ensemble, si le budget est dépassé ou si le besoin n’est pas couvert. Montage depuis un boîtier vide (le contour vert montre la prochaine étape), câbles d’essai, installation du système, test de performances (niveau sur 10 par usage), livraison. Paiement : main-d’œuvre plus un quart du budget économisé. Une pièce posée ne se change qu’après l’avoir déposée ; les pièces changées ne sont pas refacturées.
- Ligne entreprises (600 €, réputation 34, après le Coin montage) : onglets Contrats et Équipe sur l’ordinateur. Contrat = lot de 4 à 8 appareils identiques dans une caisse de l’arrière-salle, un à la fois, sans délai ; chaque appareil est payé quand on le remet réparé, prime et réputation +3 au dernier.
- Équipe : Maya (400 €) puis Karim (800 €), un poste chacun dans l’arrière-salle. Un appareil leur est apporté par un transporteur ou à la main. 45 à 110 s par appareil, 2 % de moins par réparation faite (40 % au plus). Un type appris toutes les 4 réparations, seulement s’il a déjà été réparé dans la boutique. Ils gardent 40 % de la main-d’œuvre (paiement moins pièces) : jamais de réparation à perte. PC sur mesure : jamais confiés. Ils ne travaillent pas en pause ni jeu fermé.
- Boutique (2026-12-24), même onglet Équipe, embauche dans n’importe quel ordre : Léa à l’accueil (600 €) prend toutes les commandes (tous les appareils, à tous les niveaux ; elle prévient quand il n’y a plus de place) et rend les appareils prêts après 15 s si le joueur ne parle pas au client (pas de vente en vitrine) ; Sami, monteur (900 €, garde 40 %), monte les PC sur mesure des clients, 150 s ; Noé (500 €) et Zoé (800 €) au transport, un trajet de 12 s chacun, jamais la même course.
- Arrière-salle (2026-12-24), porte « Réparateurs » entre l’étagère et l’établi : postes de Maya, Karim et Sami, caisse des contrats. Rien ne s’y déplace tout seul : un appareil fini reste au poste, la caisse ne se vide que par les transporteurs (chariot, vrais allers-retours par la porte) ou par le joueur à la main.
- Niveaux 1 à 3 pour les cinq employés (200 € puis 400 €) : Vitesse (× 0,75 puis 0,55) et Savoir. Réparateur : un type de plus ; accueil : Vitesse seulement ; monteur : 2, 4 puis 5 besoins ; transport : 1, 2 puis 3 appareils par trajet.
- Créer sans commande (onglet « Créer » de l’ordinateur) : téléphone (Station de chauffe) ou PC (Coin montage). Nom, couleur, éclairage et pièces au choix, châssis vide, montage guidé. Pièces payées à la commande ; en changer coûte ou rend la différence ; abandonner rend leur prix.
- Vitrine : six emplacements côté rue. Prix libre avec un prix conseillé ; bas, l’appareil part vite, haut, l’acheteur tarde, sans pénalité. « Exposer sans vendre » le garde en décor. L’acheteur regarde la vitrine, vient au comptoir, on vend ou on garde.
- Pâte thermique : un radiateur ôté demande une pâte neuve. Clic sur le processeur pour essuyer, maintenir pour doser, relâcher quand la bulle dit « bonne dose ». Trop, pas assez, sèche ou oubliée : le test de charge le montre.
- Ni chrono ni faillite. Rendu trop tôt : réputation -1, on reprend. Les pièces neuves posées sont retirées du paiement.
- Améliorations : tournevis électrique, visseuse pro, branchement automatique, pose rapide, banc de test.

## Touches

Boutique : ZQSD ou flèches marcher, souris regarder, clic ou E parler, prendre, poser, Maj marcher vite, 1 à 4 répondre.

Établi : clic : déposer une pièce, brancher une nappe. Maintenir : visser, dévisser, chauffer, coller, doser la pâte. Glisser : tourner. Molette : zoom. C : vues. Échap ou Tab : pause.

## Fiche technique

- **Menus (2026-12-22)** : pause = Continuer, Recommencer (garde la sauvegarde), Réglages, Écran titre ; « Effacer la sauvegarde » (deux clics) sur l'écran titre. Titre = Jouer, Réglages, Quitter (retour à l'index du site, `data-quit` ou `window.quitterJeu()`). Règle commune : `Loisirs\prive\REGLES-WEB.md`, « Menus ».
- Three.js r186 par import map, sans build. Deux scènes : boutique (1 unité = 1 m, vitrine vers +z, établi au fond) et établi (1 unité = 1 cm, dos de l’appareil vers +y).
- `src/shop.js` : marche, visée, clients (états come, wait, leave). Clients assis : `sitters`, un par place de `SEAT.at` (états sit, leave), `STAY` = 120 s, pose par les os dans `pose()` (le modèle n’a pas de clip assis), banc `SEAT`. `src/models/shop.js` : décor, rue, emprises `WALLS`, emplacements.
- Clients : `stylized_low_poly_animated_character.glb` (clips Idle et Walk), atlas repeint par `dress()` (visage, teint, habits), 6 tenues, 3 coiffures (`comb()`). Voiture : `npc/car-hatchback.glb`.
- `save.jobs` : `{ n, phone, hint, place, slot }`, place = hand, todo, ready ou bench. `guide(phone, hint)` donne les éléments à entourer. L'ancien format à un seul téléphone est repris par `clean()`.
- Contours : pochoir puis coque gonflée (renderer avec `stencil: true`) ; anneaux pour les vis.
- DA « carte mère » (2026-12-22) : vernis bleu nuit, sérigraphie claire, un accent cuivre (`--acc`), panneaux au coin coupé (`--cut`), choix de menu reliés par une piste (`.path`). Chargement : la barre commune prend la forme de `src/ui/pistes.svg` et le cuivre avance avec le pourcentage (tout en CSS dans `style.css`).
- `src/data/devices.js` : types d’appareils (`KINDS`), pièces, vis, nappes, dépendances, pannes, clients, modèles, améliorations.
- `src/logic/game.js` : règles, sans `three`. `src/models/kit.js` : matières, textures, formes, `weld()` (fusion par matière). `src/models/device.js` : téléphones, tablettes et contours. `src/models/computers.js` : portable et PC (`lid`, `lift`, `tail`, `cpu`, `ext`). `src/models/bench.js` : établi et outils. `src/ui/ui.js` : écrans. `src/main.js` : gestes, caméra, sons.
- Souris en boutique : `requestPointerLock({ unadjustedMovement: true })` (repli sans option), puis `src/logic/steady.js` jette les sauts inverses isolés de plus de 50 px.
- État propre aux ordinateurs : `phone.paste` (ok, sec, non, peu, trop) et `phone.ext` (câbles). `start()` de `game.js` renvoie texte, écran et pièce en cause.
- `src/logic/firm.js` : contrats et équipe. Appareil de contrat = job dont `n` ≥ 1 000 000 (`LOT + k × 20 + rang`), relu par `orderOf`. `save.deal`, `save.deals`, `save.team` ; place `team` pour un appareil chez un employé, `by` = qui l’a réparé.
- Rendu de l’établi (`paint` dans `main.js`) : pendant un mouvement, résolution réglée par `perf.js` ; à l’arrêt, une image à pleine résolution puis rien. Tout nouveau changement visible à l’établi doit appeler `wake(ms)`, sinon il n’apparaît qu’au rafraîchissement suivant (1,5 s).
- Boutique : une seule lampe intérieure, chaque lampe ponctuelle coûte environ 2 ms par image sur la Radeon R7 M460.
- `src/data/catalogue.js` : pièces de PC et de téléphone et 5 besoins. `src/logic/build.js` : `clashes` (compatibilité), `power` (niveau par usage, la pièce la plus faible décide), `lacks`, `cheapest` (montage le moins cher, qui fixe le budget : chaque commande a une solution). `phone.build` = pièces choisies, `null` avant la commande. Emplacements `on` (pièce qui porte) et `to` (où va le câble). Formes par pièce dans `computers.js` : `CARD` (cartes graphiques), `RISE` et `cooler()` (ventirads), façades compact, tour et vitrée ; éclairage par matières émissives (`glow`), sans lampe.
- Accueil, monteur, transport : `save.crew`, `CREW` de `devices.js`, `greet`, `commit`, `work` de `firm.js` ; montage du monteur = job place `crew`. Niveaux `fast` et `know` sur chaque employé. Poste du monteur : `DESKS[2]`, au milieu de l’atelier. L’accueil laisse une des six places libre.
- `src/logic/expo.js` : créations et vente. Création = job dont `n` ≥ 500 000 000 (`OWN`), avec `own` (nom, couleur, rgb), `price`, place `expo` ; type `mtel` pour les téléphones montés de zéro (catalogue `PHONE`). `modelOf(job)` donne le modèle. Acheteur : tirage à chaque visite (8 s au moins entre deux), somme des chances plafonnée à 0,7.
- Niveaux d’atelier 0 à 5 (`level`, `POOL`) : ne pas changer les tirages d’un niveau existant, les sauvegardes les recalculent.
- Une nouvelle pièce : `devices.js` (vis, nappe, dépendances) et `SHAPES` de `device.js` (maillages, `film`, `tray`, `screwY`, `plug`).
- Commandes tirées du numéro de client et du niveau d’outils (`order(n, lv)`) ; la première est toujours une batterie.
- Sauvegarde : `atelier-informatique.v1` (relue par `clean()`), volume dans `atelier-informatique.v1.opt`. Garder les identifiants de pièces, modèles et outils.
- Une nouvelle panne doit donner une combinaison d'essais unique : le test le vérifie.
- Console (local) : `__ai`.

## Tests

- `node test/logic.mjs` : chaque panne identifiable et réparable, paiement supérieur à la pièce utile, contours qui mènent à la pièce fautive, étagère, retour du client, sauvegarde abîmée et ancienne.
- Vérifié le 2026-12-24, accueil, monteur, transport : `node test/logic.mjs` ; dans le navigateur (boucle avancée par script) commande prise, transport au poste avec l’appareil en main, réparation, retour et paiement, montage confié au monteur, marche libre après embauche depuis l’ordinateur. Pas joué à la main ; prix et durées pas réglés.
- Vérifié le 2026-12-24, arrière-salle : `node test/logic.mjs` ; dans le navigateur (boucle avancée par script) porte, courses des deux transporteurs avec chariot, caisse du contrat, marche à travers la porte. Vis cachées cherchées par lancer de rayons sur tous les appareils : portable (batterie, charnière d’écran, prise, radiateur) et carte mère du PC sur mesure corrigés. 164 vis visibles en vue par défaut. Deuxième lampe : écart de 0 à 1,5 ms par image dans le navigateur de test (UHD 620, petite fenêtre, mesure bruitée). Pas joué à la main ; images par seconde pas mesurées en plein écran.
- Vérifié le 2026-12-22, vitrine : un téléphone et un PC créés, montés, exposés, vendus, partie relue ; téléphone et PC vitré montés à la souris simulée (PC tour jusqu’au capot), nom et prix tapés au clavier simulé ; refus d’un acheteur, retrait de la vente, abandon ; commande client toujours jouable. Vitrine pleine : 58 à 60 images/s, résolution 0,90 à 0,95 ; établi en mouvement : 60. Rythme des ventes et prix pas réglés en jouant.
- Vérifié le 2026-12-22, étape 5 : signature, caisse, embauche, contrat fini par l’équipe, appareil client confié puis rendu, sauvegarde relue. Boutique : 10 ms par image au lieu de 20, pleine résolution avec deux employés ; établi net à l’arrêt. Son pas écouté, prix et durées pas réglés en jouant.
- Vérifié le 2026-12-22, étape 4 : montage complet d’un PC de jeu (vis, câbles et pâte à la souris simulée, pièces par les boutons « Poser »), système, tests, livraison et pourboire ; portable et PC de l’étape 3 rejoués. Son pas écouté.
- Vérifié le 2026-12-22, étape 3 : brancher les quatre câbles, dévisser, déposer, essuyer, trois doses de pâte, test de charge, à la souris simulée sur le PC ; un portable avec changement de pièce ; environ 60 images/s, résolution automatique entre 0,70 et 1,00 une fois stabilisée (0,45 juste après un changement de qualité).
- Vérifié le 2026-12-22 dans Chrome, automatisé : chauffer, ôter, changer la caméra, recoller ; démontage complet des trois appareils ; environ 60 images/s en Bas, Moyen et Haut (résolution abaissée automatiquement entre 0,60 et 0,85), 255 à 280 appels de dessin.
- Vérifié le 2026-12-21, relancé le 2026-12-22 : parler, prendre, refuser, ranger, reprendre, poser, dévisser à la souris, ranger dans « Prêts », rendre, payer, outils, pause.
- Souris en vrai jeu : retours en arrière disparus, confirmé par Yoann le 2026-12-22.
- Pas vérifié : le son à l'oreille, le toucher.
