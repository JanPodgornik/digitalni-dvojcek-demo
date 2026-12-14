// Izmeri svoje drevo · prsni premer iz 3D oblaka točk (iPhone LiDAR, Scaniverse, Polycam, 3D Scanner App, MLS).
// Vse teče v brskalniku, oblak ne zapusti naprave. Brez zunanjih knjižnic.
// Podprte oblike: PLY (ASCII, binarni little/big endian, float/double/int), OBJ (vrstice v), XYZ/CSV/TXT, DDT1 (.bin parkovnih dreves).
// Postopek: os gor (z ali y) → tla (0,5. percentil ob deblu) → vodoravni rez na višini h ± pas → gruča debla ob središču
// → RANSAC krog (izloči veje in šum) → Kåsa krog na inlierjih (2 ponovitvi) → DBH, pokritost loka, RMS ostanek.

export const KRIZAJ_PRISTRANSKOST_CM = 0.95;   // iPhone LiDAR precenjuje DBH (Križaj in Skudnik 2025, Geodetski vestnik 69(3))
export const KRIZAJ_RMSE_CM = 2.43;

// ------------------------------------------------------------------ branje datotek
export function beriDDT1(buf) {
  const dv = new DataView(buf);
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'DDT1') throw new Error('ni oblike DDT1');
  const dolz = dv.getUint32(4, true);
  const glava = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, dolz)));
  const n = glava.points, s = glava.scale_m;
  const q = new Int16Array(buf.slice(8 + dolz, 8 + dolz + n * 6));
  const xyz = new Float32Array(n * 3);
  for (let i = 0; i < xyz.length; i++) xyz[i] = q[i] * s;
  return { xyz, os: glava.up === 'y' ? 'y' : 'z', vir: 'DDT1', enote: 'm' };
}

const PLY_TIPI = {
  char: ['Int8', 1], int8: ['Int8', 1], uchar: ['Uint8', 1], uint8: ['Uint8', 1],
  short: ['Int16', 2], int16: ['Int16', 2], ushort: ['Uint16', 2], uint16: ['Uint16', 2],
  int: ['Int32', 4], int32: ['Int32', 4], uint: ['Uint32', 4], uint32: ['Uint32', 4],
  float: ['Float32', 4], float32: ['Float32', 4], double: ['Float64', 8], float64: ['Float64', 8],
};

