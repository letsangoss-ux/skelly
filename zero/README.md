# PROJECT ZERO — Classified Investigation Unit

Jeu d'enquête coopératif (3–4 joueurs, 60–120 min) intégré à La Team Skelly.
Page : `/zero.html` · mis en vedette sur l'accueil (`index.html`).

## Fichiers
| Fichier | Rôle |
|---|---|
| `zero/engine.js` | Moteur serveur (Socket.IO, événements `zero:*`) : salons, rôles tournants, preuves privées, énigmes, terminal, interrogatoires, tableau, votes, rapport, sauvegarde |
| `zero/crypto.js` | Chiffrements (César, Vigenère, rail fence, Base64, hex…) utilisés par le scénario ET par la salle Cryptanalyse |
| `zero/cases.js` | Registre des affaires (ajouter ici les futures affaires) |
| `zero/case001/*` | Affaire 001 : personnages (`persons.js`), chapitres 1-2 (`ch12.js`), 3-4 (`ch34.js`), 5-6 + rapport + fins (`ch56.js`) |
| `zero/check-case.js` | Vérifie la cohérence du scénario (recalcule chaque solution indépendamment) |
| `public/zero.html`, `public/css/zero.css`, `public/js/zero.js` | Interface |
| `test/zero.test.js` | Tests automatisés (`npm run test:zero`) |
| `public/images/zero/suspects/` | **Photos des personnages** (placeholders à remplacer, voir son README) |
| `zero/docs/AUDIT_ET_CONCEPTION.md` | Audit de l'existant et plan de refonte par lots |
| `data/zero-saves/` | Sauvegardes des parties (JSON, 1 fichier par partie) |

## Lancer
`npm install && npm start` → http://localhost:3000/zero.html

## Ajouter une affaire
Créer `zero/case002/` avec la même forme que `case001/index.js` (specs, persons, chapters, report, endings),
l'enregistrer dans `zero/cases.js`. Le moteur n'a pas à changer.
