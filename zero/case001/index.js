// ============================================================
// AFFAIRE 001 — « PROJECT ZERO » — assemblage du dossier.
// Pour ajouter une future affaire : créer zero/case002/ avec la même
// forme (specs, persons, chapters, report, endings) et l'enregistrer
// dans zero/cases.js. Le moteur (zero/engine.js) n'a pas à changer.
// ============================================================
const persons = require('./persons');
const ch12 = require('./ch12');
const ch34 = require('./ch34');
const { chapters: ch56, report, endings } = require('./ch56');

module.exports = {
  id: '001',
  title: 'PROJECT ZERO',
  subtitle: 'Classified Investigation Unit',
  caseTitle: "AFFAIRE 001 — L'HORLOGE DE ZERO",
  specs: [
    { id: 0, name: 'Analyste numérique', short: 'ANALYSTE', icon: '⌨', color: '#4aa3ff',
      desc: "Serveurs, métadonnées, fichiers supprimés, historiques de connexion. Seul(e) à pouvoir lancer les commandes avancées du terminal." },
    { id: 1, name: 'Enquêteur', short: 'ENQUÊTEUR', icon: '🔎', color: '#ff5d6c',
      desc: "Dossiers, témoignages, contradictions, interrogatoires. Seul(e) à pouvoir confronter un suspect à une preuve." },
    { id: 2, name: 'Cryptanalyste', short: 'CRYPTANALYSTE', icon: '🔐', color: '#b58cff',
      desc: "Messages chiffrés, séquences, codes. Maîtrise l'atelier de cryptanalyse." },
    { id: 3, name: 'Coordinateur', short: 'COORDINATEUR', icon: '🗂', color: '#ffc857',
      desc: "Chronologies, relations, organisation des preuves, reconstitution globale. Tient le tableau d'enquête." },
  ],
  persons,
  chapters: [...ch12, ...ch34, ...ch56],
  report,
  endings,
  // Documents versés automatiquement au dossier commun quand un drapeau est posé
  flagDocs: { marc_cracked: ['D32'] },
  // Conséquences narratives des décisions : ajoutées à l'introduction du chapitre indiqué
  consequences: [
    { ch: 5, flag: 'told_marchetti', text: "Vous le sentez dès son premier message : la Directrice sait ce que vous savez. Son ton n'est plus celui d'une cliente, mais celui de quelqu'un qui a hâte de refermer le dossier." },
    { ch: 5, flag: 'leaked', text: "La fuite dans la presse a laissé des traces : vos accès aux archives ont été réduits et SKELLY surveille désormais vos échanges." },
    { ch: 5, flag: 'theo_custody', text: "Théo Brandt est déjà en garde à vue. Chaque heure qui passe renforce l'idée qu'il est le coupable idéal." },
    { ch: 5, flag: 'ines_alerted', text: "Inès Calvet a été relâchée il y a quelques jours. Elle est restée courtoise, mais plus rien dans sa conduite n'est spontané." },
    { ch: 5, flag: 'archive_lost', text: "Sans les journaux d'arrêt d'Helios-7, votre dossier repose sur des déductions. La Directrice le sait, et elle en joue." },
    { ch: 6, flag: 'told_marchetti', text: "Rappelez-vous que la Directrice lira ce rapport avant tout le monde." },
  ],
};