export function beriPLY(buf) {
  const u8 = new Uint8Array(buf);
  const konecGlave = najdiNiz(u8, 'end_header');
  if (konecGlave < 0) throw new Error('PLY brez end_header');
  let zacetek = konecGlave + 10;
  while (zacetek < u8.length && (u8[zacetek] === 13 || u8[zacetek] === 10 || u8[zacetek] === 32)) { zacetek++; if (u8[zacetek - 1] === 10) break; }
  const glava = new TextDecoder().decode(u8.subarray(0, konecGlave)).split(/\r?\n/);
  let oblika = 'ascii', el = null; const elementi = [];
  for (const v of glava) {
    const t = v.trim().split(/\s+/);
    if (t[0] === 'format') oblika = t[1];
    else if (t[0] === 'element') { el = { ime: t[1], n: +t[2], lastnosti: [] }; elementi.push(el); }
    else if (t[0] === 'property' && el) {
      if (t[1] === 'list') el.lastnosti.push({ list: true, nTip: t[2], tip: t[3], ime: t[4] });
      else el.lastnosti.push({ tip: t[1], ime: t[2] });
    }
  }
  const tocke = elementi.find((e) => e.ime === 'vertex');
  if (!tocke) throw new Error('PLY brez točk (vertex)');
  const ix = tocke.lastnosti.findIndex((p) => p.ime === 'x'), iy = tocke.lastnosti.findIndex((p) => p.ime === 'y'), iz = tocke.lastnosti.findIndex((p) => p.ime === 'z');
  if (ix < 0 || iy < 0 || iz < 0) throw new Error('PLY brez x, y, z');
  const n = tocke.n, xyz = new Float32Array(n * 3);
  if (oblika === 'ascii') {
    const besedilo = new TextDecoder().decode(u8.subarray(zacetek));
    let i = 0;
    // pred točkami so lahko drugi elementi (redko); preskoči njihove vrstice
    const vrstice = besedilo.split(/\r?\n/);
    let preskok = 0;
    for (const e of elementi) { if (e === tocke) break; preskok += e.n; }
    for (let k = preskok; k < vrstice.length && i < n; k++) {
      const t = vrstice[k].trim(); if (!t) continue;
      const s = t.split(/\s+/);
      xyz[i * 3] = +s[ix]; xyz[i * 3 + 1] = +s[iy]; xyz[i * 3 + 2] = +s[iz]; i++;
    }
    return { xyz: xyz.subarray(0, i * 3), os: null, vir: 'PLY ASCII' };
  }
  const le = oblika === 'binary_little_endian';
  const dv = new DataView(buf, zacetek);
  let o = 0;
  const preberi = (tip) => { const [f, b] = PLY_TIPI[tip]; const v = dv['get' + f](o, le); o += b; return v; };
  for (const e of elementi) {
    if (e === tocke) break;
    for (let k = 0; k < e.n; k++) for (const p of e.lastnosti) {
      if (p.list) { const m = preberi(p.nTip); for (let j = 0; j < m; j++) preberi(p.tip); } else preberi(p.tip);
    }
  }
  // hitra pot: brez seznamov, fiksna dolžina zapisa
  const brezSeznamov = tocke.lastnosti.every((p) => !p.list);
  if (brezSeznamov) {
    const odmiki = []; let korak = 0;
    for (const p of tocke.lastnosti) { odmiki.push(korak); korak += PLY_TIPI[p.tip][1]; }
    const g = (p) => 'get' + PLY_TIPI[tocke.lastnosti[p].tip][0];
    const gx = g(ix), gy = g(iy), gz = g(iz), ox = odmiki[ix], oy = odmiki[iy], oz = odmiki[iz];
    for (let i = 0; i < n; i++) {
      const b = o + i * korak;
      xyz[i * 3] = dv[gx](b + ox, le); xyz[i * 3 + 1] = dv[gy](b + oy, le); xyz[i * 3 + 2] = dv[gz](b + oz, le);
    }
  } else {
    for (let i = 0; i < n; i++) {
      tocke.lastnosti.forEach((p, k) => {
        if (p.list) { const m = preberi(p.nTip); for (let j = 0; j < m; j++) preberi(p.tip); return; }
        const v = preberi(p.tip);
        if (k === ix) xyz[i * 3] = v; else if (k === iy) xyz[i * 3 + 1] = v; else if (k === iz) xyz[i * 3 + 2] = v;
      });
    }
  }
  return { xyz, os: null, vir: le ? 'PLY binarni LE' : 'PLY binarni BE' };
}

export function beriOBJ(besedilo) {
  const out = [];
  for (const v of besedilo.split(/\r?\n/)) {
    if (v.charCodeAt(0) !== 118 || v.charCodeAt(1) !== 32) continue;   // "v "
    const s = v.trim().split(/\s+/);
    out.push(+s[1], +s[2], +s[3]);
  }
  return { xyz: Float32Array.from(out), os: null, vir: 'OBJ' };
}

export function beriXYZ(besedilo) {
  const out = [];
  for (const v of besedilo.split(/\r?\n/)) {
    const s = v.trim().split(/[\s,;]+/);
    if (s.length < 3) continue;
    const x = +s[0], y = +s[1], z = +s[2];
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) out.push(x, y, z);
  }
  return { xyz: Float32Array.from(out), os: null, vir: 'XYZ' };
}

function najdiNiz(u8, niz) {
  const k = [...niz].map((c) => c.charCodeAt(0)), meja = Math.min(u8.length, 1 << 16);
  for (let i = 0; i < meja - k.length; i++) {
    let ok = true;
    for (let j = 0; j < k.length; j++) if (u8[i + j] !== k[j]) { ok = false; break; }
    if (ok) return i;
  }
  return -1;
}

