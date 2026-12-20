// ============================================================
// PROJECT ZERO — boîte à outils de chiffrement
// Utilisée (1) par le scénario pour fabriquer les messages chiffrés
// (donc toujours cohérents avec leur solution) et (2) par la salle
// Cryptanalyse (calculs exécutés côté serveur).
// ============================================================
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function clean(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
}
const mod = (n, m) => ((n % m) + m) % m;

function caesar(text, shift, dec) {
  const k = dec ? -shift : shift;
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
    .replace(/[A-Z]/g, (c) => A[mod(A.indexOf(c) + k, 26)]);
}
function atbash(text) {
  return String(text).toUpperCase().replace(/[A-Z]/g, (c) => A[25 - A.indexOf(c)]);
}
function vigenere(text, key, dec) {
  const k = clean(key);
  if (!k) return '';
  let i = 0;
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[A-Z]/g, (c) => {
    const s = A.indexOf(k[i++ % k.length]);
    return A[mod(A.indexOf(c) + (dec ? -s : s), 26)];
  });
}
function railEncode(text, rails) {
  const t = clean(text);
  if (rails < 2) return t;
  const rows = Array.from({ length: rails }, () => []);
  let r = 0, d = 1;
  for (const c of t) {
    rows[r].push(c);
    if (r === 0) d = 1; else if (r === rails - 1) d = -1;
    r += d;
  }
  return rows.map((x) => x.join('')).join('');
}
function railDecode(text, rails) {
  const t = clean(text);
  if (rails < 2) return t;
  const n = t.length;
  const pattern = [];
  let r = 0, d = 1;
  for (let i = 0; i < n; i++) {
    pattern.push(r);
    if (r === 0) d = 1; else if (r === rails - 1) d = -1;
    r += d;
  }
  const counts = Array(rails).fill(0);
  pattern.forEach((p) => counts[p]++);
  const rows = []; let pos = 0;
  for (let i = 0; i < rails; i++) { rows.push(t.slice(pos, pos + counts[i]).split('')); pos += counts[i]; }
  const idx = Array(rails).fill(0);
  return pattern.map((p) => rows[p][idx[p]++]).join('');
}
const b64e = (s) => Buffer.from(String(s), 'utf8').toString('base64');
const b64d = (s) => { try { return Buffer.from(String(s).trim(), 'base64').toString('utf8'); } catch (e) { return ''; } };
const hexe = (s) => Buffer.from(String(s), 'utf8').toString('hex').replace(/(..)/g, '$1 ').trim().toUpperCase();
const hexd = (s) => { try { return Buffer.from(String(s).replace(/[^0-9a-fA-F]/g, ''), 'hex').toString('utf8'); } catch (e) { return ''; } };
const bine = (s) => Array.from(Buffer.from(String(s), 'utf8')).map((b) => b.toString(2).padStart(8, '0')).join(' ');
const bind = (s) => { const b = String(s).replace(/[^01]/g, ''); const bytes = []; for (let i = 0; i + 8 <= b.length; i += 8) bytes.push(parseInt(b.slice(i, i + 8), 2)); return Buffer.from(bytes).toString('utf8'); };
const a1z26e = (s) => clean(s).split('').map((c) => A.indexOf(c) + 1).join('-');
const a1z26d = (s) => String(s).split(/[^0-9]+/).filter(Boolean).map((n) => A[(parseInt(n, 10) - 1 + 26) % 26] || '?').join('');
function freq(text) {
  const t = clean(text), m = {};
  for (const c of t) m[c] = (m[c] || 0) + 1;
  const rows = Object.entries(m).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c}: ${n} (${Math.round(n * 1000 / (t.length || 1)) / 10}%)`);
  return `${t.length} lettres\n` + rows.join('\n');
}
const group5 = (s) => clean(s).replace(/(.{5})/g, '$1 ').trim();

// Interface unifiée pour la salle Cryptanalyse
const OPS = {
  caesar:   { label: 'César (décalage)',      needs: 'nombre',  run: (t, k, dec) => caesar(t, parseInt(k, 10) || 0, dec) },
  atbash:   { label: 'Atbash (miroir)',       needs: null,      run: (t) => atbash(t) },
  vigenere: { label: 'Vigenère (mot-clé)',    needs: 'mot-clé', run: (t, k, dec) => vigenere(t, k, dec) },
  rail:     { label: 'Rail fence (zigzag)',   needs: 'nombre de rails', run: (t, k, dec) => (dec ? railDecode(t, parseInt(k, 10) || 2) : railEncode(t, parseInt(k, 10) || 2)) },
  base64:   { label: 'Base64',                needs: null,      run: (t, k, dec) => (dec ? b64d(t) : b64e(t)) },
  hex:      { label: 'Hexadécimal',           needs: null,      run: (t, k, dec) => (dec ? hexd(t) : hexe(t)) },
  binary:   { label: 'Binaire (8 bits)',      needs: null,      run: (t, k, dec) => (dec ? bind(t) : bine(t)) },
  a1z26:    { label: 'A1Z26 (lettres ↔ nombres)', needs: null,  run: (t, k, dec) => (dec ? a1z26d(t) : a1z26e(t)) },
  reverse:  { label: 'Inverser le texte',     needs: null,      run: (t) => String(t).split('').reverse().join('') },
  freq:     { label: 'Analyse de fréquences', needs: null,      run: (t) => freq(t) },
};

module.exports = { clean, caesar, atbash, vigenere, railEncode, railDecode, b64e, b64d, hexe, hexd, bine, bind, a1z26e, a1z26d, freq, group5, OPS };
