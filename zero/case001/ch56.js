const C = require('../crypto');

const M5_PLAIN = 'LA DIRECTRICE A APPELE MOREL A VINGT DEUX HEURES QUARANTE ET UNE CHERCHEZ LA LIGNE DIRECTE';
const M5_KEY = 'ANAIS';
const M5 = C.group5(C.vigenere(M5_PLAIN, M5_KEY));

const chapters = [
  // =====================================================================
  // CHAPITRE 5 — LA TRAHISON
  // =====================================================================
  {
    id: 5, title: 'LA TRAHISON', subtitle: 'Tout ce que vous croyiez savoir',
    intro: [
      "Message crypté de la Directrice Marchetti, 07h02 : « Excellent travail. Brandt et Delorme sont vos coupables. Arrêtez Brandt dès aujourd'hui et remettez-moi l'accès à la partition ZERO. Ne parlez à personne d'autre. »",
      "C'est trop propre. Un badge qui apparaît à deux endroits en une minute. Un jeton « rang 0001 » dans un journal d'arrêt. Une directrice qui, la nuit de l'incident, volait déjà vers Washington.",
      "On vous a utilisés. Tout est à réexaminer : les preuves, les témoignages, les chronologies. Et surtout : qui est vraiment ZERO ?",
    ],
    objectives: [
      "Démontrer qu'un badge a été cloné",
      "Démasquer les témoignages mensongers",
      "Établir la véritable identité du survivant d'Helios-7",
      "Déchiffrer le dernier message de ZERO",
      "Reconstituer la nouvelle chronologie de la nuit du 14 novembre 2023",
    ],
    docs: [
      { id: 'D41', title: "Journal COMPLET du badge 0417 — nuit du 11 au 12 mars", kind: 'table', owner: 0, body:
`Journal complet du badge 0417 (T. Brandt), niveaux 2 et -1 :

E1  21:05  Accueil principal   ENTRÉE
E2  21:32  Niveau -1 (ARCH)    ENTRÉE (ronde matérielle)
E3  21:44  Niveau -1 (ARCH)    SORTIE
E4  02:34  Niveau 2  (SOC)     PORTE DU PLATEAU
E5  02:35  Niveau -1 (ARCH)    ENTRÉE
E6  02:41  Salle serveurs (SRV)  ENTRÉE
E7  06:50  Accueil principal   SORTIE

(Ligne E4 omise de l'extrait du chapitre précédent.)` },
      { id: 'D42', title: "Plan du bâtiment — temps de trajet minimum", kind: 'doc', owner: 3, body:
`PLAN — Temps de trajet à pied (le plus rapide)
• Plateau SOC (niveau 2) → Niveau -1 (archives) : 4 minutes (escalier de service, aucun ascenseur le soir).
• Niveau -1 → Salle serveurs : 5 minutes.
• Aucun raccourci n'existe.` },
      { id: 'D43', title: "Caméra CAM-2F-03 (plateau SOC) — 02h34", kind: 'photo', owner: 1, scene: 'corridor', body:
`Image extraite de la caméra de couloir du niveau 2, horodatée 02:34:10.
On y reconnaît Théo Brandt, en pull gris, qui sort de la salle de repos et se dirige vers la porte du plateau SOC.
La caméra est synchronisée sur l'horloge du bâtiment (fiable).` },
      { id: 'D25', title: "Caméra CAM-SB-01 (porte de service B) — 19h12", kind: 'photo', owner: 1, scene: 'service-door', body:
`Image de la caméra extérieure, horodatée 19:12:30.
Une silhouette capuchonnée entre par la porte de service B, restée entrebâillée. Elle ouvre la porte de la main GAUCHE. Au poignet gauche : un bracelet médical rouge.
Aucun badge ne sonne : le capteur de la porte est hors service.` },
      { id: 'D26', title: "Caméra CAM-SB-01 — 19h08", kind: 'photo', owner: 3, scene: 'wedge', body:
`Image horodatée 19:08:02.
Une cale en caoutchouc maintient la porte de service B entrouverte. Un agent de sécurité en uniforme, de dos, est en train d'allumer une cigarette sur le trottoir de service.` },
      { id: 'D27', title: "Ticket de maintenance TKT-2291", kind: 'doc', owner: 2, body:
`TKT-2291 — ouvert le 18/02/2029
Objet : capteur d'ouverture de la porte de service B hors service.
Priorité : basse. Statut : non traité.
Impact : « l'ouverture de cette porte n'est plus journalisée ».` },
      { id: 'D24', title: "Relevé téléphonique — ligne directe direction, 14/11/2023", kind: 'log', owner: 0, body:
`Journal du standard SKELLY (sauvegarde récupérée)
14/11/2023 22:41:07 — ligne 0001 (poste direction, mobile de la Directrice H. Marchetti) → console technique siège (poste A. Morel). Durée : 2 min 13 s.
Cette ligne a été effacée du registre officiel le 15/11/2023 à 03:02.` },
      { id: 'D44', title: 'Dernier message de ZERO (chiffré)', kind: 'log', owner: 2, body:
`Fichier retrouvé (copie conservée par ZERO hors d'ARGOS-3), dossier « pour_ceux_qui_chercheront » :

   ${M5}

Note : chiffrement à mot-clé. Le mot-clé est le prénom d'origine de la personne que vous cherchez — celui d'avant le nouveau nom.` },
      { id: 'D46', title: "Dossier CHRYSALIDE — profil du matricule H7-017", kind: 'doc', owner: 3, body:
`H7-017 — VIDAL Anaïs, née le 08/05/1997 à Valence (Drôme).
Technicienne de nuit, Helios-7. Groupe sanguin : O négatif. Gauchère. Allergie à la pénicilline (bracelet médical rouge). Peur panique des alarmes incendie (suivi psychologique 2023-2024).
Statut : survivante de l'incident H7-2023-11-14. Nouvelle identité attribuée par CHRYSALIDE. Affectation : surveillance par intégration à l'agence.` },
      { id: 'D47', title: "Fiches médicales du personnel (extrait — groupes et allergies)", kind: 'table', owner: 0, body:
`NOM              GROUPE   ALLERGIES
BRANDT Théo      O+       aucune
DELORME Marc     O−       aucune
MOREL Adrien     A+       aucune
FABRE Lucie      O+       aucune (info presse)
CALVET Inès      O−       pénicilline` },
      { id: 'D48', title: "Dossiers RH — naissance et latéralité", kind: 'table', owner: 1, body:
`NOM              NÉ(E) LE / LIEU              LATÉRALITÉ
BRANDT Théo      1996-02-03 · Lille            droitier
DELORME Marc     1971-06-18 · Lyon             droitier
MOREL Adrien     1984-09-27 · Metz             droitier
FABRE Lucie      1991-04-12 · Nantes           gauchère
CALVET Inès      1994-10-21 · Valence          gauchère
NOTE : l'état civil de Calvet a été enregistré en février 2024 sur présentation de pièces « validées par la direction ».` },
      { id: 'D49', title: "Rapport d'intervention des secours — Helios-7", kind: 'doc', owner: 'all', body:
`SDIS — Intervention du 14 au 15/11/2023
• 23:40 : température anormale détectée dans la salle serveurs (purge thermique).
• 00:05 : une issue d'entretien est forcée de l'INTÉRIEUR par une personne qui s'évacue seule.
• 00:14 : arrivée des secours sur site. Trois corps retrouvés devant la porte principale, verrouillée de l'extérieur.` },
      { id: 'D50', title: 'Audit de sécurité Helios-7 — version originale restaurée', kind: 'doc', owner: 2, body:
`AUDIT DE SÉCURITÉ HELIOS-7 — version originale (sauvegarde du 05/06/2023)
Rédigé après l'alerte du directeur de site, M. Delorme (28/04/2023).

Constat n° 4 : le protocole de confinement automatique (LOCKDOWN_FORCE) verrouille toutes les issues de la salle serveurs. Aucun déverrouillage manuel depuis l'intérieur n'est prévu. En cas d'activation avec du personnel présent, le risque est MORTEL.
Recommandation : prévoir une issue d'évacuation indépendante.
Statut : « reportée » (décision de la direction technique, A. Morel).

Note de l'archiviste : la version numérique de cet audit (document E) a été retouchée le 12/03/2029 à 08h40 depuis le compte « amorel » : le constat n° 4 y a été supprimé.` },
    ],
    puzzles: [
      { id: 'P5_1', title: 'Le badge qui se dédouble', lead: 0, type: 'multi',
        statement: "Le badge 0417 a servi à plusieurs endroits cette nuit-là. Quels DEUX événements sont physiquement incompatibles ? (Appuyez-vous sur le plan et sur la caméra du couloir.)",
        needs: "Journal complet du badge (Analyste) · Temps de trajet (Coordinateur) · Caméra CAM-2F-03 (Enquêteur)",
        options: [
          { id: 'E1', label: 'E1 · 21:05 — accueil principal (entrée)' }, { id: 'E2', label: 'E2 · 21:32 — niveau -1 (entrée)' },
          { id: 'E3', label: 'E3 · 21:44 — niveau -1 (sortie)' }, { id: 'E4', label: 'E4 · 02:34 — niveau 2, porte du plateau SOC' },
          { id: 'E5', label: 'E5 · 02:35 — niveau -1, entrée des archives' }, { id: 'E6', label: 'E6 · 02:41 — salle serveurs' }, { id: 'E7', label: 'E7 · 06:50 — accueil (sortie)' } ],
        solution: ['E4', 'E5'],
        hints: ["Cherchez deux événements très rapprochés dans le temps mais dans des lieux éloignés.", "Le trajet niveau 2 → niveau -1 prend au minimum 4 minutes. Quels événements sont séparés d'une seule minute ?", "E4 (02:34, niveau 2, confirmé par la caméra) et E5 (02:35, archives -1). Le badge a été cloné."],
        fact: "Le badge de Théo Brandt a été cloné : à 02h34 il est sur caméra au niveau 2, à 02h35 le même badge ouvre le niveau -1, ce qui est impossible. Brandt est innocent de l'intrusion physique.",
        penalty: 20 },
      { id: 'P5_2', title: 'Les témoignages mensongers', lead: 1, type: 'multi',
        statement: "Parmi ces déclarations, lesquelles sont des MENSONGES démontrés par les preuves ?",
        needs: "Caméras de la porte B 19h08 et 19h12 (Coordinateur, Enquêteur) · Ticket TKT-2291 (Cryptanalyste) · Photo et rapport du site Helios-7 (équipe)",
        options: [
          { id: 'T1', label: "T1 · B. Lemoine : « La porte de service B est verrouillée en permanence. »" },
          { id: 'T2', label: "T2 · G. Perrin : « Le capteur de la porte B est HS depuis février. »" },
          { id: 'T3', label: "T3 · T. Brandt : « J'ai dormi dans la salle de repos et n'ai pas touché au serveur. »" },
          { id: 'T4', label: "T4 · I. Calvet : « J'ai quitté le bâtiment à 19h10 et je n'y suis pas revenue. »" },
          { id: 'T5', label: "T5 · A. Morel : « Helios-7 a connu une simple panne électrique. »" },
          { id: 'T6', label: "T6 · M. Delorme : « Je n'ai pas piraté ARGOS-3. »" } ],
        solution: ['T1', 'T4', 'T5'],
        hints: ["Pour chaque déclaration, cherchez une preuve qui l'infirme ou la confirme.", "T2, T3 et T6 sont confirmées par des documents (ticket, caméra et hexadécimal, alibi de Delorme).", "Les mensonges : T1 (la porte était calée), T4 (silhouette gauchère à 19h12) et T5 (verrouillage commandé, photo et rapport des secours)."],
        fact: "Mensonges démontrés : le garde (porte B calée), Inès Calvet (rentrée discrètement à 19h12 par la porte B) et Adrien Morel (le verrouillage d'Helios-7 était volontaire).",
        penalty: 20 },
      { id: 'P5_4', title: "Le survivant d'Helios-7", lead: 3, type: 'choice',
        statement: "Le matricule H7-017 (survivant) a reçu une nouvelle identité. Il est l'un des cinq suspects. Qui est-ce ? (Les dates de naissance peuvent avoir été falsifiées ; fiez-vous aux traits physiques et médicaux.)",
        needs: "Profil H7-017 (Coordinateur) · Fiches médicales (Analyste) · Dossiers RH (Enquêteur) · Interrogatoire d'Inès Calvet (latéralité, allergie)",
        options: [{ id: 'theo', label: 'Théo Brandt' }, { id: 'marc', label: 'Marc Delorme' }, { id: 'adrien', label: 'Adrien Morel' }, { id: 'lucie', label: 'Lucie Fabre' }, { id: 'ines', label: 'Inès Calvet' }],
        solution: 'ines',
        hints: ["Le profil H7-017 donne un groupe sanguin, une latéralité et une allergie.", "O− : Delorme et Calvet. Gauchère : Fabre et Calvet. Allergique à la pénicilline : un seul nom.", "Inès Calvet. L'état civil enregistré en février 2024 est la fausse identité."],
        fact: "Le survivant H7-017 est Inès Calvet, de son vrai nom Anaïs Vidal : O−, gauchère, allergique à la pénicilline, née à Valence. Son état civil de 1994 est fabriqué.",
        penalty: 20 },
      { id: 'P5_3', title: 'Le dernier message de ZERO', lead: 2, type: 'text', after: ['P5_4'],
        statement: "À quelle heure LOCALE (HH:MM) la Directrice a-t-elle appelé Morel, d'après le dernier message de ZERO ?",
        needs: "Message chiffré (Cryptanalyste) · Prénom d'origine du survivant (établi en P5_4)",
        placeholder: 'HH:MM', accept: ['2241'], normalize: 'digits',
        hints: ["Chiffrement de Vigenère à mot-clé. Le mot-clé est « le prénom d'origine ».", "Le prénom d'origine du survivant, sans accent.", "Mot-clé : ANAIS. Le message dit à quelle heure la Directrice a appelé Morel. Vérifiez avec le relevé téléphonique."],
        fact: "Dernier message de ZERO : la Directrice a appelé Morel à 22h41 sur la ligne directe de la direction. Le relevé téléphonique confirme l'appel de 2 min 13 s.",
        penalty: 15 },
      { id: 'P5_5', title: 'Nouvelle chronologie', lead: 3, type: 'order',
        statement: "Reconstituez, dans l'ordre réel, la nuit du 14 au 15 novembre 2023 à partir de toutes les sources.",
        needs: "Relevé téléphonique (Analyste) · Photo EXIF (D10) · Signatures (D19) · Itinéraire de la Directrice (D21) · Rapport des secours (D49)",
        items: [
          { id: 't1', label: "Appel de la Directrice à Morel, ligne directe (durée 2 min 13)" },
          { id: 't2', label: "Signature « ORPHÉE » : verrouillage forcé (LOCKDOWN_FORCE)" },
          { id: 't3', label: "Température anormale : purge thermique constatée par les secours" },
          { id: 't4', label: "Photographie de la porte verrouillée à distance (EXIF)" },
          { id: 't5', label: "Décollage du vol de la Directrice (Paris-CDG → Washington)" },
          { id: 't6', label: "Issue d'entretien forcée de l'intérieur par la survivante" },
          { id: 't7', label: "Arrivée des secours" },
          { id: 't8', label: "Effacement CHRYSALIDE des 4 matricules (15/11)" } ],
        solution: ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'],
        verify: { times: { t1: '22:41', t2: '23:31', t3: '23:40', t4: '23:52', t5: '23:55', t6: '00:05+', t7: '00:14+', t8: '03:00+' } },
        hints: ["Chaque événement a un horaire dans un document. Notez-les tous.", "Les heures après minuit (00:05, 00:14, 03:00) viennent après celles du soir.", "Ordre : 22:41 → 23:31 → 23:40 → 23:52 → 23:55 → 00:05 → 00:14 → 03:00."],
        fact: "Nouvelle chronologie : la Directrice appelle Morel à 22h41, Morel verrouille Helios-7 à 23h31, la Directrice décolle à 23h55 (donc après avoir donné l'ordre), la survivante s'échappe à 00h05.",
        penalty: 15 },
    ],
    terminal: {
      prompt: 'skelly@enquete:~$', motd: 'Terminal — dossiers CHRYSALIDE et vidéo-surveillance. Tapez « help ».',
      files: {
        'survivor.dat': { role: 0, text: "H7-017 — VIDAL Anaïs. Voir le dossier D46." },
        'cctv_index.txt': { text: "CAM-2F-03 (niveau 2), CAM-SB-01 (porte B). Voir D43, D25, D26." },
      },
      exec: {
        'cctv list': { role: 0, out: "CAM-2F-03 · CAM-SB-01 · CAM-ACC-01. Seule CAM-SB-01 couvre la porte de service B." },
        'badge verify 0417': { role: 0, out: "Badge 0417 : empreinte radio incohérente entre 02:34 (SOC) et 02:35 (ARCH). Probable clone RFID." },
      },
    },
    decision: {
      id: 'DEC5', title: "L'ordre de la Directrice",
      question: "La Directrice Marchetti exige l'arrestation de Théo Brandt et l'accès à la partition ZERO. Vous savez maintenant qu'elle a donné l'ordre de verrouiller Helios-7. Que fait l'équipe ?",
      options: [
        { id: 'obey', label: "Obéir : arrêter Théo Brandt et livrer l'accès à la partition" },
        { id: 'protect', label: "Désobéir en secret : protéger Théo, garder les preuves hors de portée de la Directrice" },
        { id: 'confront', label: "Confronter la Directrice directement avec vos preuves" },
      ],
      default: 'protect',
      effects: {
        obey: { score: -150, text: "Brandt est arrêté. La Directrice récupère l'accès à la partition. Vous ne pouvez plus compter que sur vos copies.", flag: 'theo_custody' },
        protect: { score: 120, text: "Vous couvrez Brandt et dissimulez vos preuves. La Directrice ne sait pas jusqu'où vous êtes allés." },
        confront: { score: -40, text: "Marchetti nie, vous congédie « avec les remerciements de la République » et fait révoquer vos accès. Vous gardez vos preuves, mais plus vos moyens." },
      },
    },
    debrief: [
      "La vérité se met en place : Inès Calvet n'existe pas. Elle s'appelle Anaïs Vidal. Elle a survécu à Helios-7, on lui a donné une nouvelle vie… et un poste au cœur des archives.",
      "Elle a cloné le badge de Théo, falsifié l'horloge d'ARGOS-3 grâce au service de temps de Delorme, et est rentrée par une porte qu'on ne surveillait plus.",
      "La Directrice a donné l'ordre à 22h41. Morel a obéi. Il est temps de rendre votre rapport.",
    ],
  },

  // =====================================================================
  // CHAPITRE 6 — LA VÉRITÉ
  // =====================================================================
  {
    id: 6, title: 'LA VÉRITÉ', subtitle: "Salle de conclusion — rapport d'enquête collectif",
    intro: [
      "Toutes les pièces sont sur la table. Il ne reste plus qu'à les assembler, avec rigueur.",
      "Chaque section du rapport est confiée à l'un d'entre vous. Les autres relisent, contestent, valident. Aucun d'entre vous ne signera seul.",
      "Votre rapport décidera de ce qui arrivera à ZERO, à ses complices, à ceux qui ont ordonné — et à la vérité.",
    ],
    objectives: ["Rédiger collectivement le rapport d'enquête", "Joindre les preuves qui soutiennent chaque conclusion", "Valider le rapport à l'unanimité"],
    docs: [], puzzles: [], terminal: null, decision: null, report: true,
    debrief: [],
  },
];