async function razsiriGzip(buf) {
  const b = new Uint8Array(buf, 0, 2);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;
  const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(ds).arrayBuffer();
}

// buf: ArrayBuffer, ime: ime datoteke (za končnico)
export async function beriOblak(buf, ime = '') {
  buf = await razsiriGzip(buf);
  const glava = String.fromCharCode(...new Uint8Array(buf, 0, Math.min(4, buf.byteLength)));
  if (glava === 'DDT1') return beriDDT1(buf);
  if (glava.startsWith('ply')) return beriPLY(buf);
  const besedilo = new TextDecoder().decode(buf);
  if (/\.obj$/i.test(ime) || /^\s*(#.*\n\s*)*(v|o|mtllib|g)\s/m.test(besedilo.slice(0, 2000)) && /\nv\s/.test(besedilo.slice(0, 20000))) return beriOBJ(besedilo);
  return beriXYZ(besedilo);
}

// ------------------------------------------------------------------ priprava oblaka
const percentil = (arr, p) => {
  if (!arr.length) return NaN;
  const a = Float64Array.from(arr).sort();
  const k = Math.min(a.length - 1, Math.max(0, Math.round((p / 100) * (a.length - 1))));
  return a[k];
};
const mediana = (arr) => percentil(arr, 50);

// Samodejna os gor: izvozi iz iOS (Scaniverse, Polycam, 3D Scanner App) imajo pogosto y gor, LiDAR/GIS pa z gor.
// Merilo: deblo je pokončno, zato je razpon po osi gor (2. do 98. percentil) večji od vodoravnih razponov.
export function zaznajOs(xyz) {
  const n = xyz.length / 3, korak = Math.max(1, Math.floor(n / 20000));
  const os = [[], [], []];
  for (let i = 0; i < n; i += korak) for (let k = 0; k < 3; k++) os[k].push(xyz[i * 3 + k]);
  const razpon = os.map((a) => percentil(a, 98) - percentil(a, 2));
  return razpon[1] > razpon[2] * 1.15 && razpon[1] >= razpon[0] ? 'y' : 'z';
}

// Vrne Float32Array v metrih z z navzgor. Enote: mm, če je razpon nad 200 (deblo ni višje od 200 m).
export function pripravi(oblak, osIzbira = 'auto') {
  const os = osIzbira === 'auto' ? (oblak.os || zaznajOs(oblak.xyz)) : osIzbira;
  const src = oblak.xyz, n = src.length / 3, P = new Float32Array(n * 3);
  let maxAbs = 0;
  for (let i = 0; i < n; i++) {
    const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2];
    if (os === 'y') { P[i * 3] = x; P[i * 3 + 1] = -z; P[i * 3 + 2] = y; } else { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
  }
  const zs = []; const korak = Math.max(1, Math.floor(n / 20000));
  for (let i = 0; i < n; i += korak) zs.push(P[i * 3 + 2]);
  maxAbs = percentil(zs, 99) - percentil(zs, 1);
  let enote = 'm';
  if (maxAbs > 200) { enote = 'mm'; for (let i = 0; i < P.length; i++) P[i] *= 0.001; }
  return { P, os, enote, n };
}

// Tla in središče debla: središče = mediana x, y najnižjih 2 % točk; tla = 0,5. percentil z točk do 1,5 m od središča.
export function tlaInSredisce(P) {
  const n = P.length / 3;
  const zs = new Float32Array(n); for (let i = 0; i < n; i++) zs[i] = P[i * 3 + 2];
  const z2 = percentil(zs, 2);
  const xs = [], ys = [];
  for (let i = 0; i < n; i++) if (P[i * 3 + 2] <= z2) { xs.push(P[i * 3]); ys.push(P[i * 3 + 1]); }
  const cx = mediana(xs), cy = mediana(ys);
  const ob = [];
  for (let i = 0; i < n; i++) { const dx = P[i * 3] - cx, dy = P[i * 3 + 1] - cy; if (dx * dx + dy * dy <= 2.25) ob.push(P[i * 3 + 2]); }
  return { tla: percentil(ob.length > 50 ? ob : zs, 0.5), cx, cy };
}

// ------------------------------------------------------------------ krog
export function kasa(xs, ys) {
  // najmanjši kvadrati: x² + y² = a·x + b·y + c (centrirano zaradi numerične stabilnosti)
  const n = xs.length; if (n < 3) return null;
  let mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; } mx /= n; my /= n;
  let sxx = 0, syy = 0, sxy = 0, sxz = 0, syz = 0, sz = 0;
  for (let i = 0; i < n; i++) {
    const x = xs[i] - mx, y = ys[i] - my, z = x * x + y * y;
    sxx += x * x; syy += y * y; sxy += x * y; sxz += x * z; syz += y * z; sz += z;
  }
  const det = sxx * syy - sxy * sxy; if (Math.abs(det) < 1e-18) return null;
  const a = (sxz * syy - syz * sxy) / det, b = (syz * sxx - sxz * sxy) / det;
  const cx = a / 2, cy = b / 2, r = Math.sqrt(sz / n + cx * cx + cy * cy);
  return { cx: cx + mx, cy: cy + my, r };
}

function krogIz3(x1, y1, x2, y2, x3, y3) {
  const d = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
  if (Math.abs(d) < 1e-12) return null;
  const a1 = x1 * x1 + y1 * y1, a2 = x2 * x2 + y2 * y2, a3 = x3 * x3 + y3 * y3;
  const cx = (a1 * (y2 - y3) + a2 * (y3 - y1) + a3 * (y1 - y2)) / d;
  const cy = (a1 * (x3 - x2) + a2 * (x1 - x3) + a3 * (x2 - x1)) / d;
  return { cx, cy, r: Math.hypot(x1 - cx, y1 - cy) };
}

// ponovljiv naključni generator (enak izid ob vsakem zagonu)
function rng(seme) { let s = seme >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

export function ransacKrog(xs, ys, { prag = 0.015, iteracij = 600, rMin = 0.02, rMax = 1.6, seme = 7 } = {}) {
  const n = xs.length; if (n < 8) return null;
  const r = rng(seme); let naj = null;
  for (let it = 0; it < iteracij; it++) {
    const i = (r() * n) | 0, j = (r() * n) | 0, k = (r() * n) | 0;
    if (i === j || j === k || i === k) continue;
    const c = krogIz3(xs[i], ys[i], xs[j], ys[j], xs[k], ys[k]);
    if (!c || c.r < rMin || c.r > rMax) continue;
    let st = 0;
    for (let m = 0; m < n; m++) if (Math.abs(Math.hypot(xs[m] - c.cx, ys[m] - c.cy) - c.r) < prag) st++;
    if (!naj || st > naj.st) naj = { ...c, st };
  }
  if (!naj) return null;
  // izboljšava: Kåsa na inlierjih, nato ponovno izberi inlierje (2 krat)
  let c = naj, maska = null;
  for (let k = 0; k < 3; k++) {
    const p = Math.max(prag, 0.04 * c.r * (k === 0 ? 1 : 0.75));
    maska = new Uint8Array(n); const ix = [], iy = [];
    for (let m = 0; m < n; m++) if (Math.abs(Math.hypot(xs[m] - c.cx, ys[m] - c.cy) - c.r) < p) { maska[m] = 1; ix.push(xs[m]); iy.push(ys[m]); }
    const nov = kasa(ix, iy); if (!nov) break; c = nov;
  }
  return { ...c, maska };
}

// gruče na mreži (celica 3 cm, 8 sosedov); vrne oznako gruče za vsako točko
function gruce(xs, ys, celica = 0.03) {
  const n = xs.length, celice = new Map(), oznaka = new Int32Array(n).fill(-1);
  for (let m = 0; m < n; m++) {
    const i = Math.floor(xs[m] / celica), j = Math.floor(ys[m] / celica), c = i + ',' + j;
    let s = celice.get(c); if (!s) { s = { i, j, tocke: [], o: -1 }; celice.set(c, s); } s.tocke.push(m);
  }
  let st = 0;
  for (const cel of celice.values()) {
    if (cel.o >= 0) continue;
    cel.o = st; const vrsta = [cel];
    while (vrsta.length) {
      const t = vrsta.pop();
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        const s = celice.get((t.i + di) + ',' + (t.j + dj));
        if (s && s.o < 0) { s.o = st; vrsta.push(s); }
      }
    }
    st++;
  }
  for (const cel of celice.values()) for (const m of cel.tocke) oznaka[m] = cel.o;
  return { oznaka, st };
}

// ------------------------------------------------------------------ glavna meritev
// pripravljeno: izid pripravi(); h: višina reza nad tlemi (m); pas: polovična debelina reza (m)
export function izmeriDBH(pripravljeno, { h = 1.3, pas = 0.1, korekcija = false } = {}) {
  const P = pripravljeno.P, n = P.length / 3;
  const { tla, cx, cy } = pripravljeno.tlaSr || (pripravljeno.tlaSr = tlaInSredisce(P));
  const xs = [], ys = [];
  for (let i = 0; i < n; i++) {
    const z = P[i * 3 + 2] - tla;
    if (Math.abs(z - h) <= pas) { xs.push(P[i * 3]); ys.push(P[i * 3 + 1]); }
  }
  const izid = { tla, sredisce: [cx, cy], h, pas, tockVRezu: xs.length, xs, ys };
  if (xs.length < 12) return { ...izid, napaka: 'V rezu je premalo točk. Spremeni višino reza ali naloži gostejši sken.' };
  // izolacija gruče debla: največja gruča, katere težišče je do 1,2 m od središča debla pri tleh
  const { oznaka, st } = gruce(xs, ys);
  const vel = new Float64Array(st), sx = new Float64Array(st), sy = new Float64Array(st);
  for (let m = 0; m < xs.length; m++) { const o = oznaka[m]; vel[o]++; sx[o] += xs[m]; sy[o] += ys[m]; }
  let naj = -1, najOcena = -1;
  for (let o = 0; o < st; o++) {
    if (vel[o] < 8) continue;
    const d = Math.hypot(sx[o] / vel[o] - cx, sy[o] / vel[o] - cy);
    const ocena = vel[o] / (1 + Math.max(0, d - 0.3) * 4);
    if (ocena > najOcena) { najOcena = ocena; naj = o; }
  }
  const gx = [], gy = [];
  for (let m = 0; m < xs.length; m++) if (oznaka[m] === naj) { gx.push(xs[m]); gy.push(ys[m]); }
  const krog = ransacKrog(gx, gy);
  if (!krog) return { ...izid, gx, gy, napaka: 'Kroga ni bilo mogoče prilegati. Preveri os gor in višino reza.' };
  let vsota = 0, inl = 0; const koti = new Uint8Array(36);
  for (let m = 0; m < gx.length; m++) {
    if (!krog.maska[m]) continue;
    const d = Math.hypot(gx[m] - krog.cx, gy[m] - krog.cy) - krog.r; vsota += d * d; inl++;
    const a = Math.atan2(gy[m] - krog.cy, gx[m] - krog.cx); koti[Math.min(35, Math.floor(((a + Math.PI) / (2 * Math.PI)) * 36))] = 1;
  }
  const pokritost = koti.reduce((s, v) => s + v, 0) * 10;
  const dbhIzmerjen = krog.r * 200;
  const dbh = korekcija ? Math.max(0.5, dbhIzmerjen - KRIZAJ_PRISTRANSKOST_CM) : dbhIzmerjen;
  return {
    ...izid, gx, gy, krog: { cx: krog.cx, cy: krog.cy, r: krog.r }, maska: krog.maska,
    dbhIzmerjen, dbh, korekcija, pokritost, inlierjev: inl, delezInlier: inl / gx.length,
    tockVGruci: gx.length, rmsCm: Math.sqrt(vsota / Math.max(1, inl)) * 100,
  };
}

// Negotovost DBH iz LiDAR-ja: po Križaj in Skudnik 2025 RMSE 2,43 cm (s pristranskostjo 0,95 cm).
// Po odštetju pristranskosti ostane naključni del sqrt(2,43² − 0,95²) = 2,24 cm.
// Slab lok (pod 180°) ali velik ostanek prileganja negotovost poveča.
export function negotovostLidar(m) {
  if (!m || !m.krog) return null;
  let d = m.korekcija ? Math.sqrt(KRIZAJ_RMSE_CM ** 2 - KRIZAJ_PRISTRANSKOST_CM ** 2) : KRIZAJ_RMSE_CM;
  if (m.pokritost < 180) d *= 1.6; else if (m.pokritost < 270) d *= 1.2;
  d = Math.hypot(d, 2 * Math.max(0, m.rmsCm - 1.0));
  return d;
}

// ------------------------------------------------------------------ izris prereza
export function narisiPrerez(platno, m, { barvaTock = '#8a8f8a', barvaInl = '#1e4d3b', barvaKroga = '#a63a2b' } = {}) {
  const ctx = platno.getContext('2d'), W = platno.width, H = platno.height, dpr = W / platno.clientWidth || 1;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  if (!m || !m.xs || !m.xs.length) return;
  const c = m.krog || { cx: m.sredisce[0], cy: m.sredisce[1], r: 0.3 };
  const pol = Math.max(c.r * 1.7, 0.25);
  const s = Math.min(W, H) / (2 * pol), ox = W / 2, oy = H / 2;
  const X = (x) => ox + (x - c.cx) * s, Y = (y) => oy - (y - c.cy) * s;
  // mreža 10 cm
  ctx.strokeStyle = '#efece4'; ctx.lineWidth = 1 * dpr;
  for (let g = -Math.ceil(pol * 10); g <= Math.ceil(pol * 10); g++) {
    const p = g * 0.1 * s; ctx.beginPath(); ctx.moveTo(ox + p, 0); ctx.lineTo(ox + p, H); ctx.moveTo(0, oy + p); ctx.lineTo(W, oy + p); ctx.stroke();
  }
  const r = Math.max(1.2, 1.6 * dpr);
  ctx.fillStyle = barvaTock;
  for (let i = 0; i < m.xs.length; i++) { const x = X(m.xs[i]), y = Y(m.ys[i]); if (x > -5 && x < W + 5 && y > -5 && y < H + 5) ctx.fillRect(x - r / 2, y - r / 2, r, r); }
  if (m.gx && m.maska) {
    ctx.fillStyle = barvaInl;
    for (let i = 0; i < m.gx.length; i++) if (m.maska[i]) ctx.fillRect(X(m.gx[i]) - r * 0.7, Y(m.gy[i]) - r * 0.7, r * 1.4, r * 1.4);
  }
  if (m.krog) {
    ctx.strokeStyle = barvaKroga; ctx.lineWidth = 2 * dpr;
    ctx.beginPath(); ctx.arc(ox, oy, c.r * s, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox - c.r * s, oy); ctx.lineTo(ox + c.r * s, oy); ctx.setLineDash([6 * dpr, 4 * dpr]); ctx.stroke(); ctx.setLineDash([]);
  }
  // merilna letev 10 cm ali 20 cm
  const dolz = pol > 0.6 ? 0.5 : pol > 0.3 ? 0.2 : 0.1;
  const lx = 12 * dpr, ly = H - 14 * dpr, lw = dolz * s;
  ctx.fillStyle = '#171d1a';
  for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? '#fff' : '#171d1a'; ctx.fillRect(lx + (lw / 5) * k, ly, lw / 5, 5 * dpr); }
  ctx.strokeStyle = '#171d1a'; ctx.lineWidth = 1 * dpr; ctx.strokeRect(lx, ly, lw, 5 * dpr);
  ctx.fillStyle = '#171d1a'; ctx.font = `${12 * dpr}px system-ui, sans-serif`; ctx.textBaseline = 'bottom';
  ctx.fillText(`${Math.round(dolz * 100)} cm`, lx, ly - 3 * dpr);
}
