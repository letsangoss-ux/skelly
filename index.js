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
};