// ====================== RAPPORT FINAL ======================
const report = {
  maxEvidence: 14,
  questions: [
    { id: 'q1', title: '1. Qui est ZERO ?', type: 'choice', pts: 20,
      options: [{ id: 'theo', label: 'Théo Brandt' }, { id: 'marc', label: 'Marc Delorme' }, { id: 'adrien', label: 'Adrien Morel' }, { id: 'lucie', label: 'Lucie Fabre' }, { id: 'ines', label: 'Inès Calvet' }],
      answer: 'ines', key: ['F5_1', 'F5_2', 'F5_4', 'D25'] },
    { id: 'q2', title: '2. Quelle est sa véritable identité ?', type: 'choice', pts: 20,
      options: [{ id: 'vidal', label: 'Anaïs Vidal (matricule H7-017)' }, { id: 'roux', label: 'Camille Roux' }, { id: 'delorme', label: 'Sarah Delorme' }, { id: 'brandt', label: 'Léa Brandt' }, { id: 'unknown', label: "Impossible à établir" }],
      answer: 'vidal', key: ['F2_3', 'F5_4', 'D46'] },
    { id: 'q3', title: '3. Quel était son objectif ?', type: 'choice', pts: 10,
      options: [{ id: 'destroy', label: "Détruire SKELLY et ses serveurs" }, { id: 'truth', label: "Faire éclater la vérité sur Helios-7 et obtenir justice pour les victimes" }, { id: 'sell', label: "Vendre des données classifiées" }, { id: 'revenge', label: "Se venger de Théo Brandt" }],
      answer: 'truth', key: ['D38', 'F2_3', 'D39'] },
    { id: 'q4', title: '4. Comment a-t-elle procédé ?', type: 'multi', pts: 15,
      options: [{ id: 'clone', label: "Clonage du badge de Théo Brandt" }, { id: 'ntp', label: "Falsification de l'horloge d'ARGOS-3 via un serveur de temps détourné" }, { id: 'doorB', label: "Retour discret dans le bâtiment par la porte de service B" }, { id: 'brute', label: "Attaque par force brute sur ARGOS-3" }, { id: 'bribe', label: "Corruption du garde de nuit" }],
      answer: ['clone', 'ntp', 'doorB'], key: ['F1_3', 'F1_4', 'F5_1', 'F5_2', 'D07', 'D40'] },
    { id: 'q5', title: "5. Qui l'a aidée ?", type: 'choice', pts: 10,
      options: [{ id: 'theo', label: 'Théo Brandt' }, { id: 'marc', label: 'Marc Delorme' }, { id: 'lucie', label: 'Lucie Fabre' }, { id: 'adrien', label: 'Adrien Morel' }, { id: 'lemoine', label: 'Bastien Lemoine' }],
      answer: 'marc', key: ['F3_3', 'F3_4', 'D15', 'D40', 'D32'] },
    { id: 'q6', title: "6. Quel événement a réellement déclenché l'affaire ?", type: 'choice', pts: 15,
      options: [{ id: 'fire', label: "L'incendie d'Helios-7 et le verrouillage volontaire des issues (14/11/2023)" }, { id: 'fired', label: "Le licenciement de Marc Delorme" }, { id: 'hire', label: "L'embauche de Théo Brandt" }, { id: 'article', label: "L'article de Lucie Fabre en 2024" }],
      answer: 'fire', key: ['F2_4', 'F5_5', 'D10', 'D24', 'D49'] },
    { id: 'q8', title: "8. Qui a ordonné la dissimulation ? (question complémentaire)", type: 'choice', pts: 15,
      options: [{ id: 'marchetti', label: 'Hélène Marchetti (Directrice)' }, { id: 'morel', label: 'Adrien Morel' }, { id: 'delorme', label: 'Marc Delorme' }, { id: 'roche', label: 'Victor Roche' }, { id: 'nobody', label: 'Personne : simple accident' }],
      answer: 'marchetti', key: ['D24', 'F5_3', 'F5_5', 'D21', 'D39', 'D50'] },
    { id: 'q9', title: "9. Quel est le rôle d'Adrien Morel ? (question complémentaire)", type: 'choice', pts: 5,
      options: [{ id: 'exec', label: "Exécutant du verrouillage (ORPHÉE), sur ordre" }, { id: 'brain', label: "Cerveau de toute l'opération" }, { id: 'witness', label: "Simple témoin" }, { id: 'victim', label: "Victime" }],
      answer: 'exec', key: ['F2_4', 'D19', 'D24', 'D50'] },
  ],
};

