// Preslikave koordinat 2D odra: zaslon -> platno -> slikovne pike izvirnika (object-fit: contain).
// Vse meritve tečejo v slikovnih pikah izvirnika in se v metre pretvorijo s px_per_m risbe.

import { $ } from './util.js';
import { st } from './state.js';

export function slikaRect(d = st.risba) {
  const o = $('oder');
  const W = o.clientWidth, H = o.clientHeight, a = d.width_px / d.height_px;
  if (a > W / H) { const h = W / a; return { x: 0, y: (H - h) / 2, w: W, h }; }
  const w = H * a; return { x: (W - w) / 2, y: 0, w, h: H };
}
export function zaslonVSliko(cx, cy) {
  const r = $('oder').getBoundingClientRect(), sr = slikaRect();
  const px = (cx - r.left - st.tx) / st.s, py = (cy - r.top - st.ty) / st.s;
  return [(px - sr.x) * st.risba.width_px / sr.w, (py - sr.y) * st.risba.height_px / sr.h];
}
export function slikaVPlatno(ix, iy) {
  const sr = slikaRect();
  return [sr.x + ix * sr.w / st.risba.width_px, sr.y + iy * sr.h / st.risba.height_px];
}
export function slikaVOder(ix, iy) { const [x, y] = slikaVPlatno(ix, iy); return [st.tx + st.s * x, st.ty + st.s * y]; }
export const zaslonskaSkala = () => slikaRect().w / st.risba.width_px * st.s;       // CSS px na px izvirnika
export const pxNaMeter = () => zaslonskaSkala() * st.risba.px_per_m;               // CSS px na meter (px_per_m × povečava)
export const PX_NA_M_1_100 = 1000 / 25.4 * 96 / 100;                               // 37,8 CSS px/m pri nominalnih 96 dpi
