const C = require('../crypto');

// ---- Données fabriquées par le code ----
const M3_PLAIN = 'ARIANE EST DELORME ET LUCIE PUBLIE DEMAIN LA LISTE DES QUATRE NOMS';
const M3 = C.group5(C.railEncode(M3_PLAIN, 3));
const THEO_HEX = C.hexe('POSTE WS-SEC-02 / USER tbrandt / SESSION VERROUILLEE 02:12-02:58 / AUCUNE ACTIVITE CLAVIER');

const M4_PLAIN = 'PARTITION ZERO CODE EN TROIS PARTIES ASSEMBLEZ DANS L ORDRE C A B';
const M4 = C.b64e(C.group5(C.vigenere(M4_PLAIN, 'ORPHEE')));

module.exports = [
  // =====================================================================
  // CHAPITRE 3 — LES SUSPECTS
  // =====================================================================
  {
    id: 3, title: 'LES SUSPECTS', subtitle: 'Interrogatoires — Cinq personnes, un seul ZERO',
    intro: [
      "Cinq noms reviennent dans l'enquête : l'ingénieur dont les identifiants ont servi à l'intrusion, l'ancien directeur d'Helios-7, le directeur technique de SKELLY, une journaliste qui connaît trop de choses, et l'archiviste qui vous a ouvert toutes les portes.",
      "Chacun ment, par peur, par habitude ou par stratégie. À vous de séparer le mensonge du silence, les alibis des excuses.",
      "Ouvrez la salle des suspects. Interrogez. Confrontez. Les contradictions sont vos armes.",
    ],
    objectives: [
      "Repérer les déclarations contredites par les preuves",
      "Vérifier les alibis de la nuit de l'intrusion",
      "Identifier la source de la journaliste",
      "Obtenir un aveu partiel d'un suspect",
    ],
    docs: [
      { id: 'D14', title: "Journal des lecteurs de badges — nuit du 11 au 12 mars", kind: 'table', owner: 1, body:
`HEURE   BADGE            LIEU                    ÉVÉNEMENT
19:10   I. CALVET        Accueil principal       SORTIE
21:05   T. BRANDT        Accueil principal       ENTRÉE
21:32   T. BRANDT        Niveau -1 (archives)    ENTRÉE (ronde matérielle)
21:44   T. BRANDT        Niveau -1 (archives)    SORTIE
01:50   T. BRANDT        Niveau 2 (SOC)          RONDE
06:50   T. BRANDT        Accueil principal       SORTIE
(Aucune autre entrée ni sortie de personnel enregistrée sur la période.)` },
      { id: 'D15', title: "Contrat de maintenance du service de temps (copie papier scannée)", kind: 'doc', owner: 3, body:
`CONTRAT N° SKELLY-INFRA-2022-117 — Maintenance du service de temps hérité (NTP) pour le matériel Helios

Prestataire : DELORME CONSEIL — Marc Delorme, gérant
Client : SKELLY — Direction technique
Périmètre : serveurs hérités du centre Helios-7 migrés vers ARGOS-3, dont la synchronisation d'horloge est assurée par ntp.delorme-conseil.eu
Durée : 2022-2029, renouvelé tacitement

[Note de l'archiviste : la version numérique de ce contrat (document C) a été altérée dans la nuit du 11 au 12 mars : le nom du prestataire y a été effacé. Cette copie papier est intacte.]` },
      { id: 'D16', title: "Blog de Lucie Fabre — « La panne qui cache tout » (09/02/2024)", kind: 'doc', owner: 0, body:
`« Au centre de données Helios-7, trois techniciens sont morts dans un incendie. Un quatrième a survécu. Selon le rapport officiel, une panne électrique en serait la cause. Selon mes sources, les portes de secours étaient verrouillées par commande à distance. Qui a appuyé sur le bouton ? »
— Lucie Fabre, journaliste indépendante.` },
      { id: 'D23', title: "Console SOC de T. Brandt — extrait (hexadécimal)", kind: 'log', owner: 2, body:
`Extrait de journal de console, exporté en hexadécimal :

${THEO_HEX}

(Utilisez l'outil Hexadécimal de la salle Cryptanalyse pour le lire.)` },
      { id: 'D28', title: "Journal VPN d'Adrien Morel", kind: 'log', owner: 0, body:
`VPN-SKELLY — Utilisateur amorel
Session ouverte à 00:52, fermée à 03:09 (heure locale).
Visioconférence « Singapour — comité Asie » : active de 01:00 à 03:05, deux participants distants identifiés, flux vidéo continu (Singapour confirme).` },
      { id: 'D29', title: "Enregistrement radio — émission en direct de Lucie Fabre", kind: 'log', owner: 1, body:
`Radio associative « Ondes Libres » — journal d'antenne
Émission « Nuit blanche » en direct : 02:00 → 03:00, animatrice : Lucie Fabre, studio de Lyon.
Enregistrement horodaté, deux invités en plateau, standard téléphonique actif (appels auditeurs à 02:21, 02:34 et 02:47).` },
      { id: 'D30', title: "Facture et journal de l'hôtel Terminus (Lyon)", kind: 'doc', owner: 3, body:
`Hôtel Terminus — Lyon — Chambre 2318 — M. Marc Delorme
Arrivée : 11/03 à 23h40. Départ : 12/03 à 09h00.
Journal de la chambre : film à la demande commandé à 02h28 et regardé jusqu'à 04h20 sur le téléviseur de la chambre. Petit-déjeuner pris à 08h10.` },
      { id: 'D31', title: 'Message intercepté — téléphone de Lucie Fabre', kind: 'log', owner: 2, body:
`SMS chiffré intercepté, de « ARIANE » à Lucie Fabre :

   ${M3}

Indications du laboratoire : texte en capitales, sans ponctuation ni espaces. Le message semble écrit « en zigzag ». Le type de chiffrement n'est pas indiqué.` },
      { id: 'D32', title: "Déclaration spontanée de Marc Delorme", kind: 'doc', owner: 'unlock', body:
`DÉCLARATION DE MARC DELORME — dictée après confrontation

« Je suis ARIANE. Je donne des informations à Lucie parce que je ne supporte plus de me taire.
Le 14 novembre 2023, j'ai vu mon équipe de nuit — quatre techniciens, quatre gamins — enfermée dans ma salle serveurs. J'ai essayé de rouvrir les portes à la main. Je n'ai pas pu. Trois sont morts.
Une seule a réussi à sortir. Je ne dirai pas qui. SKELLY m'a fait signer un accord pour que je me taise, en échange d'une indemnité.
Je n'ai pas piraté ARGOS-3. Mais j'ai donné à quelqu'un l'accès au service de temps hérité d'Helios. Quelqu'un qui méritait de savoir. »` },
      { id: 'D33', title: "Procès-verbal d'audition prolongée — M. Delorme", kind: 'doc', owner: 'unlock', body:
`PV — garde à vue de Marc Delorme (confidentiel équipe)
« Il existe un « protocole » : un mécanisme automatique. Si ZERO ne se manifeste pas régulièrement, il envoie tout. Les journaux d'arrêt d'Helios, les noms, tout. Il reste moins de 72 heures avant la première publication.
Vous trouverez le protocole sur ARGOS-3, dans une partition que seul un code en plusieurs parties ouvre. »` },
      { id: 'D52', title: 'Note de la Directrice — priorité Brandt', kind: 'mail', owner: 'all', body:
`De : Hélène Marchetti, Directrice de SKELLY
À : Cellule d'investigation
Objet : Avancement — priorité Brandt
Date : 14/03/2029, 18h40

J'ai lu votre point d'étape. Les identifiants de Théo Brandt sont l'élément le plus solide à ce stade. Je veux qu'il soit entendu sans délai.

Ne vous dispersez pas sur Helios-7 : c'est un dossier clos, sans rapport avec cette intrusion.

— H. M.` },
    ],
    puzzles: [
      { id: 'P3_3', title: "L'identité de « ARIANE »", lead: 2, type: 'text',
        statement: "Un SMS chiffré a été intercepté sur le téléphone de la journaliste. Déchiffrez-le : quel est le nom de famille de la source « ARIANE » ?",
        needs: "SMS intercepté (Cryptanalyste)",
        placeholder: 'Nom de famille', accept: ['DELORME'], normalize: 'letters',
        hints: ["Le message n'est pas un décalage simple. Le laboratoire parle d'écriture « en zigzag ».", "Chiffrement par transposition : rail fence. Essayez 2, 3 ou 4 rails dans l'outil, en mode déchiffrer.", "Trois rails. Le message nomme ARIANE."],
        fact: "La source « ARIANE » de la journaliste est Marc Delorme. Lucie Fabre prévoit de publier « la liste des quatre noms ».",
        penalty: 15 },
      { id: 'P3_2', title: 'Alibis de la nuit', lead: 0, type: 'multi',
        statement: "Au moment de l'intrusion (02h35), quels suspects n'ont AUCUN alibi vérifiable ? Un alibi est vérifiable s'il repose sur un enregistrement ou un témoin indépendant.",
        needs: "Journal VPN (Analyste) · Radio (Enquêteur) · Hôtel (Coordinateur) · Console de Brandt, en hexadécimal (Cryptanalyste)",
        options: [{ id: 'theo', label: 'Théo Brandt' }, { id: 'marc', label: 'Marc Delorme' }, { id: 'adrien', label: 'Adrien Morel' }, { id: 'lucie', label: 'Lucie Fabre' }, { id: 'ines', label: 'Inès Calvet' }],
        solution: ['theo', 'ines'],
        hints: ["Examinez, pour chacun, une preuve indépendante de sa présence à 02h35.", "Morel (visio), Fabre (direct radio) et Delorme (journal de chambre) ont tous un enregistrement. Brandt, lui ?", "Brandt a seulement une console verrouillée, ce qui prouve son absence de clavier, pas sa position. Inès Calvet n'a rien du tout."],
        fact: "Seuls Théo Brandt et Inès Calvet n'ont aucun alibi vérifiable pour 02h35. Morel, Fabre et Delorme ont des preuves indépendantes.",
        penalty: 20 },
      { id: 'P3_1', title: 'Déclarations contredites', lead: 3, type: 'multi', after: ['P3_3'],
        statement: "Voici huit déclarations recueillies. Sélectionnez toutes celles qui sont CONTREDITES par les preuves de l'enquête.",
        needs: "Journal de badges (Enquêteur) · Contrat NTP (Coordinateur) · Blog (Analyste) · SMS déchiffré (Cryptanalyste) · Alibis (P3_2)",
        options: [
          { id: 'S1', label: "S1 · T. Brandt : « J'ai quitté le bâtiment vers 23h00. »" },
          { id: 'S2', label: "S2 · T. Brandt : « Je ne suis jamais descendu au niveau -1. »" },
          { id: 'S3', label: "S3 · M. Delorme : « Je n'ai plus aucun lien avec SKELLY. »" },
          { id: 'S4', label: "S4 · M. Delorme : « J'étais à Lyon la nuit du 11 au 12 mars. »" },
          { id: 'S5', label: "S5 · A. Morel : « J'étais en visioconférence jusqu'à 3h du matin. »" },
          { id: 'S6', label: "S6 · L. Fabre : « Je n'ai jamais publié sur Helios-7. »" },
          { id: 'S7', label: "S7 · I. Calvet : « J'ai quitté le bâtiment à 19h10. »" },
          { id: 'S8', label: "S8 · L. Fabre : « Je ne connais pas Marc Delorme. »" } ],
        solution: ['S1', 'S2', 'S3', 'S6', 'S8'],
        hints: ["Confrontez chaque déclaration à un document : badges, contrat, blog, SMS, alibis.", "Trois personnes ont des déclarations vraies : Delorme (Lyon), Morel (visio) et Calvet (le badge de sortie à 19h10 existe bien).", "Les contradictions : S1, S2, S3, S6 et S8."],
        fact: "Contradictions établies : Brandt a menti sur ses horaires et sur le niveau -1 ; Delorme sur ses liens avec SKELLY (contrat NTP) ; Fabre sur Helios-7 et sur Delorme.",
        penalty: 20 },
      { id: 'P3_4', title: 'Un aveu partiel', lead: 1, type: 'flag', flag: 'marc_cracked',
        statement: "Confrontez Marc Delorme à une preuve PARTAGÉE de l'équipe (dans la salle des suspects, bouton « Confronter ») pour le faire revenir sur ses dénégations.",
        needs: "Une preuve partagée sur la table : contrat NTP (D15) ou message déchiffré (fait établi)",
        hints: ["Delorme nie tout lien avec SKELLY. Quel document prouve le contraire ?", "Partagez d'abord le document concerné avec l'équipe, puis confrontez-le avec.", "Confrontez Marc Delorme au contrat de maintenance NTP (D15), ou au fait établi sur ARIANE."],
        fact: "Marc Delorme reconnaît être ARIANE et avoir fourni à un tiers l'accès au service de temps d'Helios, mais nie être ZERO.",
        penalty: 10 },
    ],
    terminal: {
      prompt: 'skelly@enquete:~$', motd: "Terminal d'enquête — comptes et réseaux. Tapez « help ».",
      files: {
        'wifi_guest.log': { text: "Réseau invité du bâtiment : aucun appareil connecté entre 22h00 et 06h00." },
        'ws07_users.txt': { role: 0, text: "WS-ARCH-07 : comptes locaux : archiviste, invite, tbrandt (copié depuis SOC)." },
      },
      exec: {
        'netflow ws-arch-07': { role: 0, out: "WS-ARCH-07 → ARGOS-3 (ssh) à 03:47 (horloge serveur). Aucun accès externe sortant. L'attaque est locale : quelqu'un était physiquement devant le poste." },
        'who built': { out: "Commande inconnue. Essayez : whois, netflow, help." },
      },
    },
    decision: {
      id: 'DEC3', title: 'Garde à vue',
      question: "Les preuves sont partielles mais le temps presse. Qui l'équipe place-t-elle en garde à vue pour le faire parler ?",
      options: [
        { id: 'theo', label: 'Théo Brandt' }, { id: 'marc', label: 'Marc Delorme' }, { id: 'adrien', label: 'Adrien Morel' },
        { id: 'lucie', label: 'Lucie Fabre' }, { id: 'ines', label: 'Inès Calvet' }, { id: 'none', label: 'Personne pour l\'instant' },
      ],
      default: 'marc',
      effects: {
        theo: { score: -120, text: "Brandt est placé en garde à vue. Il pleure, nie, et ne sait rien. Pendant ce temps, ZERO avance : le protocole continue de tourner.", flag: 'theo_custody' },
        marc: { score: 100, text: "Marc Delorme, brisé, parle pendant des heures. Il révèle l'existence d'un protocole automatique dans ARGOS-3.", reveals: ['D33'] },
        adrien: { score: -80, text: "Adrien Morel refuse de répondre et appelle aussitôt la Directrice. Elle sait que vous le soupçonnez.", flag: 'told_marchetti' },
        lucie: { score: -60, text: "La journaliste se tait. Elle répète qu'elle ne révélera pas sa source. Vous n'obtenez rien." },
        ines: { score: -20, text: "Inès Calvet répond calmement à toutes les questions, sans rien dire. Faute de preuve, elle est relâchée au bout de 24 heures. Elle sait désormais qu'on l'observe.", flag: 'ines_alerted' },
        none: { score: -30, text: "Vous temporisez. Le temps joue pour ZERO." },
      },
    },
    debrief: [
      "Trois certitudes : Brandt a menti par honte, Delorme est une source de la presse et le fournisseur du service de temps, et personne n'a de preuve d'être ZERO.",
      "Un « protocole » automatique tourne dans ARGOS-3. Quelqu'un a donné à Delorme les moyens de piéger l'horloge d'une agence entière.",
      "Dans les entrailles du serveur, une partition cachée attend un code en plusieurs parties. L'horloge tourne.",
    ],
  },

  // =====================================================================
  // CHAPITRE 4 — LE PROTOCOLE ZERO
  // =====================================================================
  {
    id: 4, title: 'LE PROTOCOLE ZERO', subtitle: 'Partition cachée — ARGOS-3',
    intro: [
      "Sous les fichiers visibles d'ARGOS-3, il existe une partition qui n'apparaît dans aucun annuaire : « /zero ». Elle est verrouillée par un code à trois parties.",
      "ZERO a laissé de quoi l'ouvrir. Mais pas gratuitement : chaque fragment est protégé par une énigme que seule une équipe complète peut résoudre.",
      "Le compte à rebours est lancé. Il reste moins de 72 heures avant la première publication automatique.",
    ],
    objectives: [
      "Décoder le manifeste du protocole",
      "Trouver les trois parties du code",
      "Ouvrir la partition ZERO",
      "Décider du sort du protocole",
    ],
    docs: [
      { id: 'D34', title: "Manifeste du protocole (encodé)", kind: 'log', owner: 2, body:
`Fichier : /zero.manifest

${M4}

Aucune indication. Le laboratoire note seulement que le fichier a été « encodé en plusieurs couches ». Il semble avoir été protégé par le pseudonyme que ZERO a utilisé sur les autorisations de 2023.` },
      { id: 'D35', title: "Instantanés de sauvegarde — partition cachée (tailles en Ko)", kind: 'table', owner: 0, body:
`Chaque nuit, la partition cachée est sauvegardée. Tailles successives des instantanés :

   Nuit 1 : 4 Ko
   Nuit 2 : 9 Ko
   Nuit 3 : 20 Ko
   Nuit 4 : 43 Ko
   Nuit 5 : 90 Ko
   Nuit 6 : 185 Ko
   Nuit 7 : ??? Ko

La PARTIE A du code est la taille de l'instantané de la nuit 7.` },
      { id: 'D36', title: "Les quatre démons du protocole", kind: 'table', owner: 1, body:
`Quatre processus surveillent la partition. Exactement UN est compromis. Un démon compromis ment toujours ; les trois autres disent toujours la vérité.

DÉMON    PORT    DÉCLARATION
AUTH     7011    « AUTH n'est pas compromis. »
SYNC     7102    « Ni AUTH ni MIRROR n'est compromis. »
CRON     7203    « AUTH ou SYNC est compromis. »
MIRROR   7304    « CRON est compromis. »

La PARTIE B du code est le numéro de port du démon compromis.` },
      { id: 'D37', title: "Journal des lecteurs de badges — extrait des salles sensibles", kind: 'table', owner: 3, body:
`Nuit du 11 au 12 mars, entre 01h00 et 03h30 (heure locale). Lieux : ARCH (archives -1), SRV (salle serveurs), VAULT (coffres), SOC, PARK (parking), CAFE.

BADGE  LIEU   HEURE        BADGE  LIEU   HEURE
0233   ARCH   01:05        0420   ARCH   02:30
0233   SRV    01:40        0420   SRV    02:36
0233   VAULT  02:50        0420   SOC    02:41
0301   ARCH   02:36        0420   VAULT  02:50
0301   VAULT  02:44        0555   ARCH   02:10
0301   SRV    02:51        0555   SRV    02:16
0612   PARK   02:20        0555   CAFE   02:30
0612   ARCH   02:38        0417   ARCH   02:35
0612   SRV    02:45        0417   SRV    02:41
0612   VAULT  03:15        0417   VAULT  02:52

L'intrus a ouvert, d'affilée et sans aucune autre porte entre elles, ARCH puis SRV puis VAULT, avec moins de 25 minutes entre ARCH et VAULT.
La PARTIE C du code est le numéro du badge de l'intrus (4 chiffres).` },
      { id: 'D38', title: "/zero/README — message de ZERO", kind: 'doc', owner: 'unlock', body:
`À CELLES ET CEUX QUI ONT OUVERT CETTE PORTE,

Je suis celle qu'on a effacée. Ou celui. Peu importe.
Quatre personnes travaillaient de nuit dans une salle fermée à clé de l'extérieur. Trois ne sont jamais sorties. La quatrième est devenue un dossier, puis un nom d'emprunt, puis une employée modèle.
SKELLY a déclaré une panne. J'ai la preuve que c'était un choix.

PROTOCOLE ZERO : tous les 24 h, je confirme ma présence. Si je me tais plus de 72 h — arrestation, silence, ou pire — les journaux d'arrêt d'Helios-7 partent chez quarante rédactions.
Je ne cherche pas à détruire SKELLY. Je cherche à ce que quelqu'un, enfin, réponde.
— ZERO` },
      { id: 'D39', title: "Journaux d'arrêt d'Helios-7 (Archive Zéro)", kind: 'log', owner: 'unlock', body:
`# helios_shutdown.log — 14/11/2023
22:41  appel entrant : ligne directe direction → console technique (durée 2:13)
23:05  équipe d'audit externe annoncée pour 07h00 le 15/11
23:31:07  CMD LOCKDOWN_FORCE exécuté — compte ORPHEE — jeton d'approbation rang 0001
23:40:12  purge thermique + gaz inerte : armées
23:52  verrouillage manuel confirmé sur 3 issues
00:05  levée partielle : issue d'entretien forcée de l'intérieur (1 personne)
00:14  arrivée des secours` },
      { id: 'D40', title: "Configuration NTP d'ARGOS-3", kind: 'log', owner: 'unlock', body:
`# /etc/ntp.conf (ARGOS-3)
server ntp.delorme-conseil.eu iburst prefer
# dernière synchronisation : 10/03/2029 22:00 UTC — décalage appliqué : +132 minutes
# NOTE : ce serveur de temps n'est plus contrôlé par SKELLY depuis 2024.` },
      { id: 'D53', title: 'Message de la Directrice — partition ZERO', kind: 'mail', owner: 'all', body:
`De : Hélène Marchetti, Directrice de SKELLY
À : Cellule d'investigation
Objet : Partition ZERO — accès à me transmettre
Date : 16/03/2029, 09h15

Dès que vous aurez le code de la partition, transmettez-le-moi directement, à moi seule. Ne le communiquez ni à Adrien Morel ni à la direction technique.

— H. M.` },
    ],
    puzzles: [
      { id: 'P4_1', title: 'Le manifeste', lead: 2, type: 'text',
        statement: "Le manifeste du protocole est encodé en plusieurs couches. Une fois lu, il indique dans quel ordre assembler les trois parties du code. Saisissez cet ordre sous la forme de trois lettres (par exemple « ABC »).",
        needs: "Manifeste (Cryptanalyste) · Mot-clé : le pseudonyme des autorisations de 2023 (chapitre 2)",
        placeholder: 'Trois lettres', accept: ['CAB'], normalize: 'letters',
        hints: ["Le texte ressemble à du Base64 : commencez par ce décodage.", "Après le Base64, il reste un chiffrement polyalphabétique. Le mot-clé est le pseudonyme signé sur les autorisations de 2023.", "Mot-clé : ORPHEE (sans accent). Le texte clair parle de l'ordre d'assemblage C, A, B."],
        fact: "Manifeste déchiffré : le code d'accès se compose de trois parties à assembler dans l'ordre C, puis A, puis B.",
        penalty: 15 },
      { id: 'P4_2', title: "Suite des instantanés", lead: 0, type: 'text',
        statement: "Trouvez la taille de l'instantané de la nuit 7 (en Ko). C'est la PARTIE A du code.",
        needs: "Instantanés de sauvegarde (Analyste)",
        placeholder: 'Nombre', accept: ['376'], normalize: 'digits',
        hints: ["Regardez comment chaque terme dépend du précédent, pas seulement de la différence.", "Essayez : terme suivant = 2 × terme + un petit entier qui augmente de 1 à chaque étape.", "4 → 9 (2×4+1) → 20 (2×9+2) → 43 (2×20+3) → 90 → 185 → ? : 2×185 + 6."],
        fact: "PARTIE A du code : 376.", penalty: 10 },
      { id: 'P4_3', title: 'Le démon compromis', lead: 1, type: 'text',
        statement: "Un seul démon est compromis (il ment toujours). Les autres disent la vérité. Trouvez le démon compromis et saisissez son numéro de port : c'est la PARTIE B du code.",
        needs: "Table des quatre démons (Enquêteur)",
        placeholder: 'Port (4 chiffres)', accept: ['7203'], normalize: 'digits',
        hints: ["Faites une hypothèse : « le menteur est X ». Vérifiez que les 3 autres disent bien vrai.", "Si le menteur était AUTH, SYNC ou MIRROR, une déclaration vraie deviendrait fausse. Une seule hypothèse tient.", "Le démon compromis est CRON. Son port figure dans la table."],
        fact: "PARTIE B du code : 7203 (le démon CRON est compromis).", penalty: 10 },
      { id: 'P4_4', title: "Le badge de l'intrus", lead: 3, type: 'text',
        statement: "Analysez le journal des badges. Quel badge correspond au motif de l'intrus ? Saisissez son numéro à 4 chiffres : c'est la PARTIE C du code.",
        needs: "Journal des badges (Coordinateur)",
        placeholder: 'Badge (4 chiffres)', accept: ['0417'], normalize: 'digits',
        hints: ["Cherchez les badges qui ont ouvert ARCH, SRV et VAULT dans cet ordre exact.", "Éliminez ceux dont les trois accès ne sont pas consécutifs, ceux dont l'ordre diffère, et ceux qui dépassent 25 minutes.", "Un seul badge remplit toutes les conditions. Il appartient à Théo Brandt… officiellement."],
        fact: "PARTIE C du code : 0417 (le badge de Théo Brandt a servi à franchir ARCH → SRV → VAULT en 17 minutes).", penalty: 10 },
      { id: 'P4_5', title: 'Ouvrir la partition ZERO', lead: 0, type: 'text', after: ['P4_1', 'P4_2', 'P4_3', 'P4_4'], unlocks: 'partition_open',
        statement: "Assemblez les trois parties dans l'ordre indiqué par le manifeste, séparées par des tirets. Saisissez le code complet.",
        needs: "Les trois parties A, B, C (équipe) + ordre du manifeste",
        placeholder: 'xxxx-xxx-xxxx', accept: ['04173767203'], normalize: 'digits',
        hints: ["L'ordre est C, A, B.", "Partie C : 0417, partie A : 376, partie B : 7203.", "Code complet : 0417-376-7203."],
        fact: "La partition ZERO est ouverte. Elle contient le message de ZERO et l'Archive Zéro.", penalty: 10 },
    ],
    terminal: {
      prompt: 'skelly@argos-3:~$', motd: 'ARGOS-3 — partition /zero verrouillée tant que le code n\'est pas saisi.',
      files: {
        'zero/README': { requiresFlag: 'partition_open', reveals: ['D38'], text: "(message de ZERO — voir le document D38)" },
        'zero/helios_shutdown.log': { requiresFlag: 'partition_open', role: 0, reveals: ['D39'], text: "(journaux d'arrêt — voir le document D39)" },
        'ntp.conf': { role: 0, reveals: ['D40'], text: "(configuration NTP — voir le document D40)" },
      },
      exec: {
        'ntpq -p': { role: 0, out: "server ntp.delorme-conseil.eu — dernier décalage appliqué : +132 minutes. Ce serveur n'est plus sous contrôle SKELLY.", reveals: ['D40'] },
      },
    },
    decision: {
      id: 'DEC4', title: 'Le sort du protocole',
      question: "Le protocole ZERO publiera automatiquement l'Archive Zéro dans 72 heures. Que fait l'équipe ?",
      options: [
        { id: 'disable', label: "Désactiver le protocole et effacer son contenu" },
        { id: 'secure', label: "Laisser le protocole actif et sécuriser une copie de l'Archive Zéro" },
        { id: 'report', label: "Signaler le protocole à la Directrice pour qu'elle le neutralise" },
      ],
      default: 'secure',
      effects: {
        disable: { score: -150, text: "Vous désactivez tout. Les journaux d'arrêt disparaissent de la partition : ZERO en gardait une copie ailleurs, mais vous perdez l'original, et sans lui l'enquête perd sa pièce maîtresse.", flag: 'archive_lost', removeEvidence: ['D39'] },
        secure: { score: 120, text: "Vous sécurisez une copie complète de l'Archive Zéro et laissez le protocole tourner. La preuve est désormais entre vos mains.", reveals: ['D39'] },
        report: { score: -100, text: "La Directrice prend l'information avec un calme étrange. Quelques heures plus tard, elle vous demande « de lui livrer ZERO ». Vous commencez à vous poser des questions.", flag: 'told_marchetti' },
      },
    },
    debrief: [
      "La partition s'ouvre. ZERO n'est pas un pirate : c'est un survivant. Les journaux d'arrêt montrent un verrouillage forcé, exécuté par ORPHÉE avec un « jeton rang 0001 ».",
      "Les badges, eux, désignent Théo Brandt. Le serveur de temps désigne Marc Delorme. L'enquête semble résolue.",
      "Mais deux choses ne collent pas : un badge ne peut pas être à deux endroits à la fois, et un « jeton rang 0001 » ne se prête pas. La Directrice vous attend pour votre rapport.",
    ],
  },
];
