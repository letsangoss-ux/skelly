// ============================================================
// AFFAIRE 001 — personnages, dossiers et interrogatoires
// Tout est préécrit : aucune IA, aucun appel externe.
// q.ch      = chapitre minimum pour poser la question
// q.requires= drapeaux (flags) nécessaires
// q.sets    = drapeaux posés par la réponse
// q.reveals = documents remis à celui qui pose la question
// confront  = réaction du témoin face à une preuve (id de doc ou de fait)
// ============================================================
module.exports = {
  perrin: {
    photo: 'perrin',
    name: 'Gaëlle Perrin', role: 'witness', age: 39, job: 'Opératrice SOC de nuit', from: 1, hue: 200,
    bio: "Opératrice de nuit au centre de supervision de SKELLY depuis 2022. Sérieuse, factuelle, peu bavarde. C'est elle qui a reçu l'alerte sur sa console le matin du 12 mars.",
    relations: 'Collègue de Théo Brandt (même plateau). Aucun lien connu avec Helios-7.',
    schedule: "Poste de nuit du 11 au 12 mars : 21h00 – 07h00, console SOC, niveau 2.",
    motives: 'Aucun.',
    questions: [
      { id: 'q1', ch: 1, q: "Racontez-nous le moment où l'alerte est apparue.", a: "06h12 précisément sur ma console. Mais l'horodatage interne de l'alerte affichait 08h24. J'ai cru à un bug d'affichage et je l'ai notée telle quelle dans ma main courante." },
      { id: 'q2', ch: 1, q: "Qui était présent dans le bâtiment cette nuit-là ?", a: "Moi, Théo Brandt sur le même plateau, et le garde Lemoine à l'accueil. La salle d'archives du niveau -1 est censée être fermée la nuit." },
      { id: 'q3', ch: 1, q: "Avez-vous remarqué quelque chose d'inhabituel dans le bâtiment ?", a: "Le poste WS-ARCH-07, au niveau -1, apparaissait « en ligne » sur mon écran de parc informatique. Il est normalement éteint la nuit. J'ai pensé à une mise à jour planifiée.", sets: ['ws07_seen'] },
      { id: 'q4', ch: 1, q: 'Où se trouvait Théo Brandt pendant la nuit ?', a: "Il a fait sa ronde vers 01h50, puis il a verrouillé sa session. Je ne l'ai plus vraiment vu avant le matin — il fait souvent une pause. Je ne l'accuse de rien." },
      { id: 'q5', ch: 1, q: "Y a-t-il eu des pannes ou des anomalies de sécurité récemment ?", a: "Le capteur de la porte de service B est hors service depuis le 18 février. Ticket TKT-2291, jamais traité. On nous a dit que « ce n'était pas prioritaire ».", sets: ['door_b_known'] },
    ],
    confront: {},
  },

  lemoine: {
    photo: 'lemoine',
    name: 'Bastien Lemoine', role: 'witness', age: 52, job: 'Agent de sécurité (garde de nuit)', from: 5, hue: 30,
    bio: "Garde de nuit à l'accueil de SKELLY depuis neuf ans. Ancien militaire, rigide sur les procédures. Dormeur occasionnel, fumeur discret.",
    relations: "Connaît tout le personnel. Cordial avec Inès Calvet, qui lui ramène du café.",
    schedule: 'Poste de nuit du 11 au 12 mars : accueil principal et ronde extérieure à 00h30 et 03h30.',
    motives: 'Aucun motif direct.',
    questions: [
      { id: 'q1', ch: 5, q: "La porte de service B était-elle surveillée cette nuit-là ?", a: "Elle est verrouillée en permanence. Personne n'entre par là, c'est la règle. Mon registre est impeccable." },
      { id: 'q2', ch: 5, q: 'Vous fumez, n’est-ce pas ?', a: "...Oui. Mais jamais pendant le service. Enfin, presque jamais. Pourquoi cette question ?", sets: ['lemoine_smoker'] },
    ],
    confront: {
      D26: { a: "Cette caméra... C'est moi qui bloque la porte B avec une cale pour fumer sur le trottoir de service. Je n'ai rien vu entrer cette nuit-là, je jure. Mais la porte est restée entrouverte de 19h05 à 19h20. Je suis désolé.", sets: ['lemoine_cracked'] },
      D27: { a: "Le ticket... oui, le capteur est mort. C'est pour ça que ma cale ne laisse aucune trace." },
    },
  },

  theo: {
    photo: 'brandt',
    name: 'Théo Brandt', role: 'suspect', age: 27, job: 'Ingénieur sécurité (SOC)', from: 3, hue: 215,
    bio: "Brillant, impulsif, passé par un lycée technique puis une école d'ingénieurs. Recruté chez SKELLY en 2026. A été écarté d'une promotion au profit d'un collègue plus ancien et l'a très mal vécu. Ses identifiants servent à l'intrusion.",
    relations: "Supérieur direct : Adrien Morel, dont il critique ouvertement les méthodes. Ami de Gaëlle Perrin.",
    schedule: "Nuit du 11 au 12 mars : badge d'entrée 21h05, sortie 06h50. Affecté au plateau SOC, niveau 2.",
    motives: "Rancune professionnelle contre sa hiérarchie. Compétences techniques suffisantes pour l'intrusion.",
    secret: "A dormi dans la salle de repos pendant son service et a menti sur ses horaires pour ne pas être sanctionné.",
    questions: [
      { id: 'q1', ch: 3, q: "À quelle heure avez-vous quitté le bâtiment le 11 mars ?", a: "Vers 23h00. Mon poste se terminait tôt, j'avais un patch à finir avant.", sets: ['theo_lied_hours'] },
      { id: 'q2', ch: 3, q: "Êtes-vous déjà descendu au niveau -1 ?", a: "Jamais. Je n'ai aucune raison d'aller dans les archives." },
      { id: 'q3', ch: 3, q: "Que pensez-vous d'Adrien Morel ?", a: "Un administrateur qui confond prudence et paralysie. Mais je n'ai rien contre lui personnellement. Je fais mon travail." },
      { id: 'q4', ch: 3, q: "Savez-vous ce qu'est ZERO ?", a: "Un pseudo. Rien d'autre. Si c'est un test pour savoir si je suis jaloux des pirates, la réponse est non." },
      { id: 'q5', ch: 3, q: "Votre mot de passe a-t-il déjà été partagé ou perdu ?", a: "Jamais partagé. Perdu... non. Mais mon badge, il m'est arrivé de le laisser sur mon bureau pendant mes pauses.", sets: ['theo_badge_left'] },
      { id: 'q6', ch: 4, q: "Que savez-vous du programme CHRYSALIDE ?", a: "C'est un nom que j'ai vu passer dans des tickets verrouillés. Niveau d'habilitation que je n'ai pas. Demandez à Morel." },
    ],
    confront: {
      D14: { a: "D'accord... D'accord. Je n'étais pas parti à 23h. J'ai dormi dans la salle de repos entre une heure et six heures. Si ça se sait, je suis viré. Mais je n'ai pas touché au serveur, je le jure sur ma carrière.", sets: ['theo_slept'] },
      F3_2: { a: "Mon écran verrouillé de 02h12 à 02h58 ? Oui, je dormais. Vous voyez bien que je n'ai pas pu taper une seule commande.", sets: ['theo_slept'] },
    },
  },

  marc: {
    photo: 'delorme',
    name: 'Marc Delorme', role: 'suspect', age: 58, job: 'Consultant — ancien directeur du site Helios-7', from: 3, hue: 20,
    bio: "Directeur du centre de données Helios-7 de 2021 à 2024. Écarté après « l'incident » de 2023, indemnisé contre une clause de silence. Dirige aujourd'hui une petite société de conseil, Delorme Conseil. Ne dort plus depuis des années.",
    relations: 'Ancien collègue d’Adrien Morel. Connu pour avoir été proche de son équipe technique de nuit à Helios-7.',
    schedule: "Nuit du 11 au 12 mars : séjour à l'hôtel Terminus de Lyon (facture à 23h40, sortie le lendemain 09h00).",
    motives: "Culpabilité et rancœur. Aurait pu vouloir faire éclater la vérité sur Helios-7.",
    secret: "Est « ARIANE », la source de la journaliste Lucie Fabre. A fourni à ZERO l'accès au service de temps hérité d'Helios et les journaux d'arrêt du centre.",
    questions: [
      { id: 'q1', ch: 3, q: "Avez-vous encore des liens avec SKELLY ?", a: "Aucun depuis mon départ. J'ai signé un accord, je le respecte. Je ne passe même plus devant leurs locaux.", sets: ['marc_denies_ties'] },
      { id: 'q2', ch: 3, q: "Où étiez-vous la nuit du 11 au 12 mars ?", a: "À Lyon, pour un rendez-vous client le lendemain matin. Hôtel Terminus. Vous pouvez vérifier la facture." },
      { id: 'q3', ch: 3, q: "Que s'est-il passé à Helios-7 le 14 novembre 2023 ?", a: "Un incident électrique. C'est le rapport officiel. J'étais sur place cette nuit-là... On m'a demandé de ne pas en parler. Je ne parle pas." },
      { id: 'q4', ch: 3, q: 'Connaissez-vous la journaliste Lucie Fabre ?', a: "Non. Je lis la presse, comme tout le monde.", sets: ['marc_denies_lucie'] },
      { id: 'q5', ch: 3, q: 'Que contenait votre équipe de nuit à Helios-7 ?', a: "Quatre jeunes techniciens. Brillants. Je... préfère ne pas en parler davantage." },
      { id: 'q6', ch: 4, q: "Pourquoi un serveur SKELLY se synchroniserait-il sur l'horloge de votre société ?", a: "Un vieux contrat de maintenance du service de temps pour le matériel hérité d'Helios. Je n'ai rien fait avec, juré.", requires: ['marc_cracked'] },
      { id: 'q7', ch: 4, q: "Qui a utilisé ce service de temps ?", a: "Quelqu'un à qui j'ai donné des accès. Quelqu'un qui n'a plus rien d'autre à perdre. Je ne dirai pas son nom — même si vous le trouverez, je pense.", requires: ['marc_cracked'], sets: ['marc_hints_survivor'] },
      { id: 'q8', ch: 4, q: "Vous aviez des documents de l'époque d'Helios ?", a: "Une copie des journaux d'arrêt du centre. C'est la seule preuve qui reste. Elle est en lieu sûr, sous une forme que vous apprendrez à lire.", requires: ['marc_cracked'] },
    ],
    confront: {
      D15: { a: "Bon. Oui, mon contrat existe. Je ne l'ai pas mentionné parce que... parce que je savais comment ça sonnerait. Mais écoutez-moi : je n'ai pas piraté ARGOS-3. J'étais à Lyon, vous avez la facture.", sets: ['marc_cracked'] },
      F3_3: { a: "Alors vous savez. Oui, je suis ARIANE. Lucie protège ma source, je ne lui en veux pas. Ce que je lui donne est vrai, c'est tout ce qui compte. Mais je ne suis pas ZERO.", sets: ['marc_cracked', 'lucie_source'] },
    },
  },

  adrien: {
    photo: 'morel',
    name: 'Adrien Morel', role: 'suspect', age: 45, job: "Directeur technique de SKELLY", from: 3, hue: 0,
    bio: "Directeur technique de SKELLY. Ancien ingénieur militaire, méthodique et froid. Supervisait Helios-7 pour l'agence. Totalement loyal envers la Directrice Marchetti — et jamais en retard sur un dossier sensible.",
    relations: "Supérieur de Théo Brandt. Ancien supérieur de Marc Delorme sur le dossier Helios. Très proche de la Directrice.",
    schedule: "Nuit du 11 au 12 mars : visioconférence avec Singapour de 01h00 à 03h05, depuis son domicile (accès VPN).",
    motives: "Avoir un intérêt direct à ce que l'affaire Helios-7 reste enterrée.",
    secret: "Est « ORPHÉE » : a exécuté le verrouillage d'Helios-7 sur ordre de la Directrice.",
    questions: [
      { id: 'q1', ch: 3, q: 'Où étiez-vous la nuit de l\'intrusion ?', a: "En visioconférence avec nos partenaires de Singapour, de 01h00 à 03h00 environ. C'est dans mon agenda, et vos analystes peuvent consulter les journaux VPN." },
      { id: 'q2', ch: 3, q: "Quel est votre rôle dans le programme CHRYSALIDE ?", a: "Ce programme est classifié au-delà de votre habilitation. Je ne confirme ni n'infirme son existence." },
      { id: 'q3', ch: 3, q: "Que s'est-il passé à Helios-7 ?", a: "Une défaillance électrique grave. Un drame. Nous avons tiré les leçons. Le dossier est clos." },
      { id: 'q4', ch: 3, q: 'Que pensez-vous de Théo Brandt ?', a: "Technique solide, discipline douteuse. Si quelqu'un a pu utiliser ses identifiants, c'est lui qui a laissé la porte ouverte." },
      { id: 'q5', ch: 3, q: "Connaissez-vous « ORPHÉE » ?", a: "Un nom de code de l'époque. Beaucoup de gens en ont eu un. Je ne vois pas où vous voulez en venir." },
    ],
    confront: {
      F2_4: { a: "Vous avez trouvé une signature, bravo. Vous avez trouvé une signature sur un document dont vous ignorez le contexte. Je n'en dirai pas plus sans avocat.", sets: ['morel_stonewall'] },
      D50: { a: "Cet audit... Oui, j'ai reporté cette recommandation. Le budget, m'a-t-on dit. Personne ne pensait que le protocole serait un jour activé avec des gens dedans. Personne." },
      D24: { a: "...Cette conversation avait été effacée. Qui... Très bien. Oui. Elle m'a appelé à 22h41. Elle a dit « faites le nécessaire pour que rien ne sorte ». Je n'ai pas compris qu'elle parlait de verrouiller les issues. Si, j'ai compris. Je l'ai fait quand même.", sets: ['morel_cracked'] },
    },
  },

  lucie: {
    photo: 'fabre',
    name: 'Lucie Fabre', role: 'suspect', age: 31, job: "Journaliste d'investigation indépendante", from: 3, hue: 330,
    bio: "Journaliste indépendante spécialisée dans les marchés publics et les scandales d'État. A publié en 2024 un article sur Helios-7 intitulé « La panne qui cache tout ». Gauchère, directe, tenace. Elle refuse de nommer ses sources.",
    relations: "Source anonyme (« ARIANE ») qui lui parle d'Helios-7. Aucun lien professionnel avec SKELLY.",
    schedule: "Nuit du 11 au 12 mars : animait une émission en direct sur une radio associative de 02h00 à 03h00 (enregistrement horodaté).",
    motives: "Vérité et notoriété. Possède une partie du dossier Helios.",
    secret: "Sa source ARIANE est Marc Delorme.",
    questions: [
      { id: 'q1', ch: 3, q: "Avez-vous publié sur Helios-7 ?", a: "Jamais. Je ne connais pas ce site.", sets: ['lucie_denies_post'] },
      { id: 'q2', ch: 3, q: "Où étiez-vous cette nuit-là ?", a: "À l'antenne, en direct, de 2h à 3h du matin. Vous pouvez demander à la radio, tout est archivé." },
      { id: 'q3', ch: 3, q: "Connaissez-vous Marc Delorme ?", a: "Non. Qui est-ce ?", sets: ['lucie_denies_marc'] },
      { id: 'q4', ch: 3, q: 'Avez-vous des sources chez SKELLY ?', a: "Je ne réponds pas à cette question. Le secret des sources est protégé par la loi." },
      { id: 'q5', ch: 4, q: "Que prévoyez-vous de publier prochainement ?", a: "Une liste de quatre noms. Mais je n'ai plus besoin de la publier : quelqu'un d'autre a quelque chose de bien plus gros dans ses tiroirs.", requires: ['lucie_source'] },
    ],
    confront: {
      D16: { a: "D'accord, l'article, c'est moi. J'ai menti, c'est mon réflexe. Mais je n'ai rien piraté, je n'ai jamais touché à un serveur de ma vie.", sets: ['lucie_admits_post'] },
      F3_3: { a: "Je ne confirmerai rien. Mais si vous avez lu ce message, alors vous savez déjà tout. Marc m'a donné ce qu'il pouvait. Il n'est pas votre pirate.", sets: ['lucie_source'] },
      D15: { a: "Un contrat de maintenance ? Ça ne me dit rien. Ça n'a rien à voir avec moi." },
    },
  },

  ines: {
    photo: 'calvet',
    name: 'Inès Calvet', role: 'suspect', age: 34, job: 'Archiviste en chef', from: 2, hue: 150,
    bio: "Entrée à SKELLY en février 2024 comme archiviste, devenue archiviste en chef en quinze mois. Discrète, remarquablement efficace, toujours disponible pour aider une équipe en difficulté. C'est elle qui vous donne accès aux archives. Personne ne sait grand-chose de sa vie privée.",
    relations: "Aime bien le garde Lemoine (café du soir). Aide régulièrement Théo Brandt. Respectée par Adrien Morel, qui lui fait confiance pour les dossiers sensibles.",
    schedule: "Nuit du 11 au 12 mars : badge de sortie à 19h10. Dit être rentrée chez elle, seule.",
    motives: "Aucun motif apparent.",
    secret: "ZERO. De son vrai nom Anaïs Vidal, unique survivante d'Helios-7, relogée sous une identité protégée par le programme CHRYSALIDE.",
    questions: [
      { id: 'q1', ch: 2, q: "Depuis quand travaillez-vous à SKELLY ?", a: "Depuis février 2024. Avant, j'étais dans l'archivage privé, à Valence. Je suis ravie de pouvoir vous aider sur ce dossier." },
      { id: 'q2', ch: 2, q: 'Comment fonctionne le registre des hachages ?', a: "Chaque document est signé à l'archivage. Si le hachage actuel diffère de l'original, c'est que le fichier a été altéré depuis. Je peux vous sortir le registre complet." },
      { id: 'q3', ch: 2, q: "Que savez-vous d'Helios-7 ?", a: "Un centre de données. Un incident, avant mon arrivée. Je n'ai accès qu'aux archives administratives, pas aux dossiers techniques." },
      { id: 'q4', ch: 3, q: 'Où étiez-vous la nuit du 11 au 12 mars ?', a: "Chez moi, après mon départ à 19h10. Seule, malheureusement. J'avais un mal de tête, je me suis couchée tôt." },
      { id: 'q5', ch: 3, q: "Avez-vous accès au poste WS-ARCH-07 ?", a: "Bien sûr, c'est le poste de la salle d'archives. Il est à tout le monde, en pratique. Les clés de la salle sont même sur le tableau, derrière la porte." },
      { id: 'q6', ch: 3, q: "Pourquoi tant de zèle à nous aider ?", a: "Parce que c'est mon travail. Et parce que je crois qu'il faut tout éclaircir. Qu'est-ce que vous voulez que je réponde d'autre ?" },
      { id: 'q7', ch: 5, q: "Écrivez-vous de la main gauche ou de la droite ?", a: "De la gauche. Pourquoi ? C'est important ?", sets: ['ines_left'] },
      { id: 'q8', ch: 5, q: "Avez-vous des allergies ?", a: "À la pénicilline, depuis toute petite. Je porte toujours mon bracelet.", sets: ['ines_allergy'] },
      { id: 'q9', ch: 5, q: "Que ressentez-vous quand une alarme incendie se déclenche ?", a: "...De la panique. Une vraie. Je sors, je ne réfléchis pas. C'est idiot, je sais.", sets: ['ines_fire'] },
    ],
    confront: {
      D25: { a: "Cette personne sur l'image... Oui. Un bracelet rouge, à gauche. Vous avez vos réponses, n'est-ce pas ? Je suis fatiguée de faire semblant. Je m'appelle Anaïs Vidal. J'étais technicienne à Helios-7. Ils sont morts devant moi, et moi on m'a donné un nouveau nom et un badge de bureau.", sets: ['ines_cracked'] },
      F5_4: { a: "Anaïs Vidal. C'est mon nom. Mon vrai. Vous l'avez trouvé. Vous êtes les premiers à y arriver.", sets: ['ines_cracked'] },
    },
  },
};
