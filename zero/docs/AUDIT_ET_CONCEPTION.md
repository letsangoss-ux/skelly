# PROJECT ZERO — Audit (étape 1) et conception (étape 2)

Document de travail. Rien n'est implémenté ici sauf le **lot 1 (photos des suspects)**. Chaque lot ci-dessous est indépendant, testable seul, et ne démarre qu'après validation.

---

## ÉTAPE 1 — AUDIT

### 1.1 Ce qui fonctionne (à protéger)
- **Moteur serveur** (`zero/engine.js`, 727 lignes) : source de vérité, solutions jamais envoyées au navigateur, documents privés filtrés côté serveur, rôles tournants, votes (égalité → 2e tour → option prudente), reconnexion par jeton, absence après 120 s, sauvegardes JSON. 424 vérifications automatiques passent (`npm run test:zero`).
- **Scénario vérifié par le code** (`zero/check-case.js`) : les 22 solutions sont recalculées indépendamment (chiffrements, dates, logique, badges). Toute modification du scénario doit continuer à passer ce vérificateur.
- **Anti-monopolisation** : chaque spécialité mène au moins une énigme par chapitre (vérifié), pièces réparties, confrontation réservée à l'Enquêteur, sélection des preuves réservée au Coordinateur, sections du rapport réparties.

### 1.2 Chiffres mesurés
| Chapitre | Documents | Mots de documents | Énigmes (Analyste/Enquêteur/Crypto/Coord.) |
|---|---|---|---|
| 1 L'intrusion | 7 | 460 | 1 / 1 / 1 / 1 |
| 2 Les archives | 12 | 661 | 1 / 1 / 1 / 1 |
| 3 Les suspects | 10 | 660 | 1 / 1 / 1 / 1 |
| 4 Le protocole ZERO | 7 | 516 | 2 / 1 / 1 / 1 |
| 5 La trahison | 12 | 549 | 1 / 1 / 1 / 2 |
| 6 La vérité | 0 | 0 | — (rapport) |
| **Total** | **48** | **≈ 2 850** | 22 énigmes · 40 questions d'interrogatoire · 13 confrontations |

**Constat n°1 — la durée de 60 à 120 min n'est pas démontrée.** Lire tous les documents prend ~16 minutes. Le reste doit venir de la réflexion et de la discussion, ce qui est plausible pour 22 énigmes à 3-4, mais **je n'ai pas chronométré de vraie partie**. Estimation honnête : 60-90 min pour une équipe à l'aise, davantage avec la lecture approfondie que le lot 3 va apporter. À mesurer en partie test réelle.

