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
      cinematic(); debriefCinematic(); resultOverlay();
    }
    restoreFocus(f);
  }

  // ---------------------------------------------------------------- accueil

  // ---------------------------------------------------------------- salon

  // ---------------------------------------------------------------- structure du jeu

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
      body = `${inp}${who}<div class="row" style="margin-top:10px">${p.canSubmit ? `<button class="btn red sm" data-sub="${p.id}">Valider la réponse</button>` : ''}${p.hintsUsed < 3 ? `<button class="btn sm ghost" data-hint="${p.id}">Indice ${p.hintsUsed + 1}/3 (${S.tutorial ? 'gratuit' : '−' + [30, 60, 100][p.hintsUsed] + ' pts'})</button>` : ''}${p.attempts ? `<span class="chip">${p.attempts} tentative(s)</span>` : ''}</div>`;
    }
    const hints = (p.hints || []).map((h, i) => `<div class="hint">Indice ${i + 1} : ${esc(h)}</div>`).join('');
    return `<div class="box puz ${p.solved ? 'done' : p.locked ? '' : 'hot'}"><div class="hd"><b>${esc(p.title)}</b><span class="tag" style="color:${lead.color};border-color:${lead.color}66">${lead.icon} ${esc(lead.short)} · ${esc(p.leadName)}</span>${p.solved ? '<span class="tag grn">résolue</span>' : ''}</div>
      <div class="st">${esc(p.statement)}</div>${p.help && !p.solved && !p.locked ? `<div class="howto">💡 ${esc(p.help)}</div>` : ''}${p.needs && !p.solved ? `<div class="needs"><b>Pièces nécessaires :</b> ${esc(p.needs)}</div>` : ''}${body}${p.solved ? '' : hints}</div>`;
  }
  function puzzleAnswer(p) {
    if (p.type === 'text' || p.type === 'choice') return drafts['a_' + p.id];
    if (p.type === 'multi') return drafts['a_' + p.id] || [];
    if (p.type === 'order') return drafts['o_' + p.id] || p.items.map((i) => i.id);
  }

  // ---------------------------------------------------------------- salle 1 : tableau de bord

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

  // ---------------------------------------------------------------- salle 3 : suspects

  // ---------------------------------------------------------------- salle 4 : terminal

  // ---------------------------------------------------------------- salle 5 : cryptanalyse
  const CRYPTO_P = ['P1_3', 'P2_3', 'P3_3', 'P4_1', 'P5_3'];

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

  // ================================================================ NOUVELLE INTERFACE (v2)
  const IC = {
    home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>', folder: '<path d="M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.6c2.6 0 4.5 1.7 4.5 4.4"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 10l3 2-3 2M12 15h5"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', pin: '<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    note: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>', brief: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.7-1.5 1.2-1.5 2.5M12 17.5v.01"/>', exit: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    skull: '<path d="M12 3a8 8 0 00-5 14v3h3v-2h4v2h3v-3a8 8 0 00-5-14z"/><circle cx="9" cy="11" r="1.6"/><circle cx="15" cy="11" r="1.6"/>', book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>', play: '<path d="M7 4l13 8-13 8z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/>',
    tool: '<path d="M14 6a4 4 0 105 5l-9 9-3-3 9-9"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  };
  const ic = (n) => `<svg class="i" viewBox="0 0 24 24">${IC[n] || ''}</svg>`;
  const EMBLEM = '<svg class="em" viewBox="0 0 64 64"><path d="M32 5L59 56H5z" fill="none" stroke="#cdd6e4" stroke-width="3.4" stroke-linejoin="round"/><path d="M32 5v19M19 46l13-22 13 22z" fill="none" stroke="#cf343b" stroke-width="3.2" stroke-linejoin="round"/><circle cx="32" cy="38" r="2.6" fill="#cf343b"/></svg>';
  const SPEC_ICON = ['terminal', 'search', 'lock', 'folder'];
  const ROOMS = [['dash', 'home', "Tableau d'enquête"], ['docs', 'folder', 'Dossiers'], ['sus', 'users', 'Salle des suspects'], ['term', 'terminal', 'Terminal'], ['crypto', 'lock', 'Cryptanalyse'], ['time', 'clock', 'Chronologie'], ['board', 'pin', 'Tableau de preuves'], ['chat', 'chat', 'Messagerie'], ['notes', 'note', 'Notes personnelles'], ['brief', 'brief', 'Salle de briefing']];
  let homeMode = 'menu';

  // ---------- portraits dessinés (photos d'identité de dossier)
  // Les photos viennent de /images/zero/suspects/<fichier>.jpg (voir le README de ce dossier). Repli automatique si absente.
  function portrait(id) {
    const f = (S && S.meta.photos && S.meta.photos[id]) || id;
    return `<img src="/images/zero/suspects/${esc(f)}.jpg" alt="" loading="lazy" draggable="false" onerror="this.onerror=null;this.src='/images/zero/suspects/_default.jpg'">`;
  }
  function zeroPortrait() {
    return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="zb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b323d"/><stop offset="1" stop-color="#0a0d13"/></linearGradient></defs><rect width="100" height="100" fill="url(#zb)"/><path d="M14 100Q10 48 50 16Q90 48 86 100Z" fill="#0a0c11" stroke="#1d2633" stroke-width="1.2"/><ellipse cx="50" cy="50" rx="19" ry="24" fill="#020304"/><text x="50" y="62" fill="#e6ecf5" font-size="30" font-family="Rajdhani,sans-serif" font-weight="700" text-anchor="middle">?</text></svg>';
  }
  function mysteryPortrait() { return '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#39414d"/><circle cx="50" cy="40" r="17" fill="#232a34"/><path d="M12 100Q16 72 40 68L60 68Q84 72 88 100Z" fill="#232a34"/><text x="50" y="50" fill="#8b97a8" font-size="26" font-family="Rajdhani" font-weight="700" text-anchor="middle">?</text></svg>'; }

  // ---------- scène nocturne de l'accueil
  function nightScene() {
    let r = 4242; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    let win = '';
    for (let y = 0; y < 13; y++) for (let x = 0; x < 17; x++) { const lit = R() < .34; win += `<rect x="${905 + x * 33}" y="${278 + y * 31}" width="21" height="16" fill="${lit ? (R() < .75 ? '#d9b86e' : '#86b4e0') : '#0d1828'}" opacity="${lit ? .6 : .95}"/>`; }
    const ag = (x, h, sk, hood) => { const t = 860 - h; return `<g transform="translate(${x},0)"><path d="M-36 ${t + 78}Q-36 ${t + 38} -15 ${t + 32}L15 ${t + 32}Q36 ${t + 38} 36 ${t + 78}L32 ${t + 150}L23 ${t + 150}L21 860L4 860L3 ${t + 125}L-3 ${t + 125}L-4 860L-21 860L-23 ${t + 150}L-32 ${t + 150}Z" fill="#070a10" stroke="#2c3e5c" stroke-width="1.3"/><circle cx="0" cy="${t + 12}" r="15" fill="#070a10" stroke="#2c3e5c" stroke-width="1.2"/>${hood ? `<path d="M-19 ${t + 16}Q0 ${t - 14} 19 ${t + 16}Q0 ${t + 36} -19 ${t + 16}Z" fill="#070a10" stroke="#2c3e5c" stroke-width="1"/>` : ''}${sk ? `<text x="0" y="${t + 84}" fill="#aab9d0" font-size="11" letter-spacing="2.5" text-anchor="middle" opacity=".7" font-family="Rajdhani,sans-serif" font-weight="700">SKELLY</text>` : ''}</g>`; };
    let trees = ''; for (let i = 0; i < 26; i++) { const x = i < 13 ? R() * 520 : 1250 + R() * 400, y = 560 + R() * 170, rr = 40 + R() * 70; trees += `<circle cx="${x}" cy="${y}" r="${rr}" fill="#050a10"/>`; }
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04070d"/><stop offset=".7" stop-color="#0e1b2e"/><stop offset="1" stop-color="#16263b"/></linearGradient><radialGradient id="moon"><stop offset="0" stop-color="#cfe0ff" stop-opacity=".55"/><stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/></radialGradient><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1626"/><stop offset="1" stop-color="#03060b"/></linearGradient><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1626" stop-opacity="0"/><stop offset="1" stop-color="#03060b" stop-opacity="1"/></linearGradient><linearGradient id="beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <rect width="1600" height="900" fill="url(#sk)"/><circle cx="1260" cy="150" r="230" fill="url(#moon)"/>
      <g opacity=".35" fill="#8ea4c8"><ellipse cx="900" cy="140" rx="380" ry="34"/><ellipse cx="1350" cy="230" rx="320" ry="28"/><ellipse cx="500" cy="210" rx="300" ry="24"/></g>
      ${trees}
      <g id="bld"><rect x="880" y="250" width="620" height="470" fill="#0a1220" stroke="#1d2c44" stroke-width="2"/><rect x="1060" y="205" width="260" height="46" fill="#0a1220" stroke="#1d2c44"/>${win}<rect x="880" y="250" width="620" height="470" fill="none" stroke="#2a3d5e" stroke-width="1"/></g>
      <rect y="720" width="1600" height="180" fill="url(#gr)"/><use href="#bld" transform="translate(0,1440) scale(1,-1)" opacity=".16"/><rect y="720" width="1600" height="180" fill="url(#fade)"/>
      <g transform="translate(1180,95)"><polygon points="0,10 -420,590 40,590" fill="url(#beam)" opacity=".5"/><ellipse cx="0" cy="0" rx="30" ry="12" fill="#06080d"/><rect x="-46" y="-3" width="40" height="4" fill="#06080d"/><path d="M-30 -14H30" stroke="#06080d" stroke-width="2"/><circle cx="26" cy="2" r="2.2" fill="#ff4a4a"/></g>
      ${ag(745, 232, 0, 1)}${ag(850, 246, 1, 0)}${ag(955, 252, 0, 1)}${ag(1060, 240, 1, 0)}${ag(1165, 228, 0, 1)}
      </svg>`;
  }

  // ---------- accueil
  function homeHTML() {
    const resume = localStorage.getItem(SKEY);
    const pre = (new URLSearchParams(location.search).get('code') || '').toUpperCase(); if (pre && homeMode === 'menu' && !drafts.h_code) { homeMode = 'join'; drafts.h_code = pre; }
    const form = homeMode === 'menu' ? `<div class="form"><label class="l" style="margin-top:0">Votre pseudo d'enquêteur</label><input data-d="h_name" maxlength="16" placeholder="Agent…" autocomplete="off"></div>
        <button class="mbtn red" data-act="create">${ic('play')}Nouvelle enquête</button>
        <button class="mbtn" data-act="joinmode">${ic('users')}Rejoindre une enquête</button>
        <button class="mbtn" data-act="rules">${ic('book')}Règles du jeu</button><button class="mbtn" data-act="about">${ic('info')}À propos</button>
        ${resume ? `<button class="mbtn" data-act="resume">${ic('search')}Reprendre mon enquête en cours</button>` : ''}`
      : `<div class="form"><label class="l" style="margin-top:0">Votre pseudo d'enquêteur</label><input data-d="h_name" maxlength="16" placeholder="Agent…" autocomplete="off"><label class="l">Code de l'enquête (6 caractères)</label><input data-d="h_code" maxlength="6" placeholder="X7K2Q9" autocomplete="off" style="text-transform:uppercase;letter-spacing:.3em;font-family:var(--mono);text-align:center"></div>
        <button class="mbtn red" data-act="join">${ic('users')}Rejoindre l'équipe</button><button class="mbtn" data-act="menumode">← Retour</button>`;
    return `<div class="land"><div class="scene">${nightScene()}</div><div class="rain"></div><div class="shade"></div>
      <div class="menu"><div class="logo">${EMBLEM}<div><div class="w1">PROJECT</div><div class="w2">ZERO</div></div></div><div class="logo-sub">Classified Investigation Unit</div>${form}<div class="err">${esc(pendingErr)}</div></div>
      <div class="tag-line">Une affaire mystérieuse.<br>Une équipe. Une vérité à découvrir.</div>
      <div class="team"><a href="/">${ic('skull')}<span>LA TEAM<br>SKELLY</span></a></div></div>`;
  }
  function modal(html) { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="card">${html}<button class="btn red" style="margin-top:14px" onclick="this.closest('.modal').remove()">Compris</button></div>`; document.body.appendChild(m); }
  function rulesModal() {
    modal(`<h3>Comment ça marche ?</h3><ul>
      <li><b>Vous êtes 3 ou 4 enquêteurs de l'agence SKELLY.</b> Votre but : démasquer ZERO. Personne ne peut y arriver seul.</li>
      <li><b>Documents privés.</b> Chacun reçoit des pièces que les autres ne voient pas. Lisez les vôtres, puis cliquez « Partager » et expliquez-les dans la messagerie.</li>
      <li><b>4 spécialités qui tournent à chaque chapitre :</b> Analyste, Enquêteur, Cryptanalyste, Coordinateur. Votre spécialité vous donne des pouvoirs précis (ex. : seul l'Enquêteur peut confronter un suspect).</li>
      <li><b>Énigmes :</b> chacune a un responsable qui valide la réponse, mais les pièces sont réparties entre tous.</li>
      <li><b>Pour finir un chapitre</b> : lire un document, agir dans sa spécialité, proposer une hypothèse, et voter la décision collective.</li>
      <li><b>Pas de panique :</b> le chapitre 1 est une initiation (indices gratuits, aucune pénalité) et le panneau « Votre mission » vous dit toujours quoi faire.</li>
      <li><b>Déconnexion :</b> rechargez la page, vous reprenez où vous étiez (2 minutes de grâce).</li></ul>`);
  }
  function aboutModal() { modal(`<h3>À propos</h3><p style="color:var(--dim)">PROJECT ZERO est un jeu d'enquête coopératif créé pour La Team Skelly. Six chapitres, vingt-deux énigmes, cinq suspects, plusieurs fins. Durée : 60 à 120 minutes. Aucune installation, tout se joue dans le navigateur.</p>`); }

  // ---------- salon
  function lobbyHTML() {
    const host = S.players[0].id === S.me, n = S.players.length, ok = n >= S.limits.min && n <= S.limits.max;
    const pl = S.players.map((p) => `<div class="pl">${avatar(p.name)}<div><b>${esc(p.name)}</b> ${p.id === S.me ? '<span class="tag red">vous</span>' : ''}${p.host ? ' <span class="tag">créateur</span>' : ''}<small>Spécialité attribuée au lancement</small></div><span style="margin-left:auto" class="dot ${p.connected ? 'on' : ''}"></span></div>`).join('')
      + Array.from({ length: Math.max(0, S.limits.min - n) }, () => '<div class="pl" style="opacity:.45"><span class="av" style="background:#1a2536">?</span><small>En attente d\'un enquêteur…</small></div>').join('');
    return `<div class="lob"><div class="hd">${EMBLEM.replace('class="em"', 'class="em" style="width:44px;height:44px"')}<div class="t">PROJECT ZERO<small>Enquête en préparation · Affaire #001</small></div><div style="margin-left:auto" class="chip">${n} / 4 joueurs</div></div>
      <div class="grid"><div class="panel"><h4>Joueurs connectés</h4>${pl}<label class="l">Code de la partie</label><div class="code-big">${esc(S.code)}</div><p style="text-align:center;margin-top:8px"><a href="#" data-act="copylink" style="color:var(--blue);font-size:13px">Copier le lien d'invitation</a></p></div>
        <div class="deskwall"><div class="pin" style="top:30px;left:50%"></div><div style="position:absolute;left:50%;top:44px;transform:translateX(-50%) rotate(-2deg);width:210px;background:#efe9d8;padding:9px 9px 34px;box-shadow:2px 8px 18px rgba(0,0,0,.6)"><div style="aspect-ratio:1;overflow:hidden">${zeroPortrait()}</div><div style="position:absolute;left:0;right:0;bottom:6px;text-align:center;font-family:var(--hand);font-size:24px;color:#2a2118">Qui est ZERO ?</div></div>
          <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" viewBox="0 0 100 100" preserveAspectRatio="none"><g stroke="#bf252c" stroke-width="1.6" vector-effect="non-scaling-stroke" fill="none" opacity=".85"><line x1="50" y1="10" x2="18" y2="56" vector-effect="non-scaling-stroke"/><line x1="50" y1="10" x2="82" y2="52" vector-effect="non-scaling-stroke"/><line x1="50" y1="10" x2="50" y2="70" vector-effect="non-scaling-stroke"/></g></svg>${[[7,50,-4],[70,46,3],[39,62,2]].map(([x,y,r]) => `<div style="position:absolute;left:${x}%;top:${y}%;width:24%;transform:rotate(${r}deg);background:#efe9d8;padding:6px 6px 22px;box-shadow:2px 6px 12px rgba(0,0,0,.55)"><span class="pin"></span><div style="aspect-ratio:1;overflow:hidden">${mysteryPortrait()}</div><div style="position:absolute;left:0;right:0;bottom:3px;text-align:center;font-family:var(--hand);font-size:17px;color:#2a2118">Suspect ?</div></div>`).join('')}<div style="position:absolute;left:50%;bottom:34px;transform:translateX(-50%) rotate(-8deg);border:4px solid #b52b30;color:#b52b30;font-family:var(--head);font-weight:700;font-size:30px;letter-spacing:.12em;padding:2px 16px;opacity:.9;white-space:nowrap">AFFAIRE #001</div></div>
        <div class="panel"><h4>Briefing</h4><p style="color:#b9c7dd;font-size:14px;margin-bottom:10px">Une intrusion vient d'être détectée sur les serveurs de l'agence SKELLY. Votre équipe doit découvrir qui se cache derrière le pseudonyme « ZERO » et comprendre ses véritables intentions.</p>
          <h4 style="margin-top:14px;font-size:15px">Comment ça marche ?</h4><div class="how"><div><i>1</i><span><b>Chacun détient des pièces privées.</b> Lisez les vôtres, partagez-les.</span></div><div><i>2</i><span><b>Discutez et croisez les indices</b> dans la messagerie.</span></div><div><i>3</i><span><b>Résolvez les énigmes ensemble.</b> Le jeu vous guide à chaque étape.</span></div></div>
          <div style="margin-top:18px" class="row">${host ? `<button class="btn red" data-act="start" ${ok ? '' : 'disabled'}>${ic('play')}Démarrer l'enquête</button>` : '<span class="chip">En attente du créateur…</span>'}<button class="btn ghost sm" data-act="leave">Quitter</button></div>${host && !ok ? '<p class="chip" style="margin-top:8px">Il faut 3 ou 4 enquêteurs pour démarrer.</p>' : ''}<div class="err">${esc(pendingErr)}</div></div></div></div>`;
  }

  // ---------- structure du jeu
  function nextRoom() { const m = missionSteps().find((x) => !x.done); return m ? m.room : null; }
  function unread() { return S.chat.filter((m) => m.kind === 'msg' && m.t > seenChat && m.by !== S.me).length; }
  const SKY = '<svg viewBox="0 0 200 80" preserveAspectRatio="xMidYMax meet"><g fill="#0c1626" stroke="#1d2e48" stroke-width=".6"><rect x="4" y="38" width="16" height="42"/><rect x="22" y="22" width="14" height="58"/><rect x="38" y="44" width="18" height="36"/><rect x="58" y="12" width="12" height="68"/><rect x="72" y="32" width="20" height="48"/><rect x="94" y="26" width="14" height="54"/><rect x="110" y="46" width="22" height="34"/><rect x="134" y="18" width="12" height="62"/><rect x="148" y="38" width="18" height="42"/><rect x="168" y="28" width="14" height="52"/></g><g fill="#e8c46a" opacity=".55"><rect x="26" y="30" width="2" height="2"/><rect x="62" y="22" width="2" height="2"/><rect x="62" y="40" width="2" height="2"/><rect x="98" y="38" width="2" height="2"/><rect x="138" y="30" width="2" height="2"/><rect x="152" y="50" width="2" height="2"/><rect x="76" y="46" width="2" height="2"/><rect x="172" y="40" width="2" height="2"/></g></svg>';
  function topBar() {
    const n = S.meta.chapterCount, bar = Array.from({ length: n }, (_, i) => { const c = i + 1, st = c < S.ch.id ? 'done' : c === S.ch.id ? 'cur' : ''; return `<i class="${st}">${c < S.ch.id ? '✓' : ''}</i>${i < n - 1 ? `<s class="${c < S.ch.id ? 'done' : ''}"></s>` : ''}`; }).join('');
    const chips = S.players.map((p) => { const sp = specOf(p.roles[0]); const names = p.roles.map((r) => specOf(r).short.charAt(0) + specOf(r).short.slice(1).toLowerCase()).join(' + '); return `<div class="rchip ${p.id === S.me ? 'me' : ''}" style="border-color:${sp.color}66"><span class="ri" style="color:${sp.color}">${ic(SPEC_ICON[p.roles[0]])}</span><div>${esc(p.name)}<small>${esc(names)}</small></div></div>`; }).join('');
    return `<div class="top"><div class="brand">${EMBLEM}<div><b class="a">PROJECT <span>ZERO</span></b><small>CLASSIFIED INVESTIGATION UNIT</small></div></div>
      <div class="steps"><div class="tt">Chapitre ${S.ch.id} : ${esc(S.ch.title)}</div><div class="bar">${bar}</div></div><div class="grow"></div>
      <div class="team-chip">${ic('users')}<div>Équipe d'enquête<small>${S.players.filter((p) => !p.absent).length} / ${S.players.length} joueurs</small></div></div><div class="rchips">${chips}</div>
      <div class="score" title="Indice d'enquête de l'équipe">${S.score}<small>POINTS</small></div><button class="ibtn" data-act="tour" title="Aide : revoir le guide">${ic('help')}</button><a class="ibtn" href="/" title="Quitter vers le site (votre partie est sauvegardée)">${ic('exit')}</a></div>`;
  }
  const HELP = {
    docs: ["Dossiers", "Chacun détient des documents <b>privés</b> (un cadenas = détenu par un coéquipier). Lisez les vôtres, puis cliquez <b>« Partager avec l'équipe »</b> pour que tout le monde les voie. Ouvrir un document compte pour votre progression."],
    sus: ["Salle des suspects", "Cliquez une question pour interroger : la réponse apparaît dans la transcription, visible de tous. Seul l'<b>Enquêteur</b> peut <b>confronter</b> un suspect à une preuve partagée, ce qui peut le faire craquer."],
    term: ["Terminal", "Tapez une commande comme dans un vrai terminal, ou <b>cliquez une suggestion</b> ci-dessous. Certaines commandes sont réservées à l'<b>Analyste</b>. Un fichier caché ou supprimé se découvre avec <b>ls -a</b>, puis <b>recover</b>."],
    crypto: ["Cryptanalyse", "Collez un message chiffré, choisissez une <b>méthode</b> et une <b>clé</b> (nombre ou mot), puis cliquez « Déchiffrer ». Le résultat peut servir de point de départ à une 2e opération. Quand vous avez la phrase, saisissez-la dans l'énigme à droite."],
    time: ["Chronologie", "Notez les événements dans l'ordre : ils se rangent tout seuls si vous écrivez la date au format <b>AAAA-MM-JJ HH:MM</b>. Pratique pour repérer les décalages d'horloge."],
    board: ["Tableau de preuves", "Épinglez des pièces (documents partagés, faits établis, personnes, hypothèses) puis <b>reliez-les</b>. Un lien « contradiction » apparaît en rouge pointillé. Tout le monde voit les changements en direct."],
    chat: ["Messagerie", "Le canal de l'équipe : dites ce que vous trouvez, demandez de l'aide. À droite, chacun doit proposer <b>au moins une hypothèse</b> par chapitre."],
    notes: ["Notes personnelles", "Un bloc-notes que <b>vous seul</b> voyez, sauvegardé automatiquement."],
    brief: ["Salle de briefing", "Le résumé du chapitre, la <b>décision collective</b> (une voix chacun, tout le monde doit voter) et le passage au chapitre suivant."],
  };
  function helpBanner(r) {
    const h = HELP[r]; if (!h || localStorage.getItem('zero_help_' + r)) return '';
    return `<div class="help"><div><b>${h[0]} — comment ça marche ?</b><br>${h[1]}</div><button class="btn sm ghost x" data-hidehelp="${r}">Compris</button></div>`;
  }
  function gameHTML() {
    const my = specOf(S.myRoles[0]), nx = nextRoom(); const rooms = { dash: roomDash, docs: roomDocs, sus: roomSus, term: roomTerm, crypto: roomCrypto, time: roomTime, board: roomBoard, chat: roomChat, notes: roomNotes, brief: roomBrief };
    const nav = ROOMS.map(([id, ico, lab]) => `<button class="${room === id ? 'on' : ''} ${nx === id && room !== id ? 'next' : ''}" data-room="${id}">${ic(ico)}<span class="t">${lab}</span>${id === 'chat' && room !== 'chat' && unread() ? `<span class="badge">${unread()}</span>` : ''}${id === 'brief' && S.decision && S.decision.open && !S.decision.voted.includes(S.me) && S.ch.status === 'active' ? '<span class="badge">!</span>' : ''}</button>`).join('');
    return `<div class="game">${topBar()}<div class="nav"><div class="role" style="border-color:${my.color}55"><small>Votre spécialité</small><div class="rn" style="color:${my.color}">${ic(SPEC_ICON[S.myRoles[0]])}<span>${S.myRoles.map((r) => esc(specOf(r).short)).join('<br>+ ')}</span></div></div>${nav}
      <div class="sky">${SKY}</div><div class="agency">${EMBLEM}<div>SKELLY<small>SECURITY</small></div></div></div>
      <div class="main">${helpBanner(room)}${rooms[room]()}</div></div>`;
  }

  // ---------- panneau « Votre mission » (aide permanente)
  function missionSteps() {
    const ch = S.ch, pr = S.progress.find((x) => x.id === S.me) || { examined: 0, spec: 0, hyp: 0, voted: false };
    if (ch.isReport) { const R = S.report; const mine = R ? R.questions.filter((q) => q.canEdit) : []; const filled = mine.every((q) => q.value !== null && !(Array.isArray(q.value) && !q.value.length));
      return [{ id: 'rep', done: filled, room: 'brief', title: 'Rédigez votre section du rapport', why: `Les sections sont réparties entre vous. Les vôtres : ${mine.map((q) => q.title.split('.')[0]).join(', ') || 'aucune (relisez celles des autres)'}. Discutez des réponses dans la messagerie.` }, { id: 'sign', done: R && R.ready.includes(S.me), room: 'brief', title: 'Joignez les preuves et signez le rapport', why: 'Le Coordinateur choisit les preuves. Quand tout est rempli, chacun signe : le rapport part quand tout le monde a signé.' }]; }
    if (S.debrief) return [{ id: 'rdy', done: S.debrief.ready.includes(S.me), room: 'brief', title: 'Lisez le débriefing et cliquez « Prêt »', why: 'Le chapitre est terminé. Quand tout le monde est prêt, le suivant commence (vos spécialités changent).' }];
    const priv = S.docs.filter((d) => d.mine && !d.shared && d.ownerSpec !== null && d.ch === ch.id).length;
    const solved = S.puzzles.filter((p) => p.solved).length, total = S.puzzles.length;
    const lead = S.puzzles.filter((p) => !p.solved && p.isLead && !p.locked && !p.flag).map((p) => p.title);
    const RS = { 0: ['term', 'Lancez une commande dans le Terminal', "Vous êtes l'Analyste : tapez par exemple « cat auth.log » ou cliquez une suggestion. Certains fichiers cachés ne se trouvent qu'avec « ls -a »."], 1: ['sus', 'Interrogez quelqu\'un dans la salle des suspects', "Vous êtes l'Enquêteur : posez une question, et plus tard confrontez un suspect à une preuve partagée."], 2: ['crypto', "Testez un outil de l'atelier de cryptanalyse", "Vous êtes le Cryptanalyste : collez un message chiffré et essayez une méthode (César, Vigenère…)."], 3: ['time', 'Ajoutez un événement à la chronologie ou une pièce au tableau', "Vous êtes le Coordinateur : organisez ce que l'équipe découvre (chronologie, tableau de preuves)."] };
    const rs = RS[S.myRoles[0]] || RS[3];
    const st = [
      { id: 'read', done: pr.examined > 0, room: 'docs', title: 'Lisez un document de votre dossier', why: "Rendez-vous dans « Dossiers » : certains documents sont à vous seul. Ouvrez-en un pour le lire." },
      { id: 'share', done: priv === 0, room: 'docs', title: 'Partagez vos documents privés avec l\'équipe', why: `Il vous reste ${priv} document(s) privé(s). Ouvrez-le, cliquez « Partager avec l'équipe », puis expliquez-le dans la messagerie : vos coéquipiers ne peuvent pas le deviner.` },
      { id: 'spec', done: pr.spec > 0, room: rs[0], title: rs[1], why: rs[2] },
      { id: 'hyp', done: pr.hyp > 0, room: 'chat', title: 'Proposez une hypothèse', why: "Dans la messagerie, à droite : écrivez ce que vous pensez (« je crois que… »). Même une piste incertaine compte." },
      { id: 'puz', done: solved === total, room: 'dash', title: `Résolvez les énigmes ensemble (${solved}/${total})`, why: lead.length ? `Vous êtes responsable de : ${lead.join(', ')}. Récupérez les pièces auprès des autres dans la messagerie, puis validez la réponse.` : "Chaque énigme a un responsable qui valide. Aidez-le : partagez vos pièces et vérifiez ses calculs dans la messagerie." },
    ];
    if (S.decision) st.push({ id: 'vote', done: !!S.decision.resolved, room: 'brief', title: 'Votez la décision collective', why: S.decision.pending ? 'Le vote s\'ouvrira quand toutes les énigmes seront résolues.' : "Salle de briefing : lisez la question, discutez, puis votez. Tout le monde doit voter." });
    return st;
  }
  function missionHTML() {
    const st = missionSteps(), cur = st.find((x) => !x.done);
    if (!cur) return `<div class="mission"><div><div class="k">Votre mission</div><div class="big">Tout est en ordre de votre côté ✔</div><div class="why">Attendez vos coéquipiers ou aidez-les dans la messagerie. Le chapitre avance dès que chacun a terminé.</div></div></div>`;
    return `<div class="mission"><div><div class="k">Votre mission · étape ${st.indexOf(cur) + 1} sur ${st.length}</div><div class="big">${esc(cur.title)}</div><div class="why">${esc(cur.why)}</div><div class="dots">${st.map((x) => `<span class="${x.done ? 'ok' : x === cur ? 'cur' : ''}">${x.done ? '✓ ' : ''}${esc(x.title.split(' ').slice(0, 3).join(' '))}</span>`).join('')}</div></div><button class="btn red" data-goto="${cur.room}">${esc(ROOMS.find((r) => r[0] === cur.room)[2])} →</button></div>`;
  }

  // ---------- tableau de bord = centre de commandement
  function wallHTML() {
    const sus = Object.entries({ theo: 0, marc: 0, adrien: 0, lucie: 0, ines: 0 }).map(([id]) => ({ id, p: S.persons.find((x) => x.id === id) }));
    const slots = [[5, 36, -4], [68, 3, 3], [79, 40, -3], [22, 62, 4], [58, 60, -2]];
    const cx = 42, cy = 22;
    let strings = '', pols = '';
    sus.forEach((e, i) => { const [x, y, rot] = slots[i]; strings += `<line x1="${cx + 8}" y1="${cy + 1}" x2="${x + 8}" y2="${y + 1}" stroke="#bf252c" stroke-width="1.6" vector-effect="non-scaling-stroke" opacity=".85"/>`;
      pols += `<div class="pol" style="left:${x}%;top:${y}%;transform:rotate(${rot}deg)" ${e.p ? `data-wperson="${e.id}"` : ''}><span class="pin"></span><div class="ph">${e.p ? portrait(e.id) : mysteryPortrait()}</div><div class="cap">${e.p ? esc(e.p.name.split(' ')[1] ? e.p.name.split(' ')[0][0] + '. ' + e.p.name.split(' ').slice(1).join(' ') : e.p.name) : '???'}</div></div>`; });
    const fact = S.facts[S.facts.length - 1];
    return `<div class="wall"><svg class="str" viewBox="0 0 100 100" preserveAspectRatio="none">${strings}</svg>
      <div class="wtitle"><b>AFFAIRE #001</b>${esc(S.ch.title.charAt(0) + S.ch.title.slice(1).toLowerCase())}</div>
      <div class="pol zero" style="left:${cx}%;top:${cy}%;transform:rotate(1deg)"><span class="pin"></span><div class="ph">${zeroPortrait()}</div><div class="cap">ZERO</div></div>${pols}
      ${fact ? `<div class="pn" style="left:26%;top:6%;transform:rotate(2deg)"><small>FAIT ${esc(fact.id)}</small>${esc(fact.text.length > 78 ? fact.text.slice(0, 76) + '…' : fact.text)}</div>` : ''}
      <div class="pn y" style="left:38%;top:74%;transform:rotate(-5deg);width:140px">Qui est ZERO ?</div>
      <div class="fold" style="left:3%;top:68%;transform:rotate(-3deg)"><div class="st">TOP SECRET</div></div></div>`;
  }
  function roomDash() {
    const ch = S.ch, kinds = { doc: 'doc', log: 'lg', table: 'lg', photo: 'doc' };
    const docs = S.docs.filter((d) => d.ch === ch.id).slice(0, 4), news = S.docs.filter((d) => !d.locked && !d.examined && d.ch === ch.id).length;
    const sus = S.persons.filter((p) => p.role === 'suspect' || S.persons.length < 3);
    const rows = S.players.map((p) => { const q = S.progress.find((x) => x.id === p.id) || {}; const st = (b) => b ? '<span class="ck">✔</span>' : '<span class="ko">○</span>'; return `<tr><td>${esc(p.name)}</td><td>${p.roles.map((r) => specOf(r).short).join(' + ')}</td><td>${st(q.examined > 0)}</td><td>${st(q.spec > 0)}</td><td>${st(q.hyp > 0)}</td><td>${st(q.voted)}</td></tr>`; }).join('');
    const total = S.puzzles.length + (S.decision ? 1 : 0) + S.players.filter((p) => !p.absent).length * 3, pct = S.debrief ? 100 : Math.max(0, Math.round(100 * (1 - S.blockers.length / Math.max(1, total))));
    const chat = S.chat.slice(-5).map((m) => m.kind === 'system' ? `<div class="mm sys">${esc(m.text.length > 110 ? m.text.slice(0, 108) + '…' : m.text)}</div>` : `<div class="mm">${avatar(m.name)}<div><b>${esc(m.name)}</b>${esc(m.text)}</div></div>`).join('');
    const tl = S.timeline.slice(-5).map((e) => `<div><i>${esc(e.when.slice(-5))}</i>${esc(e.label)}</div>`).join('') || '<div style="color:var(--dim)">Aucun événement noté.</div>';
    const tlog = S.term.log.slice(-3).map((l) => `&gt; ${esc(l.cmd)}<br>${esc((l.out || '').split('\n')[0].slice(0, 44))}`).join('<br>') || '&gt; Terminal prêt.<br>&gt; Tapez « help ».';
    return `${S.tutorial ? `<div class="initiation">${ic('info')} Chapitre d'initiation : indices gratuits, aucune pénalité. Prenez votre temps.</div>` : ''}${missionHTML()}
      <div class="cmd"><div class="wallwrap puz-wall">${wallHTML()}</div><div class="cmd-side">
        <div class="wd"><div class="wh">${ic('users')}Suspects<button class="go" data-goto="sus">Interroger</button></div>${sus.slice(0, 4).map((p) => `<div class="srow" data-wperson="${p.id}"><div class="pt">${portrait(p.id)}</div><div><b>${esc(p.name)}</b><small>${esc(p.job)}</small></div></div>`).join('') || '<div style="color:var(--dim);font-size:13px">Les suspects apparaîtront au fil de l\'enquête.</div>'}</div>
        <div class="wd cmd-chat"><div class="wh">${ic('chat')}Chat d'équipe<button class="go" data-goto="chat">Ouvrir</button></div><div class="minichat">${chat}</div><div class="row" style="flex-wrap:nowrap"><input data-d="chat_in" id="chat_in" maxlength="500" placeholder="Écrire un message…" autocomplete="off"><button class="btn red sm" data-act="send">${ic('send')}</button></div></div></div></div>
      <div class="widgets">
        <div class="wd"><div class="wh">${ic('folder')}Dossiers<button class="go" data-goto="docs">${news ? news + ' nouveau' + (news > 1 ? 'x' : '') : 'Tout voir'}</button></div><div class="thumbs">${docs.map((d) => `<div class="th ${kinds[d.kind] === 'lg' ? 'lg' : ''} ${d.locked ? 'lock' : ''}" data-opendoc="${d.id}">${!d.locked && !d.examined ? '<em>nouveau</em>' : ''}${d.locked ? '🔒 ' : ''}${esc(d.title.slice(0, 40))}</div>`).join('') || '<div style="color:var(--dim)">—</div>'}</div></div>
        <div class="wd"><div class="wh">${ic('terminal')}Terminal<button class="go" data-goto="term">Ouvrir</button></div><div class="mt">${tlog}</div></div>
        <div class="wd"><div class="wh">${ic('clock')}Chronologie<button class="go" data-goto="time">Ouvrir</button></div><div class="tlm">${tl}</div></div>
        <div class="wd"><div class="wh">${ic('note')}Vos notes<button class="go" data-goto="notes">Ouvrir</button></div><div class="notep">${esc((S.notes || '').slice(0, 150)) || 'Écrivez ici vos pistes… (clic pour ouvrir)'}</div></div>
        <div class="wd"><div class="wh">${ic('eye')}Progression<button class="go" data-goto="brief">Briefing</button></div><div class="ring" style="--p:${pct}"><span>${pct}%</span></div><div class="pstat"><div><b>${S.facts.length}</b> fait(s) établi(s)</div><div><b>${S.puzzles.filter((p) => p.solved).length}/${S.puzzles.length}</b> énigmes résolues</div><div><b>${S.hypotheses.length}</b> hypothèse(s)</div></div></div></div>
      <div class="grid2 puz-area"><div><div class="sec"><h4>Objectifs du chapitre</h4><div class="box">${ch.objectives.map((o) => `<div class="blk">${esc(o)}</div>`).join('')}</div></div>
        <div class="sec"><h4>Transparence de l'équipe</h4><div class="box"><table class="prog"><tr><th>Enquêteur</th><th>Rôle</th><th>Docs</th><th>Spécialité</th><th>Hypothèse</th><th>Vote</th></tr>${rows}</table><p style="font-size:12px;color:var(--mute);margin-top:8px">Le contenu des documents privés n'est jamais affiché ici.</p></div></div>
        ${S.ch.status === 'active' && S.blockers.length ? `<div class="sec"><h4>Pour terminer le chapitre</h4><div class="box">${S.blockers.map((b) => `<div class="blk">${esc(b.text)}</div>`).join('')}</div></div>` : ''}
        <div class="sec"><h4>Faits établis (${S.facts.length})</h4>${S.facts.length ? S.facts.map((f) => `<div class="box" style="margin-bottom:8px;font-size:13.5px"><span class="tag grn">${esc(f.id)}</span> ${esc(f.text)}</div>`).join('') : '<div class="box" style="color:var(--dim)">Aucun fait établi pour l\'instant.</div>'}</div></div>
      <div><div class="sec"><h4>Énigmes du chapitre</h4>${S.puzzles.map(puzzleHTML).join('') || '<div class="box">Aucune énigme : rendez-vous en salle de briefing.</div>'}</div></div></div>`;
  }

  // ---------- dossiers
  function roomDocs() {
    const docs = S.docs.slice().sort((a, b) => b.ch - a.ch || a.id.localeCompare(b.id));
    if (!selDoc || !docs.find((d) => d.id === selDoc)) selDoc = docs.length ? (docs.find((d) => !d.locked && d.ch === S.ch.id && !d.examined) || docs[0]).id : null;
    const d = docs.find((x) => x.id === selDoc);
    if (d && !d.locked && !d.examined && d.ch === S.ch.id && !openSent[d.id]) { openSent[d.id] = 1; setTimeout(() => emit('zero:open-doc', { docId: d.id }), 400); }
    const list = docs.map((x) => `<div class="di ${x.id === selDoc ? 'on' : ''} ${x.locked ? 'lock' : ''}" data-doc="${x.id}"><div class="tt">${x.locked ? '🔒 ' : ''}${esc(x.title)}</div><div class="mt2"><span class="tag">CH.${x.ch}</span><span class="tag">${esc(x.id)}</span>${x.shared ? '<span class="tag grn">partagé</span>' : x.mine ? '<span class="tag cy">privé · à vous</span>' : `<span class="tag red">privé · ${esc(x.holderName || '?')}</span>`}${!x.locked && !x.examined && x.ch === S.ch.id ? '<span class="tag amb">non lu</span>' : ''}</div></div>`).join('');
    let view = `<div class="dv"><div class="lockbox">${ic('folder')}<div>Aucun document pour le moment.</div></div></div>`;
    if (d) {
      if (d.locked) view = `<div class="dv" style="display:flex"><div class="lockbox" style="flex:1">${ic('lock')}<b>Document confidentiel</b><div>Détenu par <b>${esc(d.holderName || '?')}</b>${d.ownerSpec !== null ? ' (' + esc(specOf(d.ownerSpec).short) + ')' : ''}.<br>Demandez-lui de le partager dans la messagerie.</div></div></div>`;
      else view = `${docHTML(d)}${d.mine && !d.shared ? `<div style="margin-top:16px"><button class="btn red sm" data-share="${d.id}">Partager avec l'équipe</button><span class="chip" style="margin-left:10px">Les autres ne le voient pas tant que vous ne le partagez pas.</span></div>` : ''}</div>`;
    }
    return `<div class="room-h"><h2>Dossiers confidentiels</h2><p>${docs.length} document(s)</p></div><div class="docs"><div class="dl">${list}</div>${view}</div>`;
  }

  // ---------- suspects
  function roomSus() {
    const ps = S.persons; if (!ps.length) return '<div class="box">Aucune personne à interroger pour le moment. Les premiers témoins apparaissent au chapitre 1.</div>';
    if (!selPerson || !ps.find((p) => p.id === selPerson)) selPerson = ps[0].id;
    const p = ps.find((x) => x.id === selPerson), iAmEnq = hasSpec(1);
    const list = ps.map((x) => `<div class="pc ${x.id === selPerson ? 'on' : ''}" data-person="${x.id}"><div class="pt">${portrait(x.id)}</div><div><b>${esc(x.name)}</b><small>${esc(x.job)}</small><small>${x.role === 'suspect' ? 'Suspect' : 'Témoin'}</small></div></div>`).join('');
    return `<div class="room-h"><h2>Salle des suspects</h2><p>Tous peuvent interroger · seul l'Enquêteur confronte à une preuve</p></div>
      <div class="sus"><div>${list}</div><div class="dos box"><div class="big">${portrait(p.id)}</div><h3>${esc(p.name)}</h3><span class="tag ${p.role === 'suspect' ? 'red' : ''}">${p.role === 'suspect' ? 'suspect' : 'témoin'}</span> <span class="tag">${p.age} ans</span> <span class="tag">${esc(p.job)}</span>
        <dl><dt>Historique</dt><dd>${esc(p.bio)}</dd><dt>Relations</dt><dd>${esc(p.relations)}</dd><dt>Emploi du temps</dt><dd>${esc(p.schedule)}</dd><dt>Motivations</dt><dd>${esc(p.motives)}</dd></dl><div style="clear:both"></div>
        <div class="sec"><h4>Questions</h4>${p.questions.map((q) => `<div class="q"><button data-ask="${p.id}|${q.id}" ${q.asked || !q.available ? 'disabled' : ''} title="${esc(q.needs)}">${q.asked ? '✔ ' : q.available ? '' : '🔒 '}${esc(q.q)}</button></div>`).join('')}</div>
        <div class="sec"><h4>Confronter à une preuve ${iAmEnq ? '' : '(réservé à l\'Enquêteur)'}</h4><div class="row"><select data-d="cf_${p.id}" ${iAmEnq ? '' : 'disabled'}><option value="">— choisir une preuve partagée —</option>${S.evidence.map((e) => `<option value="${esc(e.id)}">${esc(e.id)} · ${esc(e.label)}</option>`).join('')}</select><button class="btn red sm" data-confront="${p.id}" ${iAmEnq ? '' : 'disabled'}>Confronter</button></div></div>
        <div class="sec"><h4>Transcription</h4>${p.log.length ? p.log.map((l) => `<div class="tr ${l.kind === 'confront' ? 'cf' : ''}"><div class="by">${esc(l.byName)}</div><div class="qq">${esc(l.text)}</div><div class="aa">« ${esc(l.answer)} »</div></div>`).join('') : '<div style="color:var(--dim)">Aucun échange pour l\'instant.</div>'}</div></div></div>`;
  }

  // ---------- terminal & cryptanalyse
  function roomTerm() {
    const t = S.term;
    return `<div class="room-h"><h2>Terminal informatique</h2><p>${hasSpec(0) ? 'Habilitation ANALYSTE : commandes avancées disponibles.' : 'Accès limité : certaines commandes sont réservées à l\'Analyste.'}</p></div>
      <div class="term"><div class="o">${esc(t.motd)}</div>${t.log.map((l) => `<div class="c">${esc(t.prompt)} ${esc(l.cmd)}</div><div class="o">${esc(l.out)}</div>`).join('')}</div>
      <div class="term-in"><span>${esc(t.prompt)}</span><input data-d="term_in" id="term_in" autocomplete="off" spellcheck="false" placeholder="Tapez une commande ou cliquez une suggestion"></div>
      <div class="sugs">${(t.suggest || []).map((c) => `<button data-sug="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
  }
  function roomCrypto() {
    const ops = S.cryptoOps, cp = S.puzzles.filter((p) => CRYPTO_P.includes(p.id)), op = drafts.cr_op || 'caesar';
    return `<div class="room-h"><h2>Cryptanalyse</h2><p>${hasSpec(2) ? 'Vous êtes le/la Cryptanalyste de ce chapitre.' : "Atelier ouvert à tous ; le Cryptanalyste valide les énigmes de chiffrement."}</p></div>
      <div class="grid2"><div class="box tool"><div class="sec"><h4>Atelier de déchiffrement</h4>
        <label class="l">1 · Méthode</label><select data-d="cr_op" id="cr_op">${ops.map((o) => `<option value="${o.id}" ${o.id === op ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>
        <label class="l">2 · Message à traiter</label><textarea data-d="cr_text" placeholder="Collez le message ici"></textarea>
        <label class="l">3 · Clé (si la méthode en demande une : un nombre ou un mot)</label><input data-d="cr_key" placeholder="ex. 3 ou MOTCLE" autocomplete="off">
        <div class="row" style="margin:12px 0"><button class="btn red sm" data-cr="dec">Déchiffrer</button><button class="btn sm" data-cr="enc">Chiffrer</button></div>
        <label class="l">Résultat</label><div class="out" id="cr_out">${esc(drafts.cr_out || '')}</div>
        <p style="font-size:12px;color:var(--mute);margin-top:8px">Certains messages demandent plusieurs opérations à la suite : recopiez le résultat dans « Message ».</p></div></div>
        <div><div class="sec"><h4>Énigmes de chiffrement</h4>${cp.length ? cp.map(puzzleHTML).join('') : '<div class="box" style="color:var(--dim)">Aucune énigme de chiffrement dans ce chapitre.</div>'}</div></div></div>`;
  }

  // ---------- visite guidée
  const TOUR = [
    { room: 'dash', t: 'Bienvenue chez SKELLY', x: "Vous êtes une équipe de 3 ou 4 enquêteurs. Personne ne détient toute la vérité : chacun reçoit des documents que les autres ne voient pas. Vous réussirez en parlant et en partageant. Ce guide dure une minute, vous pouvez le rouvrir avec le bouton « ? » en haut à droite." },
    { room: 'dash', sel: '.nav .role', t: 'Votre spécialité', x: "Elle change à chaque chapitre. Elle détermine ce que vous pouvez faire seul(e) : par exemple, seul l'Enquêteur confronte un suspect, seul l'Analyste lance certaines commandes." },
    { room: 'dash', sel: '.mission', t: 'Votre mission', x: "C'est votre boussole. Elle vous indique toujours la prochaine étape, et pourquoi. Si vous ne savez plus quoi faire, cliquez le bouton rouge." },
    { room: 'dash', sel: '.nav', t: 'Les salles', x: "Une salle = un outil. « Dossiers » pour lire et partager, « Terminal » et « Cryptanalyse » pour analyser, « Suspects » pour interroger, « Messagerie » pour discuter. Un point orange pulse sur la salle conseillée." },
    { room: 'dash', sel: '.cmd-chat', t: 'Parlez-vous !', x: "Les documents sont privés tant que vous ne les partagez pas. Dites ce que vous trouvez, posez des questions. C'est l'outil le plus important du jeu." },
    { room: 'dash', sel: '.puz-area', t: 'Les énigmes', x: "Chaque énigme indique les pièces nécessaires et qui peut la valider. Vous trouverez un encadré « Comment faire » et des indices (gratuits dans ce premier chapitre)." },
    { room: 'dash', sel: '[data-act=tour]', t: "Et si vous êtes perdu(e) ?", x: "Ce bouton rouvre ce guide. Chaque salle a aussi un petit encadré d'aide à la première visite. Bonne enquête !" },
  ];
  let tourI = -1;
  function tourStart() { tourI = 0; room = 'dash'; render(); tourShow(); }
  function tourClose() { document.querySelectorAll('.tour-dim,.tour-ring,.tour-card').forEach((e) => e.remove()); tourI = -1; localStorage.setItem('zero_tour_done', '1'); }
  function tourShow() {
    document.querySelectorAll('.tour-dim,.tour-ring,.tour-card').forEach((e) => e.remove());
    if (tourI < 0 || tourI >= TOUR.length) return tourClose();
    const st = TOUR[tourI]; if (room !== st.room) { room = st.room; render(); }
    const target = st.sel ? document.querySelector(st.sel) : null; const dim = document.createElement('div'); dim.className = 'tour-dim'; document.body.appendChild(dim);
    if (target) { target.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = target.getBoundingClientRect(); const ring = document.createElement('div'); ring.className = 'tour-ring'; Object.assign(ring.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' }); document.body.appendChild(ring); }
    else { const ring = document.createElement('div'); ring.className = 'tour-ring'; Object.assign(ring.style, { left: '50%', top: '50%', width: '0', height: '0', border: '0' }); document.body.appendChild(ring); }
    const card = document.createElement('div'); card.className = 'tour-card';
    card.innerHTML = `<div class="n">GUIDE · ${tourI + 1} / ${TOUR.length}</div><h3>${esc(st.t)}</h3><p>${esc(st.x)}</p><div class="row" style="justify-content:space-between"><button class="btn ghost sm" data-t="skip">Passer</button><div class="row">${tourI > 0 ? '<button class="btn sm" data-t="prev">← Précédent</button>' : ''}<button class="btn red sm" data-t="next">${tourI === TOUR.length - 1 ? 'Commencer' : 'Suivant →'}</button></div></div>`;
    document.body.appendChild(card);
    if (target) { const r = target.getBoundingClientRect(); const cw = Math.min(380, innerWidth - 30); let left = Math.min(innerWidth - cw - 15, Math.max(15, r.left)), top = r.bottom + 18; if (top + 220 > innerHeight) top = Math.max(15, r.top - 230); if (r.width > innerWidth * 0.6 && r.height > 200) { top = Math.min(innerHeight - 240, r.top + 20); left = Math.max(15, r.left + 20); } if (r.left < 230 && r.height > 300) { left = r.right + 20; top = 90; } Object.assign(card.style, { left: left + 'px', top: top + 'px' }); }
    else Object.assign(card.style, { left: '50%', top: '50%', transform: 'translate(-50%,-50%)' });
    card.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { const a = b.dataset.t; if (a === 'skip') return tourClose(); tourI += a === 'next' ? 1 : -1; tourShow(); });
  }

  // ---------- documents : un gabarit par type de pièce
  function docHTML(d) {
    const stamp = `<div class="cls">${d.shared ? 'DOSSIER COMMUN' : 'CONFIDENTIEL'}</div>`;
    if (d.kind === 'log' || d.kind === 'table') return `<div class="dv lg">${stamp}<h3>${esc(d.title)}</h3><span class="chip">${esc(d.id)} · chapitre ${d.ch}</span><pre>${esc(d.body)}</pre>`;
    if (d.kind === 'mail') {
      const i = d.body.indexOf('\n\n'), head = d.body.slice(0, i).split('\n').map((l) => { const m = l.match(/^([^:]+?)\s*:\s*(.*)$/); return m ? `<div class="mh"><b>${esc(m[1])}</b><span>${esc(m[2])}</span></div>` : ''; }).join('');
      return `<div class="dv mail">${stamp}<div class="mbar"><i></i><i></i><i></i><span>SKELLY SECURE-NET · messagerie interne · ${esc(d.id)}</span></div><div class="mheads">${head}</div><pre>${esc(d.body.slice(i + 2))}</pre>`;
    }
    if (d.kind === 'photo') return `<div class="dv rep">${stamp}<h3>${esc(d.title)}</h3><div class="ref">Pièce photographique · ${esc(d.id)} · chapitre ${d.ch}</div>${d.scene ? photoSVG(d.scene) : ''}<pre>${esc(d.body)}</pre>`;
    return `<div class="dv rep">${stamp}<div class="lh"><span>SKELLY</span><small>Agence de protection des infrastructures numériques sensibles</small></div><h3>${esc(d.title)}</h3><div class="ref">Réf. ${esc(d.id)} · chapitre ${d.ch}</div><pre>${esc(d.body)}</pre>`;
  }

  // ---------- prologue : présentation de SKELLY et de la mission (première partie seulement)
  let prologueOpen = false;
  function showPrologue(done) {
    prologueOpen = true; let i = 0; const my = specOf(S.myRoles[0]);
    const line = (t, k) => `<p style="animation-delay:${k * 0.55}s;font-family:var(--mono);font-size:14.5px;color:#9fd6ba;margin-bottom:8px">${esc(t)}</p>`;
    const steps = [
      { k: 'TRANSMISSION 1 / 6', t: 'Authentification', h: () => ['> Connexion au réseau sécurisé SKELLY SECURE-NET…', `> Vérification de l'équipe : ${S.players.length} identités non référencées`, '> Habilitation provisoire : NIVEAU 3 — Cellule d\'investigation', '> Aucune trace de cette session ne sera conservée hors de cette cellule.', '> Accès accordé. Bienvenue, enquêteur.'].map(line).join('') },
      { k: 'TRANSMISSION 2 / 6', t: "Dossier d'accueil — l'agence SKELLY", h: () => `<p>SKELLY est une agence de renseignement chargée de <b>protéger les infrastructures numériques sensibles de l'État</b> : centres de données, serveurs d'archives, systèmes critiques.</p><div class="grid2" style="margin:14px 0"><div class="box"><div class="chip">DIVISION INFRASTRUCTURES</div><p style="font-size:14px;margin:6px 0 0">Construit et surveille les sites : le centre de données <b>HELIOS-7</b> (Grenoble), les serveurs d'archives <b>ARGOS</b>.</p></div><div class="box"><div class="chip">DIVISION PROTECTION</div><p style="font-size:14px;margin:6px 0 0">Programmes à habilitation restreinte. Vous n'en connaîtrez que ce que votre niveau permet.</p></div></div><p>À sa tête : la <b>Directrice Hélène Marchetti</b>, fondatrice et garante de l'agence.</p>` },
      { k: 'TRANSMISSION 3 / 6', t: 'Message de la Directrice', h: () => `<p style="font-size:18px;line-height:1.8">« Bonjour. Je suis Hélène Marchetti. Vous ne me connaissez pas, et vous n'existez pas officiellement : c'est ce qui vous rend utiles.</p><p style="font-size:18px;line-height:1.8">Cette nuit, quelqu'un est entré dans <b>ARGOS-3</b>, le serveur qui conserve nos archives les plus sensibles. Il signe <b>ZERO</b>.</p><p style="font-size:18px;line-height:1.8">Je ne peux pas confier cette enquête à mes équipes : la fuite vient peut-être de l'intérieur. Je la confie à vous quatre. »</p>` },
      { k: 'TRANSMISSION 4 / 6', t: "L'événement déclencheur : 06h12", h: () => `<pre class="out" style="color:#9fd6ba">ARGOS-3 — ALERTE SIEM — 12/03/2029, 06h12 (console opérateur)
Nature     : modification non autorisée de 14 fichiers sensibles
Compte     : tbrandt (ingénieur sécurité)
Poste      : WS-ARCH-07 (salle d'archives, niveau -1)
Vol        : aucune donnée exfiltrée
Observation: certains fichiers semblent avoir été modifiés avant d'exister.</pre><p>Rien n'a été volé. Rien n'a été détruit. Mais quelqu'un a pris soin de laisser des traces impossibles, et un pseudonyme : <b>ZERO</b>.</p>` },
      { k: 'TRANSMISSION 5 / 6', t: 'Ordre de mission', h: () => `<div class="box"><p><b>Objectif :</b> établir comment ZERO est entré, quand, avec quels moyens, qui il est, et pourquoi.</p><p style="margin-top:8px"><b>Règles de la cellule :</b></p><div class="blk">Chacun détient des pièces PRIVÉES : partagez-les, elles ne se devinent pas.</div><div class="blk">Votre rapport final est signé par chacun de vous.</div><div class="blk">Aucune arrestation sans prévenir la Directrice.</div><p style="margin-top:8px"><b>Première affectation :</b> le serveur <b>ARGOS-3</b>.</p></div>` },
      { k: 'TRANSMISSION 6 / 6', t: 'Votre affectation', h: () => `<div class="box" style="border-color:${my.color}77"><div class="chip">VOTRE SPÉCIALITÉ POUR CE CHAPITRE</div><div style="font:700 26px var(--head);color:${my.color};letter-spacing:.05em;margin:4px 0">${S.myRoles.map((r) => esc(specOf(r).name)).join(' + ')}</div><div style="color:var(--dim)">${esc(my.desc)}</div></div><p style="margin-top:14px;color:var(--dim)">Vos spécialités <b>changeront à chaque chapitre</b> : vous les découvrirez toutes. Personne ne détient seul la vérité.</p>` },
    ];
    const el = document.createElement('div'); el.className = 'cin';
    const draw = () => { const st = steps[i]; el.innerHTML = `<div class="in" style="width:min(760px,100%)"><div class="k">${st.k} · SKELLY SECURE-NET</div><h1 style="font-size:40px">${esc(st.t)}</h1><div class="pro">${st.h()}</div><div class="row" style="margin-top:24px;justify-content:space-between"><button class="btn ghost sm" data-p="skip">Passer l'introduction</button><div class="row">${i > 0 ? '<button class="btn sm" data-p="prev">← Précédent</button>' : ''}<button class="btn red" data-p="next">${i === steps.length - 1 ? 'Ouvrir le dossier →' : 'Continuer →'}</button></div></div></div>`;
      el.querySelectorAll('.pro p,.pro .box,.pro pre').forEach((n, k) => { if (!n.style.animationDelay) n.style.animationDelay = (0.15 + k * 0.5) + 's'; n.style.opacity = 0; n.style.animation = `fadeUp .8s ${0.15 + k * 0.5}s forwards`; });
      el.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { const a = b.dataset.p; if (a === 'skip' || (a === 'next' && i === steps.length - 1)) { el.remove(); prologueOpen = false; localStorage.setItem('zero_pro_' + S.code, '1'); return done(); } i += a === 'next' ? 1 : -1; draw(); }); };
    document.body.appendChild(el); draw();
  }
  function debriefCinematic() {
    if (!S || !S.debrief || document.querySelector('.cin')) return;
    const key = 'zero_deb_' + S.code + '_' + S.ch.id; if (localStorage.getItem(key)) return; localStorage.setItem(key, '1');
    const el = document.createElement('div'); el.className = 'cin';
    el.innerHTML = `<div class="in"><div class="k">CHAPITRE ${S.ch.id} TERMINÉ</div><h1 style="font-size:42px">${esc(S.ch.title)}</h1><h2>Ce que l'enquête vient de révéler</h2>${S.debrief.text.map((t, i) => `<p style="animation-delay:${0.5 + i * 1.3}s">${esc(t)}</p>`).join('')}<div style="margin-top:20px;opacity:0;animation:fadeUp .8s ${0.6 + S.debrief.text.length * 1.3}s forwards"><button class="btn red" id="deb-go">Continuer →</button></div></div>`;
    document.body.appendChild(el); document.getElementById('deb-go').onclick = () => { el.remove(); room = 'brief'; render(); };
  }

  // ---------- cinématique, fin de partie
  function cinematic() {
    if (!S || S.phase !== 'playing' || S.ch.status === 'finished') return;
    const key = S.code + '_' + S.ch.id; if (localStorage.getItem('zero_cin_' + key) || document.querySelector('.cin') || lastAnim === key) return;
    if (S.ch.id === 1 && !localStorage.getItem('zero_pro_' + S.code)) { if (!prologueOpen) showPrologue(() => cinematic()); return; }
    lastAnim = key;
    const el = document.createElement('div'); el.className = 'cin'; const my = specOf(S.myRoles[0]);
    el.innerHTML = `<div class="in"><div class="k">CHAPITRE ${S.ch.id} / ${S.meta.chapterCount}</div><h1>${esc(S.ch.title)}</h1><h2>${esc(S.ch.subtitle)}</h2>${S.ch.intro.map((t, i) => `<p style="animation-delay:${0.5 + i * 1.2}s">${esc(t)}</p>`).join('')}<div style="margin-top:22px;opacity:0;animation:fadeUp .8s ${0.7 + S.ch.intro.length * 1.2}s forwards"><div class="box" style="margin-bottom:16px;border-color:${my.color}66"><div class="chip">VOTRE SPÉCIALITÉ CE CHAPITRE</div><div style="font:700 22px var(--head);color:${my.color};letter-spacing:.05em;margin:4px 0">${esc(myRolesTxt())}</div><div style="color:var(--dim);font-size:13.5px">${esc(my.desc)}</div></div><button class="btn red" id="cin-go">Ouvrir le dossier →</button></div></div>`;
    document.body.appendChild(el);
    document.getElementById('cin-go').onclick = () => { localStorage.setItem('zero_cin_' + key, '1'); el.remove(); if (!localStorage.getItem('zero_tour_done')) setTimeout(tourStart, 350); };
  }
  function resultOverlay() {
    if (!S.result || document.querySelector('.endwrap')) return;
    const r = S.result, e = r.ending, word = { lumiere: 'AFFAIRE RÉSOLUE', incomplete: 'VÉRITÉ INCOMPLÈTE', scapegoat: 'ERREUR JUDICIAIRE', closed: 'DOSSIER CLASSÉ' }[e.id];
    const el = document.createElement('div'); el.className = 'endwrap';
    el.innerHTML = `<div class="endgrid"><div class="kraft"><div class="stamp ${e.tone}">${word}</div></div><div class="panel concl"><div class="chip">AFFAIRE #001 · CONCLUSION DE L'ENQUÊTE</div><h1>${esc(e.title.replace('FIN : ', ''))}</h1>${e.text.map((t) => `<p style="margin:10px 0;color:#c3cfe3">${esc(t)}</p>`).join('')}
      <div class="row" style="margin:16px 0;gap:30px"><div><div class="chip">SCORE FINAL</div><div class="sc">${r.score}</div></div><div><div class="chip">RANG</div><div class="sc" style="color:var(--red2)">${r.rank}</div><div class="chip">${esc(r.rankName)}</div></div><div class="chip">Indices utilisés : ${r.hintsUsed}<br>Pénalités : −${r.stats.hintPenalty + r.stats.wrongPenalty}<br>Qualité du rapport : ${r.stats.reportPct} %</div></div>
      <details><summary style="cursor:pointer;color:var(--blue);margin-bottom:8px">Détail du rapport</summary><table class="prog"><tr><th>Section</th><th>Résultat</th><th>Preuves</th><th>Points</th></tr>${r.rows.map((x) => `<tr><td>${esc(x.title)}</td><td>${x.ok ? '<span class="ck">✔</span>' : '<span style="color:var(--red2)">✗</span>'}</td><td>${x.hits}</td><td>${x.pts}/${x.max}</td></tr>`).join('')}</table></details>
      <div class="row" style="margin-top:16px"><button class="btn" data-end="view">Consulter le dossier</button><a class="btn red" href="/">Retour au menu</a></div></div></div>`;
    document.body.appendChild(el); el.querySelector('[data-end=view]').onclick = () => el.remove();
  }

  // ---------------------------------------------------------------- actions (délégation d'événements)
  function bindActions() {
    $app.querySelectorAll('[data-room]').forEach((b) => b.onclick = () => { room = b.dataset.room; if (room === 'chat') seenChat = Date.now(); render(); });
    $app.querySelectorAll('[data-act]').forEach((b) => b.onclick = (e) => action(b.dataset.act, b, e));
    $app.querySelectorAll('[data-goto]').forEach((b) => b.onclick = () => { room = b.dataset.goto; if (room === 'chat') seenChat = Date.now(); render(); });
    $app.querySelectorAll('[data-wperson]').forEach((b) => b.onclick = () => { selPerson = b.dataset.wperson; room = 'sus'; render(); });
    $app.querySelectorAll('[data-hidehelp]').forEach((b) => b.onclick = () => { localStorage.setItem('zero_help_' + b.dataset.hidehelp, '1'); render(); });
    $app.querySelectorAll('[data-sug]').forEach((b) => b.onclick = async () => { const r = await emit('zero:term', { cmd: b.dataset.sug }); if (!r.ok) toast(r.error, 'err'); });
    $app.querySelectorAll('[data-doc]').forEach((b) => b.onclick = async () => { selDoc = b.dataset.doc; render(); const d = S.docs.find((x) => x.id === selDoc); if (d && !d.locked && !d.examined && d.ch === S.ch.id) emit('zero:open-doc', { docId: selDoc }); });
    $app.querySelectorAll('[data-share]').forEach((b) => b.onclick = async () => { const r = await emit('zero:share', { docId: b.dataset.share }); toast(r.ok ? 'Document partagé avec l\'équipe.' : r.error, r.ok ? 'ok' : 'err'); });
    $app.querySelectorAll('[data-opendoc]').forEach((b) => b.onclick = () => { selDoc = b.dataset.opendoc; room = 'docs'; render(); emit('zero:open-doc', { docId: selDoc }); });
    $app.querySelectorAll('[data-person]').forEach((b) => b.onclick = () => { selPerson = b.dataset.person; render(); });
    $app.querySelectorAll('[data-ask]').forEach((b) => b.onclick = async () => { const [person, qid] = b.dataset.ask.split('|'); const r = await emit('zero:ask', { person, qid }); if (!r.ok) toast(r.error, 'err'); });
    $app.querySelectorAll('[data-confront]').forEach((b) => b.onclick = async () => { const person = b.dataset.confront; const ev = drafts['cf_' + person]; if (!ev) return toast('Choisissez une preuve partagée.', 'err'); const r = await emit('zero:confront', { person, evidence: ev }); if (!r.ok) toast(r.error, 'err'); });
    $app.querySelectorAll('[data-sub]').forEach((b) => b.onclick = async () => { const p = S.puzzles.find((x) => x.id === b.dataset.sub); const a = puzzleAnswer(p); if (a === undefined || a === '' || (Array.isArray(a) && !a.length && p.type === 'multi')) return toast('Saisissez une réponse.', 'err'); b.disabled = true; const r = await emit('zero:submit', { puzzleId: p.id, answer: a }); if (!r.ok) toast(r.error, 'err'); else if (r.correct) { toast('✔ Réponse exacte !', 'ok'); } else toast(r.message, 'err'); render(); });
    $app.querySelectorAll('[data-hint]').forEach((b) => b.onclick = async () => { if (!S.tutorial && !confirm('Un indice réduit le score de l\'équipe. Continuer ?')) return; const r = await emit('zero:hint', { puzzleId: b.dataset.hint }); if (!r.ok) toast(r.error, 'err'); });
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
    if (a === 'about') return aboutModal();
    if (a === 'tour') return tourStart();
    if (a === 'joinmode') { homeMode = 'join'; return render(); }
    if (a === 'menumode') { homeMode = 'menu'; pendingErr = ''; return render(); }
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
