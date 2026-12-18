/* =========================================================
   SKELLY — Édition Noël
   Décor d'ambiance : ciel étoilé, aurore, forêt enneigée,
   grand sapin décoré sur le côté, guirlande, neige en 3 plans
   de profondeur + parallaxe douce.

   100 % décoratif : aucun impact sur la logique des jeux.
   Pour désactiver complètement : retirer les 2 lignes
   <link noel.css> et <script noel.js> des pages HTML.
   ========================================================= */
(function () {
  'use strict';

  var KEY = 'skelly-noel';
  var root = document.documentElement;
  var LITE = /draw-(player|host)/.test(location.pathname); // pages de dessin : version allégée
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var enabled = true;
  try { enabled = localStorage.getItem(KEY) !== 'off'; } catch (e) {}

  if (LITE) root.classList.add('noel-lite');
  if (!enabled) root.classList.add('noel-off');

  /* ---------- utilitaires ---------- */
  function rng(seed) { // petit générateur déterministe : le décor est identique à chaque visite
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html) n.innerHTML = html;
    return n;
  }
  function f(n) { return Math.round(n * 10) / 10; }

  var BULB = ['#ffd98a', '#ff6f83', '#8fd3ff', '#fff1d0', '#86e3b4'];
  function glowDefs(p) {
    return BULB.map(function (c, i) {
      return '<radialGradient id="' + p + 'g' + i + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".95"/>' +
        '<stop offset=".35" stop-color="' + c + '" stop-opacity=".32"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>';
    }).join('');
  }

  /* ---------- LE GRAND SAPIN ---------- */
  function treeSVG(p, seed, animated) {
    var R = rng(seed), cx = 210, tiers = 7, T = [], i, k;
    for (i = 0; i < tiers; i++) {
      T.push({ top: 70 + i * 90, bot: 70 + i * 90 + 150 + i * 8, hw: 48 + i * 21, n: 4 + i });
    }
    function hem(t) { // bord inférieur festonné, de droite à gauche
      var w = 2 * t.hw / t.n, d = '';
      for (var j = 0; j < t.n; j++) {
        var x1 = cx + t.hw - j * w, x2 = x1 - w;
        d += ' Q' + f((x1 + x2) / 2) + ',' + (t.bot + 20) + ' ' + f(x2) + ',' + t.bot;
      }
      return d;
    }
    var defs =
      glowDefs(p) +
      '<linearGradient id="' + p + 'pine" x1="0" x2="1" y1="0" y2="0">' +
        '<stop offset="0" stop-color="#24705a"/><stop offset=".45" stop-color="#14473a"/><stop offset="1" stop-color="#0a2c25"/></linearGradient>' +
      '<linearGradient id="' + p + 'trunk" x1="0" x2="1"><stop offset="0" stop-color="#4a3022"/><stop offset="1" stop-color="#22140e"/></linearGradient>' +
      '<radialGradient id="' + p + 'star"><stop offset="0" stop-color="#fff3c4" stop-opacity=".9"/><stop offset=".3" stop-color="#ffd98a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + p + 'starfill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d2"/><stop offset="1" stop-color="#e0b867"/></linearGradient>' +
      '<radialGradient id="' + p + 'ground"><stop offset="0" stop-color="#e8f3fb" stop-opacity=".75"/><stop offset=".6" stop-color="#cfe3f1" stop-opacity=".3"/><stop offset="1" stop-color="#cfe3f1" stop-opacity="0"/></radialGradient>' +
      [['red', '#ffa3ae', '#c23b4a', '#601220'], ['gold', '#fff1c0', '#e0b867', '#7d5a1e'],
       ['ice', '#e6f6ff', '#8fc6e6', '#2f5f80'], ['silver', '#ffffff', '#c9d3da', '#66737c']].map(function (b) {
        return '<radialGradient id="' + p + 'b' + b[0] + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="' + b[1] + '"/><stop offset=".45" stop-color="' + b[2] + '"/><stop offset="1" stop-color="' + b[3] + '"/></radialGradient>';
      }).join('');

    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 880" style="overflow:visible"><defs>' + defs + '</defs>';
    s += '<rect x="' + (cx - 19) + '" y="780" width="38" height="80" fill="url(#' + p + 'trunk)"/>';

    // branches : de la plus basse à la plus haute (les hautes recouvrent les basses)
    for (i = tiers - 1; i >= 0; i--) {
      var t = T[i], body = 'M' + cx + ',' + t.top + ' L' + (cx + t.hw) + ',' + t.bot + hem(t) + ' Z';
      s += '<path d="' + body + '" transform="translate(0,13)" fill="#03110d" opacity=".55"/>';
      s += '<path d="' + body + '" fill="url(#' + p + 'pine)"/>';
      // liseré de lumière côté lune (gauche)
      s += '<path d="M' + cx + ',' + (t.top + 2) + ' L' + f(cx - t.hw + 6) + ',' + (t.bot - 4) + '" stroke="#bff0dc" stroke-opacity=".16" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
      // neige posée sur le bout des branches
      var dash = f(16 + R() * 18) + ' ' + f(5 + R() * 9) + ' ' + f(8 + R() * 12) + ' ' + f(6 + R() * 8);
      s += '<path d="M' + (cx + t.hw) + ',' + t.bot + hem(t) + '" stroke="#eef7fd" stroke-opacity=".82" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + dash + '" fill="none"/>';
    }

    // neige au sol
    s += '<ellipse cx="' + cx + '" cy="858" rx="270" ry="22" fill="url(#' + p + 'ground)"/>';

    // cadeaux
    function gift(x, y, w, h, c, rb) {
      return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="' + c + '"/>' +
        '<rect x="' + (x + w / 2 - 4) + '" y="' + y + '" width="8" height="' + h + '" fill="' + rb + '"/>' +
        '<rect x="' + x + '" y="' + (y + h * .36) + '" width="' + w + '" height="7" fill="' + rb + '"/>' +
        '<ellipse cx="' + (x + w / 2 - 7) + '" cy="' + (y - 3) + '" rx="8" ry="5" fill="' + rb + '" transform="rotate(-18 ' + (x + w / 2 - 7) + ' ' + (y - 3) + ')"/>' +
        '<ellipse cx="' + (x + w / 2 + 7) + '" cy="' + (y - 3) + '" rx="8" ry="5" fill="' + rb + '" transform="rotate(18 ' + (x + w / 2 + 7) + ' ' + (y - 3) + ')"/></g>';
    }
    s += gift(52, 814, 60, 44, '#8e2f3d', '#e0b867');
    s += gift(112, 830, 44, 28, '#24566f', '#f3ead6');
    s += gift(276, 820, 62, 38, '#2c6a4f', '#e0b867');
    s += gift(338, 836, 36, 22, '#7a5a2a', '#f3ead6');

    // guirlandes lumineuses (les halos animés vont dans des calques séparés : bien plus léger)
    var NL = animated ? 5 : 0, gl = [], lights = '';
    for (k = 0; k < NL; k++) gl.push('');
    for (i = 0; i < tiers; i++) {
      var tt = T[i], y0 = tt.top + (tt.bot - tt.top) * .56, hwAt = tt.hw * .56;
      var Lx = cx - hwAt + 5, Rx = cx + hwAt - 5, Cy = y0 + 54;
      s += '<path d="M' + f(Lx) + ',' + f(y0) + ' Q' + cx + ',' + f(Cy) + ' ' + f(Rx) + ',' + f(y0) + '" stroke="#06150f" stroke-opacity=".85" stroke-width="1.6" fill="none"/>';
      var m = 5 + i;
      for (k = 0; k < m; k++) {
        var u = (k + .5) / m, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
        var x = a * Lx + b * cx + c * Rx, y = a * y0 + b * Cy + c * y0 + 3;
        var ci = Math.floor(R() * BULB.length);
        var glow = '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="11" fill="url(#' + p + (animated ? 'l' : '') + 'g' + ci + ')"/>';
        if (animated) gl[Math.floor(R() * NL)] += glow; else lights += glow;
        lights += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="2.7" fill="' + BULB[ci] + '"/>';
      }
    }
    s += lights;

    // boules
    var kinds = ['red', 'gold', 'ice', 'silver', 'red', 'gold'];
    for (i = 1; i < tiers - 1; i++) {
      var t2 = T[i], w2 = 2 * t2.hw / t2.n, used = {};
      for (k = 0; k < 2; k++) {
        var j = 1 + Math.floor(R() * (t2.n - 2));
        if (used[j]) continue; used[j] = 1;
        var bx = cx + t2.hw - (j + .5) * w2, by0 = t2.bot + 9, r = 8 + R() * 4, kind = kinds[Math.floor(R() * kinds.length)];
        s += '<line x1="' + f(bx) + '" y1="' + by0 + '" x2="' + f(bx) + '" y2="' + f(by0 + 9) + '" stroke="#e0b867" stroke-opacity=".7" stroke-width="1"/>' +
          '<rect x="' + f(bx - 2.5) + '" y="' + f(by0 + 7) + '" width="5" height="4" rx="1" fill="#e0b867"/>' +
          '<circle cx="' + f(bx) + '" cy="' + f(by0 + 11 + r) + '" r="' + f(r) + '" fill="url(#' + p + 'b' + kind + ')"/>' +
          '<circle cx="' + f(bx - r * .35) + '" cy="' + f(by0 + 11 + r * .65) + '" r="' + f(r * .2) + '" fill="#fff" fill-opacity=".7"/>';
      }
    }

    // étoile
    var pts = [], q;
    for (q = 0; q < 10; q++) {
      var rr = q % 2 ? 11 : 26, ang = -Math.PI / 2 + q * Math.PI / 5;
      pts.push(f(cx + Math.cos(ang) * rr) + ',' + f(48 + Math.sin(ang) * rr));
    }
    s += (animated ? '' : '<circle cx="' + cx + '" cy="48" r="78" fill="url(#' + p + 'star)"/>') +
      '<polygon points="' + pts.join(' ') + '" fill="url(#' + p + 'starfill)" stroke="#fff6d2" stroke-opacity=".6" stroke-width="1" stroke-linejoin="round"/>';
    s += '</svg>';
    if (!animated) return s;

    var head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 880" style="overflow:visible"><defs>';
    var out = [s];
    for (k = 0; k < NL; k++) out.push('<div class="twl twl' + k + '">' + head + glowDefs(p + 'l') + '</defs>' + gl[k] + '</svg></div>');
    out.push('<div class="twl twl-star">' + head + '<radialGradient id="' + p + 'sg"><stop offset="0" stop-color="#fff3c4" stop-opacity=".9"/><stop offset=".3" stop-color="#ffd98a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="' + cx + '" cy="48" r="78" fill="url(#' + p + 'sg)"/></svg></div>');
    return out.join('');
  }

  /* ---------- FORÊT AU LOIN ---------- */
  function pine(x, base, h, w) {
    var tiers = 4, right = [], left = [], t;
    var apex = [x, base - h];
    for (t = 0; t < tiers; t++) {
      var yb = base - h + h * (0.30 + 0.70 * (t + 1) / tiers) * 0.97, hw = w * (t + 1) / tiers;
      right.push([x + hw, yb]);
      left.push([x - hw, yb]);
      if (t < tiers - 1) { right.push([x + hw * .5, yb]); left.push([x - hw * .5, yb]); }
    }
    var d = 'M' + f(apex[0]) + ',' + f(apex[1]);
    right.forEach(function (p) { d += ' L' + f(p[0]) + ',' + f(p[1]); });
    d += ' L' + f(x + 3) + ',' + base + ' L' + f(x - 3) + ',' + base;
    left.slice().reverse().forEach(function (p) { d += ' L' + f(p[0]) + ',' + f(p[1]); });
    return d + ' Z';
  }
  function row(seed, base, hMin, hMax, gapMin, gapMax, fill, opacity, skipCenter) {
    var R = rng(seed), x = -40, d = '';
    while (x < 1680) {
      var h = hMin + R() * (hMax - hMin);
      if (!(skipCenter && x > 380 && x < 1250)) d += pine(x, base, h, h * .36);
      x += gapMin + R() * (gapMax - gapMin);
    }
    return '<path d="' + d + '" fill="' + fill + '" fill-opacity="' + opacity + '"/>';
  }
  function hillsSVG() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice"><defs>' +
      '<linearGradient id="hfog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9cc6e0" stop-opacity="0"/><stop offset=".6" stop-color="#9cc6e0" stop-opacity=".13"/><stop offset="1" stop-color="#9cc6e0" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="hsnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcecf8" stop-opacity=".34"/><stop offset="1" stop-color="#dcecf8" stop-opacity=".05"/></linearGradient></defs>' +
      row(11, 340, 70, 130, 36, 58, '#16405e', .55) +
      '<rect x="0" y="250" width="1600" height="140" fill="url(#hfog)"/>' +
      row(23, 378, 100, 180, 48, 80, '#0c2a3c', .8) +
      '<path d="M0,392 C260,366 520,388 820,372 S1380,382 1600,366 L1600,420 L0,420 Z" fill="url(#hsnow)"/>' +
      row(37, 428, 150, 250, 92, 150, '#061622', .96, true) +
      '</svg>';
  }

  /* ---------- GUIRLANDE EN HAUT D'ÉCRAN ---------- */
  function garlandSVG(W) {
    var n = Math.max(2, Math.round(W / 170)), seg = W / n, H = 64, R = rng(5), d = 'M0,-2', cores = '', s, k, NL = 4, gl = ['', '', '', ''];
    for (s = 0; s < n; s++) {
      var x0 = s * seg, x1 = x0 + seg, cx = x0 + seg / 2, cy = 44;
      d += ' Q' + f(cx) + ',' + cy + ' ' + f(x1) + ',-2';
      for (k = 0; k < 5; k++) {
        var u = (k + .5) / 5, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
        var x = a * x0 + b * cx + c * x1, y = a * -2 + b * cy + c * -2;
        var ci = (s * 5 + k) % BULB.length;
        cores += '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(x) + '" y2="' + f(y + 6) + '" stroke="#08130e" stroke-width="2"/>' +
          '<circle cx="' + f(x) + '" cy="' + f(y + 11) + '" r="2.8" fill="' + BULB[ci] + '"/>';
        gl[Math.floor(R() * NL)] += '<circle cx="' + f(x) + '" cy="' + f(y + 11) + '" r="12" fill="url(#gal' + 'g' + ci + ')"/>';
      }
    }
    var head = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">';
    var out = head + '<path d="' + d + '" stroke="#08130e" stroke-width="1.6" fill="none"/>' + cores + '</svg>';
    for (k = 0; k < NL; k++) out += '<div class="twl twlg' + k + '">' + head + '<defs>' + glowDefs('gal') + '</defs>' + gl[k] + '</svg></div>';
    return out;
  }

  /* ---------- CONSTRUCTION DU DÉCOR ---------- */
  var scene = el('div'); scene.id = 'noel-scene'; scene.setAttribute('aria-hidden', 'true');
  var sky = el('div', 'nl nl-sky', '<div class="nl-moon"></div>');
  var back = el('canvas', 'nl nl-back');
  var hills = el('div', 'nl nl-hills', hillsSVG());
  var treeSmall = el('div', 'nl nl-tree nl-tree-far', treeSVG('ts', 21, false));
  var tree = el('div', 'nl nl-tree nl-tree-main', treeSVG('tm', 7, true));
  var bokeh = el('div', 'nl nl-bokeh');
  var garland = el('div', 'nl nl-garland');
  (function () {
    var R = rng(9), cols = ['255,217,138', '255,111,131', '143,211,255', '134,227,180', '255,241,208'];
    for (var i = 0; i < 8; i++) {
      var b = el('i'), size = 46 + R() * 90;
      b.style.cssText = 'left:' + f(R() * 100) + '%;top:' + f(6 + R() * 80) + '%;width:' + f(size) + 'px;height:' + f(size) + 'px;' +
        'background:radial-gradient(circle,rgba(' + cols[i % cols.length] + ',' + f(.10 + R() * .09) + ') 0%,rgba(' + cols[i % cols.length] + ',0) 68%);' +
        'animation-duration:' + f(16 + R() * 16) + 's;animation-delay:-' + f(R() * 20) + 's';
      bokeh.appendChild(b);
    }
  })();

  var front = el('canvas'); front.id = 'noel-fg';
  var toggle = el('button'); toggle.id = 'noel-toggle'; toggle.type = 'button';
  toggle.title = "Activer / couper l'ambiance de Noël"; toggle.setAttribute('aria-label', "Activer ou couper l'ambiance de Noël");
  toggle.textContent = '❄';

  [sky, back, hills, treeSmall, tree, bokeh, garland].forEach(function (n) { scene.appendChild(n); });
  function mount() {
    document.body.insertBefore(scene, document.body.firstChild);
    if (!LITE) document.body.appendChild(front);
    if (!LITE) document.body.appendChild(toggle);
    buildGarland();
    sizeCanvases();
    applyState();
  }

  var lastGW = 0;
  function buildGarland() {
    var W = window.innerWidth;
    if (LITE || Math.abs(W - lastGW) < 40) return;
    lastGW = W; garland.innerHTML = garlandSVG(W);
  }

  /* ---------- NEIGE (canvas) ---------- */
  var W = 0, H = 0, dpr = 1, bctx = back.getContext('2d'), fctx = front.getContext('2d');
  var stars = [], far = [], mid = [], near = [], shoot = null, nextShoot = 8;
  var sprite = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  })();
  var degraded = false;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function populate() {
    var small = W < 600, k = (small ? .6 : 1) * (degraded ? .5 : 1), i;
    stars = []; far = []; mid = []; near = [];
    var ns = Math.round(clamp(W * H / 9000, 40, 170) * (LITE ? .5 : 1) * (small ? .7 : 1));
    for (i = 0; i < ns; i++) stars.push({ x: Math.random() * W, y: Math.random() * H * .62, r: rand(.4, 1.25), ph: rand(0, 6.3), sp: rand(.6, 2.2), warm: Math.random() < .25 });
    var nf = Math.round(clamp(W * H / 14000, 25, 90) * k * (LITE ? .6 : 1));
    for (i = 0; i < nf; i++) far.push(flake(rand(.5, 1.1), rand(10, 22), rand(.25, .55), .6));
    if (!LITE) {
      var nm = Math.round(clamp(W * H / 24000, 14, 60) * k);
      for (i = 0; i < nm; i++) mid.push(flake(rand(1, 1.8), rand(28, 48), rand(.35, .6), 1));
      var nn = Math.round(clamp(W / 70, 7, 24) * k);
      for (i = 0; i < nn; i++) near.push(flake(rand(3, 7), rand(70, 120), rand(.14, .3), 2.2));
    }
  }
  function flake(r, vy, a, kw) {
    return { x: Math.random() * W, y: Math.random() * H, r: r, vy: vy, a: a, kw: kw, ph: rand(0, 6.3), fr: rand(.4, 1.3), amp: rand(4, 16) * kw };
  }

  function sizeCanvases() {
    W = window.innerWidth; H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    back.width = Math.round(W * dpr); back.height = Math.round(H * dpr);
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    front.width = W; front.height = H; // premier plan en 1x : les gros flocons sont flous de toute façon
    populate();
  }

  function wind(t) { return 8 + 14 * Math.sin(t * .13) + 8 * Math.sin(t * .37 + 1.3); }

  function move(list, dt, t) {
    var w = wind(t);
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      p.y += p.vy * dt;
      p.x += (w * p.kw + Math.cos(t * p.fr + p.ph) * p.amp) * dt;
      if (p.y > H + 12) { p.y = -12; p.x = Math.random() * W; }
      if (p.x < -24) p.x = W + 24; else if (p.x > W + 24) p.x = -24;
    }
  }

  function draw(t) {
    var i, p;
    bctx.clearRect(0, 0, W, H);
    for (i = 0; i < stars.length; i++) {
      p = stars[i];
      var tw = .35 + .65 * (.5 + .5 * Math.sin(t * p.sp + p.ph));
      bctx.fillStyle = (p.warm ? 'rgba(255,236,200,' : 'rgba(215,232,255,') + f(tw * .85) + ')';
      bctx.beginPath(); bctx.arc(p.x, p.y, p.r, 0, 6.2832); bctx.fill();
    }
    if (shoot) {
      var g = bctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * .16, shoot.y - shoot.vy * .16);
      g.addColorStop(0, 'rgba(255,255,255,' + f(shoot.life) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      bctx.strokeStyle = g; bctx.lineWidth = 1.6; bctx.lineCap = 'round';
      bctx.beginPath(); bctx.moveTo(shoot.x, shoot.y); bctx.lineTo(shoot.x - shoot.vx * .16, shoot.y - shoot.vy * .16); bctx.stroke();
    }
    bctx.fillStyle = '#fff';
    for (i = 0; i < far.length; i++) {
      p = far[i]; bctx.globalAlpha = p.a;
      bctx.beginPath(); bctx.arc(p.x, p.y, p.r, 0, 6.2832); bctx.fill();
    }
    bctx.globalAlpha = 1;

    if (LITE) return;
    fctx.clearRect(0, 0, W, H);
    fctx.fillStyle = '#fff';
    for (i = 0; i < mid.length; i++) {
      p = mid[i]; fctx.globalAlpha = p.a;
      fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, 6.2832); fctx.fill();
    }
    for (i = 0; i < near.length; i++) {
      p = near[i]; fctx.globalAlpha = p.a;
      var s = p.r * 2.6; fctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
    }
    fctx.globalAlpha = 1;
  }

  /* ---------- BOUCLE D'ANIMATION ---------- */
  var running = false, raf = 0, last = 0, tAcc = 0, frames = 0, probe = 0;
  var px = 0, py = 0, tx = 0, ty = 0, shownX = 0, shownY = 0;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    var dt = Math.min((now - last) / 1000, .05); last = now; tAcc += dt;

    // si l'appareil rame (< ~32 images/s en moyenne), on allège automatiquement, une seule fois
    if (!degraded && frames < 200) {
      frames++;
      if (frames > 40) probe += dt;
      if (frames === 160 && probe / 120 > .031) { degraded = true; root.classList.add('noel-lite'); populate(); }
    }

    move(far, dt, tAcc); move(mid, dt, tAcc); move(near, dt, tAcc);
    if (shoot) {
      shoot.x += shoot.vx * dt; shoot.y += shoot.vy * dt; shoot.life -= dt * 1.1;
      if (shoot.life <= 0) shoot = null;
    } else if (!LITE && tAcc > nextShoot) {
      shoot = { x: rand(W * .15, W * .8), y: rand(H * .04, H * .25), vx: rand(380, 560), vy: rand(130, 220), life: 1 };
      nextShoot = tAcc + rand(14, 30);
    }
    draw(tAcc);

    px += (tx - px) * Math.min(1, dt * 3); py += (ty - py) * Math.min(1, dt * 3);
    if (Math.abs(px - shownX) > .002 || Math.abs(py - shownY) > .002) {
      shownX = px; shownY = py;
      scene.style.setProperty('--px', f(px * 100) / 100); scene.style.setProperty('--py', f(py * 100) / 100);
    }
  }
  function start() {
    if (running || reduce) { if (reduce) draw(0); return; }
    running = true; last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function applyState() {
    toggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    if (enabled) { root.classList.remove('noel-off'); start(); } else { root.classList.add('noel-off'); stop(); }
  }
  toggle.addEventListener('click', function () {
    enabled = !enabled;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) {}
    applyState();
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else if (enabled) start();
  });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !W) return;
    tx = (e.clientX / W - .5) * 2; ty = (e.clientY / H - .5) * 2;
  }, { passive: true });

  var rt, lastW = window.innerWidth, lastH = window.innerHeight;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      var w = window.innerWidth, h = window.innerHeight;
      if (w === lastW && Math.abs(h - lastH) < 120) return; // barre d'adresse mobile : on ignore
      lastW = w; lastH = h; sizeCanvases(); buildGarland(); if (!running && enabled) draw(tAcc);
    }, 160);
  });

  /* ---------- COMPTE À REBOURS (si la page a un #noel-chip) ---------- */
  function chip() {
    var c = document.getElementById('noel-chip');
    if (!c) return;
    var d = new Date(), m = d.getMonth(), day = d.getDate(), txt = '';
    if (m === 11 && day < 24) { var n = 25 - day; txt = '🎄 Plus que ' + n + ' jour' + (n > 1 ? 's' : '') + ' avant Noël'; }
    else if (m === 11 && day === 24) txt = '🎁 Ce soir, c’est le réveillon !';
    else if (m === 11 && day === 25) txt = '🎅 Joyeux Noël !';
    else if (m === 11 && day < 31) { var r = 32 - day; txt = '🥂 Plus que ' + r + ' jour' + (r > 1 ? 's' : '') + ' avant la nouvelle année'; }
    else if (m === 11 && day === 31) txt = '🥂 Ce soir, c’est la Saint-Sylvestre !';
    else if (m === 0 && day <= 3) txt = '🎆 Bonne année !';
    if (txt) { c.textContent = txt; c.hidden = false; }
  }

  function init() { mount(); chip(); }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
