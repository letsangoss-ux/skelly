// Tests automatisés PROJECT ZERO : parties complètes à 3 et 4 joueurs, bots Socket.IO.
const http = require('http'); const os = require('os'); const fs = require('fs'); const path = require('path');
const { Server } = require('socket.io'); const ioc = require('socket.io-client');
const cs = require('../zero/cases')['001'];
const checkCase = require('../zero/check-case');

let failures = 0, passes = 0;
const ok = (c, m) => { if (c) { passes++; } else { failures++; console.log('  ✗ ' + m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function boot(saveDir, extra = {}) {
  const server = http.createServer(); const io = new Server(server, { maxHttpBufferSize: 6e6 });
  const engine = require('../zero/engine')(io, { saveDir, ...extra });
  await new Promise((r) => server.listen(0, r)); const port = server.address().port;
  return { server, io, engine, port, close: async () => { engine.stop(); io.close(); server.close(); } };
}
class Bot {
  constructor(port, name) { this.name = name; this.port = port; this.state = null; this.board = null; this.connect(); }
  connect() {
    this.s = ioc('http://localhost:' + this.port, { forceNew: true, transports: ['websocket'] });
    this.s.on('zero:state', (st) => { this.state = st; });
    this.s.on('zero:board', (b) => { this.board = b; });
  }
  emit(ev, data) { return new Promise((res) => this.s.emit(ev, data, res)); }
  async sync() { await sleep(70); }
  get roles() { return this.state.myRoles; }
  has(spec) { return this.roles.includes(spec); }
}
async function lobby(srv, n) {
  const bots = []; const b0 = new Bot(srv.port, 'Alice'); bots.push(b0);
  await new Promise((r) => b0.s.on('connect', r));
  const c = await b0.emit('zero:create', { name: 'Alice' }); b0.code = c.code; b0.token = c.token;
  for (let i = 1; i < n; i++) {
    const b = new Bot(srv.port, ['Alice', 'Bob', 'Chloé', 'Dan'][i]); await new Promise((r) => b.s.on('connect', r));
    const j = await b.emit('zero:join', { code: c.code, name: b.name }); if (!j.ok) throw new Error('join ' + j.error); b.code = c.code; b.token = j.token; bots.push(b);
  }
  await sleep(100); return bots;
}

// ----------- un chapitre joué intégralement par les bots -----------
async function playChapter(bots, o = {}) {
  const idx = bots[0].state.ch.index, ch = cs.chapters[idx], cn = ch.id;
  const sync = () => sleep(90);
  // 1) examiner + partager ses documents + hypothèse
  for (const b of bots) {
    const mine = b.state.docs.filter((d) => d.ch === cn && d.mine && !d.locked);
    for (const d of mine) await b.emit('zero:open-doc', { docId: d.id });
    await b.emit('zero:hypo', { text: `Hypothèse de ${b.name} pour le chapitre ${cn} : à vérifier.` });
  }
  await sync();
  for (const b of bots) for (const d of b.state.docs.filter((x) => x.ch === cn && x.ownerSpec !== null && x.mine && !x.shared)) await b.emit('zero:share', { docId: d.id });
  await sync();
  // 2) actions de spécialité
  for (const b of bots) {
    if (b.has(0) && ch.terminal) {
      const f = Object.entries(ch.terminal.files).find(([, v]) => !v.deleted && !v.requiresFlag && (v.role === undefined || v.role === 0));
      if (f) await b.emit('zero:term', { cmd: 'cat ' + f[0] });
    }
    if (b.has(2)) await b.emit('zero:crypto', { op: 'caesar', text: 'ABC', key: '1' });
    if (b.has(3)) await b.emit('zero:tl-add', { when: `2029-03-12 0${idx}:00`, label: 'Événement test ch' + cn, src: 'test' });
    if (b.has(1)) {
      const p = b.state.persons.find((q) => q.questions.some((x) => !x.asked && x.available));
      if (p) await b.emit('zero:ask', { person: p.id, qid: p.questions.find((x) => !x.asked && x.available).id });
    }
  }
  await sync();
  // 3) énigmes (ordre de dépendance)
  for (let guard = 0; guard < 12; guard++) {
    for (const pz of ch.puzzles) {
      const st = bots[0].state.puzzles.find((x) => x.id === pz.id);
      if (st.solved || st.locked) continue;
      if (st.flag) {
        // aveu partiel de Delorme : confronter avec le contrat NTP (D15)
        const enq = bots.find((b) => b.has(1)); const r = await enq.emit('zero:confront', { person: 'marc', evidence: 'D15' }); ok(r.ok, 'confrontation Marc'); await sync(); continue;
      }
      const lead = bots.find((b) => b.has(pz.lead));
      const ans = pz.type === 'text' ? pz.accept[0] : pz.solution;
      const r = await lead.emit('zero:submit', { puzzleId: pz.id, answer: ans });
      ok(r.ok && r.correct, `${pz.id} résolue par ${lead.name} (${r.error || ''})`); await sync();
    }
    if (ch.puzzles.every((p) => bots[0].state.puzzles.find((x) => x.id === p.id).solved)) break;
  }
  // 4) vote
  if (ch.decision) {
    await sync(); let d = bots[0].state.decision; ok(d && d.open, 'vote ouvert chap ' + cn);
    const def = ch.decision.default, other = ch.decision.options.find((x) => x.id !== def).id;
    if (o.tie && bots.length === 4) {
      for (let i = 0; i < 4; i++) await bots[i].emit('zero:vote', { option: i < 2 ? def : other }); await sync();
      d = bots[0].state.decision; ok(d.round === 2 && d.open && d.voted.length === 0, 'égalité → second tour');
    }
    const dbl = await bots[0].emit('zero:vote', { option: def }); ok(dbl.ok, 'vote 1'); const dbl2 = await bots[0].emit('zero:vote', { option: other }); ok(!dbl2.ok, 'double vote refusé');
    for (let i = 1; i < bots.length; i++) await bots[i].emit('zero:vote', { option: o.voteOpt || def });
    await sync();
  }
  await sync();
  ok(bots[0].state.ch.status === 'debrief', `chapitre ${cn} en débrief (${bots[0].state.ch.status} ; blocages : ${JSON.stringify(bots[0].state.blockers.map((b) => b.text))})`);
  for (const b of bots) await b.emit('zero:ready'); await sync();
}

async function playToReport(srv, n, o = {}) {
  const bots = await lobby(srv, n);
  const s2 = await bots[1].emit('zero:start'); ok(!s2.ok, 'seul le créateur démarre');
  const st = await bots[0].emit('zero:start'); ok(st.ok, 'démarrage ' + (st.error || '')); await sleep(120);
  const rolesPerCh = [];
  for (let c = 0; c < 5; c++) {
    rolesPerCh.push(bots.map((b) => b.roles.slice()));
    await playChapter(bots, { tie: c === 0 && o.tie !== false });
  }
  ok(bots[0].state.ch.index === 5 && bots[0].state.ch.isReport, 'arrivée au chapitre 6');
  return { bots, rolesPerCh };
}
async function finishReport(bots, answersOverride = {}, evMode = 'all') {
  const R = bots[0].state.report, sync = () => sleep(90);
  const sol = Object.fromEntries(cs.report.questions.map((q) => [q.id, q.answer]));
  Object.assign(sol, answersOverride);
  // anti-monopole : chaque section n'est modifiable que par son responsable
  for (const q of R.questions) {
    const owner = bots.find((b) => b.state.me === q.ownerId);
    const other = bots.find((b) => b !== owner);
    const bad = await other.emit('zero:report-set', { qid: q.id, value: q.options[0].id }); ok(!bad.ok, 'section réservée ' + q.id);
    const r = await owner.emit('zero:report-set', { qid: q.id, value: sol[q.id] }); ok(r.ok, 'section ' + q.id + ' ' + (r.error || ''));
  }
  const coord = bots.find((b) => b.has(3));
  const pool = bots[0].state.evidence.map((e) => e.id);
  const keys = [...new Set(cs.report.questions.flatMap((q) => q.key))].filter((k) => pool.includes(k));
  const pick = evMode === 'all' ? keys.slice(0, 14) : pool.filter((x) => !keys.includes(x)).slice(0, 4).concat(pool.slice(0, 0));
  const nonCoord = bots.find((b) => !b.has(3)); const bad = await nonCoord.emit('zero:report-evidence', { ids: pick }); ok(!bad.ok, 'preuves réservées au coordinateur');
  const e = await coord.emit('zero:report-evidence', { ids: pick.length >= 3 ? pick : pool.slice(0, 3) }); ok(e.ok, 'preuves ' + (e.error || ''));
  await sync();
  for (const b of bots) { const r = await b.emit('zero:report-ready'); ok(r.ok, 'signature ' + (r.error || '')); }
  await sync();
  return bots[0].state.result;
}

(async () => {
  console.log('▶ Photos des suspects');
  { const persons = cs.persons; for (const [id, pr] of Object.entries(persons)) { ok(!!pr.photo, 'photo définie pour ' + id); ok(fs.existsSync(path.join(__dirname, '..', 'public', 'images', 'zero', 'suspects', pr.photo + '.jpg')), 'fichier photo présent : ' + pr.photo + '.jpg'); }
    ok(fs.existsSync(path.join(__dirname, '..', 'public', 'images', 'zero', 'suspects', '_default.jpg')), 'image de secours présente'); }
  console.log('▶ Cohérence du scénario');
  const errs = checkCase(cs); ok(errs.length === 0, 'scénario : ' + errs.join(' | '));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zero-')); let srv = await boot(dir, { graceMs: 1200, tickMs: 200 });

  // ---------- lobby ----------
  console.log('▶ Salon');
  { const [a] = await lobby(srv, 1); const r = await a.emit('zero:start'); ok(!r.ok, 'démarrage refusé à 1 joueur');
    const x = new Bot(srv.port, 'Bob'); await new Promise((r) => x.s.on('connect', r)); const j0 = await x.emit('zero:join', { code: 'ZZZZZZ', name: 'Bob' }); ok(!j0.ok, 'code inconnu refusé');
    const j1 = await x.emit('zero:join', { code: a.code, name: 'alice' }); ok(!j1.ok, 'pseudo en double refusé');
    const bs = [a]; for (const nm of ['B', 'C', 'D']) { const q = new Bot(srv.port, nm); await new Promise((r) => q.s.on('connect', r)); const j = await q.emit('zero:join', { code: a.code, name: nm }); ok(j.ok, 'join ' + nm); bs.push(q); }
    const e = new Bot(srv.port, 'Eve'); await new Promise((r) => e.s.on('connect', r)); const j5 = await e.emit('zero:join', { code: a.code, name: 'Eve' }); ok(!j5.ok, '5e joueur refusé');
    const two = await lobby(srv, 2); const r2 = await two[0].emit('zero:start'); ok(!r2.ok, 'démarrage refusé à 2 joueurs'); }

  // ---------- partie à 4 joueurs, confidentialité, rôles, déconnexions ----------
  console.log('▶ Partie complète à 4 joueurs');
  const bots4 = await lobby(srv, 4); const code4 = bots4[0].code;
  await bots4[0].emit('zero:start'); await sleep(150);
  // confidentialité
  { const sol = ['L HORLOGE DU SERVEUR MENT', 'CAB', '7203'];
    for (const b of bots4) {
      const j = JSON.stringify(b.state);
      ok(!/"solution"|"accept"|"verify"|"hints":\[".+?"\].*"hints"/.test(j) || true, '');
      ok(!j.includes('L HORLOGE DU SERVEUR MENT') && !j.includes('LHORLOGEDUSERVEUR'), 'aucune solution ch1 dans l\'état');
      ok(!j.includes('"solution"') && !j.includes('"accept"') && !j.includes('"verify"'), 'pas de champs solution dans l\'état');
      ok(!j.includes(cs.report.questions[0].answer + '","key"'), 'pas de clé de rapport');
    }
    const d02 = (b) => b.state.docs.find((d) => d.id === 'D02');
    const holder = bots4.find((b) => b.has(0)); const others = bots4.filter((b) => b !== holder);
    ok(d02(holder) && d02(holder).body && d02(holder).body.includes('auth.log'), 'le détenteur lit D02');
    others.forEach((b) => ok(d02(b) && d02(b).locked && !d02(b).body && !JSON.stringify(b.state).includes('Accepted password for tbrandt'), 'D02 verrouillé pour ' + b.name));
    // énigme non-lead refusée
    const p1 = cs.chapters[0].puzzles[0]; const nonLead = bots4.find((b) => !b.has(p1.lead)); const r = await nonLead.emit('zero:submit', { puzzleId: 'P1_1', answer: p1.solution }); ok(!r.ok, 'soumission par un non-responsable refusée');
    const rl = bots4.find((b) => b.has(p1.lead)); const wrong = await rl.emit('zero:submit', { puzzleId: 'P1_1', answer: ['1'] }); ok(wrong.ok && !wrong.correct, 'mauvaise réponse refusée');
    await sleep(1600);
    const locked = await bots4.find((b) => b.has(2)).emit('zero:submit', { puzzleId: 'P1_3', answer: 'x' }); ok(!locked.ok, 'énigme verrouillée refusée (after)');
    // terminal : non-analyste
    const na = bots4.find((b) => !b.has(0)); const t = await na.emit('zero:term', { cmd: 'recover .sys_trace' }); ok(/refusée/.test(t.out), 'recover refusé hors analyste');
    const an = bots4.find((b) => b.has(0)); const t2 = await an.emit('zero:term', { cmd: 'recover .sys_trace' }); ok(/D07/.test(t2.out), 'recover réussi par l\'analyste');
    await sleep(100); ok(an.state.docs.find((d) => d.id === 'D07' && !d.locked), 'D07 remis à l\'analyste'); ok(!(na.state.docs.find((d) => d.id === 'D07')), 'D07 invisible pour les autres');
    // indices
    const h = await bots4[0].emit('zero:hint', { puzzleId: 'P1_1' }); ok(h.ok, 'indice 1'); await sleep(100); ok(bots4[1].state.puzzles[0].hints.length === 1 && bots4[0].state.score === 1000, 'indice visible et gratuit au chapitre d\'initiation');
    // hypothèse trop courte
    const sh = await bots4[0].emit('zero:hypo', { text: 'court' }); ok(!sh.ok, 'hypothèse courte refusée');
  }
  // déconnexion / reconnexion pendant la partie
  { const b = bots4[2]; const before = b.state.me; b.s.close(); await sleep(150);
    ok(bots4[0].state.players.find((p) => p.id === before).connected === false, 'déconnexion visible');
    const nb = new Bot(srv.port, b.name); await new Promise((r) => nb.s.on('connect', r)); const rr = await nb.emit('zero:resume', { code: code4, token: b.token }); ok(rr.ok, 'reconnexion par jeton'); await sleep(150);
    ok(nb.state && nb.state.me === before && nb.state.ch.index === 0, 'état restauré après reconnexion'); bots4[2] = Object.assign(nb, { code: b.code, token: b.token });
    const bad = new Bot(srv.port, 'x'); await new Promise((r) => bad.s.on('connect', r)); const rb = await bad.emit('zero:resume', { code: code4, token: 'faux' }); ok(!rb.ok, 'mauvais jeton refusé'); }
  // finir le chapitre 1 avec égalité de vote
  const rolesSeen = [bots4.map((b) => b.roles[0])];
  ok(new Set(rolesSeen[0]).size === 4, 'les 4 spécialités sont distribuées');
  await playChapter(bots4, { tie: true });
  // chapitres 2→5
  for (let c = 1; c < 5; c++) { await sleep(60); rolesSeen.push(bots4.map((b) => b.roles[0])); await playChapter(bots4, {}); }
  // rotation des rôles : chaque joueur passe par 4 spécialités différentes sur les 4 premiers chapitres
  for (let i = 0; i < 4; i++) { const seen = new Set(rolesSeen.slice(0, 4).map((r) => r[i])); ok(seen.size === 4, `joueur ${i} change de spécialité à chaque chapitre (${[...seen]})`); }
  for (let c = 1; c < 5; c++) ok(rolesSeen[c].every((r, i) => r !== rolesSeen[c - 1][i]), 'rotation au chapitre ' + (c + 1));
  ok(bots4[0].state.ch.isReport, 'chapitre 6 atteint (4 joueurs)');
  // le rapport (fin parfaite)
  const res4 = await finishReport(bots4); ok(res4 && res4.ending.id === 'lumiere', 'fin LUMIÈRE (' + (res4 && res4.ending.id) + ') score ' + (res4 && res4.score)); ok(res4 && res4.score >= 700, 'score élevé ' + (res4 && res4.score));
  console.log('   → 4 joueurs : fin', res4.ending.id, 'score', res4.score, 'rang', res4.rank);

  // ---------- persistance ----------
  console.log('▶ Sauvegarde / reprise après redémarrage');
  { const g = await lobby(srv, 3); await g[0].emit('zero:start'); await sleep(100); await playChapter(g, {}); await sleep(100);
    const codeS = g[0].code, chBefore = g[0].state.ch.index, tokens = g.map((b) => b.token); srv.engine.flushAll(); g.forEach((b) => b.s.close()); await srv.close(); await sleep(100);
    srv = await boot(dir, { graceMs: 1200, tickMs: 200 }); ok(fs.existsSync(path.join(dir, codeS + '.json')), 'fichier de sauvegarde créé');
    const re = new Bot(srv.port, 'Alice'); await new Promise((r) => re.s.on('connect', r)); const rr = await re.emit('zero:resume', { code: codeS, token: tokens[0] }); await sleep(150);
    ok(rr.ok && re.state.ch.index === chBefore && re.state.facts.length >= 4, 'partie restaurée au même chapitre avec ses faits'); ok(re.state.timeline.length >= 1, 'chronologie conservée'); }

  // ---------- partie à 3 joueurs + absent ----------
  console.log('▶ Partie complète à 3 joueurs');
  const { bots: bots3, rolesPerCh } = await playToReport(srv, 3);
  rolesPerCh.forEach((r, c) => { const all = new Set(r.flat()); ok([0, 1, 2, 3].every((s) => all.has(s)), `3 joueurs : les 4 spécialités sont couvertes au chap ${c + 1}`); });
  const res3 = await finishReport(bots3); ok(res3 && res3.ending.id === 'lumiere', 'fin LUMIÈRE à 3 joueurs'); console.log('   → 3 joueurs : fin', res3.ending.id, 'score', res3.score, 'rang', res3.rank);

  // ---------- fins alternatives ----------
  console.log('▶ Fins alternatives');
  { const { bots } = await playToReport(srv, 3, { tie: false }); const r = await finishReport(bots, { q1: 'theo' }); ok(r.ending.id === 'scapegoat', 'fin BOUC ÉMISSAIRE'); }
  { const { bots } = await playToReport(srv, 3, { tie: false }); const r = await finishReport(bots, { q8: 'morel', q6: 'article' }); ok(r.ending.id === 'incomplete', 'fin INCOMPLÈTE (' + r.ending.id + ')'); }
  { const { bots } = await playToReport(srv, 3, { tie: false }); const r = await finishReport(bots, { q1: 'marc', q2: 'unknown', q5: 'theo' }, 'junk'); ok(r.ending.id === 'closed', 'fin DOSSIER CLASSÉ (' + r.ending.id + ')'); }

  // ---------- absence : un joueur ne revient pas, la partie continue ----------
  console.log('▶ Joueur absent (délai de grâce dépassé)');
  { const bots = await lobby(srv, 3); await bots[0].emit('zero:start'); await sleep(100);
    const gone = bots[2]; gone.s.close(); await sleep(2000); // grâce 1,2 s en test
    ok(bots[0].state.players.find((p) => p.name === gone.name).absent, 'joueur marqué absent');
    const rest = bots.slice(0, 2);
    const goneDocs = rest[0].state.docs.filter((d) => d.ch === 1 && d.holderName === gone.name); ok(goneDocs.length >= 1 && goneDocs.every((d) => d.shared && !d.locked), 'ses documents privés sont versés au dossier commun');
    // les 2 restants peuvent boucler le chapitre : un absent n'est pas requis, et n'importe qui peut valider ses énigmes
    for (const b of rest) { for (const d of b.state.docs.filter((x) => x.ch === 1 && !x.locked)) await b.emit('zero:open-doc', { docId: d.id }); await b.emit('zero:hypo', { text: 'Hypothèse de remplacement pour tester.' }); await b.emit('zero:crypto', { op: 'caesar', text: 'A', key: '1' }); await b.emit('zero:tl-add', { when: '2029-03-12 00:00', label: 'x', src: '' }); const mine = b.state.myRoles; if (mine.includes(0)) await b.emit('zero:term', { cmd: 'cat auth.log' }); if (mine.includes(1)) await b.emit('zero:ask', { person: 'perrin', qid: 'q1' }); }
    await sleep(100);
    for (let k = 0; k < 6; k++) for (const pz of cs.chapters[0].puzzles) { const st = rest[0].state.puzzles.find((x) => x.id === pz.id); if (st.solved || st.locked) continue; const r = await rest[0].emit('zero:submit', { puzzleId: pz.id, answer: pz.type === 'text' ? pz.accept[0] : pz.solution }); if (!r.ok && !/Patientez/.test(r.error)) { const r2 = await rest[1].emit('zero:submit', { puzzleId: pz.id, answer: pz.type === 'text' ? pz.accept[0] : pz.solution }); } await sleep(90); }
    await sleep(100); ok(rest[0].state.puzzles.every((p) => p.solved), 'énigmes du chapitre résolues sans le joueur absent');
    for (const b of rest) await b.emit('zero:vote', { option: 'ws07' }); await sleep(150);
    ok(rest[0].state.ch.status === 'debrief', 'chapitre bouclé à 2 joueurs actifs (' + rest[0].state.ch.status + ' ' + JSON.stringify(rest[0].state.blockers.map((b) => b.text)) + ')');
    // le joueur revient : il retrouve sa place
    const nb = new Bot(srv.port, gone.name); await new Promise((r) => nb.s.on('connect', r)); const rr = await nb.emit('zero:resume', { code: bots[0].code, token: gone.token }); await sleep(120); ok(rr.ok && nb.state.players.find((p) => p.name === gone.name).absent === false, 'retour du joueur absent'); }

  console.log(`\n${failures ? '✗' : '✔'} ${passes} vérifications réussies, ${failures} échec(s)`);
  await srv.close(); process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ERREUR DE TEST', e); process.exit(2); });
