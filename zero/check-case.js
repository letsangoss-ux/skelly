// Vérificateur de cohérence du scénario (lancé par les tests). Retourne une liste d'erreurs.
const C = require('./crypto');
module.exports = function check(cs) {
  const errs = [];
  const err = (m) => errs.push(m);
  const docs = {}, puzzles = {}, facts = new Set();
  cs.chapters.forEach((ch) => {
    (ch.docs || []).forEach((d) => { if (docs[d.id]) err('doc en double ' + d.id); docs[d.id] = { ...d, ch: ch.id }; });
    (ch.puzzles || []).forEach((p) => { if (puzzles[p.id]) err('énigme en double ' + p.id); puzzles[p.id] = { ...p, ch: ch.id }; facts.add(p.id.replace('P', 'F')); });
  });
  const nP = Object.keys(puzzles).length, nD = Object.keys(docs).length;
  if (nP < 20) err('moins de 20 énigmes : ' + nP);
  if (nD < 15) err('moins de 15 documents : ' + nD);
  if (Object.values(cs.persons).filter((p) => p.role === 'suspect').length < 5) err('moins de 5 suspects');

  // chaque spé mène au moins une énigme par chapitre jouable
  cs.chapters.filter((c) => c.puzzles.length).forEach((ch) => {
    [0, 1, 2, 3].forEach((s) => { if (!ch.puzzles.some((p) => p.lead === s)) err(`ch${ch.id}: aucune énigme menée par la spé ${s}`); });
    // chaque spé a au moins un document privé à ce chapitre
    [0, 1, 2, 3].forEach((s) => { if (!ch.docs.some((d) => d.owner === s)) err(`ch${ch.id}: aucun doc privé pour la spé ${s}`); });
  });

  // références croisées
  const evidenceIds = new Set([...Object.keys(docs), ...facts]);
  cs.report.questions.forEach((q) => q.key.forEach((k) => { if (!evidenceIds.has(k)) err(`rapport ${q.id}: preuve inconnue ${k}`); }));
  Object.entries(cs.persons).forEach(([pid, p]) => Object.keys(p.confront || {}).forEach((k) => { if (!evidenceIds.has(k)) err(`confrontation ${pid}: preuve inconnue ${k}`); }));
  cs.chapters.forEach((ch) => {
    Object.values(ch.puzzles || []).forEach((p) => (p.after || []).forEach((a) => { if (!puzzles[a]) err(`${p.id}: after inconnu ${a}`); }));
    Object.values(ch.terminal ? ch.terminal.files : {}).forEach((f) => (f.reveals || []).forEach((d) => { if (!docs[d]) err('terminal reveals inconnu ' + d); }));
    if (ch.decision) Object.values(ch.decision.effects).forEach((e) => (e.reveals || []).forEach((d) => { if (!docs[d]) err('décision reveals inconnu ' + d); }));
    if (ch.decision && !ch.decision.options.some((o) => o.id === ch.decision.default)) err('décision: défaut invalide ' + ch.decision.id);
  });
  Object.values(cs.flagDocs).flat().forEach((d) => { if (!docs[d]) err('flagDocs inconnu ' + d); });

  // ---------- vérifications de solutions ----------
  const P = puzzles;
  // P1_1 : fichiers dont modification < création
  const meta = { 1: ['2028-11-02', '2029-02-14'], 2: ['2029-03-12', '2023-11-20'], 3: ['2028-09-10', '2028-12-01'], 4: ['2029-03-12', '2024-01-09'], 5: ['2025-05-05', '2029-01-17'], 6: ['2029-03-12', '2023-11-15'], 7: ['2027-03-30', '2029-02-02'], 8: ['2026-06-01', '2026-06-01'] };
  const falsified = Object.entries(meta).filter(([, [c, m]]) => m < c).map(([k]) => k);
  if (JSON.stringify(falsified) !== JSON.stringify(P.P1_1.solution)) err('P1_1 solution incohérente ' + falsified);
  if (!docs.D06.body.includes('contrat_helios.pdf')) err('D06 incohérent');
  // P1_3 / P1_2 / P1_4
  if (C.caesar(docs.D04.body.match(/\n   ([A-Z ]+)\n/)[1], falsified.length, true).replace(/ /g, '') !== C.clean(P.P1_3.accept[0])) err('P1_3 : déchiffrement ≠ solution');
  const skew = P.P1_2.verify.skewMin;
  const toTrue = (clock, hhmm) => { let [h, m] = hhmm.split(':').map(Number); let t = h * 60 + m; if (clock === 'srv') t = t - skew + 60; if (t < 0) t += 1440; /* nuit suivante */ if (h < 12 && clock) t += 1440; return t; };
  const order = P.P1_2.verify.events.map(([id, c, t]) => [id, toTrue(c, t)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  if (JSON.stringify(order) !== JSON.stringify(P.P1_2.solution)) err('P1_2 ordre calculé ≠ solution : ' + order);
  const first = ((3 * 60 + 47) - skew + 60), hh = Math.floor(first / 60), mm = first % 60;
  if (String(hh).padStart(2, '0') + String(mm).padStart(2, '0') !== P.P1_4.accept[0]) err('P1_4 incohérent');
  // P2_1 hachages
  const hashes = { A: ['3f9a1c72', '3f9a1c72'], B: ['b81e04d5', 'b81e04d5'], C: ['7c20ae9b', '7c20ae98'], D: ['d4415f60', 'd4415f60'], E: ['29ea7731', '29ea7371'], F: ['c0d83b19', 'c0d83b19'], G: ['55f1e8a2', '55f1e8a2'] };
  const diff = Object.entries(hashes).filter(([, [a, b]]) => a !== b).map(([k]) => k);
  if (JSON.stringify(diff) !== JSON.stringify(P.P2_1.solution)) err('P2_1 incohérent');
  // P2_2 dates
  const d = P.P2_2.verify.dates;
  const isoWeek3 = new Date(Date.UTC(2022, 0, 17)); if (isoWeek3.getUTCDay() !== 1) err('2022-W03 : le 17/01/2022 doit être un lundi');
  const doy118 = new Date(Date.UTC(2023, 0, 1) + 117 * 86400000).toISOString().slice(0, 10);
  if (doy118 !== d.c) err('jour 118 de 2023 = ' + doy118);
  const o2 = Object.entries(d).sort((a, b) => a[1].localeCompare(b[1])).map((x) => x[0]);
  if (JSON.stringify(o2) !== JSON.stringify(P.P2_2.solution)) err('P2_2 ordre ≠ solution');
  // P2_3 Vigenère
  const body13 = docs.D13.body.match(/\n   ([A-Z ]+)\n/)[1];
  if (C.clean(C.vigenere(body13, 'HELIOS', true)) !== C.clean(P.P2_3.accept[0])) err('P2_3 incohérent');
  // P3_3 rail
  const m3 = docs.D31.body.match(/\n   ([A-Z ]+)\n/)[1];
  if (!C.railDecode(m3, 3).includes('ARIANEESTDELORME')) err('P3_3 incohérent');
  // P4_1 base64 + vigenère
  const m4 = docs.D34.body.match(/\n\n([A-Za-z0-9+/=]+)\n\n/)[1];
  if (!C.clean(C.vigenere(C.b64d(m4), 'ORPHEE', true)).endsWith('ORDRECAB')) err('P4_1 incohérent');
  // P4_2 suite
  let x = 4; const seq = [x]; for (let n = 1; n <= 6; n++) { x = 2 * x + n; seq.push(x); }
  if (JSON.stringify(seq.slice(0, 6)) !== '[4,9,20,43,90,185]' || String(seq[6]) !== P.P4_2.accept[0]) err('P4_2 suite incohérente ' + seq);
  // P4_3 logique : un seul menteur possible
  const stmts = [(L) => L !== 0, (L) => L !== 0 && L !== 3, (L) => L === 0 || L === 1, (L) => L === 2];
  const sols = [0, 1, 2, 3].filter((L) => stmts.every((s, i) => s(L) === (i !== L)));
  const ports = [7011, 7102, 7203, 7304];
  if (sols.length !== 1 || String(ports[sols[0]]) !== P.P4_3.accept[0]) err('P4_3 solution non unique/incohérente ' + sols);
  // P4_4 badges
  const ev = [['0233', 'ARCH', '01:05'], ['0233', 'SRV', '01:40'], ['0233', 'VAULT', '02:50'], ['0301', 'ARCH', '02:36'], ['0301', 'VAULT', '02:44'], ['0301', 'SRV', '02:51'], ['0612', 'PARK', '02:20'], ['0612', 'ARCH', '02:38'], ['0612', 'SRV', '02:45'], ['0612', 'VAULT', '03:15'], ['0420', 'ARCH', '02:30'], ['0420', 'SRV', '02:36'], ['0420', 'SOC', '02:41'], ['0420', 'VAULT', '02:50'], ['0555', 'ARCH', '02:10'], ['0555', 'SRV', '02:16'], ['0555', 'CAFE', '02:30'], ['0417', 'ARCH', '02:35'], ['0417', 'SRV', '02:41'], ['0417', 'VAULT', '02:52']];
  const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
  const hit = [...new Set(ev.map((e) => e[0]))].filter((b) => {
    const l = ev.filter((e) => e[0] === b).sort((a, c) => mins(a[2]) - mins(c[2]));
    for (let i = 0; i + 2 < l.length; i++) if (l[i][1] === 'ARCH' && l[i + 1][1] === 'SRV' && l[i + 2][1] === 'VAULT' && mins(l[i + 2][2]) - mins(l[i][2]) < 25) return true;
    return false;
  });
  if (hit.length !== 1 || hit[0] !== P.P4_4.accept[0]) err('P4_4 badge non unique ' + hit);
  if (['0417', '376', '7203'].join('') !== P.P4_5.accept[0]) err('P4_5 code incohérent');
  if (!docs.D37.body.split('\n').filter((l) => /^\d{4}/.test(l)).length) err('D37 vide');
  // P5_3
  if (!C.clean(C.vigenere(docs.D44.body.match(/\n   ([A-Z ]+)\n/)[1], 'ANAIS', true)).includes('VINGTDEUXHEURESQUARANTEETUNE')) err('P5_3 incohérent');
  // P5_5 chronologie
  const tm = P.P5_5.verify.times, v = (s) => (s.endsWith('+') ? 1440 : 0) + mins(s.replace('+', ''));
  const o5 = Object.entries(tm).sort((a, b) => v(a[1]) - v(b[1])).map((q) => q[0]);
  if (JSON.stringify(o5) !== JSON.stringify(P.P5_5.solution)) err('P5_5 ordre ≠ solution');
  // P5_4 : l'unique suspect compatible O−, gauchère, allergie pénicilline
  const prof = { theo: ['O+', 'D', 0], marc: ['O-', 'D', 0], adrien: ['A+', 'D', 0], lucie: ['O+', 'G', 0], ines: ['O-', 'G', 1] };
  const cand = Object.entries(prof).filter(([, [g, l, a]]) => g === 'O-' && l === 'G' && a === 1).map((x) => x[0]);
  if (cand.length !== 1 || cand[0] !== P.P5_4.solution) err('P5_4 incohérent');
  // solutions bien formées
  Object.values(P).forEach((p) => {
    if (p.hints.length !== 3) err(p.id + ' : il faut 3 indices');
    if (p.type === 'order' && JSON.stringify([...p.solution].sort()) !== JSON.stringify(p.items.map((i) => i.id).sort())) err(p.id + ' : solution order incomplète');
    if (['multi', 'choice'].includes(p.type)) { const ids = p.options.map((o) => o.id); [].concat(p.solution).forEach((s) => { if (!ids.includes(s)) err(p.id + ' : solution hors options ' + s); }); }
    if (p.type === 'text' && !p.accept) err(p.id + ' sans accept');
  });
  return errs;
};
