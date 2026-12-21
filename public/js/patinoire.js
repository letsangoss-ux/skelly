/* =========================================================
   SKELLY — La patinoire (page d'accueil)
   4 patineurs qui traversent l'écran en arrière-plan.

   POUR METTRE LES VRAIES TÊTES DES AMIS :
   déposer 4 photos dans  public/images/skaters/
   nommées  ami1.png  ami2.png  ami3.png  ami4.png
   (.jpg ou .webp marchent aussi). Idéalement des carrés
   recadrés sur le visage. Aucun autre changement à faire :
   tant qu'une photo n'existe pas, le visage dessiné reste.

   Quel ami = quel patineur :
     ami1 → la patineuse gracieuse (arabesque)
     ami2 → le téméraire qui agite les bras
     ami3 → celui qui pousse une chaise
     ami4 → celui qui glisse sur le dos
   ========================================================= */
(function () {
  'use strict';

  var HEAD_DIR = '/images/skaters/';
  var EXTS = ['png', 'jpg', 'webp'];

  var scene = document.getElementById('noel-scene');
  if (!scene) return;

  var NS = 'http://www.w3.org/2000/svg';
  var SKIN = '#f2d2b0', INK = '#4a2f22', LEG = '#1b2f45', BOOT = '#0e1f2b', BLADE = '#dfeaf2';

  /* ---------- visages placeholder ---------- */
  var FACES = {
    calm:
      '<path d="M11 18Q14.5 14.5 18 18M22 18Q25.5 14.5 29 18" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M13.5 26Q20 32 26.5 26" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<circle cx="9" cy="24" r="3" fill="#e9967f" opacity=".45"/><circle cx="31" cy="24" r="3" fill="#e9967f" opacity=".45"/>',
    panic:
      '<circle cx="14" cy="17" r="4.4" fill="#fff"/><circle cx="26" cy="17" r="4.4" fill="#fff"/>' +
      '<circle cx="14.6" cy="17.6" r="1.8" fill="' + INK + '"/><circle cx="25.4" cy="17.6" r="1.8" fill="' + INK + '"/>' +
      '<path d="M9 9.5Q14 6 18 9M22 9Q26 6 31 9.5" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="20" cy="29" rx="3.6" ry="4.6" fill="#7a2e2e"/>',
    focus:
      '<circle cx="15.5" cy="19" r="2.1" fill="' + INK + '"/><circle cx="27.5" cy="19" r="2.1" fill="' + INK + '"/>' +
      '<path d="M10 13L18 16M30 13L22 16" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M13 29Q16.5 25.5 20 29T27 29" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/>',
    dizzy:
      '<path d="M11 14L19 22M19 14L11 22M21 14L29 22M29 14L21 22" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M14 29Q20 23.5 26 29" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/>'
  };
  function face(kind) {
    return '<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="' + SKIN + '"/>' + FACES[kind] + '</svg>';
  }

  /* ---------- petits morceaux de dessin réutilisables ---------- */
  function limb(d, c, w) {
    return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + (w || 7) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function hand(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="3.6" fill="' + SKIN + '"/>'; }
  function skate(cx, y) { // botte + lame posée à y
    return '<rect x="' + (cx - 7) + '" y="' + (y - 9) + '" width="14" height="8" rx="3" fill="' + BOOT + '"/>' +
      '<path d="M' + (cx - 10) + ' ' + (y + 2) + 'L' + (cx + 10) + ' ' + (y + 2) + 'M' + (cx - 5) + ' ' + (y - 1) + 'L' + (cx - 5) + ' ' + (y + 2) + 'M' + (cx + 5) + ' ' + (y - 1) + 'L' + (cx + 5) + ' ' + (y + 2) +
      '" stroke="' + BLADE + '" stroke-width="2.6" stroke-linecap="round" fill="none"/>';
  }
  function svg(w, h, inner) {
    return '<svg xmlns="' + NS + '" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + inner + '</svg>';
  }

  /* ---------- LES 4 PATINEURS ---------- */
  var RED = '#B8404F', GREEN = '#2F6B52', BLUE = '#24566f', GOLD = '#C89B4A';

  var SKATERS = [
    { // 1 — la gracieuse : arabesque, écharpe au vent. Loin, lente, vers la droite.
      key: 'ami1', dir: 'r', w: 100, h: 124, head: [32, 1, 36], face: 'calm',
      lane: '17vh', k: .8, t: '52s', delay: '-14s', x0: '14vw', sh: [18, 64], bob: '2.2s',
      body:
        '<g class="sw">' +
          '<path class="scarf" d="M44 41Q28 40 20 50Q14 57 5 54" stroke="#F6F1E7" stroke-width="5.5" fill="none" stroke-linecap="round"/>' +
          limb('M46 84L24 94L9 85', LEG) +
          '<path d="M2 91L15 79" stroke="' + BLADE + '" stroke-width="2.6" stroke-linecap="round"/><circle cx="9" cy="86" r="4.5" fill="' + BOOT + '"/>' +
          limb('M52 84L54 108', LEG) + skate(54, 114) +
          '<path d="M41 38Q50 34 59 38L68 87Q50 93 32 87Z" fill="' + RED + '"/>' +
          '<path d="M36 74Q50 80 64 74" stroke="#E0B867" stroke-width="3" fill="none"/>' +
          limb('M43 46L22 40L8 28', RED, 6) + hand(8, 28) +
          limb('M57 46L80 38L94 24', RED, 6) + hand(94, 24) +
        '</g>'
    },
    { // 2 — le téméraire : moulinets, gouttes de sueur. Vers la gauche.
      key: 'ami2', dir: 'l', flip: true, w: 100, h: 124, head: [32, 1, 36], face: 'panic', headClass: 'hd-shake',
      lane: '11.5vh', k: .92, t: '41s', delay: '-9s', x0: '60vw', sh: [14, 72], bob: '.5s',
      body:
        '<g class="wob">' +
          limb('M44 84L27 106', LEG) + skate(24, 113) +
          limb('M56 84L73 106', LEG) + skate(76, 113) +
          '<path d="M40 38Q50 34 60 38L64 87Q50 91 36 87Z" fill="' + GREEN + '"/>' +
          '<path d="M38 62L62 62" stroke="#F6F1E7" stroke-width="3.2"/>' +
          '<g class="arm armL">' + limb('M42 46L16 56', GREEN, 6) + hand(15, 57) + '</g>' +
          '<g class="arm armR">' + limb('M58 46L84 56', GREEN, 6) + hand(85, 57) + '</g>' +
        '</g>' +
        '<path class="drop" d="M78 8q3.5 6 0 9.5q-3.5-3.5 0-9.5z" fill="#8fd3ff"/>' +
        '<path class="drop d2" d="M21 6q3.5 6 0 9.5q-3.5-3.5 0-9.5z" fill="#8fd3ff"/>'
    },
    { // 3 — la chaise : débutant accroché à son siège. Lent, vers la droite.
      key: 'ami3', dir: 'r', w: 114, h: 124, head: [40, 6, 36], face: 'focus',
      lane: '2.5vh', k: 1.06, t: '78s', delay: '-47s', x0: '38vw', sh: [8, 104], bob: '1.1s',
      body:
        '<g class="shuf">' +
          limb('M44 88L54 102L47 112', LEG) + skate(47, 118) +
          limb('M42 88L32 102L26 112', LEG) + skate(26, 118) +
          limb('M57 44L52 90', BLUE, 22) +
          '<path d="M47 66L63 66" stroke="#F6F1E7" stroke-width="3.2"/>' +
          // la chaise
          '<path d="M101 52L101 80" stroke="#8a6a45" stroke-width="4.5" stroke-linecap="round"/>' +
          '<path d="M96 54L107 54" stroke="#8a6a45" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M86 80L108 80" stroke="#8a6a45" stroke-width="4.5" stroke-linecap="round"/>' +
          '<path d="M89 82L89 114M106 82L106 114" stroke="#6e5234" stroke-width="3.6" stroke-linecap="round"/>' +
          limb('M60 52L80 61L99 58', BLUE, 6) + hand(100, 58) +
        '</g>'
    },
    { // 4 — le plat : sur le dos, pieds devant, étoiles qui tournent. Vers la gauche.
      key: 'ami4', dir: 'l', w: 156, h: 76, head: [119, 13, 34], face: 'dizzy',
      lane: '7vh', k: .98, t: '63s', delay: '-31s', x0: '78vw', sh: [20, 120], bob: '3s', rotHead: -8,
      body:
        '<g class="rock">' +
          limb('M58 38L30 14', LEG) +
          '<circle cx="28" cy="12" r="5" fill="' + BOOT + '"/><path d="M19 17L36 6" stroke="' + BLADE + '" stroke-width="2.6" stroke-linecap="round"/>' +
          limb('M64 47L36 38', LEG) +
          '<circle cx="33" cy="37" r="5" fill="' + BOOT + '"/><path d="M26 45L40 30" stroke="' + BLADE + '" stroke-width="2.6" stroke-linecap="round"/>' +
          limb('M66 44L108 44', GOLD, 22) +
          '<path d="M86 34L86 54" stroke="#F6F1E7" stroke-width="3.2"/>' +
          limb('M100 50L88 58', GOLD, 6) + hand(87, 58) +
          '<g class="wave">' + limb('M104 38L107 9', GOLD, 6) + hand(107, 8) + '</g>' +
        '</g>',
      fx:
        '<g class="orbit">' +
          [0, 120, 240].map(function (a) {
            return '<path transform="rotate(' + a + ' 136 30) translate(136 3)" d="M0-5L1.6-1.6L5 0L1.6 1.6L0 5L-1.6 1.6L-5 0L-1.6-1.6Z" fill="#F4D58A"/>';
          }).join('') +
        '</g>'
    }
  ];

  /* ---------- la glace ---------- */
  var rink = document.createElement('div');
  rink.className = 'pk-rink';
  rink.innerHTML =
    '<svg viewBox="0 0 1000 300" preserveAspectRatio="none"><g fill="none" stroke="#fff" stroke-linecap="round">' +
    '<path d="M70 120Q330 40 620 70T950 140" stroke-opacity=".10" stroke-width="1.4"/>' +
    '<path d="M20 170Q300 90 560 130T980 190" stroke-opacity=".08" stroke-width="1.2"/>' +
    '<path d="M180 70Q420 20 700 60" stroke-opacity=".09" stroke-width="1.2"/>' +
    '<path d="M90 210Q380 150 640 200T940 230" stroke-opacity=".07" stroke-width="1.2"/>' +
    '<path d="M360 55Q540 100 760 95" stroke-opacity=".08" stroke-width="1"/>' +
    '</g></svg>';

  /* ---------- assemblage ---------- */
  var layer = document.createElement('div');
  layer.id = 'pk-layer';

  var heads = []; // pour la pose des photos
  SKATERS.forEach(function (s) {
    var el = document.createElement('div');
    el.className = 'pk ' + (s.dir === 'l' ? 'pk-l' : 'pk-r');
    el.style.cssText = '--b:' + s.lane + ';--k:' + s.k + ';--t:' + s.t + ';--d:' + s.delay + ';--x0:' + s.x0;

    var fxHtml = s.fx ? '<div class="fx">' + svg(s.w, s.h, s.fx) + '</div>' : '';
    el.innerHTML =
      '<div class="pk-in"><div class="pk-bob" style="--bob:' + s.bob + '">' +
        '<div class="pk-body' + (s.flip ? ' flip' : '') + '" style="width:' + s.w + 'px;height:' + s.h + 'px">' +
          '<i class="sh" style="left:' + s.sh[0] + 'px;width:' + s.sh[1] + 'px"></i>' +
          svg(s.w, s.h, s.body) +
        '</div>' +
        '<div class="hd ' + (s.headClass || '') + '" style="left:' + s.head[0] + 'px;top:' + s.head[1] + 'px;width:' + s.head[2] + 'px;height:' + s.head[2] + 'px' +
          (s.rotHead ? ';transform:rotate(' + s.rotHead + 'deg)' : '') + '">' + face(s.face) + '</div>' +
        fxHtml +
      '</div></div>';
    layer.appendChild(el);
    heads.push({ key: s.key, node: el.querySelector('.hd') });
  });

  var hills = scene.querySelector('.nl-hills');
  var bokeh = scene.querySelector('.nl-bokeh');
  scene.insertBefore(rink, hills ? hills.nextSibling : scene.firstChild);   // la glace passe derrière les sapins
  scene.insertBefore(layer, bokeh || null);                                 // les patineurs devant les sapins

  /* ---------- photos des amis (si elles existent) ---------- */
  function tryPhoto(item, i) {
    if (i >= EXTS.length) return;
    var im = new Image();
    im.onload = function () { item.node.appendChild(im); };
    im.onerror = function () { tryPhoto(item, i + 1); };
    im.alt = '';
    im.src = HEAD_DIR + item.key + '.' + EXTS[i];
  }
  heads.forEach(function (h) { tryPhoto(h, 0); });
})();