### 1.3 Points faibles — expérience
1. **Aucune introduction au monde.** Le joueur voit l'écran « Chapitre 1 » sans jamais apprendre ce qu'est SKELLY, pourquoi il est là, ni qui est la Directrice Marchetti (nommée dans le texte d'intro, absente de tout document). La visite guidée explique l'interface, pas l'univers.
2. **Toutes les salles sont visibles dès la première seconde.** Dix entrées de menu, même si l'aide contextuelle atténue le problème. Pas de découverte progressive.
3. **Documents :** tous rendus avec la même police machine à écrire et le même fond papier. Un mail, un PV, une fiche RH, un journal informatique ne se distinguent que par leur contenu. Les corps de texte sont de simples blocs `<pre>`.
4. **Hypothèse obligatoire à chaque chapitre** : utile pour la participation, mais perçue comme une case à cocher. À conserver, à mieux habiller (voir 2.3).
5. **Mobile :** la barre du haut et le mur de liège débordent sur un écran de 390 px (constaté sur capture). Le jeu reste jouable à l'ordinateur, qui est la cible déclarée, mais la mise en page n'est pas finie.
6. **Aucun son, aucune mise en scène des révélations** : une révélation majeure apparaît comme une ligne grise dans le chat.

### 1.4 Points faibles — narration et cohérence (vérifiés dans le code)
| # | Constat | Gravité |
|---|---|---|
| A | **Les décisions n'ont aucune conséquence narrative.** Les drapeaux `told_marchetti`, `leaked`, `ines_alerted`, `archive_lost`, `theo_custody` sont posés mais **jamais relus** : seul le score change. Les joueurs votent « pour rien » en dehors d'une phrase de texte. | Haute |
| B | **Incohérence du choix « Désactiver le protocole » (chapitre 4).** Le texte dit que tout est effacé, mais le chapitre 5 remet un message « trouvé dans la partition ZERO » (document D44). | Haute |
| C | **Document E (audit 2023) altéré sans explication.** Le registre de hachage du chapitre 2 révèle deux documents altérés : le contrat NTP (expliqué au chapitre 3 : ZERO a effacé le nom de Delorme) et l'audit 2023 (**jamais expliqué**). Fil narratif laissé en l'air. | Moyenne |
| D | **14 fichiers modifiés (D01) contre 8 fichiers listés (D06).** Non contradictoire (le registre ne couvre que `/srv/archives`) mais ambigu à la lecture. À clarifier dans le texte. | Basse |
| E | **Marchetti est le moteur de toute l'histoire** mais n'apparaît dans aucun document avant le chapitre 5 : pas de directive, pas de mail, pas de voix. La révélation finale perd en force. | Haute |
| F | **Théo déjà arrêté au chapitre 3 (vote) puis « arrêté » au chapitre 5 (obéir)** : redondant. | Basse |
| G | **Lemoine n'apparaît qu'au chapitre 5.** Personnage utile mais introduit trop tard pour que la mise en cause paraisse méritée. | Moyenne |
| H | **Chronologie à résoudre sans fil narratif au chapitre 1** : les énigmes sont bonnes mais le joueur ne sait pas encore *pourquoi* l'heure compte. | Moyenne |

### 1.5 Points faibles — technique
- **Rendu client par reconstruction complète** de la salle active à chaque état serveur (conservation des champs par un système de brouillons). Fonctionne, mais fragile : toute nouvelle salle avec des champs devra suivre la même règle, et les animations d'entrée seront relancées à chaque rendu. À traiter avant d'ajouter des transitions (lot 6).
- **Un seul fichier client de 608 lignes** (`public/js/zero.js`) qui mélange rendu, icônes, scène SVG, visite guidée et actions. À découper en modules avant d'ajouter du contenu (lot 2).
- **Polices distantes (Google Fonts)** : si le réseau les bloque, retour à des polices de secours (déjà prévu, mais le rendu documentaire s'appauvrit).
- **Sauvegardes sur disque local** : perdues sur un hébergeur à disque éphémère (déjà signalé).
- **Aucun test d'interface** automatique : la vérification visuelle repose sur des captures manuelles. À ajouter (parcours Playwright minimal) dans le lot 8.

### 1.6 Participation (équilibre entre joueurs)
- Les énigmes sont bien réparties (tableau 1.2). La charge **en lecture** varie : chapitre 2, l'Analyste lit 196 mots, les trois autres ~95 chacun ; chapitre 4, le Coordinateur lit 131 mots contre 38 pour le Cryptanalyste. Écarts acceptables mais à lisser quand les documents seront retravaillés.
- **À 3 joueurs**, le porteur du rôle Coordinateur cumule deux spécialités : charge plus lourde, que la rotation répartit mais ne compense pas. Piste : lui confier moins de documents privés pour sa spécialité principale.
- **Risque de spectateur** : l'Enquêteur est le seul à pouvoir confronter ; pendant ce temps les autres n'ont rien à faire. Piste : rendre les confrontations *proposées* par n'importe qui et *exécutées* par l'Enquêteur (voir lot 5).

---

## ÉTAPE 2 — CONCEPTION

### 2.1 Identité visuelle (lot 2)
**Principe :** un *logiciel d'investigation gouvernemental* qui contiendrait des *archives papier numérisées*. Deux matières seulement, bien distinctes :
- **L'interface** (SKELLY OS) : bleu-ardoise désaturé, surfaces mates, filets fins. Pas de néon, pas de lueur.
- **Les pièces à conviction** : papier, carton, tampon, photo. Elles « sortent » de l'écran par leur chaleur.

**Palette proposée** (remplace les noirs profonds et le bleu électrique actuel) :
| Usage | Couleur |
|---|---|
| Fond de l'application | `#0E141C` ardoise nuit |
| Panneaux | `#151D28` / `#1B2532` |
| Filets | `#273446` |
| Texte principal | `#D9DEE6` |
| Texte secondaire | `#8A97A8` |
| Accent principal (actions, sélection) | `#6FA3C7` bleu acier |
| **Confidentiel / alerte** | `#B8433F` rouge brique (jamais en aplat large) |
| **Preuve établie / validé** | `#6FA58A` vert sauge |
| **Hypothèse / à vérifier** | `#C9A25A` ambre sourd |
| Papier | `#E9E2D0`, encre `#23201A`, kraft `#B79A68` |

Règle : **un seul accent par écran**. Le rouge est réservé au confidentiel et aux alertes, ce qui lui redonne du poids.

**Typographies :**
| Rôle | Police | Pourquoi |
|---|---|---|
| Titres institutionnels | *Rajdhani* (conservée) ou *Barlow Semi Condensed* | Sobre, lisible, « agence » |
| Texte long des documents | **serif de lecture** : *Source Serif 4* (ou *Libre Baskerville*) | Remplace la machine à écrire pour les rapports : confortable, crédible |
| Courriers/PV officiels | même serif, en-têtes en petites capitales | Papier à en-tête SKELLY |
| Journaux, codes, terminal, métadonnées | *JetBrains Mono* | Uniquement quand c'est du technique |
| Annotations manuscrites (post-it, légendes) | *Caveat* (conservée) | Usage réduit, jamais pour du texte à lire |
| *Special Elite* (machine à écrire) | **réservée** aux tampons et étiquettes de dossier | Plus pour les corps de texte |

### 2.2 Les documents comme pièces à conviction (lot 2)
Un **gabarit par type de document**, choisi automatiquement par le champ `kind` (à enrichir) :
| Type | Rendu |
|---|---|
| Rapport / note interne | Papier à en-tête SKELLY, référence, classification en tampon, marges, pied de page « Page 1/1 » |
| Courriel | Fenêtre de messagerie (De, À, Objet, date), corps en sans-serif |
| PV d'audition | Papier jaune pâle, lignes numérotées, bloc signature |
| Fiche RH / profil | Fiche cartonnée avec photo agrafée, champs à étiquettes |
| Journal informatique | Terminal sombre, monospace, lignes numérotées, anomalies surlignées |
| Photographie | Tirage avec bordure blanche, légende manuscrite, bandeau EXIF |
| Tableau (badges, hachages) | Vrai tableau HTML avec en-têtes, lignes zébrées |
Les contenus textuels actuels sont conservés mot pour mot (les solutions en dépendent) ; seule la **mise en forme** change. Tout ajout de texte passe par `check-case.js`.

### 2.3 Navigation et accompagnement (lot 4)
- **Découverte progressive** : au chapitre 1, seules **Briefing, Dossiers, Messagerie** sont ouvertes ; le **Terminal** s'ouvre quand l'Analyste reçoit sa première pièce technique, **Cryptanalyse** quand un message chiffré apparaît, **Suspects** quand un témoin est disponible, **Chronologie** et **Tableau de preuves** au premier événement à situer. Chaque ouverture est annoncée par une **alerte interne** (« Nouveau module disponible : Terminal ») et un court encart d'explication.
- **Boussole en trois niveaux** (remplace la liste de six pastilles) :
  1. **Objectif du chapitre** (une phrase, jamais change).
  2. **Piste en cours** (ce que l'équipe cherche maintenant).
  3. **Votre contribution** (obligatoire) + **Pour aller plus loin** (facultatif).
  Aucune réponse n'est jamais donnée ; on indique *où regarder* et *pourquoi*.
- **L'hypothèse** devient la « note de piste » : même exigence (une par chapitre), mais présentée comme une contribution au tableau de l'équipe.

### 2.4 Lore et prologue (lot 3)
**SKELLY (proposition, compatible avec le canon actuel : Helios-7 ouvert en 2021, CHRYSALIDE en 2022) :**
agence de renseignement chargée de la **protection des infrastructures numériques sensibles de l'État**. Deux divisions : **Infrastructures** (centres de données, dont Helios-7 ; serveurs d'archives, dont ARGOS) et **Protection** (programme classifié CHRYSALIDE). La Directrice Hélène Marchetti est à la fois la fondatrice et la garante.
**Pourquoi les joueurs ?** Marchetti réunit une **cellule d'investigation externe** (« Classified Investigation Unit »), quatre spécialistes issus de services différents, **sans nom officiel**, parce qu'elle prétend ne pas pouvoir faire confiance à ses équipes après la fuite. *(La vraie raison, révélée au chapitre 5 : elle a besoin d'enquêteurs sans lien avec Helios pour désigner un coupable.)*

**Prologue, ~3 minutes, passable après la première fois** (une « transmission » en 6 temps) :
1. **Connexion** : séquence d'authentification, habilitation provisoire attribuée aux quatre joueurs.
2. **Dossier d'accueil SKELLY** : l'agence, ses deux divisions, en trois fiches.
3. **Message de la Directrice** (texte animé, bandeau audio visuel) : contexte, ton ferme et fatigué.
4. **L'alerte de 06h12** : l'événement déclencheur, présenté comme un journal.
5. **Ordre de mission** : objectif général, règle de confidentialité, premier lieu : ARGOS-3.
6. **Affectation** : chaque joueur découvre sa spécialité du chapitre et pourquoi elle compte.

**Corrections de cohérence prévues** (voir tableau 1.4) : A (conséquences des décisions : chaque drapeau modifie un document ou une réplique ultérieure), B (nouveau texte du choix « désactiver » : le protocole est effacé, ZERO laisse une copie ailleurs, D44 devient « retrouvé dans une sauvegarde »), C (nouveau document au chapitre 5 : Morel a retouché l'audit 2023 pour supprimer l'alerte de Delorme), E (trois documents de Marchetti répartis sur les chapitres 1, 3 et 4), F (condition `theo_custody`), G (Lemoine mentionné dès le chapitre 2), H (une phrase de contexte dans les intro des énigmes 1-2). **Aucune solution n'est modifiée.**

### 2.5 Salle des suspects v2 (lot 5)
- Fiche en **dossier cartonné** : photo (vos fichiers), identité, âge, fonction, **antécédents** (nouveau champ), historique, relations, motivations, emploi du temps.
- **Cases verrouillées** (« [À découvrir] ») qui se remplissent au fil de l'enquête : un tampon « MIS À JOUR » apparaît quand un élément est découvert.
- **Carte des relations** : graphe simple entre les personnages, les liens apparaissent quand un document les établit.
- Interrogatoire : l'historique en **transcription de séance**, avec horodatage.

### 2.6 Immersion (lot 6) — sobre et optionnelle
- **Révélations majeures mises en scène** (4 à 5 sur toute la partie) : le fond s'assombrit, un tampon « RÉVÉLATION » apparaît, le texte clé est lu progressivement. Les autres événements restent des alertes discrètes.
- **Alertes internes** : petits bandeaux en haut à droite style « SKELLY SECURE-NET », avec catégorie (document, module, équipe, alerte).
- **Transitions de chapitre** : générique d'ouverture de dossier (3 s).
- **Chargements crédibles** pour le terminal et les recherches (0,4-0,8 s, pas plus).
- **Sons** : générés par le navigateur (aucun fichier à héberger, pas de droits d'auteur) : ambiance de fond très discrète, bip de notification, sons de tampon et de papier. **Désactivés par défaut jusqu'au premier clic, avec un interrupteur visible.**
- **Garde-fous** : respect de « mouvement réduit », aucun effet clignotant, aucune boucle sonore forte.

### 2.7 Tableau d'enquête et chronologie (lot 7)
- Le **tableau** garde les ficelles, avec : regroupement des pièces par thème, étiquettes de ficelle plus lisibles, zoom, « épingler un document partagé » en un geste depuis le dossier.
- La **chronologie** devient une frise horizontale avec couleurs par source ; l'incohérence d'horloge (cœur du chapitre 1) y est visible en filigrane.
- **Participation** : confrontations *proposées* par tous, *exécutées* par l'Enquêteur ; un « rôle de relecteur » tournant valide les calculs avant soumission d'une énigme (sans bloquer).

### 2.8 Plan d'exécution — un lot à la fois
| Lot | Contenu | Risque pour le jeu | Vérification |
|---|---|---|---|
| **1** | Photos des suspects (**fait**) | Très faible | Test fichiers + capture |
| 2 | Système de design : palette, typographies, gabarits de documents, découpage de `zero.js` en modules | Moyen (toucher au rendu) | Tests moteur + captures de chaque salle |
| 3 | Lore : prologue, dossier SKELLY, documents de Marchetti, corrections A à H | Moyen (scénario) | `check-case.js` + tests 3/4 joueurs |
| 4 | Navigation progressive et boussole | Moyen | Test parcours 3 joueurs |
| 5 | Salle des suspects v2 | Faible | Tests + captures |
| 6 | Immersion : révélations, alertes, sons, transitions | Faible (désactivable) | Test « mouvement réduit » + captures |
| 7 | Tableau d'enquête / chronologie v2, équilibrage | Moyen | Tests + parcours |
| 8 | Responsive mobile, tests d'interface, partie test chronométrée, livraison | Faible | Suite complète |

**Ordre conseillé :** 2 → 3 → 4 → 5 → 6 → 7 → 8. Les lots 2 et 3 peuvent se faire en parallèle côté contenu, mais je recommande de les faire l'un après l'autre pour pouvoir attribuer chaque régression à un seul changement.
