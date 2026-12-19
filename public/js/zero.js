/* PROJECT ZERO — client. Le serveur reste la source de vérité : ce fichier ne fait qu'afficher et envoyer des actions. */
(function () {
  'use strict';
  const socket = io();
  const $app = document.getElementById('app');
  const SKEY = 'zero_session';
  let S = null;                 // dernier état reçu
  let room = 'dash';            // salle affichée
  let screen = 'home';          // home | lobby | game
  let session = null;           // {code, token}
  const drafts = {};            // contenu des champs (conservé entre deux rendus)
  let seenChat = 0, selDoc = null, selPerson = null, termHist = [], termIdx = 0, linkMode = null, dragging = false, boardState = null, lastAnim = '';
  let pendingErr = ''; const openSent = {};

  // ---------------------------------------------------------------- utilitaires
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const emit = (ev, data) => new Promise((res) => socket.emit(ev, data || {}, (r) => res(r || { ok: false, error: 'Pas de réponse du serveur.' })));
  function toast(msg, kind) { const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg; document.getElementById('toasts').appendChild(t); setTimeout(() => t.remove(), 4200); }
  const specOf = (id) => S.meta.specs[id];
  const me = () => S.players.find((p) => p.id === S.me);
  const pname = (id) => { const p = S && S.players.find((q) => q.id === id); return p ? p.name : '?'; };
  const hue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const avatar = (name, size) => `<span class="av" style="background:hsl(${hue(name)} 55% 38%);${size ? `width:${size}px;height:${size}px` : ''}">${esc((name || '?')[0].toUpperCase())}</span>`;
  const myRolesTxt = () => S.myRoles.map((r) => specOf(r).short).join(' + ');
  const hasSpec = (s) => S.myRoles.includes(s);

  // ---------------------------------------------------------------- brouillons de champs (survivent aux re-rendus)
  function bindDrafts(root) {
    root.querySelectorAll('[data-d]').forEach((el) => {
      const k = el.dataset.d;
      if (el.type === 'checkbox' || el.type === 'radio') { el.checked = el.type === 'radio' ? drafts[k] === el.value : (drafts[k] || []).includes(el.value); }
      else if (drafts[k] !== undefined) el.value = drafts[k];
      el.addEventListener('input', () => {
        if (el.type === 'checkbox') { const a = new Set(drafts[k] || []); el.checked ? a.add(el.value) : a.delete(el.value); drafts[k] = [...a]; }
        else drafts[k] = el.value;
        if (el.type === 'radio' || el.type === 'checkbox') el.closest('.opt,.vopt') && el.closest('.opt,.vopt').classList.toggle('sel', el.checked || drafts[k] === el.value);
      });
    });
  }
  function focusInfo() { const a = document.activeElement; if (a && a.dataset && a.dataset.d) return { k: a.dataset.d, s: a.selectionStart, e: a.selectionEnd }; return null; }
  function restoreFocus(f) { if (!f) return; const el = document.querySelector(`[data-d="${CSS.escape(f.k)}"]`); if (el && el.focus) { el.focus(); try { el.setSelectionRange(f.s, f.e); } catch (e) { /* */ } } }

  // ---------------------------------------------------------------- session
  function saveSession(code, token) { session = { code, token }; localStorage.setItem(SKEY, JSON.stringify(session)); }
  function clearSession() { session = null; localStorage.removeItem(SKEY); }
  async function tryResume() {
    try { session = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { session = null; }
    if (!session) return false;
    const r = await emit('zero:resume', session);
    if (!r.ok) { clearSession(); pendingErr = ''; return false; }
    return true;
  }
  socket.on('connect', async () => { if (session || localStorage.getItem(SKEY)) { const ok = await tryResume(); if (!ok && screen !== 'home') { screen = 'home'; S = null; render(); } } });
  socket.on('zero:state', (st) => {
    const first = !S; S = st;
    screen = st.phase === 'lobby' ? 'lobby' : 'game';
    if (first && screen === 'game') room = 'dash';
    render();
  });
  socket.on('zero:board', (b) => { if (!S) return; S.board = b.board; S.timeline = b.timeline; if (dragging) return; if (room === 'board') renderBoardOnly(); else if (room === 'time') render(); });
  socket.on('zero:kicked', () => { toast('Cette enquête a été ouverte dans un autre onglet.', 'err'); clearSession(); S = null; screen = 'home'; render(); });

  // ---------------------------------------------------------------- rendu principal
  function render() {
    const f = focusInfo(); const scrollEl = document.querySelector('.main'); const sc = scrollEl ? scrollEl.scrollTop : 0;
    const msgs = document.querySelector('.msgs'); const stick = msgs ? msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 60 : true;
    const bw = document.querySelector('.bw'); const bsl = bw ? [bw.scrollLeft, bw.scrollTop] : null;
    if (screen === 'home') $app.innerHTML = homeHTML();
    else if (screen === 'lobby') $app.innerHTML = lobbyHTML();
    else $app.innerHTML = gameHTML();
    bindDrafts($app); bindActions();
    if (screen === 'game') {
      const m2 = document.querySelector('.main'); if (m2) m2.scrollTop = sc;
      const ms = document.querySelector('.msgs'); if (ms && stick) ms.scrollTop = ms.scrollHeight;
      const tm = document.querySelector('.term'); if (tm) tm.scrollTop = tm.scrollHeight;
      const b2 = document.querySelector('.bw'); if (b2 && bsl) { b2.scrollLeft = bsl[0]; b2.scrollTop = bsl[1]; }
      if (room === 'board') bindBoard();
      cinematic(); resultOverlay();
    }
    restoreFocus(f);
  }

  // ---------------------------------------------------------------- accueil
  function homeHTML() {
    const resume = localStorage.getItem(SKEY);
    const params = new URLSearchParams(location.search); const pre = (params.get('code') || '').toUpperCase();
    return `<div class="center"><div class="home">
      <div><div class="stamp">TOP SECRET</div>
        <div class="logo">PROJECT <b>ZERO</b></div><div class="logo-sub">Classified Investigation Unit</div>
        <p class="pitch"><strong>2029.</strong> Un pseudonyme — ZERO — s'infiltre dans les serveurs les plus protégés d'AEGIS. Des fichiers sont modifiés avant même d'avoir été créés. Des gens disparaissent des bases de données.</p>
        <p class="pitch">Vous êtes quatre enquêteurs, sans nom officiel. <strong>Six chapitres. Vingt-deux énigmes. Cinq suspects. Une seule vérité.</strong> Chacun détient une partie des preuves : personne ne résoudra cette affaire seul.</p>
        <div class="row" style="margin-top:20px"><span class="tag red">3–4 joueurs</span><span class="tag">60–120 min</span><span class="tag">Coopératif</span><span class="tag">Sans animateur</span></div>
        <div class="row" style="margin-top:18px"><button class="btn ghost sm" data-act="rules">📖 Règles du jeu</button><a class="btn ghost sm" href="/">← Retour à La Team Skelly</a></div></div>
      <div class="card"><h3>Accès à l'unité</h3>
        <label class="l">Votre pseudo</label><input data-d="h_name" maxlength="16" placeholder="Agent…" autocomplete="off">
        <div class="stack" style="margin-top:14px"><button class="btn red" data-act="create">▶ Nouvelle enquête</button>
        <div class="row"><input data-d="h_code" maxlength="6" placeholder="CODE" style="flex:1;text-transform:uppercase;letter-spacing:.3em;text-align:center;font-family:var(--mono)" value="${esc(pre)}"><button class="btn" data-act="join">Rejoindre</button></div>
        ${resume ? '<button class="btn ghost sm" data-act="resume">↻ Reprendre mon enquête en cours</button>' : ''}</div>
        <div class="err">${esc(pendingErr)}</div></div></div></div>`;
  }
  function rulesModal() {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card"><h3>Règles de PROJECT ZERO</h3><ul>
      <li><b>Coopération obligatoire.</b> Chaque enquêteur reçoit des documents PRIVÉS que les autres ne voient pas. Partagez-les (bouton « Partager ») et discutez dans la messagerie.</li>
      <li><b>4 spécialités qui tournent.</b> Analyste, Enquêteur, Cryptanalyste, Coordinateur : vous changez de spécialité à chaque chapitre. À 3 joueurs, le Coordinateur est un rôle secondaire confié à l'un d'entre vous.</li>
      <li><b>Chaque énigme a un responsable.</b> Seul le détenteur de la spécialité concernée peut valider une réponse, mais les pièces sont réparties entre tous.</li>
      <li><b>Pour terminer un chapitre</b>, chacun doit : examiner un document, agir dans sa spécialité, proposer une hypothèse et participer au vote collectif.</li>
      <li><b>Votes :</b> une voix par joueur, tout le monde doit répondre. En cas d'égalité : on rediscute et on revote.</li>
      <li><b>Indices :</b> 3 niveaux par énigme, qui réduisent votre score. Les réponses fausses répétées aussi.</li>
      <li><b>Déconnexion :</b> rechargez la page, vous reprenez où vous étiez. Au-delà de 2 minutes, l'équipe continue sans vous (et vous pouvez revenir).</li>
      <li><b>Le rapport final</b> (chapitre 6) décide de la fin : justice, vérité partielle, erreur judiciaire ou dossier classé.</li></ul>
      <button class="btn red" style="margin-top:14px" onclick="this.closest('.modal').remove()">Compris</button></div>`;
    document.body.appendChild(m);
  }

  // ---------------------------------------------------------------- salon
  function lobbyHTML() {
    const host = S.players[0].id === S.me, n = S.players.length, ok = n >= S.limits.min && n <= S.limits.max;
    return `<div class="center"><div class="card" style="max-width:560px;width:100%"><h3>Salle d'attente</h3>
      <div class="code-big">${esc(S.code)}</div><p style="text-align:center;color:var(--dim);font-size:13px;margin:8px 0">Communiquez ce code à vos coéquipiers · <a href="#" data-act="copylink" style="color:var(--cy)">copier le lien</a></p>
      <div class="plist">${S.players.map((p) => `<div class="pl">${avatar(p.name)}<b>${esc(p.name)}</b>${p.id === S.me ? '<span class="tag red">vous</span>' : ''}${p.host ? '<span class="tag">créateur</span>' : ''}<span style="margin-left:auto" class="dot ${p.connected ? 'on' : ''}"></span></div>`).join('')}
      ${Array.from({ length: Math.max(0, S.limits.min - n) }, () => '<div class="pl" style="opacity:.4;border-style:dashed">En attente d\'un enquêteur…</div>').join('')}</div>
      <p style="color:var(--dim);font-size:13px;margin-bottom:14px">${n} enquêteur${n > 1 ? 's' : ''} connecté${n > 1 ? 's' : ''}. Les spécialités sont attribuées automatiquement au lancement, puis tournent à chaque chapitre.</p>
      <div class="row">${host ? `<button class="btn red" data-act="start" ${ok ? '' : 'disabled'}>▶ Démarrer l'enquête</button>` : '<span class="chip">Seul le créateur peut démarrer.</span>'}<button class="btn ghost sm" data-act="leave">Quitter</button></div>
      <div class="err">${esc(pendingErr)}</div></div></div>`;
  }

  // ---------------------------------------------------------------- structure du jeu
  const ROOMS = [['dash', '▦', 'Tableau de bord'], ['docs', '🗂', 'Dossiers'], ['sus', '👤', 'Salle des suspects'], ['term', '⌨', 'Terminal'], ['crypto', '🔐', 'Cryptanalyse'], ['time', '⏱', 'Chronologie'], ['board', '📌', 'Tableau de preuves'], ['chat', '💬', 'Messagerie'], ['notes', '📝', 'Notes personnelles'], ['brief', '🎯', 'Salle de briefing']];
  function unread() { const n = S.chat.filter((m, i) => i >= 0 && m.kind === 'msg' && m.t > seenChat && m.by !== S.me).length; return n; }
  function gameHTML() {
    const ch = S.ch, my = specOf(S.myRoles[0]);
    const nav = ROOMS.map(([id, ic, lab]) => `<button class="${room === id ? 'on' : ''}" data-room="${id}"><span class="ic">${ic}</span><span class="t">${lab}</span>${id === 'chat' && room !== 'chat' && unread() ? `<span class="badge">${unread()}</span>` : ''}${id === 'brief' && S.decision && S.decision.open && !S.decision.voted.includes(S.me) && S.ch.status === 'active' ? '<span class="badge">!</span>' : ''}</button>`).join('');
    const rooms = { dash: roomDash, docs: roomDocs, sus: roomSus, term: roomTerm, crypto: roomCrypto, time: roomTime, board: roomBoard, chat: roomChat, notes: roomNotes, brief: roomBrief };
    const pp = S.players.map((p) => `<div class="p ${p.id === S.me ? 'me' : ''}" title="${p.absent ? 'absent' : p.connected ? 'connecté' : 'déconnecté'}">${avatar(p.name)}<span>${esc(p.name)}</span><span class="dot ${p.absent ? 'abs' : p.connected ? 'on' : ''}"></span></div>`).join('');
    return `<div class="game"><div class="top"><div class="brand">PROJECT <b>ZERO</b></div><span class="chip">CH.${ch.id} · ${esc(ch.title)}</span><span class="chip">${esc(S.code)}</span><div class="grow"></div><div class="pp">${pp}</div><div class="score" title="Indice d'enquête">${S.score}</div></div>
      <div class="nav"><div class="role" style="border-color:${my.color}55"><small>Votre spécialité</small><div class="rn" style="color:${my.color}">${my.icon} ${esc(myRolesTxt())}</div></div>${nav}</div>
      <div class="main">${rooms[room]()}</div></div>`;
  }

  // ---------------------------------------------------------------- énigmes (réutilisées dans plusieurs salles)
  function puzzleHTML(p) {
    const lead = specOf(p.lead);
    let body = '';
    if (p.solved) body = `<div class="fact">✔ Résolue par ${esc(p.solvedBy)}.<br>${esc(p.fact)}</div>`;
    else if (p.locked) body = `<div class="needs">🔒 Verrouillée : résolvez d'abord « ${esc(p.lockedBy.join(', '))} ».</div>`;
    else if (p.flag) body = '<div class="needs">Cette énigme se résout par l\'enquête (salle des suspects).</div>';
    else {
      let inp = '';
      if (p.type === 'text') inp = `<input data-d="a_${p.id}" placeholder="${esc(p.placeholder || 'Votre réponse')}" autocomplete="off" ${p.canSubmit ? '' : 'disabled'}>`;
      else if (p.type === 'choice') inp = p.options.map((o) => `<label class="opt"><input type="radio" name="r_${p.id}" value="${esc(o.id)}" data-d="a_${p.id}" ${p.canSubmit ? '' : 'disabled'}><span>${esc(o.label)}</span></label>`).join('');
      else if (p.type === 'multi') inp = p.options.map((o) => `<label class="opt"><input type="checkbox" value="${esc(o.id)}" data-d="a_${p.id}" ${p.canSubmit ? '' : 'disabled'}><span>${esc(o.label)}</span></label>`).join('');
      else if (p.type === 'order') {
        const ids = (drafts['o_' + p.id] && drafts['o_' + p.id].length === p.items.length) ? drafts['o_' + p.id] : p.items.map((i) => i.id);
        inp = ids.map((id, i) => { const it = p.items.find((x) => x.id === id); return `<div class="ord"><span class="n">${i + 1}</span><span class="x">${esc(it.label)}</span><button class="btn sm ghost" data-mv="${p.id}|${i}|-1" ${i === 0 || !p.canSubmit ? 'disabled' : ''}>↑</button><button class="btn sm ghost" data-mv="${p.id}|${i}|1" ${i === ids.length - 1 || !p.canSubmit ? 'disabled' : ''}>↓</button></div>`; }).join('');
      }
      const who = p.canSubmit ? '' : `<div class="needs">Validation réservée à <b>${esc(p.leadName)}</b> (${esc(lead.short)}). Aidez-le/la par la messagerie.</div>`;
      body = `${inp}${who}<div class="row" style="margin-top:10px">${p.canSubmit ? `<button class="btn red sm" data-sub="${p.id}">Valider la réponse</button>` : ''}${p.hintsUsed < 3 ? `<button class="btn sm ghost" data-hint="${p.id}">🔦 Indice ${p.hintsUsed + 1}/3 (−${[30, 60, 100][p.hintsUsed]} pts)</button>` : ''}${p.attempts ? `<span class="chip">${p.attempts} tentative(s)</span>` : ''}</div>`;
    }
    const hints = (p.hints || []).map((h, i) => `<div class="hint">Indice ${i + 1} : ${esc(h)}</div>`).join('');
    return `<div class="box puz ${p.solved ? 'done' : p.locked ? '' : 'hot'}"><div class="hd"><b>${esc(p.title)}</b><span class="tag" style="color:${lead.color};border-color:${lead.color}66">${lead.icon} ${esc(lead.short)} · ${esc(p.leadName)}</span>${p.solved ? '<span class="tag grn">résolue</span>' : ''}</div>
      <div class="st">${esc(p.statement)}</div>${p.needs && !p.solved ? `<div class="needs"><b>Pièces nécessaires :</b> ${esc(p.needs)}</div>` : ''}${body}${p.solved ? '' : hints}</div>`;
  }
  function puzzleAnswer(p) {
    if (p.type === 'text' || p.type === 'choice') return drafts['a_' + p.id];
    if (p.type === 'multi') return drafts['a_' + p.id] || [];
    if (p.type === 'order') return drafts['o_' + p.id] || p.items.map((i) => i.id);
  }

  // ---------------------------------------------------------------- salle 1 : tableau de bord
  function roomDash() {
    const ch = S.ch, pr = S.progress;
    const rows = S.players.map((p) => { const q = pr.find((x) => x.id === p.id) || {}; const st = (b) => b ? '<span class="ck">✔</span>' : '<span class="ko">○</span>'; return `<tr><td>${avatar(p.name, 20)} ${esc(p.name)}</td><td>${p.roles.map((r) => specOf(r).icon + ' ' + specOf(r).short).join(' + ')}</td><td>${q.examined > 0 ? st(1) + ' ' + q.examined : st(0)}</td><td>${q.spec > 0 ? st(1) + ' ' + q.spec : st(0)}</td><td>${q.hyp > 0 ? st(1) + ' ' + q.hyp : st(0)}</td><td>${st(q.voted)}</td></tr>`; }).join('');
    return `<div class="room-h"><h2>Tableau de bord</h2><p>${esc(ch.title)} — ${esc(ch.subtitle)}</p></div>
      <div class="grid2"><div>
        <div class="sec"><h4>Objectifs du chapitre</h4><div class="box">${ch.objectives.map((o) => `<div class="blk">${esc(o)}</div>`).join('')}</div></div>
        <div class="sec"><h4>Transparence de l'équipe</h4><div class="box"><table class="prog"><tr><th>Enquêteur</th><th>Rôle</th><th>Docs</th><th>Spécialité</th><th>Hypothèses</th><th>Vote</th></tr>${rows}</table>
          <p style="font-size:12px;color:var(--mute);margin-top:8px">Le contenu des documents privés n'est jamais affiché ici.</p></div></div>
        ${S.ch.status === 'active' && S.blockers.length ? `<div class="sec"><h4>Pour terminer le chapitre</h4><div class="box">${S.blockers.map((b) => `<div class="blk">${esc(b.text)}</div>`).join('')}</div></div>` : ''}
        <div class="sec"><h4>Faits établis (${S.facts.length})</h4>${S.facts.length ? S.facts.map((f) => `<div class="box" style="margin-bottom:8px;font-size:13.5px"><span class="tag grn">${esc(f.id)}</span> ${esc(f.text)}</div>`).join('') : '<div class="box" style="color:var(--dim)">Aucun fait établi pour l\'instant.</div>'}</div></div>
      <div><div class="sec"><h4>Énigmes du chapitre</h4>${S.puzzles.map(puzzleHTML).join('') || '<div class="box">Aucune énigme : rendez-vous en salle de briefing.</div>'}</div></div></div>`;
  }

  // ---------------------------------------------------------------- salle 2 : dossiers
  function photoSVG(scene) {
    const base = '<defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10202e"/><stop offset="1" stop-color="#05080d"/></linearGradient></defs><rect width="520" height="300" fill="url(#gg)"/>';
    const scenes = {
      'server-door': '<rect x="40" y="40" width="130" height="230" fill="#0c141d" stroke="#223348"/><rect x="190" y="40" width="130" height="230" fill="#0c141d" stroke="#223348"/><rect x="340" y="60" width="140" height="210" fill="#1a2330" stroke="#314560"/><rect x="352" y="72" width="116" height="30" fill="#2a1114"/><circle cx="460" cy="87" r="7" fill="#ff3b3b"><animate attributeName="opacity" values="1;.2;1" dur="1.3s" repeatCount="indefinite"/></circle><text x="360" y="92" fill="#ff8a8a" font-size="11" font-family="monospace">VERROUILLAGE MANUEL</text><rect x="400" y="140" width="40" height="8" fill="#43556f"/>',
      'corridor': '<polygon points="0,0 520,0 380,90 140,90" fill="#0a121b"/><polygon points="140,90 380,90 380,210 140,210" fill="#0d1824"/><polygon points="0,300 520,300 380,210 140,210" fill="#091019"/><polygon points="0,0 140,90 140,210 0,300" fill="#0b1520"/><polygon points="520,0 380,90 380,210 520,300" fill="#0b1520"/><rect x="235" y="120" width="50" height="90" fill="#050a10" stroke="#223348"/><ellipse cx="262" cy="142" rx="9" ry="10" fill="#8aa0b8"/><rect x="250" y="152" width="24" height="46" rx="6" fill="#6f7e90"/>',
      'service-door': '<rect x="0" y="230" width="520" height="70" fill="#080c12"/><rect x="170" y="40" width="190" height="200" fill="#11181f" stroke="#2c3b4d"/><polygon points="180,50 350,50 350,230 180,230" fill="#0a1017"/><rect x="190" y="60" width="20" height="170" fill="#05090e"/><ellipse cx="262" cy="130" rx="15" ry="17" fill="#223"/><path d="M240,150 Q262,138 284,150 L292,235 L232,235Z" fill="#1d2430"/><rect x="288" y="166" width="14" height="6" fill="#d33"/><text x="12" y="20" fill="#9bb0c8" font-size="11" font-family="monospace">CAM-SB-01</text>',
      'wedge': '<rect x="0" y="230" width="520" height="70" fill="#080c12"/><rect x="170" y="40" width="190" height="200" fill="#11181f" stroke="#2c3b4d"/><polygon points="170,60 220,48 220,238 170,240" fill="#05090e"/><polygon points="205,232 250,232 232,218" fill="#c8ccd2"/><ellipse cx="420" cy="140" rx="14" ry="16" fill="#2b3340"/><rect x="404" y="154" width="32" height="70" rx="8" fill="#2f3a4a"/><circle cx="440" cy="146" r="3" fill="#ff8a3d"/><text x="12" y="20" fill="#9bb0c8" font-size="11" font-family="monospace">CAM-SB-01</text>',
    };
    return `<div class="photo"><svg viewBox="0 0 520 300">${base}${scenes[scene] || ''}</svg></div>`;
  }
  function roomDocs() {
    const docs = S.docs.slice().sort((a, b) => b.ch - a.ch || a.id.localeCompare(b.id));
    if (!selDoc || !docs.find((d) => d.id === selDoc)) selDoc = docs.length ? docs.find((d) => !d.locked && d.ch === S.ch.id && !d.examined)?.id || docs[0].id : null;
    const d = docs.find((x) => x.id === selDoc);
    if (d && !d.locked && !d.examined && d.ch === S.ch.id && !openSent[d.id]) { openSent[d.id] = 1; setTimeout(() => emit('zero:open-doc', { docId: d.id }), 400); }
    const list = docs.map((x) => { const sp = x.ownerSpec !== null ? specOf(x.ownerSpec) : null; return `<div class="di ${x.id === selDoc ? 'on' : ''} ${x.locked ? 'lock' : ''}" data-doc="${x.id}"><div class="tt">${x.locked ? '🔒 ' : ''}${esc(x.title)}</div><div class="mt"><span class="tag">CH.${x.ch}</span><span class="tag mono">${esc(x.id)}</span>${x.shared ? '<span class="tag grn">partagé</span>' : x.mine ? '<span class="tag cy">privé · à vous</span>' : `<span class="tag red">privé · ${esc(x.holderName || '?')}</span>`}${!x.locked && !x.examined && x.ch === S.ch.id ? '<span class="tag amb">non lu</span>' : ''}</div></div>`; }).join('');
    let view = '<div class="lockbox"><div class="big">🗂</div><div>Aucun document pour le moment.</div></div>';
    if (d) {
      if (d.locked) view = `<div class="dv" style="display:flex"><div class="lockbox" style="flex:1;color:#444"><div class="big">🔒</div><b>Document confidentiel</b><div>Détenu par <b>${esc(d.holderName || '?')}</b>${d.ownerSpec !== null ? ' (' + esc(specOf(d.ownerSpec).short) + ')' : ''}.<br>Demandez-lui de le partager dans la messagerie.</div></div></div>`;
      else view = `<div class="dv ${d.kind === 'log' || d.kind === 'table' ? 'lg' : ''}"><div class="cls">${d.shared ? 'DOSSIER COMMUN' : 'CONFIDENTIEL'}</div><h3>${esc(d.title)}</h3><span class="chip">${esc(d.id)} · chapitre ${d.ch}</span>${d.scene ? photoSVG(d.scene) : ''}<pre>${esc(d.body)}</pre>${d.mine && !d.shared && d.ownerSpec !== null ? `<div style="margin-top:16px"><button class="btn red sm" data-share="${d.id}">📎 Partager avec l'équipe</button></div>` : d.mine && !d.shared ? `<div style="margin-top:16px"><button class="btn red sm" data-share="${d.id}">📎 Partager avec l'équipe</button></div>` : ''}</div>`;
    }
    return `<div class="room-h"><h2>Dossiers confidentiels</h2><p>${docs.length} document(s) · les pièces privées doivent être partagées pour que l'équipe les voie.</p></div><div class="docs"><div class="dl">${list}</div>${view}</div>`;
  }

  // ---------------------------------------------------------------- salle 3 : suspects
  function roomSus() {
    const ps = S.persons;
    if (!ps.length) return '<div class="box">Aucune personne à interroger pour le moment.</div>';
    if (!selPerson || !ps.find((p) => p.id === selPerson)) selPerson = ps[0].id;
    const p = ps.find((x) => x.id === selPerson);
    const iAmEnq = hasSpec(1);
    const list = ps.map((x) => `<div class="pc ${x.id === selPerson ? 'on' : ''}" data-person="${x.id}"><span class="av" style="background:hsl(${x.hue} 50% 34%)">${esc(x.name[0])}</span><div><b>${esc(x.name)}</b><small>${esc(x.job)}</small><small>${x.role === 'suspect' ? 'Suspect' : 'Témoin'}</small></div></div>`).join('');
    const ev = S.evidence;
    return `<div class="room-h"><h2>Salle des suspects</h2><p>Interrogez (tous) · confrontez à une preuve partagée (Enquêteur uniquement)</p></div>
      <div class="sus"><div>${list}</div><div class="dos box"><h3>${esc(p.name)}</h3><span class="tag ${p.role === 'suspect' ? 'red' : ''}">${p.role === 'suspect' ? 'suspect' : 'témoin'}</span> <span class="tag">${p.age} ans</span> <span class="tag">${esc(p.job)}</span>
        <dl><dt>Historique</dt><dd>${esc(p.bio)}</dd><dt>Relations</dt><dd>${esc(p.relations)}</dd><dt>Emploi du temps</dt><dd>${esc(p.schedule)}</dd><dt>Motivations</dt><dd>${esc(p.motives)}</dd></dl>
        <div class="sec"><h4>Questions</h4>${p.questions.map((q) => `<div class="q"><button data-ask="${p.id}|${q.id}" ${q.asked || !q.available ? 'disabled' : ''} title="${esc(q.needs)}">${q.asked ? '✔ ' : q.available ? '❓ ' : '🔒 '}${esc(q.q)}</button></div>`).join('')}</div>
        <div class="sec"><h4>Confronter à une preuve ${iAmEnq ? '' : '(réservé à l\'Enquêteur)'}</h4><div class="row"><select data-d="cf_${p.id}" ${iAmEnq ? '' : 'disabled'}><option value="">— choisir une preuve partagée —</option>${ev.map((e) => `<option value="${esc(e.id)}">${e.kind === 'doc' ? '📄' : '🧩'} ${esc(e.id)} · ${esc(e.label)}</option>`).join('')}</select><button class="btn red sm" data-confront="${p.id}" ${iAmEnq ? '' : 'disabled'}>Confronter</button></div></div>
        <div class="sec"><h4>Transcription</h4>${p.log.length ? p.log.map((l) => `<div class="tr ${l.kind === 'confront' ? 'cf' : ''}"><div class="by">${esc(l.byName)}</div><div class="qq">${esc(l.text)}</div><div class="aa">« ${esc(l.answer)} »</div></div>`).join('') : '<div style="color:var(--dim)">Aucun échange pour l\'instant.</div>'}</div></div></div>`;
  }

  // ---------------------------------------------------------------- salle 4 : terminal
  function roomTerm() {
    const t = S.term;
    return `<div class="room-h"><h2>Terminal informatique</h2><p>${hasSpec(0) ? 'Habilitation ANALYSTE : commandes avancées disponibles.' : 'Accès limité : seules certaines commandes sont autorisées.'}</p></div>
      <div class="term" id="term"><div class="o">${esc(t.motd)}</div>${t.log.map((l) => `<div class="c">${esc(t.prompt)} ${esc(l.cmd)}</div><div class="o">${esc(l.out)}</div>`).join('')}</div>
      <div class="term-in"><span>${esc(t.prompt)}</span><input data-d="term_in" id="term_in" autocomplete="off" spellcheck="false" placeholder="help"></div>`;
  }

  // ---------------------------------------------------------------- salle 5 : cryptanalyse
  const CRYPTO_P = ['P1_3', 'P2_3', 'P3_3', 'P4_1', 'P5_3'];
  function roomCrypto() {
    const ops = S.cryptoOps;
    const cp = S.puzzles.filter((p) => CRYPTO_P.includes(p.id));
    const op = drafts.cr_op || 'caesar';
    return `<div class="room-h"><h2>Cryptanalyse</h2><p>${hasSpec(2) ? 'Vous êtes le/la Cryptanalyste de ce chapitre.' : 'Atelier ouvert à tous ; le Cryptanalyste valide les énigmes de chiffrement.'}</p></div>
      <div class="grid2"><div class="box tool"><div class="sec"><h4>Atelier de déchiffrement</h4>
        <label class="l">Méthode</label><select data-d="cr_op" id="cr_op">${ops.map((o) => `<option value="${o.id}" ${o.id === op ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>
        <label class="l">Texte</label><textarea data-d="cr_text" placeholder="Collez le message ici"></textarea>
        <label class="l">Clé (si nécessaire : nombre ou mot-clé)</label><input data-d="cr_key" placeholder="ex. 3 ou MOTCLE" autocomplete="off">
        <div class="row" style="margin:12px 0"><button class="btn red sm" data-cr="dec">Déchiffrer / décoder</button><button class="btn sm" data-cr="enc">Chiffrer / encoder</button></div>
        <label class="l">Résultat</label><div class="out" id="cr_out">${esc(drafts.cr_out || '')}</div>
        <p style="font-size:12px;color:var(--mute);margin-top:8px">Astuce : certains messages demandent plusieurs opérations à la suite. Recopiez le résultat dans le champ Texte.</p></div></div>
        <div><div class="sec"><h4>Énigmes de chiffrement</h4>${cp.length ? cp.map(puzzleHTML).join('') : '<div class="box" style="color:var(--dim)">Aucune énigme de chiffrement dans ce chapitre.</div>'}</div></div></div>`;
  }

  // ---------------------------------------------------------------- salle 6 : chronologie
  function roomTime() {
    return `<div class="room-h"><h2>Chronologie</h2><p>Frise commune synchronisée · ${hasSpec(3) ? 'à vous de la tenir à jour (Coordinateur)' : 'proposez des événements, le Coordinateur les organise'}</p></div>
      <div class="box" style="margin-bottom:18px"><div class="grid3"><div><label class="l">Date / heure (AAAA-MM-JJ HH:MM)</label><input data-d="tl_w" placeholder="2029-03-12 02:35"></div><div><label class="l">Événement</label><input data-d="tl_l" placeholder="Première connexion malveillante"></div><div><label class="l">Source (document, fait…)</label><input data-d="tl_s" placeholder="D02 + dérive"></div></div><button class="btn red sm" style="margin-top:12px" data-act="tladd">+ Ajouter à la chronologie</button></div>
      <div class="tl">${S.timeline.length ? S.timeline.map((e) => `<div class="tle"><div class="w">${esc(e.when)}</div><div>${esc(e.label)}</div><div class="row" style="justify-content:space-between"><span class="chip">${e.src ? 'source : ' + esc(e.src) + ' · ' : ''}ajouté par ${esc(pname(e.by))}</span><button class="btn sm ghost" data-tldel="${e.id}">✕</button></div></div>`).join('') : '<div style="color:var(--dim)">La chronologie est vide.</div>'}</div>`;
  }

  // ---------------------------------------------------------------- salle 7 : tableau de preuves
  function roomBoard() {
    const nodes = S.board.nodes, links = S.board.links;
    const opts = { doc: S.evidence.filter((e) => e.kind === 'doc'), fact: S.evidence.filter((e) => e.kind === 'fact'), person: S.persons.map((p) => ({ id: p.id, label: p.name })), hypo: S.hypotheses.map((h) => ({ id: h.id, label: h.text.slice(0, 60) })) };
    const kind = drafts.bd_kind || 'doc';
    return `<div class="room-h"><h2>Tableau de preuves</h2><p>Partagé en temps réel · glissez les éléments, reliez-les, marquez les contradictions</p></div>
      <div class="bt"><select data-d="bd_kind" id="bd_kind"><option value="doc">Document partagé</option><option value="fact">Fait établi</option><option value="person">Personne</option><option value="hypo">Hypothèse</option><option value="note">Note libre</option></select>
        ${kind === 'note' ? '<input data-d="bd_note" placeholder="Texte de la note">' : `<select data-d="bd_ref">${(opts[kind] || []).map((o) => `<option value="${esc(o.id)}">${esc(o.id.length < 6 ? o.id + ' · ' : '')}${esc(o.label)}</option>`).join('')}</select>`}
        <button class="btn red sm" data-act="bdadd">+ Ajouter</button><span style="width:14px"></span>
        <select data-d="bd_lk" style="min-width:150px"><option value="link">Lien</option><option value="contradiction">⚡ Contradiction</option><option value="confirm">✔ Confirmation</option></select><input data-d="bd_ll" placeholder="Légende du lien" style="min-width:150px">
        <button class="btn sm ${linkMode ? 'red' : ''}" data-act="bdlink">${linkMode ? (linkMode.a ? 'Cliquez le 2e élément…' : 'Cliquez le 1er élément…') : '🔗 Relier deux éléments'}</button></div>
      <div class="bw"><div class="bc" id="bc"><svg width="1800" height="1100" id="bsvg">${linksSVG(nodes, links)}</svg>${nodes.map(nodeHTML).join('')}</div></div>`;
  }
  const KL = { doc: 'Document', fact: 'Fait établi', person: 'Personne', hypo: 'Hypothèse', note: 'Note' };
  function nodeHTML(n) { return `<div class="bn ${n.kind} ${linkMode && linkMode.a === n.id ? 'pick' : ''}" data-node="${n.id}" style="left:${n.x}px;top:${n.y}px"><span class="x" data-nodedel="${n.id}">✕</span><div class="k">${KL[n.kind]}</div>${esc(n.label)}</div>`; }
  function linksSVG(nodes, links) {
    return links.map((l) => { const a = nodes.find((n) => n.id === l.a), b = nodes.find((n) => n.id === l.b); if (!a || !b) return ''; const x1 = a.x + 88, y1 = a.y + 28, x2 = b.x + 88, y2 = b.y + 28; const col = l.kind === 'contradiction' ? '#e5484d' : l.kind === 'confirm' ? '#3ddc97' : '#5ec8ff';
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="2" ${l.kind === 'contradiction' ? 'stroke-dasharray="7 5"' : ''}/>${l.label ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 5}" fill="${col}" font-size="11" text-anchor="middle" font-family="monospace">${esc(l.label)}</text>` : ''}<g style="pointer-events:all;cursor:pointer" data-linkdel="${l.id}"><circle cx="${(x1 + x2) / 2}" cy="${(y1 + y2) / 2 + 8}" r="7" fill="#0a0f18" stroke="${col}"/><text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 + 12}" fill="${col}" font-size="10" text-anchor="middle">✕</text></g>`; }).join('');
  }
  function renderBoardOnly() { const bc = document.getElementById('bc'); if (!bc) return; document.getElementById('bsvg').innerHTML = linksSVG(S.board.nodes, S.board.links); bc.querySelectorAll('.bn').forEach((e) => e.remove()); bc.insertAdjacentHTML('beforeend', S.board.nodes.map(nodeHTML).join('')); bindBoard(); }
  function bindBoard() {
    const bc = document.getElementById('bc'); if (!bc) return;
    bc.querySelectorAll('.bn').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        if (e.target.dataset.nodedel) return;
        const id = el.dataset.node;
        if (linkMode) { e.preventDefault(); if (!linkMode.a) { linkMode.a = id; renderBoardOnly(); } else if (linkMode.a !== id) { const a = linkMode.a; linkMode = null; emit('zero:board-link', { a, b: id, label: drafts.bd_ll || '', kind: drafts.bd_lk || 'link' }).then((r) => { if (!r.ok) toast(r.error, 'err'); render(); }); } return; }
        dragging = true; el.setPointerCapture(e.pointerId); el.classList.add('dragging');
        const n = S.board.nodes.find((q) => q.id === id), sx = e.clientX, sy = e.clientY, ox = n.x, oy = n.y; let last = 0;
        const mv = (ev) => { n.x = Math.max(0, ox + ev.clientX - sx); n.y = Math.max(0, oy + ev.clientY - sy); el.style.left = n.x + 'px'; el.style.top = n.y + 'px'; document.getElementById('bsvg').innerHTML = linksSVG(S.board.nodes, S.board.links); if (Date.now() - last > 90) { last = Date.now(); socket.emit('zero:board-move', { id, x: n.x, y: n.y }, () => {}); } };
        const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.classList.remove('dragging'); dragging = false; socket.emit('zero:board-move', { id, x: n.x, y: n.y }, () => {}); bindBoard(); };
        el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
      });
      el.addEventListener('dblclick', () => { const n = S.board.nodes.find((q) => q.id === el.dataset.node); if (n && n.kind === 'note') { const t = prompt('Modifier la note', n.label); if (t) emit('zero:board-edit', { id: n.id, label: t }); } });
    });
  }

  // ---------------------------------------------------------------- salle 8 : messagerie + hypothèses
  function roomChat() {
    seenChat = Date.now();
    const msgs = S.chat.map((m) => {
      if (m.kind === 'system') return `<div class="m sys">${esc(m.text)}${m.docId ? ` <a data-opendoc="${m.docId}">ouvrir</a>` : ''}</div>`;
      return `<div class="m ${m.by === S.me ? 'me' : ''}"><div class="n">${esc(m.name)}</div>${esc(m.text)}</div>`;
    }).join('');
    const hy = S.hypotheses.filter((h) => h.ch === S.ch.id).concat(S.hypotheses.filter((h) => h.ch !== S.ch.id).slice(-3));
    return `<div class="room-h"><h2>Messagerie</h2><p>Canal sécurisé de l'équipe · hypothèses collectives</p></div>
      <div class="chat"><div class="cl"><div class="msgs">${msgs}</div><div class="row" style="margin-top:10px;flex-wrap:nowrap"><input data-d="chat_in" id="chat_in" maxlength="500" placeholder="Partagez vos découvertes…" autocomplete="off"><button class="btn red" data-act="send">Envoyer</button></div></div>
        <div><div class="sec"><h4>Hypothèses</h4>${hy.length ? hy.map((h) => `<div class="hy"><div style="color:var(--dim);font-size:11px" class="mono">CH.${h.ch} · ${esc(pname(h.by))}</div>${esc(h.text)}<div class="row" style="margin-top:6px"><button class="btn sm ${h.support.includes(S.me) ? 'red' : 'ghost'}" data-sup="${h.id}">👍 ${h.support.length}</button></div></div>`).join('') : '<div style="color:var(--dim);font-size:13px">Aucune hypothèse. Chacun doit en proposer une par chapitre.</div>'}</div>
        <textarea data-d="hy_in" maxlength="300" placeholder="Ma théorie : …" style="min-height:70px"></textarea><button class="btn red sm" style="margin-top:8px" data-act="hypo">💡 Proposer l'hypothèse</button></div></div>`;
  }

  // ---------------------------------------------------------------- salle 9 : notes
  let noteTimer = null;
  function roomNotes() {
    if (drafts.notes === undefined) drafts.notes = S.notes;
    return `<div class="room-h"><h2>Notes personnelles</h2><p>Visibles uniquement par vous · sauvegardées automatiquement sur le serveur</p></div><textarea data-d="notes" id="notes" style="min-height:60vh;font-family:var(--mono);font-size:14px;line-height:1.6" placeholder="Vos déductions, vos pistes, vos doutes…"></textarea><div class="chip" style="margin-top:8px" id="notesSaved">Enregistré</div>`;
  }

  // ---------------------------------------------------------------- salle 10 : briefing (décision, débrief, rapport)
  function roomBrief() {
    const ch = S.ch; let html = `<div class="room-h"><h2>Salle de briefing</h2><p>Chapitre ${ch.id} — ${esc(ch.title)}</p></div>`;
    html += `<div class="sec"><h4>Briefing</h4><div class="box intro">${ch.intro.map((t) => `<p>${esc(t)}</p>`).join('')}<button class="btn sm ghost" data-act="replay">▶ Revoir l'introduction</button></div></div>`;
    if (S.report) return html + reportHTML();
    const d = S.decision;
    if (d) {
      let inner = '';
      if (d.pending) inner = '<div style="color:var(--dim)">🔒 Le vote s\'ouvrira quand toutes les énigmes du chapitre seront résolues.</div>';
      else if (d.resolved) inner = `<div class="res"><b>Décision adoptée :</b> ${esc(d.options.find((o) => o.id === d.resolved.opt).label)}<br>${esc(d.resolved.text)}</div>`;
      else {
        const voted = d.voted.includes(S.me);
        inner = `<p style="margin-bottom:12px">${esc(d.question)}</p><p class="chip" style="margin-bottom:10px">Tour ${d.round} · ${d.voted.length}/${d.needed.length} ont voté : ${d.needed.map((id) => `${d.voted.includes(id) ? '✔' : '○'} ${esc(pname(id))}`).join(' · ')}</p>
          ${d.options.map((o) => `<label class="vopt ${d.myVote === o.id || drafts.vote === o.id ? 'sel' : ''}"><input type="radio" name="vote" value="${esc(o.id)}" data-d="vote" ${voted ? 'disabled' : ''}><span>${esc(o.label)}</span></label>`).join('')}
          <button class="btn red" data-act="vote" ${voted ? 'disabled' : ''}>${voted ? 'Vote enregistré — en attente des autres' : 'Voter'}</button>${d.round > 1 ? '<p class="chip" style="margin-top:8px">⚖ Égalité au tour précédent : discutez avant de revoter.</p>' : ''}`;
      }
      html += `<div class="sec"><h4>Décision collective — ${esc(d.title)}</h4><div class="box ${d.open ? 'hot' : ''}">${inner}</div></div>`;
    }
    if (S.debrief) {
      const rd = S.debrief.ready.includes(S.me);
      html += `<div class="sec"><h4>Débriefing</h4><div class="box done intro">${S.debrief.text.map((t) => `<p>${esc(t)}</p>`).join('')}<p class="chip">Prêts : ${S.debrief.needed.map((id) => `${S.debrief.ready.includes(id) ? '✔' : '○'} ${esc(pname(id))}`).join(' · ')}</p><button class="btn red" data-act="ready" ${rd ? 'disabled' : ''}>${rd ? 'En attente des autres…' : 'Prêt pour le chapitre suivant →'}</button></div></div>`;
    }
    return html;
  }
  function reportHTML() {
    const R = S.report;
    const qs = R.questions.map((q) => {
      let ctl = '';
      if (q.type === 'choice') ctl = q.options.map((o) => `<label class="opt ${q.value === o.id ? 'sel' : ''}"><input type="radio" name="rq_${q.id}" value="${esc(o.id)}" data-rq="${q.id}" ${q.canEdit ? '' : 'disabled'} ${q.value === o.id ? 'checked' : ''}><span>${esc(o.label)}</span></label>`).join('');
      else ctl = q.options.map((o) => `<label class="opt ${(q.value || []).includes(o.id) ? 'sel' : ''}"><input type="checkbox" value="${esc(o.id)}" data-rqm="${q.id}" ${q.canEdit ? '' : 'disabled'} ${(q.value || []).includes(o.id) ? 'checked' : ''}><span>${esc(o.label)}</span></label>`).join('');
      return `<div class="box rq"><div class="row" style="justify-content:space-between"><b style="font-family:var(--head);font-size:18px">${esc(q.title)}</b><span class="own">${q.canEdit ? '✍ à vous de rédiger' : 'section confiée à ' + esc(q.ownerName)}</span></div>${ctl}</div>`;
    }).join('');
    const evid = S.evidence.map((e) => `<label class="opt"><input type="checkbox" value="${esc(e.id)}" data-ev="1" ${R.canEditEvidence ? '' : 'disabled'} ${R.evidence.includes(e.id) ? 'checked' : ''}><span><span class="tag ${e.kind === 'doc' ? 'cy' : 'grn'}">${esc(e.id)}</span> ${esc(e.label)}</span></label>`).join('');
    const signed = R.ready.includes(S.me);
    return `<div class="sec"><h4>Rapport d'enquête collectif</h4><p style="color:var(--dim);margin-bottom:12px;font-size:13.5px">Chaque section est confiée à un enquêteur ; les autres relisent et contestent dans la messagerie. Le rapport est signé à l'unanimité.</p>${qs}
      <div class="box rq"><div class="row" style="justify-content:space-between"><b style="font-family:var(--head);font-size:18px">7. Quelles preuves démontrent la théorie ? (${R.evidence.length}/${R.evidenceMax})</b><span class="own">${R.canEditEvidence ? '✍ à vous (Coordinateur)' : 'sélection confiée à ' + esc(R.evidenceOwner)}</span></div><p style="color:var(--dim);font-size:12.5px;margin:6px 0">Joignez les preuves les plus solides (au moins 3). Les pièces sans rapport font perdre des points.</p>${evid}</div>
      <div class="row"><button class="btn red" data-act="sign" ${signed || R.locked ? 'disabled' : ''}>${signed ? 'Signé — en attente des autres' : '✍ Signer le rapport'}</button><span class="chip">Signatures : ${R.needed.map((id) => `${R.ready.includes(id) ? '✔' : '○'} ${esc(pname(id))}`).join(' · ')}</span></div></div>`;
  }

  // ---------------------------------------------------------------- cinématique & fin de partie
  function cinematic() {
    if (!S || S.phase !== 'playing' || S.ch.status === 'finished') return;
    const key = S.code + '_' + S.ch.id; if (localStorage.getItem('zero_cin_' + key) || document.querySelector('.cin') || lastAnim === key) return;
    lastAnim = key;
    const el = document.createElement('div'); el.className = 'cin';
    el.innerHTML = `<div class="in"><div class="k">CHAPITRE ${S.ch.id} / ${S.meta.chapterCount}</div><h1>${esc(S.ch.title)}</h1><h2>${esc(S.ch.subtitle)}</h2>${S.ch.intro.map((t, i) => `<p style="animation-delay:${0.6 + i * 1.4}s">${esc(t)}</p>`).join('')}<div style="margin-top:22px;opacity:0;animation:fadeUp .8s ${0.8 + S.ch.intro.length * 1.4}s forwards"><div class="chip" style="margin-bottom:12px">Votre spécialité ce chapitre : ${esc(myRolesTxt())}</div><button class="btn red" id="cin-go">Ouvrir le dossier →</button></div></div>`;
    document.body.appendChild(el);
    document.getElementById('cin-go').onclick = () => { localStorage.setItem('zero_cin_' + key, '1'); el.remove(); };
  }
  function resultOverlay() {
    if (!S.result || document.querySelector('.cin.res-end')) return;
    const r = S.result, e = r.ending;
    const el = document.createElement('div'); el.className = 'cin res-end'; el.style.alignItems = 'flex-start';
    el.innerHTML = `<div class="end ${e.tone}" style="margin:20px auto"><div class="k chip">AFFAIRE 001 — DOSSIER CLOS</div><h1>${esc(e.title)}</h1>${e.text.map((t) => `<p style="margin:12px 0;color:#c3cfe3;font-size:16px">${esc(t)}</p>`).join('')}
      <div class="row" style="margin:20px 0;gap:30px"><div><div class="chip">SCORE FINAL</div><div class="sc">${r.score}</div></div><div><div class="chip">RANG</div><div class="sc" style="color:var(--red2)">${r.rank}</div><div class="chip">${esc(r.rankName)}</div></div><div class="chip">Indices utilisés : ${r.hintsUsed}<br>Pénalités : −${r.stats.hintPenalty + r.stats.wrongPenalty} pts<br>Qualité du rapport : ${r.stats.reportPct} %</div></div>
      <table class="prog"><tr><th>Section</th><th>Résultat</th><th>Preuves pertinentes</th><th>Points</th></tr>${r.rows.map((x) => `<tr><td>${esc(x.title)}</td><td>${x.ok ? '<span class="ck">✔ correct</span>' : '<span style="color:var(--red2)">✗ incorrect</span>'}</td><td>${x.hits}</td><td>${x.pts}/${x.max}</td></tr>`).join('')}</table>
      <div class="row" style="margin-top:20px"><button class="btn" onclick="this.closest('.cin').remove()">Consulter le dossier</button><button class="btn red" data-act="quit">Quitter l'enquête</button><a class="btn ghost" href="/">La Team Skelly</a></div></div>`;
    document.body.appendChild(el); el.querySelector('[data-act=quit]').onclick = () => { clearSession(); location.href = '/zero.html'; };
  }

  // ---------------------------------------------------------------- actions (délégation d'événements)
  function bindActions() {
    $app.querySelectorAll('[data-room]').forEach((b) => b.onclick = () => { room = b.dataset.room; if (room === 'chat') seenChat = Date.now(); render(); });
    $app.querySelectorAll('[data-act]').forEach((b) => b.onclick = (e) => action(b.dataset.act, b, e));
    $app.querySelectorAll('[data-doc]').forEach((b) => b.onclick = async () => { selDoc = b.dataset.doc; render(); const d = S.docs.find((x) => x.id === selDoc); if (d && !d.locked && !d.examined && d.ch === S.ch.id) emit('zero:open-doc', { docId: selDoc }); });
    $app.querySelectorAll('[data-share]').forEach((b) => b.onclick = async () => { const r = await emit('zero:share', { docId: b.dataset.share }); toast(r.ok ? 'Document partagé avec l\'équipe.' : r.error, r.ok ? 'ok' : 'err'); });
    $app.querySelectorAll('[data-opendoc]').forEach((b) => b.onclick = () => { selDoc = b.dataset.opendoc; room = 'docs'; render(); emit('zero:open-doc', { docId: selDoc }); });
    $app.querySelectorAll('[data-person]').forEach((b) => b.onclick = () => { selPerson = b.dataset.person; render(); });
    $app.querySelectorAll('[data-ask]').forEach((b) => b.onclick = async () => { const [person, qid] = b.dataset.ask.split('|'); const r = await emit('zero:ask', { person, qid }); if (!r.ok) toast(r.error, 'err'); });
    $app.querySelectorAll('[data-confront]').forEach((b) => b.onclick = async () => { const person = b.dataset.confront; const ev = drafts['cf_' + person]; if (!ev) return toast('Choisissez une preuve partagée.', 'err'); const r = await emit('zero:confront', { person, evidence: ev }); if (!r.ok) toast(r.error, 'err'); });
    $app.querySelectorAll('[data-sub]').forEach((b) => b.onclick = async () => { const p = S.puzzles.find((x) => x.id === b.dataset.sub); const a = puzzleAnswer(p); if (a === undefined || a === '' || (Array.isArray(a) && !a.length && p.type === 'multi')) return toast('Saisissez une réponse.', 'err'); b.disabled = true; const r = await emit('zero:submit', { puzzleId: p.id, answer: a }); if (!r.ok) toast(r.error, 'err'); else if (r.correct) { toast('✔ Réponse exacte !', 'ok'); } else toast(r.message, 'err'); render(); });
    $app.querySelectorAll('[data-hint]').forEach((b) => b.onclick = async () => { if (!confirm('Un indice réduit le score de l\'équipe. Continuer ?')) return; const r = await emit('zero:hint', { puzzleId: b.dataset.hint }); if (!r.ok) toast(r.error, 'err'); });
    $app.querySelectorAll('[data-mv]').forEach((b) => b.onclick = () => { const [id, i, d] = b.dataset.mv.split('|'); const p = S.puzzles.find((x) => x.id === id); const ids = (drafts['o_' + id] && drafts['o_' + id].length === p.items.length) ? drafts['o_' + id].slice() : p.items.map((x) => x.id); const a = +i, c = a + +d; [ids[a], ids[c]] = [ids[c], ids[a]]; drafts['o_' + id] = ids; render(); });
    $app.querySelectorAll('[data-cr]').forEach((b) => b.onclick = async () => { const r = await emit('zero:crypto', { op: drafts.cr_op || 'caesar', text: drafts.cr_text || '', key: drafts.cr_key || '', mode: b.dataset.cr }); if (r.ok) { drafts.cr_out = r.out; document.getElementById('cr_out').textContent = r.out; } else toast(r.error, 'err'); });
    $app.querySelectorAll('[data-sup]').forEach((b) => b.onclick = () => emit('zero:hypo-support', { id: b.dataset.sup }));
    $app.querySelectorAll('[data-tldel]').forEach((b) => b.onclick = () => emit('zero:tl-del', { id: b.dataset.tldel }));
    $app.querySelectorAll('[data-nodedel]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); emit('zero:board-del', { id: b.dataset.nodedel }); });
    $app.querySelectorAll('[data-linkdel]').forEach((b) => b.onclick = () => emit('zero:board-del', { id: b.dataset.linkdel, link: true }));
    $app.querySelectorAll('[data-rq]').forEach((b) => b.onchange = async () => { const r = await emit('zero:report-set', { qid: b.dataset.rq, value: b.value }); if (!r.ok) toast(r.error, 'err'); });
    $app.querySelectorAll('[data-rqm]').forEach((b) => b.onchange = async () => { const vals = [...$app.querySelectorAll(`[data-rqm="${b.dataset.rqm}"]:checked`)].map((x) => x.value); const r = await emit('zero:report-set', { qid: b.dataset.rqm, value: vals }); if (!r.ok) toast(r.error, 'err'); });
    $app.querySelectorAll('[data-ev]').forEach((b) => b.onchange = async () => { const ids = [...$app.querySelectorAll('[data-ev]:checked')].map((x) => x.value); const r = await emit('zero:report-evidence', { ids }); if (!r.ok) { toast(r.error, 'err'); render(); } });
    const ti = document.getElementById('term_in');
    if (ti) ti.onkeydown = async (e) => {
      if (e.key === 'Enter') { const cmd = ti.value.trim(); if (!cmd) return; if (cmd === 'clear') { S.term.log = []; drafts.term_in = ''; return render(); } termHist.push(cmd); termIdx = termHist.length; drafts.term_in = ''; ti.value = ''; const r = await emit('zero:term', { cmd }); if (!r.ok) toast(r.error, 'err'); ti.focus(); }
      else if (e.key === 'ArrowUp') { if (termIdx > 0) { termIdx--; ti.value = termHist[termIdx]; drafts.term_in = ti.value; } e.preventDefault(); }
      else if (e.key === 'ArrowDown') { if (termIdx < termHist.length - 1) { termIdx++; ti.value = termHist[termIdx]; } else { termIdx = termHist.length; ti.value = ''; } drafts.term_in = ti.value; e.preventDefault(); }
    };
    const ci = document.getElementById('chat_in'); if (ci) ci.onkeydown = (e) => { if (e.key === 'Enter') action('send'); };
    const hi = document.getElementById('home_name');
    const ns = document.getElementById('notes'); if (ns) ns.addEventListener('input', () => { clearTimeout(noteTimer); document.getElementById('notesSaved').textContent = 'Enregistrement…'; noteTimer = setTimeout(() => { socket.emit('zero:note', { text: ns.value }, () => {}); const e = document.getElementById('notesSaved'); if (e) e.textContent = 'Enregistré'; }, 600); });
    const bk = document.getElementById('bd_kind'); if (bk) { bk.value = drafts.bd_kind || 'doc'; bk.addEventListener('change', () => render()); }
    const co = document.getElementById('cr_op'); if (co) co.addEventListener('change', () => { drafts.cr_op = co.value; });
    $app.querySelectorAll('input[type=radio][name=vote]').forEach((r) => r.addEventListener('change', () => { drafts.vote = r.value; $app.querySelectorAll('.vopt').forEach((v) => v.classList.toggle('sel', v.querySelector('input').checked)); }));
  }
  async function action(a) {
    if (a === 'rules') return rulesModal();
    if (a === 'create' || a === 'join') {
      const name = (drafts.h_name || '').trim(); if (!name) { pendingErr = 'Choisissez un pseudo.'; return render(); }
      const r = a === 'create' ? await emit('zero:create', { name }) : await emit('zero:join', { code: (drafts.h_code || '').trim(), name });
      if (!r.ok) { pendingErr = r.error; return render(); } pendingErr = ''; saveSession(r.code, r.token); return;
    }
    if (a === 'resume') { const ok = await tryResume(); if (!ok) { pendingErr = 'Cette enquête n\'est plus disponible.'; render(); } return; }
    if (a === 'copylink') { const url = location.origin + '/zero.html?code=' + S.code; navigator.clipboard && navigator.clipboard.writeText(url); return toast('Lien copié : ' + url, 'ok'); }
    if (a === 'start') { const r = await emit('zero:start'); if (!r.ok) { pendingErr = r.error; render(); } return; }
    if (a === 'leave') { await emit('zero:leave-lobby'); clearSession(); S = null; screen = 'home'; return render(); }
    if (a === 'send') { const t = (drafts.chat_in || '').trim(); if (!t) return; drafts.chat_in = ''; const r = await emit('zero:chat', { text: t }); if (!r.ok) toast(r.error, 'err'); return; }
    if (a === 'hypo') { const t = (drafts.hy_in || '').trim(); const r = await emit('zero:hypo', { text: t }); if (!r.ok) return toast(r.error, 'err'); drafts.hy_in = ''; return toast('Hypothèse enregistrée.', 'ok'); }
    if (a === 'tladd') { const r = await emit('zero:tl-add', { when: drafts.tl_w, label: drafts.tl_l, src: drafts.tl_s }); if (!r.ok) return toast(r.error, 'err'); drafts.tl_w = drafts.tl_l = drafts.tl_s = ''; return render(); }
    if (a === 'bdadd') { const kind = drafts.bd_kind || 'doc'; const n = S.board.nodes.length; const r = await emit('zero:board-add', { kind, ref: drafts.bd_ref || (kind === 'person' && S.persons[0] && S.persons[0].id) || null, label: drafts.bd_note || '', x: 40 + (n % 6) * 200, y: 40 + Math.floor(n / 6) * 120 }); if (!r.ok) toast(r.error, 'err'); else drafts.bd_note = ''; return; }
    if (a === 'bdlink') { linkMode = linkMode ? null : { a: null }; return render(); }
    if (a === 'vote') { if (!drafts.vote) return toast('Choisissez une option.', 'err'); const r = await emit('zero:vote', { option: drafts.vote }); if (!r.ok) toast(r.error, 'err'); return; }
    if (a === 'ready') { const r = await emit('zero:ready'); if (!r.ok) toast(r.error, 'err'); return; }
    if (a === 'sign') { const r = await emit('zero:report-ready'); if (!r.ok) toast(r.error, 'err'); return; }
    if (a === 'replay') { localStorage.removeItem('zero_cin_' + S.code + '_' + S.ch.id); lastAnim = ''; return cinematic(); }
  }

  // notifications légères : nouvelle énigme résolue / message
  let lastSys = 0;
  socket.on('zero:state', (st) => { if (!st.chat) return; const sys = st.chat.filter((m) => m.kind === 'system' && m.t > lastSys); if (lastSys && sys.length) sys.slice(-2).forEach((m) => { if (/^(✔|🗳|⚖|✅|⚠)/.test(m.text)) toast(m.text); }); if (st.chat.length) lastSys = st.chat[st.chat.length - 1].t; });

  render();
  if (localStorage.getItem(SKEY)) tryResume();
})();
