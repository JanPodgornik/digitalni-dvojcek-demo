// 2D merjenje na risbi z lupo za prst.
// Točka se postavi ob dvigu prsta, lupa (3,5×) stoji okoli 85 px nad prstom. Obe točki sta ročaja 44 px,
// za fini premik brez vlečenja so puščice (WCAG 2.5.7). Blizu navpičnice ali vodoravnice se črta poravna.

import { $, metri } from './util.js';
import { st, kljucRisbe } from './state.js';
import { MERI as NAMIG } from './besedila.js';
import { zaslonVSliko, slikaVPlatno, slikaVOder, zaslonskaSkala } from './geometry.js';

export const merjenje = { A: null, B: null, vlecem: null, izbran: 'B', zaklep: '' };
const LUPA = 150, K_LUPE = 3.5;

export function odpriMerjenje() {
  st.merim = true;
  $('oder').classList.add('merim');
  $('pasMeri').hidden = false;
  $('gMeri').setAttribute('aria-pressed', 'true');
  merjenje.A = merjenje.B = null;
  $('trakBesedilo').textContent = NAMIG.zacetek;
  izracunajMeritev();
}
export function zapriMerjenje() {
  st.merim = false;
  $('oder').classList.remove('merim');
  $('pasMeri').hidden = true;
  $('gMeri').setAttribute('aria-pressed', 'false');
  merjenje.A = merjenje.B = merjenje.vlecem = null;
  skrijLupo(); postaviTocke(); izracunajMeritev();
}

export function merjenjeDol(e) {
  const p = zaslonVSliko(e.clientX, e.clientY);
  if (merjenje.A && merjenje.B) { merjenje.A = null; merjenje.B = null; }
  merjenje.vlecem = merjenje.A ? 'B' : 'A';
  merjenje[merjenje.vlecem] = p;
  zakleni(merjenje.vlecem);
  pokaziLupo(e.clientX, e.clientY);
  postaviTocke(); izracunajMeritev();
}
export function merjenjePremik(e) {
  merjenje[merjenje.vlecem] = zaslonVSliko(e.clientX, e.clientY);
  zakleni(merjenje.vlecem);
  pokaziLupo(e.clientX, e.clientY);
  postaviTocke(); izracunajMeritev();
}
export function merjenjeGor() {
  merjenje.izbran = merjenje.vlecem;
  merjenje.vlecem = null;
  skrijLupo();
  $('trakBesedilo').textContent = merjenje.B ? NAMIG.popravi : NAMIG.konec;
  postaviTocke(); izracunajMeritev();
}

function zakleni(kdo) {
  merjenje.zaklep = '';
  const a = merjenje.A, b = merjenje.B;
  if (!a || !b) return;
  const [p, q] = kdo === 'A' ? [b, a] : [a, b];
  const kot = Math.atan2(Math.abs(q[1] - p[1]), Math.abs(q[0] - p[0])) * 180 / Math.PI;
  if (kot > 85) { q[0] = p[0]; merjenje.zaklep = st.risba.view === 'plan' ? 'poravnano sever-jug' : 'poravnano navpično'; }
  else if (kot < 5) { q[1] = p[1]; merjenje.zaklep = st.risba.view === 'plan' ? 'poravnano vzhod-zahod' : 'poravnano vodoravno'; }
}

export function postaviTocke() {
  for (const [id, k] of [['tmA', 'A'], ['tmB', 'B']]) {
    const el = $(id), p = merjenje[k];
    el.style.display = st.merim && p && merjenje.vlecem !== k ? 'block' : 'none';
    if (p) { const [x, y] = slikaVOder(p[0], p[1]); el.style.left = `${x}px`; el.style.top = `${y}px`; }
    el.classList.toggle('izbran', merjenje.izbran === k);
  }
  const crta = $('meritevCrta');
  const ok = st.merim && merjenje.A && merjenje.B;
  crta.style.display = ok ? '' : 'none';
  if (ok) {
    const [x1, y1] = slikaVPlatno(...merjenje.A), [x2, y2] = slikaVPlatno(...merjenje.B);
    crta.setAttribute('x1', x1); crta.setAttribute('y1', y1); crta.setAttribute('x2', x2); crta.setAttribute('y2', y2);
  }
}

