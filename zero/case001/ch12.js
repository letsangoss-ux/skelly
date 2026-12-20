const C = require('../crypto');

// ---------- Données chiffrées fabriquées par le code : toujours cohérentes avec leurs solutions ----------
const MSG1_PLAIN = "L HORLOGE DU SERVEUR MENT CHERCHEZ LE DECALAGE";
const MSG1_KEY = 3; // = nombre de fichiers antidatés (P1_1)
const MSG1 = C.group5(C.caesar(MSG1_PLAIN, MSG1_KEY));

const MSG2_PLAIN = "QUATRE MATRICULES EFFACES UN SEUL VIVANT SOUS NOUVELLE IDENTITE";
const MSG2_KEY = 'HELIOS';
const MSG2 = C.group5(C.vigenere(MSG2_PLAIN, MSG2_KEY));

module.exports = [
  // =====================================================================
  // CHAPITRE 1 — L'INTRUSION
  // =====================================================================
  {
    id: 1, title: "L'INTRUSION", subtitle: 'Mars 2029 — Serveur ARGOS-3',
    intro: [
      "12 mars 2029. 06h12. Dans les sous-sols de SKELLY, une alarme silencieuse s'allume sur la console d'une opératrice de nuit.",
      "Le serveur ARGOS-3, qui abrite les archives sensibles de l'agence, a été visité. Quatorze fichiers ont changé. Rien n'a été volé. Rien n'a été détruit. Et pourtant, certains fichiers semblent avoir été modifiés avant même d'exister.",
      "La Directrice Hélène Marchetti vous a réunis en urgence. Quatre enquêteurs, aucun nom officiel. « Trouvez qui se cache derrière ce pseudonyme : ZERO. Vite, et discrètement. »",
      "Votre première piste sera l'heure. Dans cette affaire, chaque minute compte : l'heure exacte de l'intrusion désignera, ou innocentera, un suspect.",
    ],
    objectives: [
      "Comprendre quels fichiers ont été falsifiés",
      "Décoder le premier message laissé par ZERO",
      "Reconstituer l'ordre réel des événements de la nuit",
      "Déterminer l'heure exacte de l'intrusion",
    ],
    docs: [
      { id: 'D01', title: "Rapport d'alerte SIEM — ARGOS-3", kind: 'doc', owner: 'all', body:
`SKELLY — CENTRE DE SUPERVISION — RAPPORT D'ALERTE N° 2029-0312-001
Classification : CONFIDENTIEL

Système concerné : ARGOS-3 (division Archives, salle technique -1)
Alerte levée : 12/03/2029, console opérateur à 06h12 (heure locale CET)
Nature : modification non autorisée de 14 fichiers sensibles (dont 8 dans /srv/archives : voir le registre de métadonnées)
Compte utilisé : tbrandt (ingénieur sécurité)
Poste source : WS-ARCH-07
Observation de l'analyste : « anomalies d'horodatage importantes ; l'horloge d'ARGOS-3 semble ne pas être fiable ».

Aucune donnée n'a été exfiltrée à notre connaissance. Le pseudonyme « ZERO » figure dans un fichier laissé à la racine.` },
      { id: 'D02', title: "Journal d'authentification brut d'ARGOS-3", kind: 'log', owner: 0, body:
`# /var/log/auth.log — horloge interne d'ARGOS-3 (UTC)
2029-03-12 03:41:55  sshd  Accepted publickey for svc_backup from 10.3.0.4
2029-03-12 03:47:12  sshd  Accepted password for tbrandt from 10.3.7.7 (WS-ARCH-07)
2029-03-12 03:47:40  sudo  tbrandt : TTY=pts/2 ; COMMAND=/bin/ls /srv/archives
2029-03-12 04:05:03  sudo  tbrandt : TTY=pts/2 ; COMMAND=/usr/bin/shred /var/log/auth.log.1
2029-03-12 04:05:44  sshd  Session closed for user tbrandt
# NOTE : toutes les heures ci-dessus sont celles de l'horloge d'ARGOS-3, qui journalise en UTC.` },
      { id: 'D03', title: 'Déposition de Gaëlle Perrin, opératrice de nuit', kind: 'doc', owner: 1, body:
`PROCÈS-VERBAL — Audition du 12/03/2029, 08h30
Témoin : Gaëlle Perrin, opératrice SOC.

« L'alerte est apparue sur ma console à 6h12, d'après l'horloge de mon poste, qui est synchronisée correctement.
Mais l'horodatage interne de l'alerte, celui que le serveur a écrit, affichait 8h24. J'ai noté les deux dans ma main courante.
J'en ai déduit que l'horloge du serveur avance. Je n'ai pas cherché plus loin. »

(Lecture du PV validée par le témoin.)` },
      { id: 'D04', title: 'SEQ-ZERO-001 — séquence interceptée', kind: 'log', owner: 2, body:
`Fichier trouvé à la racine d'ARGOS-3 : /zero.txt

   ${MSG1}

Note du laboratoire : texte en capitales, aucune ponctuation. Chiffrement par décalage simple, vers l'avant.
La clé n'est pas dans le fichier. Le laboratoire pense qu'elle correspond « au nombre de fichiers antidatés » trouvés par l'analyse numérique.` },
      { id: 'D05', title: 'Fiche technique : fuseaux horaires et ordonnancement', kind: 'doc', owner: 3, body:
`SKELLY — DIRECTION TECHNIQUE — Fiche de rappel

• Les serveurs (dont ARGOS-3) journalisent en UTC.
• Le bâtiment (badges, accueil, consoles opérateurs) fonctionne en heure locale française.
• Le 12 mars 2029, la France est en heure d'hiver (CET) : heure locale = UTC + 1 heure.
• L'heure d'été (UTC + 2) ne commence que le dimanche 25 mars 2029.

Pour comparer deux événements, convertissez-les d'abord dans le même fuseau ET corrigez l'éventuelle dérive d'horloge du système source.` },
      { id: 'D06', title: "Registre de métadonnées — /srv/archives (8 fichiers)", kind: 'table', owner: 0, body:
`N°  FICHIER                         CRÉÉ LE              MODIFIÉ LE
1   budget_2028.xlsx                2028-11-02           2029-02-14
2   contrat_helios.pdf              2029-03-12           2023-11-20
3   rapport_audit.docx              2028-09-10           2028-12-01
4   liste_personnel.csv             2029-03-12           2024-01-09
5   procedure_incendie.pdf          2025-05-05           2029-01-17
6   registre_incident_h7.log        2029-03-12           2023-11-15
7   organigramme.png                2027-03-30           2029-02-02
8   notes_reunion.txt               2026-06-01           2026-06-01` },
      { id: 'D07', title: 'Trace système récupérée (poste WS-ARCH-07)', kind: 'log', owner: 'unlock', body:
`# Fragment récupéré dans /var/.sys_trace
poste        : WS-ARCH-07
emplacement  : salle d'archives, niveau -1 (poste en libre accès)
dernière session : tbrandt — ouverte à distance depuis la console locale
périphérique : lecteur USB « CLONE-RFID » connecté le 02/03/2029 à 22h14
NOTE : un lecteur de badges RFID n'a rien à faire dans une salle d'archives.` },
      { id: 'D51', title: 'Ordre de mission — Affaire 001', kind: 'mail', owner: 'all', body:
`De : Hélène Marchetti, Directrice de SKELLY
À : Cellule d'investigation (accès provisoire)
Objet : ORDRE DE MISSION — Affaire 001
Date : 12/03/2029, 07h02

Vous n'existez pas officiellement. C'est voulu.

Depuis 06h12, les archives d'ARGOS-3 ont été visitées par un intrus qui signe « ZERO ». Il n'a rien volé. Il a laissé des dates impossibles et un message.

Je ne peux pas confier cette affaire à mes services : la fuite vient peut-être de l'intérieur.

Votre mission : établir comment il est entré, quand, avec quels moyens, et qui est ZERO. Vous me remettrez un rapport écrit, signé par chacun de vous. Ne procédez à aucune arrestation sans me prévenir.

Tout ce que vous trouverez est confidentiel. Ne le partagez avec personne en dehors de cette cellule.

— H. Marchetti` },
    ],
    puzzles: [
      { id: 'P1_1', title: 'Fichiers antidatés', lead: 0, type: 'multi',
        help: "Comment faire : ouvrez le document « Registre de métadonnées » (D06, chez l'Analyste). Pour chaque ligne, comparez la date de CRÉATION et la date de MODIFICATION. Cochez les fichiers modifiés AVANT d'avoir été créés. L'Analyste valide, les autres vérifient avec lui dans la messagerie.",
        statement: "Le registre de métadonnées d'ARGOS-3 contient huit fichiers. Certains ont une date de modification… antérieure à leur création. Sélectionnez tous les fichiers falsifiés.",
        needs: "Registre de métadonnées (Analyste)",
        options: [
          { id: '1', label: '1 · budget_2028.xlsx' }, { id: '2', label: '2 · contrat_helios.pdf' }, { id: '3', label: '3 · rapport_audit.docx' },
          { id: '4', label: '4 · liste_personnel.csv' }, { id: '5', label: '5 · procedure_incendie.pdf' }, { id: '6', label: '6 · registre_incident_h7.log' },
          { id: '7', label: '7 · organigramme.png' }, { id: '8', label: '8 · notes_reunion.txt' } ],
        solution: ['2', '4', '6'],
        hints: ["Comparez, ligne par ligne, la date de création et la date de modification.", "Un fichier ne peut pas être modifié avant d'avoir été créé. Repérez les lignes où la modification est plus ancienne que la création.", "Trois fichiers sont concernés, tous créés le 12/03/2029."],
        fact: "Trois fichiers antidatés (contrat_helios.pdf, liste_personnel.csv, registre_incident_h7.log) ont été créés la nuit de l'intrusion avec de fausses dates de modification de 2023-2024. Tous concernent Helios-7.",
        penalty: 15 },
      { id: 'P1_3', title: 'Première séquence de ZERO', lead: 2, type: 'text', after: ['P1_1'],
        help: "Comment faire : le Cryptanalyste ouvre la salle « Cryptanalyse », choisit la méthode « César », colle le message du document D04 et saisit comme clé le nombre trouvé à l'énigme précédente, en mode « Déchiffrer ». Puis recopiez la phrase ici.",
        statement: "ZERO a laissé un message chiffré. Déchiffrez-le et saisissez la phrase complète (sans ponctuation).",
        needs: "Séquence interceptée (Cryptanalyste) · Clé : le nombre de fichiers antidatés (Analyste)",
        placeholder: 'Phrase déchiffrée',
        accept: [MSG1_PLAIN], normalize: 'letters',
        hints: ["Utilisez l'outil de la salle Cryptanalyse : chiffre de César. Il faut une clé numérique.", "La clé est le nombre de fichiers antidatés. Le chiffrement décale les lettres vers l'avant : il faut donc décaler vers l'arrière.", "Clé 3, mode « déchiffrer ». Le message parle d'une horloge."],
        fact: "Message de ZERO déchiffré : « L'horloge du serveur ment. Cherchez le décalage. » L'horloge d'ARGOS-3 est volontairement faussée.",
        penalty: 15 },
      { id: 'P1_2', title: "Ordre réel des événements", lead: 3, type: 'order', after: ['P1_3'],
        help: "Comment faire : ramenez chaque heure à l'heure locale du bâtiment (fiche des fuseaux chez le Coordinateur, dérive d'horloge dans la déposition de l'Enquêteur). Puis classez avec les flèches ↑ ↓.",
        statement: "Remettez ces événements de la nuit du 11 au 12 mars dans leur ordre CHRONOLOGIQUE RÉEL. Attention : ils viennent de systèmes dont les horloges ne sont pas les mêmes.",
        needs: "Fuseaux horaires (Coordinateur) · Dérive de l'horloge (Enquêteur : déposition) · Message de ZERO (Cryptanalyste)",
        items: [
          { id: 'e1', label: "Badge SORTIE — I. Calvet : 19h10 (heure locale du bâtiment)" },
          { id: 'e2', label: "Badge ENTRÉE — T. Brandt : 21h05 (heure locale du bâtiment)" },
          { id: 'e3', label: "Sauvegarde automatique d'ARGOS-3 : 21h10 (horloge du serveur, UTC)" },
          { id: 'e4', label: "Première connexion de « tbrandt » sur ARGOS-3 : 03h47 (horloge du serveur, UTC)" },
          { id: 'e5', label: "Effacement du journal de connexion : 04h05 (horloge du serveur, UTC)" },
          { id: 'e6', label: "Alerte sur la console de l'opératrice : 06h12 (heure locale du bâtiment)" },
          { id: 'e7', label: "Badge SORTIE — T. Brandt : 06h50 (heure locale du bâtiment)" } ],
        solution: ['e1', 'e3', 'e2', 'e4', 'e5', 'e6', 'e7'],
        verify: { skewMin: 132, events: [['e1', 'loc', '19:10'], ['e2', 'loc', '21:05'], ['e3', 'srv', '21:10'], ['e4', 'srv', '03:47'], ['e5', 'srv', '04:05'], ['e6', 'loc', '06:12'], ['e7', 'loc', '06:50']] },
        hints: ["Les événements du serveur sont en UTC et décalés. Ramenez tout à l'heure locale du bâtiment.", "Dérive : le serveur avance de 2h12 (8h24 affiché au lieu de 6h12). Puis UTC → heure locale : +1 h.", "Heure locale réelle = heure serveur − 2h12 + 1h. Par exemple la sauvegarde de 21h10 correspond à 19h58."],
        fact: "Chronologie rectifiée : la sauvegarde d'ARGOS-3 a eu lieu à 19h58 locales (avant l'arrivée de Brandt à 21h05). Les connexions malveillantes se situent à 02h35 et 02h53.",
        penalty: 20 },
      { id: 'P1_4', title: "Heure réelle de l'intrusion", lead: 1, type: 'text', after: ['P1_3'],
        help: "Comment faire : même calcul que pour l'ordre des événements, mais pour une seule heure : l'heure du journal brut, moins la dérive du serveur, plus le décalage UTC → heure locale. Écrivez le résultat au format HH:MM.",
        statement: "À quelle heure LOCALE (heure du bâtiment, format HH:MM) a eu lieu la première connexion de « tbrandt » sur ARGOS-3 ?",
        needs: "Journal brut (Analyste) · Dérive (déposition, Enquêteur) · Fuseau (Coordinateur) · Message de ZERO (Cryptanalyste)",
        placeholder: 'HH:MM', accept: ['0235'], normalize: 'digits',
        hints: ["Le journal indique 03h47 sur l'horloge du serveur : ce n'est pas l'heure réelle.", "Le serveur avance de 2h12, et il journalise en UTC alors que le bâtiment est en UTC+1.", "03h47 − 2h12 = 01h35 UTC, soit une heure de plus en heure locale."],
        fact: "L'intrusion a débuté à 02h35 (heure locale), depuis le poste WS-ARCH-07, avec les identifiants de Théo Brandt.",
        penalty: 15 },
    ],
    terminal: {
      prompt: 'skelly@argos-3:~$', motd: "ARGOS-3 — accès d'investigation SKELLY. Tapez « help ».",
      files: {
        'auth.log': { text: "Voir le document D02 pour l'extrait. Dernières lignes :\n03:47:12 Accepted password for tbrandt from 10.3.7.7 (WS-ARCH-07)" },
        'zero.txt': { text: "Message de ZERO (voir document SEQ-ZERO-001). Le chiffrement est à décoder dans la salle Cryptanalyse." },
        'archives.idx': { text: "/srv/archives : 8 fichiers. Voir document D06 pour les métadonnées." },
        '.sys_trace': { deleted: true, role: 0, reveals: ['D07'], text: "(fragment récupéré — voir le document D07)" },
        'notes_admin.txt': { text: "Rappel admin : ARGOS-3 se synchronise sur un service de temps hérité. Contrat de maintenance — voir le service juridique." },
      },
      exec: {
        'whois ws-arch-07': { out: "WS-ARCH-07 — poste partagé, salle d'archives (niveau -1). Dernier utilisateur : tbrandt. Appartient au parc Archives, pas au parc Sécurité." },
        'uptime': { out: "ARGOS-3 : actif depuis 118 jours. Dérive horaire constatée : voir procédure de synchronisation." },
      },
    },
    interviewees: ['perrin'],
    decision: {
      id: 'DEC1', title: "Premier suspect",
      question: "Le compte de Théo Brandt a servi à l'intrusion depuis un poste partagé. Que décide l'équipe ?",
      options: [
        { id: 'arrest', label: "Faire arrêter Théo Brandt immédiatement" },
        { id: 'watch', label: "Placer Théo Brandt sous surveillance discrète" },
        { id: 'ws07', label: "Enquêter d'abord sur le poste WS-ARCH-07 et ses accès, sans accuser personne" },
      ],
      default: 'ws07',
      effects: {
        arrest: { score: -100, text: "L'arrestation de Brandt alerte tout le service. Dans la nuit, trois bases de données sont encore nettoyées. ZERO a gagné du temps." },
        watch: { score: -20, text: "La surveillance donne peu : Brandt semble nerveux, mais il se contente de dormir dans la salle de repos. On perd du temps." },
        ws07: { score: 100, text: "Vous remontez la piste du poste partagé WS-ARCH-07 et découvrez qu'un lecteur de badges clonés y a été branché.", reveals: ['D07'] },
      },
    },
    debrief: [
      "Les premières conclusions se dessinent : l'intrusion a eu lieu à 02h35, depuis le poste WS-ARCH-07, avec les identifiants de Théo Brandt.",
      "Trois fichiers antidatés pointent tous vers un seul mot : HELIOS. Le centre de données Helios-7, officiellement victime d'une « panne électrique » en 2023.",
      "ZERO ne vole rien. Il vous montre quelque chose. Direction : les archives.",
    ],
  },

  // =====================================================================
  // CHAPITRE 2 — LES ARCHIVES
  // =====================================================================
  {
    id: 2, title: 'LES ARCHIVES', subtitle: 'Archives confidentielles — Helios-7',
    intro: [
      "Hélène Marchetti vous ouvre les archives avec réticence. « Ce qui s'est passé à Helios-7 est un accident connu, documenté et clos. »",
      "Inès Calvet, l'archiviste en chef, vous accueille. Efficace, souriante, elle vous remet les clés du dépôt. « Prenez tout le temps qu'il vous faut. »",
      "Dans les cartons, les dates ne s'alignent pas. Des noms ont disparu. Et quelqu'un a signé les autorisations d'un pseudonyme : ORPHÉE.",
    ],
    objectives: [
      "Identifier les documents altérés depuis leur archivage",
      "Reconstituer l'ordre réel des événements de 2021 à 2023",
      "Déchiffrer le journal du programme CHRYSALIDE",
      "Démasquer l'identité cachée derrière « ORPHÉE »",
    ],
    docs: [
      { id: 'D08', title: "Décret de création du centre Helios-7", kind: 'doc', owner: 'all', body:
`RÉPUBLIQUE FRANÇAISE — SKELLY
Décret interne n° 2021-044 : création du Centre de données HELIOS-7 (Grenoble).
Directeur du site : Marc Delorme. Supervision technique : Adrien Morel (SKELLY). Ouverture : 14 septembre 2021.
Mission : hébergement sécurisé de données sensibles de l'agence.
Capacité : 4 techniciens de nuit en permanence (matricules H7-014 à H7-017).` },
      { id: 'D09', title: "Registre officiel d'incident Helios-7 (extrait)", kind: 'doc', owner: 1, body:
`INCIDENT H7-2023-11-14 — Registre officiel
Date : 14 novembre 2023
Cause : « défaillance électrique grave suivie d'un départ de feu »
Victimes : « trois décès par intoxication. Un technicien a pu être évacué »
Rapport clôturé le 20/11/2023 — signé : H. Marchetti, directrice.

Annotation manuscrite en marge, ajoutée plus tard : « Les issues n'étaient pas condamnées par la panne. »` },
      { id: 'D10', title: 'Photographie — salle serveurs Helios-7', kind: 'photo', owner: 0, scene: 'server-door', body:
`Image : porte de sortie de secours de la salle serveurs, couloir central. Voyant rouge allumé : « VERROUILLAGE MANUEL ».
Métadonnées EXIF : prise de vue le 14/11/2023 à 23h52 — appareil : téléphone d'un technicien de nuit (H7-016).
Observation : la porte porte un panneau « Sortie de secours » mais le voyant indique un verrouillage commandé à distance, pas un défaut électrique.` },
      { id: 'D11', title: 'Liste du personnel Helios-7 (version récupérée)', kind: 'table', owner: 3, body:
`MATRICULE  NOM
H7-001     Delorme Marc (directeur)
H7-002     Kessler Paul
H7-003     Moreau Julie
H7-004     Girard Vincent
H7-005     Bonnet Karine
H7-006     Lambert Hugo
H7-007     Roux Émilie
H7-008     Faure Antoine
H7-009     Mercier Sonia
H7-010     Petit Olivier
H7-011     Chevalier Laure
H7-012     Dubois Franck
H7-013     Clément Nadia
H7-014     [EFFACÉ]
H7-015     [EFFACÉ]
H7-016     [EFFACÉ]
H7-017     [EFFACÉ]` },
      { id: 'D12', title: "Registre de hachage — documents d'archives", kind: 'table', owner: 0, body:
`Hachage d'origine (enregistré à l'archivage) vs hachage actuel (calculé ce matin).

DOC                            HACHAGE ARCHIVÉ     HACHAGE ACTUEL
A · Décret Helios-7            3f9a1c72            3f9a1c72
B · Registre incident          b81e04d5            b81e04d5
C · Contrat de maintenance NTP 7c20ae9b            7c20ae98
D · Plan d'évacuation          d4415f60            d4415f60
E · Audit de sécurité 2023     29ea7731            29ea7371
F · Liste du personnel         c0d83b19            c0d83b19
G · Planning projets 2021-24   55f1e8a2            55f1e8a2` },
      { id: 'D13', title: "Journal CHRYSALIDE — fragment chiffré", kind: 'log', owner: 2, body:
`Fragment retrouvé dans un coffre numérique, en-tête : « CHRYSALIDE — registre de protection ».

   ${MSG2}

Indication manuscrite : « Chiffrement polyalphabétique à mot-clé. Le mot-clé est le nom du lieu cité par les trois fichiers antidatés. »` },
      { id: 'D17', title: 'Planning des projets SKELLY 2021-2024', kind: 'doc', owner: 'all', body:
`PROJETS (extrait déclassifié)
• HELIOS-7 : centre de données.
• CHRYSALIDE : projet à habilitation niveau 5 — « protection des identités ». Détails classifiés.
• ARGOS : refonte des archives numériques.` },
      { id: 'D18', title: "Fiches de dates — Helios-7 et CHRYSALIDE (5 sources)", kind: 'table', owner: 'all', body:
`SOURCES DATÉES (formats d'origines différentes)
a · Ouverture d'Helios-7 : « 09/14/21 » (format américain : mois/jour/année)
b · Démarrage de CHRYSALIDE : « 2022-W03 » (semaine ISO n° 3 de 2022, lundi de cette semaine)
c · Alerte sécurité de Delorme : « jour 118 de 2023 » (numérotation à partir du 1er janvier)
d · Audit SKELLY sur Helios : « 05/06/23 » (format français : jour/mois/année)
e · Incident Helios-7 : « 14/11/2023 » (format français)
f · Effacement des 4 matricules : « 2023-11-15 03:00 » (format ISO)` },
      { id: 'D19', title: "Signatures d'ORPHÉE — métadonnées", kind: 'log', owner: 0, body:
`Trois autorisations CHRYSALIDE signées numériquement « ORPHÉE » :
  S1 — 14/11/2023 à 23:31 — terminal SIEGE-PARIS-04
  S2 — 15/11/2023 à 03:00 — terminal SIEGE-PARIS-04
  S3 — 20/11/2023 à 14:00 — terminal SIEGE-PARIS-04
SIEGE-PARIS-04 est un terminal du siège de SKELLY, à Paris. Aucune signature depuis un autre site.
Les habilitations CHRYSALIDE niveau 5 appartenaient à quatre personnes : H. Marchetti, A. Morel, M. Delorme, V. Roche.` },
      { id: 'D20', title: "Agendas et présences — novembre 2023", kind: 'doc', owner: 1, body:
`• M. Delorme : sur place à Helios-7 (Grenoble) du 13 au 16 novembre, badge d'entrée/sortie continu.
• V. Roche (juriste) : hospitalisé (appendicite) du 13 au 18 novembre. Aucun accès au réseau.` },
      { id: 'D21', title: "Itinéraire de la Directrice — 14/11/2023", kind: 'doc', owner: 3, body:
`Agenda de la Directrice H. Marchetti :
• 14/11, 23h55 : décollage Paris-CDG → Washington (mission officielle). Atterrissage le 15/11 vers 08h00 (heure de Paris). Aucun accès réseau pendant le vol.
• Retour à Paris : 19/11. Présente au siège le 20/11.
(Source : service des déplacements.)` },
      { id: 'D22', title: "Agenda d'Adrien Morel — novembre 2023", kind: 'doc', owner: 2, body:
`• A. Morel : au siège de SKELLY (Paris) les 14, 15 et 20 novembre 2023, journées complètes.
• Note : « disponible en astreinte, nuit du 14 au 15 : suivi de l'audit Helios depuis le siège ».
(Source : agenda partagé du siège.)` },
    ],
    puzzles: [
      { id: 'P2_1', title: 'Documents altérés', lead: 0, type: 'multi',
        statement: "Le registre de hachage compare l'empreinte d'origine de sept documents avec l'empreinte actuelle. Sélectionnez les documents qui ont été modifiés depuis leur archivage.",
        needs: "Registre de hachage (Analyste)",
        options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((l) => ({ id: l, label: 'Document ' + l })),
        solution: ['C', 'E'],
        hints: ["Comparez les deux colonnes de hachage, caractère par caractère.", "Deux lignes ont une différence minuscule : un seul caractère, ou deux caractères inversés.", "Documents C (contrat NTP) et E (audit de sécurité 2023)."],
        fact: "Deux documents ont été altérés : le contrat de maintenance NTP et l'audit de sécurité 2023 d'Helios-7. Quelqu'un a retouché ce qui concerne l'horloge et la sécurité du site.",
        penalty: 15 },
      { id: 'P2_2', title: 'Reconstituer 2021-2023', lead: 3, type: 'order',
        statement: "Remettez les six événements dans l'ordre chronologique réel. Les dates sont écrites dans des formats différents : à vous de les normaliser.",
        needs: "Fiches de dates (document partagé)",
        items: [
          { id: 'a', label: "a · Ouverture d'Helios-7 (« 09/14/21 »)" }, { id: 'b', label: "b · Démarrage de CHRYSALIDE (« 2022-W03 »)" },
          { id: 'c', label: "c · Alerte sécurité de Delorme (« jour 118 de 2023 »)" }, { id: 'd', label: "d · Audit SKELLY sur Helios (« 05/06/23 »)" },
          { id: 'e', label: "e · Incident Helios-7 (« 14/11/2023 »)" }, { id: 'f', label: "f · Effacement des 4 matricules (« 2023-11-15 03:00 »)" } ],
        solution: ['a', 'b', 'c', 'd', 'e', 'f'],
        verify: { dates: { a: '2021-09-14', b: '2022-01-17', c: '2023-04-28', d: '2023-06-05', e: '2023-11-14', f: '2023-11-15' } },
        hints: ["Normalisez chaque date sous la forme AAAA-MM-JJ.", "« Semaine ISO 3 de 2022 » = semaine du 17 janvier ; « jour 118 de 2023 » : 31+28+31 = 90 jours à fin mars, donc le 28 avril.", "Ordre : a (2021) → b (janvier 2022) → c (28 avril 2023) → d (5 juin 2023) → e (14 novembre) → f (15 novembre)."],
        fact: "Chronologie établie : Delorme a lancé une alerte sécurité en avril 2023 et un audit a eu lieu en juin 2023. L'incident est survenu le 14/11/2023 et les quatre matricules ont été effacés trois heures plus tard (15/11, 03h00).",
        penalty: 15 },
      { id: 'P2_3', title: 'Le journal CHRYSALIDE', lead: 2, type: 'text',
        statement: "Déchiffrez le fragment du registre de protection CHRYSALIDE et saisissez la phrase complète (sans ponctuation).",
        needs: "Fragment chiffré (Cryptanalyste) · Mot-clé : lieu cité par les fichiers antidatés (chapitre 1)",
        placeholder: 'Phrase déchiffrée', accept: [MSG2_PLAIN], normalize: 'letters',
        hints: ["Chiffrement de Vigenère : il faut un mot-clé.", "Le mot-clé est le nom du lieu cité par les trois fichiers antidatés du chapitre 1.", "Mot-clé : HELIOS. Utilisez l'outil Vigenère en mode déchiffrer."],
        fact: "Journal CHRYSALIDE déchiffré : « Quatre matricules effacés. Un seul vivant, sous nouvelle identité. » Un technicien d'Helios-7 a survécu et vit sous un autre nom.",
        penalty: 15 },
      { id: 'P2_4', title: "Qui est ORPHÉE ?", lead: 1, type: 'choice',
        statement: "Les trois autorisations ont été signées par la même personne, toujours depuis le même terminal du siège à Paris. Quatre personnes détenaient l'habilitation. Qui est ORPHÉE ?",
        needs: "Signatures (Analyste) · Présences (Enquêteur) · Itinéraire de la Directrice (Coordinateur) · Agenda de Morel (Cryptanalyste)",
        options: [{ id: 'marchetti', label: 'Hélène Marchetti (Directrice)' }, { id: 'morel', label: 'Adrien Morel (Directeur technique)' }, { id: 'delorme', label: 'Marc Delorme (Directeur du site)' }, { id: 'roche', label: 'Victor Roche (Juriste)' }],
        solution: 'morel',
        hints: ["Éliminez ceux qui ne pouvaient pas être au siège de Paris à l'heure de chaque signature.", "Delorme était à Grenoble, Roche à l'hôpital, la Directrice dans un avion à partir de 23h55.", "Une seule personne était au siège aux trois dates : Adrien Morel."],
        fact: "ORPHÉE est Adrien Morel : seul détenteur de l'habilitation présent au siège de Paris au moment des trois signatures (14/11 à 23h31, 15/11 à 03h00, 20/11 à 14h00). Il a signé la nuit de l'incident, sur ordre de quelqu'un d'autre ?",
        penalty: 20 },
    ],
    terminal: {
      prompt: 'skelly@archives:~$', motd: "Terminal des archives de SKELLY. Tapez « help ».",
      files: {
        'index_archives.txt': { text: "Index : D08 décret Helios-7 · D09 registre incident · D11 liste personnel · D12 hachages · D17 projets." },
        'chrysalide.dat': { role: 0, text: "Programme CHRYSALIDE — niveau 5. Fonctions : (1) protection d'identité ; (2) effacement ciblé de dossiers dans les bases ; (3) attribution de nouvelle identité. Dernier lot exécuté : 15/11/2023 03:00." },
        '.matricules_h7': { deleted: true, role: 0, text: "H7-014, H7-015, H7-016 : décédés (intoxication). H7-017 : survivant(e) — dossier verrouillé CHRYSALIDE. Identité de remplacement attribuée." },
      },
      exec: {
        'search chrysalide': { out: "4 résultats. D17 (planning), chrysalide.dat, .matricules_h7 (supprimé), journal chiffré D13." },
        'hash verify all': { role: 0, out: "Vérification terminée : 2 documents non conformes (voir le registre D12)." },
      },
    },
    interviewees: ['ines'],
    decision: {
      id: 'DEC2', title: 'Que faire de CHRYSALIDE ?',
      question: "Vous venez de découvrir un programme secret d'effacement d'identités, signé par le directeur technique de l'agence. Que décide l'équipe ?",
      options: [
        { id: 'report', label: "Transmettre immédiatement vos découvertes à la Directrice Marchetti" },
        { id: 'secret', label: "Garder vos découvertes confidentielles au sein de l'équipe jusqu'à avoir des preuves complètes" },
        { id: 'press', label: "Faire fuiter l'information à la presse" },
      ],
      default: 'secret',
      effects: {
        report: { score: -80, text: "Votre rapport arrive sur le bureau de la Directrice, qui vous remercie… un peu trop vite. Elle sait désormais exactement ce que vous savez.", flag: 'told_marchetti' },
        secret: { score: 80, text: "Vous gardez l'affaire pour vous. Une prudence salutaire : vous ignorez encore qui, au sein de SKELLY, a intérêt à tout enterrer." },
        press: { score: -100, text: "La fuite provoque un scandale prématuré. SKELLY verrouille ses archives et vous perdez l'accès à plusieurs dossiers.", flag: 'leaked' },
      },
    },
    debrief: [
      "Les archives ont parlé : Helios-7 n'a pas connu une panne, mais un verrouillage commandé depuis Paris. Quatre noms ont été effacés, un seul technicien a survécu.",
      "ORPHÉE, le signataire, est Adrien Morel. Mais un exécutant n'est pas forcément un décideur.",
      "Où est passé le survivant ? Et qui, parmi les vivants, a intérêt à ce que cette histoire revienne à la surface ? Les suspects vous attendent.",
    ],
  },
];