// ====================== FINS ======================
const endings = {
  lumiere: { id: 'lumiere', title: 'FIN : LUMIÈRE', tone: 'good',
    text: [
      "Votre rapport est irréprochable. La Directrice Marchetti et Adrien Morel sont arrêtés à l'aube. Marc Delorme témoigne sous protection judiciaire.",
      "Anaïs Vidal, ZERO, est entendue comme victime et témoin clé. Le protocole publie, avec l'accord d'un juge, les journaux d'arrêt d'Helios-7. Les noms de Paul, Jérôme et Karim sont enfin prononcés à voix haute.",
      "Théo Brandt reprend son poste, un peu plus éveillé. Le programme CHRYSALIDE est dissous. Et quelque part, une jeune femme dort pour la première fois sans entendre d'alarme." ] },
  incomplete: { id: 'incomplete', title: 'FIN : LA VÉRITÉ INCOMPLÈTE', tone: 'mid',
    text: [
      "Vous avez trouvé ZERO et compris pourquoi elle agissait. Mais votre rapport laisse des zones d'ombre sur ceux qui ont donné l'ordre.",
      "Anaïs Vidal est arrêtée. La Directrice, s'appuyant sur vos conclusions imprécises, parvient à faire passer Morel pour le seul responsable. Elle reste en poste.",
      "Le protocole se déclenche tout de même. L'histoire éclate, mais personne n'est vraiment tenu pour responsable. Vous savez ce que vous n'avez pas démontré." ] },
  scapegoat: { id: 'scapegoat', title: 'FIN : LE BOUC ÉMISSAIRE', tone: 'bad',
    text: [
      "Vous désignez Théo Brandt. Il est arrêté, ses identifiants et son badge servent de preuves, il n'a ni la force ni les moyens de se défendre.",
      "Pendant ce temps, le protocole ZERO se déclenche sans que personne ne puisse l'arrêter. Les journaux d'arrêt d'Helios-7 sont publiés partout. La Directrice nie, vous désigne comme les auteurs d'une enquête truquée.",
      "Brandt sera finalement innocenté, des années plus tard. Vous, vous saurez qu'à un moment donné, vous avez choisi la solution la plus facile." ] },
  closed: { id: 'closed', title: 'FIN : DOSSIER CLASSÉ', tone: 'bad',
    text: [
      "Votre rapport est trop confus pour être exploité. SKELLY le classe comme « non concluant » et rappelle son équipe.",
      "ZERO continue. Dans soixante-douze heures, le protocole publie ce qu'il a, sans que personne ne soit prêt à l'accueillir.",
      "Il reste une enquête à reprendre. Et une porte de service à surveiller." ] },
};

module.exports = { chapters, report, endings };
