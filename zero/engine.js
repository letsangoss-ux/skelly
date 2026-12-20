// ============================================================
// PROJECT ZERO — moteur serveur (source de vérité)
// Toutes les règles vivent ici : le navigateur n'a jamais accès
// aux solutions, aux documents privés des autres joueurs, ni aux
// réponses des interrogatoires non posés.
// Événements Socket.IO préfixés « zero: ». Aucun lien avec les
// autres jeux du site (stockage séparé, data/zero-saves/).
// ============================================================
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Cases = require('./cases');
const Crypt = require('./crypto');

const DEFAULT_GRACE_MS = 120 * 1000;  // reconnexion autorisée pendant 120 s
const MAX_PLAYERS = 4, MIN_PLAYERS = 3;
const HINT_COST = [30, 60, 100];
const FREE_ATTEMPTS = 2;

module.exports = function attachZero(io, opts = {}) {
  const GRACE_MS = opts.graceMs || DEFAULT_GRACE_MS;
  const SAVE_DIR = opts.saveDir || path.join(__dirname, '..', 'data', 'zero-saves');
  fs.mkdirSync(SAVE_DIR, { recursive: true });
  const games = {};
  const saveTimers = {}, emitTimers = {};

  // ---------------------------------------------------------------- utilitaires
  const now = () => Date.now();
  const rid = (n = 8) => crypto.randomBytes(n).toString('hex').slice(0, n);
  const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n);
  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c;
    do { c = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join(''); } while (games[c]);
    return c;
  }
  function seededShuffle(arr, seed) {
    let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
    const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
  }
  const csOf = (g) => Cases[g.caseId];
  const chOf = (g) => csOf(g).chapters[g.ch];
  const chNum = (g) => g.ch + 1;
  const byId = (g, pid) => g.players.find((p) => p.id === pid);
  const actives = (g) => g.players.filter((p) => !p.absent);
  const findDoc = (g, id) => { for (const c of csOf(g).chapters) { const d = (c.docs || []).find((x) => x.id === id); if (d) return { doc: d, ch: c.id }; } return null; };
  const allPuzzles = (g) => csOf(g).chapters.flatMap((c) => c.puzzles || []);

  // ---------------------------------------------------------------- persistance
  function serialize(g) {
    const copy = JSON.parse(JSON.stringify(g, (k, v) => (k === 'socketId' ? undefined : v)));
    return copy;
  }
  function scheduleSave(g) {
    clearTimeout(saveTimers[g.code]);
    saveTimers[g.code] = setTimeout(() => { try { fs.writeFileSync(path.join(SAVE_DIR, g.code + '.json'), JSON.stringify(serialize(g))); } catch (e) { console.error('zero save', e.message); } }, 600);
  }
  function flushAll() { Object.values(games).forEach((g) => { try { fs.writeFileSync(path.join(SAVE_DIR, g.code + '.json'), JSON.stringify(serialize(g))); } catch (e) { /* ignore */ } }); }
  function loadAll() {
    let n = 0;
    for (const f of fs.readdirSync(SAVE_DIR)) {
      if (!f.endsWith('.json')) continue;
      try {
        const fp = path.join(SAVE_DIR, f);
        if (now() - fs.statSync(fp).mtimeMs > 14 * 86400000) { fs.unlinkSync(fp); continue; }
        const g = JSON.parse(fs.readFileSync(fp, 'utf8'));
        if (!Cases[g.caseId]) continue;
        g.players.forEach((p) => { p.connected = false; p.socketId = null; p.disconnectedAt = now(); });
        games[g.code] = g; n++;
      } catch (e) { console.error('zero load', f, e.message); }
    }
    if (n) console.log(`🕵️  PROJECT ZERO : ${n} partie(s) restaurée(s)`);
  }

  // ---------------------------------------------------------------- création / rôles
  function newGame(caseId) {
    return {
      code: genCode(), caseId, createdAt: now(), updatedAt: now(), phase: 'lobby', ch: 0, chStatus: 'active',
      players: [], solved: {}, hintsUsed: {}, attempts: {}, flags: {}, facts: [], docAccess: {}, sharedDocs: [], removedDocs: [],
      prog: {}, hypotheses: [], votes: {}, decisions: {}, interrog: {}, chat: [], board: { nodes: [], links: [] }, timeline: [],
      notes: {}, termLog: {}, ready: {}, report: { answers: {}, evidence: [], ready: {}, result: null }, hintPenalty: 0, wrongPenalty: 0, lastAct: {},
    };
  }
  function roleMap(g) {
    const n = g.players.length, map = {};
    g.players.forEach((p) => {
      if (n >= 4) map[p.id] = [(p.seat + g.ch) % 4];
      else { map[p.id] = [(p.seat + g.ch) % 3]; if (p.seat === (g.ch + 2) % 3) map[p.id].push(3); }
    });
    return map;
  }
  const rolesOf = (g, pid) => (roleMap(g)[pid] || []);
  function holderOf(g, spec) { const m = roleMap(g); return g.players.find((p) => (m[p.id] || []).includes(spec)); }
  const hasSpec = (g, pid, spec) => rolesOf(g, pid).includes(spec);
  const specName = (g, s) => csOf(g).specs[s].name;

  function prog(g, pid) {
    const k = g.ch; g.prog[k] = g.prog[k] || {};
    return (g.prog[k][pid] = g.prog[k][pid] || { examined: [], spec: 0, hyp: 0, voted: false, solved: 0 });
  }
  const grant = (g, pid, docId) => { if ((g.removedDocs || []).includes(docId)) return false; const a = (g.docAccess[pid] = g.docAccess[pid] || []); if (!a.includes(docId)) a.push(docId); return true; };
  const share = (g, docId) => { if ((g.removedDocs || []).includes(docId)) return; if (!g.sharedDocs.includes(docId)) g.sharedDocs.push(docId); };
  const canSee = (g, pid, docId) => g.sharedDocs.includes(docId) || (g.docAccess[pid] || []).includes(docId);

  function sys(g, text, extra = {}) { g.chat.push({ id: rid(6), t: now(), kind: 'system', text, ...extra }); if (g.chat.length > 400) g.chat.splice(0, g.chat.length - 400); }

  function startChapter(g) {
    const ch = chOf(g); g.chStatus = ch.report ? 'report' : 'active'; g.ready = {}; g.updatedAt = now();
    const map = roleMap(g);
    (ch.docs || []).forEach((d) => {
      if (d.owner === 'all') share(g, d.id);
      else if (typeof d.owner === 'number') { const h = holderOf(g, d.owner); if (h) grant(g, h.id, d.id); }
    });
    g.players.forEach((p) => prog(g, p.id));
    sys(g, `━━ CHAPITRE ${ch.id} · ${ch.title} ━━`);
    if (g.ch === 0) {
      sys(g, "👋 Bienvenue à SKELLY. Ce premier chapitre est une INITIATION : indices gratuits, aucune pénalité. Prenez votre temps.");
      sys(g, "Pour commencer : ouvrez la salle « Dossiers » et lisez votre document privé. Puis partagez-le avec l'équipe et discutez ici.");
      sys(g, "Le panneau « Votre mission » du tableau de bord vous indique à tout moment la prochaine étape.");
    }
    g.players.forEach((p) => sys(g, `${p.name} : ${(map[p.id] || []).map((s) => specName(g, s)).join(' + ')}`));
  }

  // ---------------------------------------------------------------- progression
  function addFact(g, pz) {
    const id = pz.id.replace('P', 'F');
    if (!g.facts.find((f) => f.id === id)) g.facts.push({ id, text: pz.fact, title: pz.title, ch: Number(pz.id[1]) });
  }
  function setFlag(g, flag, byPid) {
    if (g.flags[flag]) return;
    g.flags[flag] = true;
    (csOf(g).flagDocs && csOf(g).flagDocs[flag] || []).forEach((d) => share(g, d));
    // énigmes de type « drapeau »
    chOf(g).puzzles.filter((p) => p.type === 'flag' && p.flag === flag && !g.solved[p.id]).forEach((p) => solvePuzzle(g, p, byPid, true));
  }
  function solvePuzzle(g, pz, pid, auto) {
    g.solved[pz.id] = { by: pid, at: now(), hints: g.hintsUsed[pz.id] || 0, attempts: g.attempts[pz.id] || 0 };
    addFact(g, pz);
    if (pz.unlocks) setFlag(g, pz.unlocks, pid);
    const pr = prog(g, pid); pr.spec++; pr.solved++;
    const p = byId(g, pid);
    sys(g, `✔ Énigme résolue : « ${pz.title} » — ${p ? p.name : '?'}`, { fact: pz.id.replace('P', 'F') });
    maybeOpenVote(g);
  }
  function puzzleUnlocked(g, pz) { return (pz.after || []).every((a) => g.solved[a]); }

  function maybeOpenVote(g) {
    const ch = chOf(g);
    if (!ch.decision || g.votes[g.ch] || g.chStatus !== 'active') return;
    if (!ch.puzzles.every((p) => g.solved[p.id])) return;
    g.votes[g.ch] = { round: 1, ties: 0, ballots: {}, resolved: null, rounds: [] };
    sys(g, `🗳 DÉCISION COLLECTIVE : « ${ch.decision.title} » — chaque enquêteur doit voter (salle de briefing).`);
  }

  function blockers(g) {
    const ch = chOf(g), out = [];
    ch.puzzles.forEach((p) => { if (!g.solved[p.id]) out.push({ kind: 'puzzle', text: `Énigme « ${p.title} » à résoudre` }); });
    const v = g.votes[g.ch];
    if (ch.decision && !(v && v.resolved)) out.push({ kind: 'vote', text: v ? 'Décision collective en cours' : 'Décision collective (après les énigmes)' });
    actives(g).forEach((p) => {
      const pr = prog(g, p.id);
      if (!pr.examined.length) out.push({ kind: 'player', pid: p.id, text: `${p.name} : examiner au moins un document` });
      if (!pr.spec) out.push({ kind: 'player', pid: p.id, text: `${p.name} : agir dans sa spécialité` });
      if (!pr.hyp) out.push({ kind: 'player', pid: p.id, text: `${p.name} : proposer une hypothèse` });
    });
    return out;
  }
  function checkChapter(g) {
    if (g.phase !== 'playing' || g.chStatus !== 'active') return;
    if (blockers(g).length) return;
    g.chStatus = 'debrief'; g.ready = {};
    const ch = chOf(g);
    (ch.docs || []).forEach((d) => { if (d.owner !== 'unlock') share(g, d.id); });
    sys(g, `✅ Chapitre ${ch.id} terminé. Les pièces du chapitre sont versées au dossier commun.`);
  }
  function nextChapter(g) {
    g.ch = Math.min(g.ch + 1, csOf(g).chapters.length - 1); startChapter(g);
  }

  // ---------------------------------------------------------------- votes
  function tryResolveVote(g) {
    const ch = chOf(g), v = g.votes[g.ch];
    if (!ch.decision || !v || v.resolved) return;
    const act = actives(g); if (!act.length) return;
    if (!act.every((p) => v.ballots[p.id])) return;
    const tally = {}; act.forEach((p) => { tally[v.ballots[p.id]] = (tally[v.ballots[p.id]] || 0) + 1; });
    const max = Math.max(...Object.values(tally));
    const top = Object.keys(tally).filter((k) => tally[k] === max);
    v.rounds.push({ round: v.round, tally });
    let chosen = null;
    if (top.length === 1) chosen = top[0];
    else if (v.ties >= 1) { chosen = ch.decision.default; sys(g, `⚖ Égalité persistante : l'option prudente est retenue par défaut.`); }
    else { v.ties++; v.round++; v.ballots = {}; sys(g, `⚖ Égalité ! Discutez, puis votez à nouveau (tour ${v.round}).`); return; }
    const eff = ch.decision.effects[chosen]; v.resolved = { opt: chosen, text: eff.text, tally };
    g.decisions[g.ch] = { opt: chosen, score: eff.score || 0 };
    if (eff.flag) g.flags[eff.flag] = true;
    (eff.removeEvidence || []).forEach((d) => { g.removedDocs.push(d); g.sharedDocs = g.sharedDocs.filter((x) => x !== d); Object.keys(g.docAccess).forEach((k) => { g.docAccess[k] = g.docAccess[k].filter((x) => x !== d); }); });
    (eff.reveals || []).forEach((d) => share(g, d));
    const label = ch.decision.options.find((o) => o.id === chosen).label;
    sys(g, `🗳 Décision adoptée : « ${label} ». ${eff.text}`);
    checkChapter(g);
  }

  // ---------------------------------------------------------------- vues personnalisées
  function normAnswer(pz, val) {
    if (pz.normalize === 'digits') return String(val || '').replace(/\D/g, '').replace(/^0+/, '');
    return Crypt.clean(val);
  }
  function puzzleView(g, pz, p) {
    const solved = g.solved[pz.id];
    const holder = holderOf(g, pz.lead);
    const lockedBy = (pz.after || []).filter((a) => !g.solved[a]);
    const leadAbsent = !holder || holder.absent;
    const v = {
      id: pz.id, title: pz.title, type: pz.type, statement: pz.statement, needs: pz.needs || '', lead: pz.lead,
      leadName: holder ? holder.name : '—', placeholder: pz.placeholder || '', locked: lockedBy.length > 0,
      lockedBy: lockedBy.map((a) => (allPuzzles(g).find((x) => x.id === a) || {}).title), solved: !!solved,
      solvedBy: solved ? (byId(g, solved.by) || {}).name : null, hintsUsed: g.hintsUsed[pz.id] || 0,
      hints: (pz.hints || []).slice(0, g.hintsUsed[pz.id] || 0), attempts: g.attempts[pz.id] || 0,
      canSubmit: !solved && lockedBy.length === 0 && pz.type !== 'flag' && (hasSpec(g, p.id, pz.lead) || leadAbsent),
      isLead: hasSpec(g, p.id, pz.lead), flag: pz.type === 'flag', help: pz.help || '',
    };
    if (pz.options) v.options = pz.options;
    if (pz.items) v.items = seededShuffle(pz.items, g.code + pz.id).map((x) => ({ ...x }));
    if (pz.type === 'order' && JSON.stringify(v.items.map((i) => i.id)) === JSON.stringify(pz.solution)) v.items.push(v.items.shift());
    if (solved) v.fact = pz.fact;
    return v;
  }
  function personView(g, pid, def) {
    const log = (g.interrog[pid] && g.interrog[pid].log) || [];
    const asked = (g.interrog[pid] && g.interrog[pid].asked) || {};
    return {
      id: pid, name: def.name, role: def.role, age: def.age, job: def.job, hue: def.hue, bio: def.bio, relations: def.relations,
      schedule: def.schedule, motives: def.motives,
      questions: def.questions.filter((q) => q.ch <= chNum(g)).map((q) => ({ id: q.id, q: q.q, asked: !!asked[q.id], available: (q.requires || []).every((f) => g.flags[f]), needs: (q.requires || []).length ? 'Nécessite une confrontation préalable' : '' })),
      log,
    };
  }
  function evidencePool(g) {
    return [
      ...g.sharedDocs.filter((d) => !(g.removedDocs || []).includes(d)).map((id) => { const f = findDoc(g, id); return { id, kind: 'doc', label: f ? f.doc.title : id }; }),
      ...g.facts.map((f) => ({ id: f.id, kind: 'fact', label: f.text.slice(0, 90) + (f.text.length > 90 ? '…' : '') })),
    ];
  }
  function view(g, p) {
    const cs = csOf(g), ch = chOf(g), map = roleMap(g);
    const out = {
      code: g.code, phase: g.phase, me: p.id, meName: p.name,
      meta: { title: cs.title, subtitle: cs.subtitle, caseTitle: cs.caseTitle, specs: cs.specs, chapterCount: cs.chapters.length, chapterTitles: cs.chapters.map((c) => ({ id: c.id, title: c.title })), photos: Object.fromEntries(Object.entries(cs.persons).map(([k, v]) => [k, v.photo || k])) },
      players: g.players.map((q) => ({ id: q.id, name: q.name, avatar: q.avatar || '', connected: q.connected, absent: !!q.absent, seat: q.seat, host: q.id === g.players[0].id, roles: map[q.id] || [] })),
      limits: { min: MIN_PLAYERS, max: MAX_PLAYERS },
    };
    if (g.phase === 'lobby') return out;

    const score = 1000 + Object.values(g.decisions).reduce((s, d) => s + d.score, 0) - g.hintPenalty - g.wrongPenalty;
    out.ch = { index: g.ch, id: ch.id, title: ch.title, subtitle: ch.subtitle, intro: ch.intro.concat((cs.consequences || []).filter((c) => c.ch === ch.id && g.flags[c.flag]).map((c) => c.text)), objectives: ch.objectives, status: g.chStatus, isReport: !!ch.report };
    out.score = score;
    out.myRoles = map[p.id] || [];
    out.progress = g.players.map((q) => { const pr = prog(g, q.id); return { id: q.id, examined: pr.examined.length, spec: pr.spec, hyp: pr.hyp, voted: pr.voted, solved: pr.solved }; });
    out.blockers = g.chStatus === 'active' ? blockers(g).map((b) => ({ kind: b.kind, pid: b.pid || null, text: b.text })) : [];
    out.puzzles = ch.puzzles.map((pz) => puzzleView(g, pz, p));
    out.facts = g.facts;
    out.flags = { partitionOpen: !!g.flags.partition_open };

    // documents (chapitres joués) : contenu uniquement si accessible
    out.docs = [];
    cs.chapters.slice(0, g.ch + 1).forEach((c) => (c.docs || []).forEach((d) => {
      if ((g.removedDocs || []).includes(d.id)) return;
      const shared = g.sharedDocs.includes(d.id), mine = canSee(g, p.id, d.id);
      if (d.owner === 'unlock' && !shared && !mine) return;      // document pas encore découvert
      const holder = typeof d.owner === 'number' ? holderForDoc(g, d, c.id) : null;
      const row = { id: d.id, title: d.title, kind: d.kind, ch: c.id, shared, mine, ownerSpec: typeof d.owner === 'number' ? d.owner : null, holderName: holder ? holder.name : null, locked: !(shared || mine), examined: prog(g, p.id).examined.includes(d.id) };
      if (!row.locked) { row.body = d.body; if (d.scene) row.scene = d.scene; }
      out.docs.push(row);
    }));

    // personnes
    out.persons = Object.entries(cs.persons).filter(([, def]) => def.from <= chNum(g)).map(([pid, def]) => personView(g, pid, def));
    out.evidence = evidencePool(g);

    // vote
    const v = g.votes[g.ch];
    if (ch.decision) {
      out.decision = { title: ch.decision.title, question: ch.decision.question, options: ch.decision.options.map((o) => ({ id: o.id, label: o.label })), open: !!v && !v.resolved, round: v ? v.round : 0,
        voted: v ? Object.keys(v.ballots) : [], needed: actives(g).map((q) => q.id), myVote: v ? (v.ballots[p.id] || null) : null,
        resolved: v && v.resolved ? { opt: v.resolved.opt, text: v.resolved.text, tally: v.resolved.tally } : null, pending: !v };
    }
    out.hypotheses = g.hypotheses.map((h) => ({ id: h.id, by: h.by, text: h.text, ch: h.ch, support: h.support }));
    out.chat = g.chat.slice(-160);
    out.board = g.board; out.timeline = g.timeline;
    out.notes = g.notes[p.id] || '';
    const sug = ['help', 'ls'];
    if (ch.terminal) {
      Object.entries(ch.terminal.files).forEach(([n, f]) => { if (!f.deleted && !n.startsWith('.') && (!f.requiresFlag || g.flags[f.requiresFlag])) sug.push('cat ' + n); });
      if (g.ch === 0) { sug.push('ls -a'); Object.entries(ch.terminal.files).forEach(([n, f]) => { if (f.deleted) sug.push('recover ' + n); }); Object.keys(ch.terminal.exec || {}).forEach((c) => sug.push(c)); }
    }
    out.tutorial = g.ch === 0;
    out.term = { suggest: sug.slice(0, 12), prompt: ch.terminal ? ch.terminal.prompt : '', motd: ch.terminal ? ch.terminal.motd : 'Aucun terminal disponible pour ce chapitre.', log: g.termLog[p.id] || [] };
    out.debrief = g.chStatus === 'debrief' ? { text: ch.debrief, ready: Object.keys(g.ready), needed: actives(g).map((q) => q.id) } : null;
    if (ch.report) out.report = reportView(g, p);
    out.cryptoOps = Object.entries(Crypt.OPS).map(([id, o]) => ({ id, label: o.label, needs: o.needs }));
    if (g.phase === 'finished' && g.report.result) out.result = g.report.result;
    return out;
  }
  function holderForDoc(g, d, chId) {
    // le détenteur est la personne qui a reçu le document à l'ouverture du chapitre
    return g.players.find((q) => (g.docAccess[q.id] || []).includes(d.id));
  }
  function reportQuestionOwner(g, idx) {
    const sorted = g.players.slice().sort((a, b) => a.seat - b.seat);
    const o = sorted[idx % sorted.length];
    return o.absent ? null : o;
  }
  function reportView(g, p) {
    const cs = csOf(g), r = g.report;
    const qs = cs.report.questions.map((q, i) => { const o = reportQuestionOwner(g, i); return { id: q.id, title: q.title, type: q.type, options: q.options, pts: q.pts, ownerId: o ? o.id : null, ownerName: o ? o.name : '(absent)', value: r.answers[q.id] === undefined ? null : r.answers[q.id], canEdit: !r.result && (!o || o.id === p.id) }; });
    const evHolder = holderOf(g, 3);
    return { questions: qs, evidence: r.evidence, evidenceMax: cs.report.maxEvidence, evidenceOwner: evHolder ? evHolder.name : '—', canEditEvidence: !r.result && (hasSpec(g, p.id, 3) || !evHolder || evHolder.absent),
      ready: Object.keys(r.ready), needed: actives(g).map((q) => q.id), locked: !!r.result };
  }

  // ---------------------------------------------------------------- diffusion
  function emitState(g) {
    clearTimeout(emitTimers[g.code]);
    emitTimers[g.code] = setTimeout(() => {
      g.players.forEach((p) => { if (p.socketId && p.connected) io.to(p.socketId).emit('zero:state', view(g, p)); });
    }, 25);
  }
  function commit(g) { g.updatedAt = now(); emitState(g); scheduleSave(g); }

  // ---------------------------------------------------------------- terminal
  function runTerminal(g, p, raw) {
    const ch = chOf(g), T = ch.terminal;
    const cmd = clip(raw, 120).trim(); const low = cmd.toLowerCase();
    const isAnalyst = hasSpec(g, p.id, 0);
    let out = '', valid = true, reveals = [];
    if (!T) return { out: 'Terminal indisponible pour ce chapitre.', valid: false };
    const fileOk = (f) => !f.requiresFlag || g.flags[f.requiresFlag];
    const roleOk = (f) => f.role === undefined || hasSpec(g, p.id, f.role);
    const [verb, ...rest] = cmd.split(/\s+/); const arg = rest.join(' ').replace(/^-a\s*/, '');
    if (!cmd) return { out: '', valid: false };
    if (low === 'help') {
      out = "Commandes : ls [-a] · cat <fichier> · meta <fichier> · recover <fichier> · clear\n(Certaines commandes avancées nécessitent l'habilitation ANALYSTE.)\nD'autres commandes d'investigation existent : à vous de les deviner à partir des indices.";
      valid = false;
    } else if (verb === 'ls') {
      const all = /-a/.test(cmd);
      const names = Object.entries(T.files).filter(([n, f]) => fileOk(f) && (all || (!f.deleted && !n.startsWith('.')))).map(([n]) => n);
      out = names.length ? names.join('\n') : '(vide)'; valid = false;
    } else if (verb === 'cat') {
      const f = T.files[arg];
      if (!f || f.deleted) out = `cat: ${arg || '?'} : fichier introuvable` + (f && f.deleted ? ' (supprimé ?)' : '');
      else if (!fileOk(f)) out = 'Accès refusé : partition verrouillée.';
      else if (!roleOk(f)) out = `Permission refusée : habilitation ${specName(g, f.role).toUpperCase()} requise.`;
      else { out = f.text; reveals = f.reveals || []; }
    } else if (verb === 'meta') {
      const f = T.files[arg];
      if (!isAnalyst) out = 'Permission refusée : habilitation ANALYSTE requise.';
      else if (!f || !fileOk(f)) out = `meta: ${arg || '?'} : introuvable`;
      else out = `fichier   : ${arg}\ntaille    : ${f.text.length * 7} octets\nstatut    : ${f.deleted ? 'SUPPRIMÉ (récupérable)' : 'présent'}\nhabilité  : ${f.role === undefined ? 'tous' : specName(g, f.role)}`;
    } else if (verb === 'recover') {
      const f = T.files[arg];
      if (!isAnalyst) out = 'Permission refusée : habilitation ANALYSTE requise.';
      else if (!f || !f.deleted) out = `recover: ${arg || '?'} : rien à récupérer`;
      else { out = `Récupération de ${arg}…\n` + f.text; reveals = f.reveals || []; }
    } else if (T.exec && T.exec[low]) {
      const e = T.exec[low];
      if (e.role !== undefined && !hasSpec(g, p.id, e.role)) out = `Permission refusée : habilitation ${specName(g, e.role).toUpperCase()} requise.`;
      else { out = e.out; reveals = e.reveals || []; }
    } else { out = `${verb}: commande inconnue. Tapez « help ».`; valid = false; }
    const given = [];
    reveals.forEach((d) => { if (grant(g, p.id, d)) given.push(d); });
    if (given.length) out += `\n[Document${given.length > 1 ? 's' : ''} ajouté${given.length > 1 ? 's' : ''} à votre dossier : ${given.join(', ')}]`;
    const denied = /refusée|introuvable|inconnue|rien à récupérer/.test(out);
    return { out, valid: valid && !denied };
  }

  // ---------------------------------------------------------------- évaluation du rapport
  function evaluate(g) {
    const cs = csOf(g), R = cs.report, r = g.report;
    const pool = new Set(evidencePool(g).map((e) => e.id));
    const sel = r.evidence.filter((e) => pool.has(e));
    const rows = []; let reportScore = 0, maxScore = 0, allKey = new Set();
    R.questions.forEach((q) => {
      q.key.forEach((k) => allKey.add(k));
      const v = r.answers[q.id];
      const ok = q.type === 'multi' ? Array.isArray(v) && JSON.stringify([...v].sort()) === JSON.stringify([...q.answer].sort()) : v === q.answer;
      const hits = sel.filter((e) => q.key.includes(e)).length;
      const cover = Math.min(1, hits / 2);
      const pts = ok ? q.pts + Math.round(q.pts * 0.5 * cover) : 0;
      reportScore += pts; maxScore += q.pts * 1.5;
      rows.push({ id: q.id, title: q.title, ok, value: v, answer: q.answer, hits, pts, max: Math.round(q.pts * 1.5) });
    });
    const junk = sel.filter((e) => !allKey.has(e)).length; const junkPenalty = Math.min(20, junk * 3);
    reportScore = Math.max(0, reportScore - junkPenalty);
    const reportPct = reportScore / maxScore;
    const decSum = Object.values(g.decisions).reduce((s, d) => s + d.score, 0);
    const decPct = Math.max(0, Math.min(1, (decSum + 650) / 1170));
    const eff = Math.max(0, Math.min(1, 1 - (g.hintPenalty + g.wrongPenalty) / 500));
    const final = Math.round(1000 * (0.55 * reportPct + 0.25 * decPct + 0.20 * eff));
    const by = (id) => rows.find((x) => x.id === id);
    const keyOk = by('q1').ok && by('q2').ok && by('q5').ok;
    const evTotal = rows.reduce((s, x) => s + x.hits, 0) / (R.questions.length * 2);
    let ending;
    if (r.answers.q1 === 'theo') ending = 'scapegoat';
    else if (keyOk && by('q8').ok && by('q6').ok && evTotal >= 0.6) ending = 'lumiere';
    else if (by('q1').ok && by('q2').ok) ending = 'incomplete';
    else ending = 'closed';
    const rank = final >= 900 ? 'S' : final >= 750 ? 'A' : final >= 600 ? 'B' : final >= 400 ? 'C' : 'D';
    const rankName = { S: "Agent d'élite", A: 'Enquêteur chevronné', B: 'Équipe solide', C: 'Enquête laborieuse', D: 'Dossier à revoir' }[rank];
    const ev = cs.endings[ending];
    const used = Object.values(g.hintsUsed).reduce((s, n) => s + n, 0);
    r.result = { ending: { id: ending, title: ev.title, tone: ev.tone, text: ev.text }, score: final, rank, rankName, rows, junk, evidenceCount: sel.length, hintsUsed: used,
      stats: { reportPct: Math.round(reportPct * 100), decisions: decSum, hintPenalty: g.hintPenalty, wrongPenalty: g.wrongPenalty },
      solutions: Object.fromEntries(R.questions.map((q) => [q.id, q.answer])) };
    g.phase = 'finished'; g.chStatus = 'finished';
    sys(g, `🏁 Affaire close — ${ev.title} — score ${final}/1000 (${rank})`);
  }

  // ---------------------------------------------------------------- gestion des connexions
  function bind(g, p, socket) {
    p.connected = true; p.absent = false; p.socketId = socket.id; p.disconnectedAt = null;
    socket.data.zero = { code: g.code, pid: p.id };
    socket.join('zero:' + g.code);
  }
  function guard(socket, fn) {
    return (payload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        const z = socket.data.zero; const g = z && games[z.code]; const p = g && byId(g, z.pid);
        if (!g || !p) return reply({ ok: false, error: 'Session introuvable.' });
        const r = fn(g, p, payload || {}, socket);
        reply(r === undefined ? { ok: true } : r);
      } catch (e) { console.error('zero error', e); reply({ ok: false, error: 'Erreur serveur.' }); }
    };
  }
  const fail = (error) => ({ ok: false, error });

  io.on('connection', (socket) => {
    // ---------- lobby
    socket.on('zero:create', ({ name, avatar } = {}, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      name = clip(name, 16).trim(); if (!name) return reply(fail('Choisissez un pseudo.'));
      const g = newGame('001'); games[g.code] = g;
      const p = { id: rid(6), token: crypto.randomBytes(16).toString('hex'), name, avatar: clip(avatar, 200), connected: true, absent: false, seat: 0, socketId: null, disconnectedAt: null };
      g.players.push(p); bind(g, p, socket); commit(g);
      reply({ ok: true, code: g.code, token: p.token, id: p.id });
    });
    socket.on('zero:join', ({ code, name, avatar } = {}, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      code = clip(code, 8).toUpperCase().trim(); const g = games[code];
      name = clip(name, 16).trim();
      if (!g) return reply(fail("Aucune enquête avec ce code."));
      if (!name) return reply(fail('Choisissez un pseudo.'));
      if (g.phase !== 'lobby') return reply(fail("L'enquête a déjà commencé. Utilisez votre lien de reconnexion si vous en faites partie."));
      if (g.players.length >= MAX_PLAYERS) return reply(fail('Cette enquête est complète (4 enquêteurs).'));
      if (g.players.some((x) => x.name.toLowerCase() === name.toLowerCase())) return reply(fail('Ce pseudo est déjà pris dans cette équipe.'));
      const p = { id: rid(6), token: crypto.randomBytes(16).toString('hex'), name, avatar: clip(avatar, 200), connected: true, absent: false, seat: g.players.length, socketId: null, disconnectedAt: null };
      g.players.push(p); bind(g, p, socket); sys(g, `${p.name} rejoint l'équipe.`); commit(g);
      reply({ ok: true, code: g.code, token: p.token, id: p.id });
    });
    socket.on('zero:resume', ({ code, token } = {}, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      const g = games[clip(code, 8).toUpperCase()]; const p = g && g.players.find((x) => x.token === token);
      if (!g || !p) return reply(fail('Partie introuvable ou expirée.'));
      if (p.socketId && p.socketId !== socket.id && p.connected) { const old = io.sockets.sockets.get(p.socketId); if (old) { old.data.zero = null; old.emit('zero:kicked'); } }
      const was = p.absent; bind(g, p, socket);
      if (g.phase !== 'lobby') sys(g, `${p.name} est de retour${was ? ' (reprise de la mission)' : ''}.`);
      commit(g); reply({ ok: true, code: g.code, id: p.id });
    });
    socket.on('zero:leave-lobby', guard(socket, (g, p) => {
      if (g.phase !== 'lobby') return fail('Impossible : la partie est en cours.');
      g.players = g.players.filter((x) => x.id !== p.id); g.players.forEach((x, i) => { x.seat = i; });
      socket.data.zero = null; socket.leave('zero:' + g.code);
      if (!g.players.length) { delete games[g.code]; try { fs.unlinkSync(path.join(SAVE_DIR, g.code + '.json')); } catch (e) { /* */ } } else commit(g);
    }));
    socket.on('zero:start', guard(socket, (g, p) => {
      if (g.phase !== 'lobby') return fail('Déjà démarrée.');
      if (p.id !== g.players[0].id) return fail("Seul le créateur de l'enquête peut la démarrer.");
      const n = g.players.length; if (n < MIN_PLAYERS || n > MAX_PLAYERS) return fail('Il faut 3 ou 4 enquêteurs.');
      if (!g.players.every((x) => x.connected)) return fail('Un enquêteur est déconnecté.');
      const seats = seededShuffle(g.players.map((_, i) => i), rid(6) + now());
      g.players.forEach((x, i) => { x.seat = seats[i]; });
      g.phase = 'playing'; g.ch = 0; startChapter(g);
      commit(g);
    }));

    // ---------- docs & chat
    socket.on('zero:open-doc', guard(socket, (g, p, { docId }) => {
      if (g.phase !== 'playing' && g.phase !== 'finished') return fail('Non disponible.');
      if (!canSee(g, p.id, docId)) return fail('Document inaccessible.');
      const found = findDoc(g, docId); if (!found) return fail('Document inconnu.');
      const pr = prog(g, p.id);
      if (found.ch === chOf(g).id && !pr.examined.includes(docId)) { pr.examined.push(docId); commit(g); checkChapter(g); }
    }));
    socket.on('zero:share', guard(socket, (g, p, { docId }) => {
      if (g.phase !== 'playing') return fail('Non disponible.');
      if (!(g.docAccess[p.id] || []).includes(docId)) return fail("Vous ne détenez pas ce document.");
      if (g.sharedDocs.includes(docId)) return fail('Déjà partagé.');
      const found = findDoc(g, docId); share(g, docId);
      sys(g, `📎 ${p.name} partage le document « ${found.doc.title} »`, { docId });
      commit(g);
    }));
    socket.on('zero:chat', guard(socket, (g, p, { text }) => {
      if (g.phase === 'lobby') return fail('Non disponible.');
      text = clip(text, 500).trim(); if (!text) return fail('Message vide.');
      const last = g.lastAct['chat' + p.id] || 0; if (now() - last < 300) return fail('Doucement…'); g.lastAct['chat' + p.id] = now();
      g.chat.push({ id: rid(6), t: now(), kind: 'msg', by: p.id, name: p.name, text }); commit(g);
    }));
    socket.on('zero:note', guard(socket, (g, p, { text }) => { g.notes[p.id] = clip(text, 8000); scheduleSave(g); }));

    // ---------- hypothèses
    socket.on('zero:hypo', guard(socket, (g, p, { text }) => {
      if (g.phase !== 'playing' || g.chStatus !== 'active') return fail('Non disponible.');
      text = clip(text, 300).trim(); if (text.length < 10) return fail('Hypothèse trop courte (10 caractères minimum).');
      if (g.hypotheses.filter((h) => h.by === p.id && h.ch === chNum(g)).length >= 6) return fail('Maximum 6 hypothèses par chapitre.');
      g.hypotheses.push({ id: rid(6), by: p.id, text, ch: chNum(g), support: [p.id] });
      prog(g, p.id).hyp++; sys(g, `💡 Hypothèse de ${p.name} : « ${text} »`); commit(g); checkChapter(g);
    }));
    socket.on('zero:hypo-support', guard(socket, (g, p, { id }) => {
      const h = g.hypotheses.find((x) => x.id === id); if (!h) return fail('Introuvable.');
      h.support = h.support.includes(p.id) ? h.support.filter((x) => x !== p.id) : [...h.support, p.id]; commit(g);
    }));

    // ---------- énigmes
    socket.on('zero:hint', guard(socket, (g, p, { puzzleId }) => {
      if (g.phase !== 'playing' || g.chStatus !== 'active') return fail('Non disponible.');
      const pz = chOf(g).puzzles.find((x) => x.id === puzzleId); if (!pz) return fail('Énigme inconnue.');
      if (g.solved[pz.id]) return fail('Déjà résolue.'); if (!puzzleUnlocked(g, pz)) return fail('Énigme verrouillée.');
      const lvl = g.hintsUsed[pz.id] || 0; if (lvl >= 3) return fail('Plus d\'indice disponible.');
      const cost = g.ch === 0 ? 0 : HINT_COST[lvl];
      g.hintsUsed[pz.id] = lvl + 1; g.hintPenalty += cost;
      sys(g, `🔦 ${p.name} demande l'indice ${lvl + 1} pour « ${pz.title} » ${cost ? `(−${cost} pts)` : '(gratuit : chapitre d\'initiation)'}.`); commit(g);
    }));
    socket.on('zero:submit', guard(socket, (g, p, { puzzleId, answer }) => {
      if (g.phase !== 'playing' || g.chStatus !== 'active') return fail('Non disponible.');
      const pz = chOf(g).puzzles.find((x) => x.id === puzzleId); if (!pz) return fail('Énigme inconnue.');
      if (pz.type === 'flag') return fail("Cette énigme se résout par l'enquête, pas par une saisie.");
      if (g.solved[pz.id]) return fail('Déjà résolue.');
      if (!puzzleUnlocked(g, pz)) return fail('Énigme verrouillée : résolvez d\'abord les précédentes.');
      const leadH = holderOf(g, pz.lead);
      if (!hasSpec(g, p.id, pz.lead) && leadH && !leadH.absent) return fail(`Seul(e) ${leadH.name} (${specName(g, pz.lead)}) peut valider cette énigme. Aidez-le/la dans le chat !`);
      const k = 'sub' + p.id + pz.id; if (now() - (g.lastAct[k] || 0) < 1500) return fail('Patientez un instant avant de renvoyer.'); g.lastAct[k] = now();
      let ok = false;
      if (pz.type === 'text') { const a = normAnswer(pz, answer); ok = a.length > 0 && pz.accept.some((s) => normAnswer(pz, s) === a); }
      else if (pz.type === 'choice') ok = answer === pz.solution;
      else if (pz.type === 'multi') ok = Array.isArray(answer) && JSON.stringify([...new Set(answer)].sort()) === JSON.stringify([...pz.solution].sort());
      else if (pz.type === 'order') ok = Array.isArray(answer) && JSON.stringify(answer) === JSON.stringify(pz.solution);
      if (ok) { solvePuzzle(g, pz, p.id); commit(g); checkChapter(g); return { ok: true, correct: true }; }
      g.attempts[pz.id] = (g.attempts[pz.id] || 0) + 1;
      if (g.ch !== 0 && g.attempts[pz.id] > FREE_ATTEMPTS) { g.wrongPenalty += pz.penalty || 10; }
      commit(g);
      return { ok: true, correct: false, message: g.ch === 0 ? 'Pas tout à fait. Aucune pénalité dans ce chapitre : relisez les pièces et réessayez.' : g.attempts[pz.id] > FREE_ATTEMPTS ? `Réponse incorrecte (−${pz.penalty || 10} pts).` : `Réponse incorrecte. (${Math.max(0, FREE_ATTEMPTS - g.attempts[pz.id] + 1)} essai(s) sans pénalité)` };
    }));

    // ---------- terminal & crypto
    socket.on('zero:term', guard(socket, (g, p, { cmd }) => {
      if (g.phase !== 'playing') return fail('Non disponible.');
      const r = runTerminal(g, p, cmd); if (!cmd || !String(cmd).trim()) return { ok: true, out: '' };
      const log = (g.termLog[p.id] = g.termLog[p.id] || []);
      log.push({ cmd: clip(cmd, 120), out: r.out }); if (log.length > 60) log.shift();
      if (r.valid && hasSpec(g, p.id, 0)) prog(g, p.id).spec++;
      commit(g); checkChapter(g); return { ok: true, out: r.out };
    }));
    socket.on('zero:crypto', guard(socket, (g, p, { op, text, key, mode }) => {
      if (g.phase !== 'playing') return fail('Non disponible.');
      const o = Crypt.OPS[op]; if (!o) return fail('Outil inconnu.');
      const out = clip(o.run(clip(text, 2000), clip(key, 40), mode === 'dec'), 4000);
      if (hasSpec(g, p.id, 2) && out) { prog(g, p.id).spec++; scheduleSave(g); checkChapter(g); emitState(g); }
      return { ok: true, out };
    }));

    // ---------- interrogatoires
    function interro(g, pid) { return (g.interrog[pid] = g.interrog[pid] || { log: [], asked: {}, confronted: {} }); }
    socket.on('zero:ask', guard(socket, (g, p, { person, qid }) => {
      if (g.phase !== 'playing' || g.chStatus !== 'active') return fail('Non disponible.');
      const def = csOf(g).persons[person]; if (!def || def.from > chNum(g)) return fail('Personne inconnue.');
      const q = def.questions.find((x) => x.id === qid); if (!q || q.ch > chNum(g)) return fail('Question indisponible.');
      if (!(q.requires || []).every((f) => g.flags[f])) return fail('Cette question nécessite une confrontation préalable.');
      const it = interro(g, person); if (it.asked[qid]) return fail('Question déjà posée.');
      it.asked[qid] = true; it.log.push({ id: rid(5), by: p.id, byName: p.name, kind: 'ask', text: q.q, answer: q.a, t: now() });
      (q.reveals || []).forEach((d) => grant(g, p.id, d));
      if (hasSpec(g, p.id, 1)) prog(g, p.id).spec++;
      (q.sets || []).forEach((f) => setFlag(g, f, p.id));
      commit(g); checkChapter(g);
    }));
    socket.on('zero:confront', guard(socket, (g, p, { person, evidence }) => {
      if (g.phase !== 'playing' || g.chStatus !== 'active') return fail('Non disponible.');
      if (!hasSpec(g, p.id, 1)) return fail("Seul l'Enquêteur peut confronter un suspect à une preuve.");
      const def = csOf(g).persons[person]; if (!def || def.from > chNum(g)) return fail('Personne inconnue.');
      if (!evidencePool(g).some((e) => e.id === evidence)) return fail("Cette preuve n'est pas sur la table : partagez-la d'abord.");
      const it = interro(g, person); it.confronted = it.confronted || {};
      if (it.confronted[evidence]) return fail('Déjà confronté avec cette preuve.');
      it.confronted[evidence] = true;
      const c = (def.confront || {})[evidence];
      const label = evidencePool(g).find((e) => e.id === evidence).label;
      it.log.push({ id: rid(5), by: p.id, byName: p.name, kind: 'confront', text: `Confrontation : ${label}`, answer: c ? c.a : "Je ne vois pas le rapport. Et je ne vois pas ce que ça prouve.", t: now() });
      prog(g, p.id).spec++;
      if (c) (c.sets || []).forEach((f) => setFlag(g, f, p.id));
      commit(g); checkChapter(g);
    }));

    // ---------- tableau d'enquête + chronologie
    function boardBroadcast(g) { g.updatedAt = now(); scheduleSave(g); g.players.forEach((q) => { if (q.socketId && q.connected) io.to(q.socketId).emit('zero:board', { board: g.board, timeline: g.timeline }); }); }
    const coordAct = (g, p) => { if (hasSpec(g, p.id, 3)) prog(g, p.id).spec++; };
    socket.on('zero:board-add', guard(socket, (g, p, { kind, ref, label, x, y }) => {
      if (g.phase !== 'playing') return fail('Non disponible.');
      if (g.board.nodes.length >= 90) return fail('Tableau saturé.');
      const node = { id: rid(6), kind, ref: null, label: clip(label, 120), x: Math.max(0, Math.min(2000, +x || 100)), y: Math.max(0, Math.min(1400, +y || 100)), by: p.id };
      if (kind === 'doc') { if (!g.sharedDocs.includes(ref)) return fail('Document non partagé.'); node.ref = ref; const f = findDoc(g, ref); node.label = f ? f.doc.title : ref; }
      else if (kind === 'fact') { const f = g.facts.find((q) => q.id === ref); if (!f) return fail('Fait inconnu.'); node.ref = ref; node.label = f.text.slice(0, 80); }
      else if (kind === 'person') { if (!csOf(g).persons[ref]) return fail('Personne inconnue.'); node.ref = ref; node.label = csOf(g).persons[ref].name; }
      else if (kind === 'hypo') { const h = g.hypotheses.find((q) => q.id === ref); if (!h) return fail('Hypothèse inconnue.'); node.ref = ref; node.label = h.text.slice(0, 90); }
      else if (kind === 'note') { if (!node.label) return fail('Note vide.'); }
      else return fail('Type inconnu.');
      g.board.nodes.push(node); coordAct(g, p); boardBroadcast(g); emitState(g); checkChapter(g);
    }));
    socket.on('zero:board-move', guard(socket, (g, p, { id, x, y }) => {
      const n = g.board.nodes.find((q) => q.id === id); if (!n) return fail('Introuvable.');
      n.x = Math.max(0, Math.min(2000, +x || 0)); n.y = Math.max(0, Math.min(1400, +y || 0)); boardBroadcast(g);
    }));
    socket.on('zero:board-edit', guard(socket, (g, p, { id, label }) => {
      const n = g.board.nodes.find((q) => q.id === id); if (!n || n.kind !== 'note') return fail('Modification impossible.');
      n.label = clip(label, 120); boardBroadcast(g);
    }));
    socket.on('zero:board-link', guard(socket, (g, p, { a, b, label, kind }) => {
      if (g.board.links.length >= 180) return fail('Trop de liens.');
      if (a === b || !g.board.nodes.find((q) => q.id === a) || !g.board.nodes.find((q) => q.id === b)) return fail('Liens invalides.');
      if (g.board.links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a))) return fail('Déjà reliés.');
      g.board.links.push({ id: rid(6), a, b, label: clip(label, 60), kind: kind === 'contradiction' ? 'contradiction' : kind === 'confirm' ? 'confirm' : 'link', by: p.id });
      coordAct(g, p); boardBroadcast(g); emitState(g); checkChapter(g);
    }));
    socket.on('zero:board-del', guard(socket, (g, p, { id, link }) => {
      if (link) g.board.links = g.board.links.filter((l) => l.id !== id);
      else { g.board.nodes = g.board.nodes.filter((n) => n.id !== id); g.board.links = g.board.links.filter((l) => l.a !== id && l.b !== id); }
      boardBroadcast(g);
    }));
    socket.on('zero:tl-add', guard(socket, (g, p, { when, label, src }) => {
      if (g.phase !== 'playing') return fail('Non disponible.');
      when = clip(when, 40).trim(); label = clip(label, 160).trim(); if (!when || !label) return fail('Date/heure et description requises.');
      if (g.timeline.length >= 120) return fail('Chronologie saturée.');
      g.timeline.push({ id: rid(6), when, label, src: clip(src, 60), by: p.id });
      g.timeline.sort((a, b) => a.when.localeCompare(b.when)); coordAct(g, p); boardBroadcast(g); emitState(g); checkChapter(g);
    }));
    socket.on('zero:tl-del', guard(socket, (g, p, { id }) => { g.timeline = g.timeline.filter((e) => e.id !== id); boardBroadcast(g); }));

    // ---------- votes & fin de chapitre
    socket.on('zero:vote', guard(socket, (g, p, { option }) => {
      const ch = chOf(g), v = g.votes[g.ch];
      if (g.phase !== 'playing' || g.chStatus !== 'active' || !ch.decision || !v || v.resolved) return fail('Aucun vote en cours.');
      if (!ch.decision.options.some((o) => o.id === option)) return fail('Option inconnue.');
      if (v.ballots[p.id]) return fail('Vous avez déjà voté.');
      v.ballots[p.id] = option; prog(g, p.id).voted = true;
      sys(g, `🗳 ${p.name} a voté (${Object.keys(v.ballots).length}/${actives(g).length}).`);
      tryResolveVote(g); commit(g); checkChapter(g);
    }));
    socket.on('zero:ready', guard(socket, (g, p) => {
      if (g.chStatus !== 'debrief') return fail('Non disponible.');
      g.ready[p.id] = true;
      if (actives(g).every((q) => g.ready[q.id])) nextChapter(g);
      commit(g);
    }));

    // ---------- rapport final
    socket.on('zero:report-set', guard(socket, (g, p, { qid, value }) => {
      if (g.chStatus !== 'report' || g.report.result) return fail('Non disponible.');
      const R = csOf(g).report, i = R.questions.findIndex((q) => q.id === qid); if (i < 0) return fail('Question inconnue.');
      const q = R.questions[i], owner = reportQuestionOwner(g, i);
      if (owner && owner.id !== p.id) return fail(`Cette section est confiée à ${owner.name}.`);
      const ids = q.options.map((o) => o.id);
      if (q.type === 'multi') { if (!Array.isArray(value) || !value.every((v) => ids.includes(v))) return fail('Valeur invalide.'); g.report.answers[qid] = [...new Set(value)]; }
      else { if (!ids.includes(value)) return fail('Valeur invalide.'); g.report.answers[qid] = value; }
      g.report.ready = {}; prog(g, p.id).spec++; commit(g);
    }));
    socket.on('zero:report-evidence', guard(socket, (g, p, { ids }) => {
      if (g.chStatus !== 'report' || g.report.result) return fail('Non disponible.');
      const holder = holderOf(g, 3);
      if (!hasSpec(g, p.id, 3) && holder && !holder.absent) return fail(`La sélection des preuves est confiée à ${holder.name} (Coordinateur).`);
      const pool = new Set(evidencePool(g).map((e) => e.id));
      if (!Array.isArray(ids) || ids.length > csOf(g).report.maxEvidence || !ids.every((x) => pool.has(x))) return fail('Sélection invalide.');
      g.report.evidence = [...new Set(ids)]; g.report.ready = {}; commit(g);
    }));
    socket.on('zero:report-ready', guard(socket, (g, p) => {
      if (g.chStatus !== 'report' || g.report.result) return fail('Non disponible.');
      const R = csOf(g).report;
      if (!R.questions.every((q) => g.report.answers[q.id] !== undefined)) return fail('Toutes les sections doivent être remplies.');
      if (g.report.evidence.length < 3) return fail('Joignez au moins 3 preuves au rapport.');
      g.report.ready[p.id] = true;
      sys(g, `✍ ${p.name} a signé le rapport (${Object.keys(g.report.ready).length}/${actives(g).length}).`);
      if (actives(g).every((q) => g.report.ready[q.id])) evaluate(g);
      commit(g);
    }));

    // ---------- déconnexion
    socket.on('disconnect', () => {
      const z = socket.data.zero; if (!z) return; const g = games[z.code]; const p = g && byId(g, z.pid);
      if (!g || !p || p.socketId !== socket.id) return;
      p.connected = false; p.socketId = null; p.disconnectedAt = now();
      if (g.phase !== 'lobby') sys(g, `📡 ${p.name} est déconnecté(e). Reconnexion possible pendant 2 minutes.`);
      commit(g);
    });
  });

  // ---------------------------------------------------------------- surveillance des déconnexions
  const watchdog = setInterval(() => {
    Object.values(games).forEach((g) => {
      let changed = false;
      g.players.slice().forEach((p) => {
        if (p.connected || !p.disconnectedAt || now() - p.disconnectedAt < GRACE_MS) return;
        if (g.phase === 'lobby') { g.players = g.players.filter((x) => x.id !== p.id); g.players.forEach((x, i) => { x.seat = i; }); changed = true; return; }
        if (!p.absent && g.phase === 'playing') {
          p.absent = true; changed = true;
          sys(g, `⚠ ${p.name} est considéré(e) absent(e). Ses documents privés du chapitre sont versés au dossier commun et la mission continue sans lui/elle.`);
          chOf(g).docs.forEach((d) => { if ((g.docAccess[p.id] || []).includes(d.id)) share(g, d.id); });
          tryResolveVote(g); checkChapter(g);
          if (g.chStatus === 'debrief' && actives(g).every((q) => g.ready[q.id])) nextChapter(g);
          if (g.chStatus === 'report' && actives(g).length && actives(g).every((q) => g.report.ready[q.id]) && !g.report.result) { /* attend la signature explicite */ }
        }
      });
      if (g.phase === 'lobby' && !g.players.length) { delete games[g.code]; try { fs.unlinkSync(path.join(SAVE_DIR, g.code + '.json')); } catch (e) { /* */ } return; }
      if (changed) commit(g);
    });
  }, opts.tickMs || 5000);
  watchdog.unref && watchdog.unref();

  loadAll();
  return { games, flushAll, stop() { clearInterval(watchdog); flushAll(); } };
};