export function izracunajMeritev() {
  const box = $('meritevIzid');
  if (!st.merim || !merjenje.A || !merjenje.B) { box.innerHTML = ''; return; }
  const pxm = st.risba.px_per_m;
  const dx = Math.abs(merjenje.B[0] - merjenje.A[0]) / pxm, dy = Math.abs(merjenje.B[1] - merjenje.A[1]) / pxm;
  const tloris = st.risba.view === 'plan';
  const mera = (ime, v) => `<span class="mera"><small>${ime}</small><b>${metri(v)}</b></span>`;
  const pus = (d, ime, znak) => `<button type="button" data-d="${d}" aria-label="${ime}">${znak}</button>`;
  box.innerHTML = mera('Razdalja', Math.hypot(dx, dy)) + mera(tloris ? 'Sever-jug' : 'Navpično', dy) + mera(tloris ? 'Vzhod-zahod' : 'Vodoravno', dx)
    + (merjenje.zaklep ? `<span class="zaklep">${merjenje.zaklep}</span>` : '')
    + `<span class="segment puscice" role="group" aria-label="Fini premik točke ${merjenje.izbran}">`
    + `<button type="button" data-p="A" aria-pressed="${merjenje.izbran === 'A'}" aria-label="Premikaj začetno točko">A</button>`
    + `<button type="button" data-p="B" aria-pressed="${merjenje.izbran === 'B'}" aria-label="Premikaj končno točko">B</button>`
    + pus('-1,0', 'levo', '←') + pus('0,-1', 'gor', '↑') + pus('0,1', 'dol', '↓') + pus('1,0', 'desno', '→') + '</span>';
  box.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { merjenje.izbran = b.dataset.p; postaviTocke(); izracunajMeritev(); }; });
  box.querySelectorAll('[data-d]').forEach((b) => {
    b.onclick = () => {
      const [ddx, ddy] = b.dataset.d.split(',').map(Number);
      const korak = Math.max(0.25, 1 / zaslonskaSkala());
      const p = merjenje[merjenje.izbran];
      p[0] += ddx * korak; p[1] += ddy * korak;
      zakleni(merjenje.izbran); postaviTocke(); izracunajMeritev();
    };
  });
}

// vlečenje ročajev z lupo
export function poveziRocaje() {
  for (const [id, k] of [['tmA', 'A'], ['tmB', 'B']]) {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); el.setPointerCapture(e.pointerId); merjenje.vlecem = k; merjenje.izbran = k; pokaziLupo(e.clientX, e.clientY); });
    el.addEventListener('pointermove', (e) => { if (merjenje.vlecem === k) merjenjePremik(e); });
    el.addEventListener('pointerup', () => { if (merjenje.vlecem === k) merjenjeGor(); });
    el.addEventListener('pointercancel', () => { if (merjenje.vlecem === k) merjenjeGor(); });
  }
}

// lupa: majhno platno (150 CSS px, skalirano z dpr), ob vrhu zaslona se umakne vstran
let barvaKriza = null;
function pokaziLupo(cx, cy) {
  const c = $('lupa'), dpr = Math.min(devicePixelRatio || 1, 3);
  if (c.width !== LUPA * dpr) { c.width = c.height = LUPA * dpr; c.style.width = c.style.height = `${LUPA}px`; }
  let x = cx - LUPA / 2, y = cy - 85 - LUPA / 2;
  if (y < 8) { y = Math.max(8, cy - LUPA / 2); x = cx > innerWidth / 2 ? cx - 85 - LUPA : cx + 85; }
  x = Math.min(innerWidth - LUPA - 4, Math.max(4, x));
  c.style.left = `${x}px`; c.style.top = `${y}px`; c.style.display = 'block';
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, LUPA, LUPA);
  const im = st.sloji.get(kljucRisbe(st.risba));
  const p = merjenje[merjenje.vlecem] || zaslonVSliko(cx, cy);
  if (im && im.naturalWidth) {
    const f = im.naturalWidth / st.risba.width_px; // predogled ali polna ločljivost
    const src = LUPA / (K_LUPE * zaslonskaSkala()) * f;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(im, p[0] * f - src / 2, p[1] * f - src / 2, src, src, 0, 0, LUPA, LUPA);
  }
  barvaKriza = barvaKriza || getComputedStyle(document.documentElement).getPropertyValue('--meritev').trim() || '#A63A2B';
  ctx.strokeStyle = barvaKriza; ctx.lineWidth = 1.25;
  const s = LUPA / 2;
  ctx.beginPath();
  ctx.moveTo(s, 18); ctx.lineTo(s, s - 6); ctx.moveTo(s, s + 6); ctx.lineTo(s, LUPA - 18);
  ctx.moveTo(18, s); ctx.lineTo(s - 6, s); ctx.moveTo(s + 6, s); ctx.lineTo(LUPA - 18, s);
  ctx.stroke();
}
export function skrijLupo() { $('lupa').style.display = 'none'; }
