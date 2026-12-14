// 3D pregledovalnik oblaka točk (three.js 0.187.0 iz ./lib/three-paket.min.js, WebGL2, THREE.Points + lasten ShaderMaterial).
// Naloži se šele ob »Interakcija 3D« (telefon) ali po prvem izrisu (namizje). Bere DDT1 (.bin.gz z DecompressionStream, sicer .bin).
// Dogovor: registration.origin = (0,0,0) = vznožje debla, Z navzgor; views.elevation.azimuth_deg = stran opazovalca (180 = z juga).

const PX_NA_M_1_100 = 1000 / 25.4 * 96 / 100; // 37,8 CSS px/m pri nominalnih 96 dpi
let THREE = null;

async function naloziThree() {
  if (!THREE) THREE = await import('./lib/three-paket.min.js');
  return THREE;
}

export async function preberiBin(drevoUrl, pc) {
  const zGz = pc.file_gz && typeof DecompressionStream !== 'undefined';
  const url = new URL(zGz ? pc.file_gz : pc.file, drevoUrl).href;
  const odg = await fetch(url);
  if (!odg.ok) throw new Error(`oblak ${odg.status}`);
  let buf = await odg.arrayBuffer();
  const b = new Uint8Array(buf, 0, 2);
  if (b[0] === 0x1f && b[1] === 0x8b) { // gzip (strežnik ni sam razširil)
    const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
    buf = await new Response(ds).arrayBuffer();
  }
  return beriDDT1(buf);
}

export function beriDDT1(buf) {
  const dv = new DataView(buf);
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'DDT1') throw new Error('ni oblike DDT1');
  const dolz = dv.getUint32(4, true);
  const glava = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, dolz)));
  const n = glava.points, s = glava.scale_m;
  const q = new Int16Array(buf, 8 + dolz, n * 3);
  const poz = new Float32Array(n * 3);
  for (let i = 0; i < poz.length; i++) poz[i] = q[i] * s;
  const rgb = new Uint8Array(buf.slice(8 + dolz + n * 6, 8 + dolz + n * 9));
  return { glava, poz, rgb };
}

// uPoletje: 0 = izvirni prikaz, 1 = les (rjav), 2 = navidezno listje (točke nad začetkom krošnje, mehke in okrogle).
// uRezZ: vidne so samo točke z višino med uRezZ.x in uRezZ.y (privzeto vse).
const VS = `uniform float uVel; uniform float uDpr; uniform float uNacin; uniform vec2 uZ; uniform vec3 uTon; uniform float uTonMoc;
uniform float uPoletje; uniform float uKrosnjaZ; uniform vec2 uRezZ; uniform float uObroba;
attribute vec3 rgb; varying vec3 vB; varying float vKrog;
float zrno(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uVel * uDpr;
  vKrog = 0.0;
  float t = clamp((position.z - uZ.x) / max(uZ.y - uZ.x, 0.001), 0.0, 1.0);
  vec3 vis = mix(vec3(0.27, 0.0, 0.33), mix(vec3(0.13, 0.57, 0.55), vec3(0.99, 0.91, 0.14), smoothstep(0.5, 1.0, t)), smoothstep(0.0, 0.5, t));
  // uNacin: 0 = jakost odboja laserja (sivine, raztegnjen kontrast), 1 = lestvica višine, 2 = les (barva lubja, tekstura iz odboja)
  float odboj = sqrt(clamp(max(rgb.r, max(rgb.g, rgb.b)) * 4.0, 0.0, 1.0));
  float zr = zrno(floor(position * 6.0));
  // les: temna toplo siva rjava okoli #4A3F35 (Jan, 13. 12. 2026), drobna tekstura iz odboja
  vec3 les = mix(vec3(0.20, 0.165, 0.135), vec3(0.40, 0.345, 0.29), clamp(0.55 * odboj + 0.15 * t + 0.30 * zr, 0.0, 1.0));
  vec3 b = uNacin > 1.5 ? les : (uNacin < 0.5 ? vec3(0.12 + 0.80 * odboj) : vis);
  vB = mix(b, uTon, uTonMoc);
  bool skrij = position.z < uRezZ.x || position.z > uRezZ.y;
  if (uPoletje > 1.5) {
    float n = zrno(floor(position * 3.0)), n2 = zrno(floor(position * 0.9) + 7.0);
    vec3 sred = vec3(0.0, 0.0, mix(uKrosnjaZ, uZ.y, 0.45));
    vec3 smer = normalize(position - sred + vec3(0.0, 0.0, 0.001));
    float sonce = clamp(dot(smer, normalize(vec3(-0.35, -0.45, 0.82))) * 0.5 + 0.5, 0.0, 1.0);
    float svet = clamp(0.25 + 0.6 * sonce + 0.25 * (n2 - 0.5) + 0.15 * (n - 0.5), 0.0, 1.0);
    vB = mix(vec3(0.13, 0.27, 0.10), vec3(0.50, 0.66, 0.24), svet);
    gl_PointSize = uVel * uDpr * (2.6 + 1.8 * n);
    vKrog = 1.0;
    if (position.z < uKrosnjaZ + 0.6 * n) skrij = true;
  } else if (uPoletje > 0.5) {
    float n = zrno(floor(position * 6.0));
    vB = les;   // pod navideznim listjem ostane les v isti temni barvi
  }
  // globina brez dodatnega prehoda izrisa (paket three nima tarč izrisa, zato pravi EDL ni mogoč):
  // 1) oddaljene točke rahlo zbledijo proti papirju, bližnje ostanejo temne;
  // 2) sloj obrobe (uObroba = 1): iste točke, za pol pike večje, temnejše in 0,6 m globlje. Vidne so samo tam, kjer je za točko praznina ali precej bolj oddaljena veja, zato dobijo bližnje veje temen rob.
  vec4 sr = projectionMatrix * modelViewMatrix * vec4(0.0, 0.0, 0.5 * (uZ.x + uZ.y), 1.0);
  float dm = (gl_Position.z - sr.z) / 0.0005;   // metri za središčem drevesa (ortografska kamera, blizu in daleč ±2000 m)
  if (uNacin > 1.5 || uPoletje > 0.5) vB = mix(vB, vec3(0.86, 0.84, 0.80), 0.42 * clamp(dm / 9.0, 0.0, 1.0)) * (1.0 - 0.15 * clamp(-dm / 9.0, 0.0, 1.0));
  if (uObroba > 0.5) {
    vB = vB * 0.55;
    gl_PointSize += 1.0 * uDpr;
    gl_Position.z += 0.0003 * gl_Position.w;
    if (uPoletje > 1.5) skrij = true;   // navidezno listje je mehko, brez robov
  }
  if (skrij) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FS = `varying vec3 vB; varying float vKrog;
void main() {
  float a = 1.0;
  if (vKrog > 0.5) { float r = length(gl_PointCoord - 0.5); if (r > 0.5) discard; a = 1.0 - 0.35 * smoothstep(0.2, 0.5, r); }
  gl_FragColor = vec4(vB * a, 1.0);
}`;

export async function ustvari(zaboj, { mobilni = false, ob2D = null, obStanju = null, ozadje = 0xF6F4EE } = {}) {
  const T = await naloziThree();
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'default' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const platno = renderer.domElement;
  platno.className = 'platno3d';
  zaboj.prepend(platno);
  const scena = new T.Scene();
  scena.background = new T.Color(ozadje); // papir (telefon) ali bela tabla (studio na namizju), glej styles/tokens.css
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
  cam.up.set(0, 0, 1);
  const ctl = new T.OrbitControls(cam, platno);
  ctl.enableDamping = false;
  ctl.screenSpacePanning = true;
  if (!mobilni) ctl.enableZoom = false; // namizje: kolešček šele po kliku ali s Ctrl (Jan, 13. 12. 2026: »Vrni prejšnje vedenje popravi samo napis«)
  const st = { drevo: null, drevoUrl: null, sloji: {}, sloj: 'raw', barva: 'z', rez: null, izgubljen: false, merim: false, tocke: [], bbox: null, bboxPrileg: null, azimut: 180, pogled: 'naris', rocno: false };

  // oznake meritve (HTML čez platno)
  const nad = document.createElement('div');
  nad.className = 'nad3d';
  nad.innerHTML = '<svg class="crta3d" aria-hidden="true"><line x1="0" y1="0" x2="0" y2="0"/></svg><span class="tm3d" hidden></span><span class="tm3d" hidden></span><output class="izid3d" hidden></output><span class="znacka3d" hidden>Navidezno olistano za demo · zimski sken dec 2026</span>';
  zaboj.appendChild(nad);
  const [crta] = nad.querySelectorAll('line');
  const oznake = nad.querySelectorAll('.tm3d');
  const izid = nad.querySelector('.izid3d');

  let caka = false;
  function narisi() {
    if (caka || st.izgubljen) return;
    caka = true;
    requestAnimationFrame(() => {
      caka = false;
      renderer.render(scena, cam);
      posodobiOznake();
      obStanju && obStanju(`1:${Math.round(100 / cam.zoom)} · ${(PX_NA_M_1_100 * cam.zoom).toFixed(1).replace('.', ',')} px/m`, PX_NA_M_1_100 * cam.zoom);
    });
  }
  ctl.addEventListener('change', narisi);
  ctl.addEventListener('start', () => { st.rocno = true; });   // uporabnik je premaknil pogled: ob spremembi velikosti ga ne prilegaj znova

  function velikost() {
    const w = Math.max(1, zaboj.clientWidth), h = Math.max(1, zaboj.clientHeight);
    renderer.setSize(w, h, false);
    platno.style.width = w + 'px'; platno.style.height = h + 'px';
    cam.left = -w / 2 / PX_NA_M_1_100; cam.right = w / 2 / PX_NA_M_1_100;
    cam.top = h / 2 / PX_NA_M_1_100; cam.bottom = -h / 2 / PX_NA_M_1_100;
    cam.updateProjectionMatrix();
    nad.querySelector('svg').setAttribute('viewBox', `0 0 ${w} ${h}`);
    // dokler pogleda nihče ni premaknil, drevo ob vsaki spremembi velikosti (zasuk telefona, HUD) znova zapolni zaslon
    if (st.bbox && !st.rocno) { if (st.pogled === 'tloris') tloris(); else naris(false); return; }
    narisi();
  }
  const ro = new ResizeObserver(velikost);
  ro.observe(zaboj);

  function sredina() {
    const [mn, mx] = st.bbox;
    return new T.Vector3(0, 0, (mn[2] + mx[2]) / 2);
  }
  // prileganje na očiščen oblak (surovi ima sosednje krošnje in šum): v narisu širina v smeri pogleda, v tlorisu oba vodoravna razpona
  function prilegaj(odZgoraj = false) {
    const [mn, mx] = st.bboxPrileg || st.bbox;
    const W = Math.max(1, zaboj.clientWidth), H = Math.max(1, zaboj.clientHeight), rob = 1.06;
    let sir, vis;
    if (odZgoraj) { sir = 2 * Math.max(Math.abs(mn[0]), Math.abs(mx[0])); vis = 2 * Math.max(Math.abs(mn[1]), Math.abs(mx[1])); }
    else {
      const a = st.azimut * Math.PI / 180, ux = Math.cos(a), uy = -Math.sin(a);   // vodoravna os zaslona v narisu
      let lo = Infinity, hi = -Infinity;
      for (const x of [mn[0], mx[0]]) for (const y of [mn[1], mx[1]]) { const t = x * ux + y * uy; lo = Math.min(lo, t); hi = Math.max(hi, t); }
      sir = 2 * Math.max(Math.abs(lo), Math.abs(hi)); vis = mx[2] - mn[2];
    }
    cam.zoom = Math.min(H / (vis * rob), W / (sir * rob)) / PX_NA_M_1_100;
  }
  function naris(z1 = false) {
    const a = st.azimut * Math.PI / 180, c = sredina();
    st.pogled = 'naris'; st.rocno = false;
    ctl.enableRotate = true;
    ctl.target.copy(c);
    cam.position.set(c.x + Math.sin(a) * 200, c.y + Math.cos(a) * 200, c.z);
    cam.up.set(0, 0, 1);
    if (z1) cam.zoom = 1; else prilegaj();
    cam.updateProjectionMatrix(); ctl.update(); narisi();
  }
  function tloris() {
    st.pogled = 'tloris'; st.rocno = false;
    ctl.target.set(0, 0, 0);
    cam.position.set(0, -0.001, 500);
    cam.up.set(0, 1, 0); // sever zgoraj
    prilegaj(true); cam.updateProjectionMatrix(); ctl.update();
    cam.up.set(0, 0, 1);
    narisi();
  }

  function sprostiSloje() {
    for (const s of Object.values(st.sloji)) { scena.remove(s.tocke); s.geo.dispose(); s.mat.dispose(); }
    st.sloji = {};
  }

  async function naloziDrevo(drevo, drevoUrl) {
    sprostiSloje();
    st.drevo = drevo; st.drevoUrl = drevoUrl; st.tocke = []; posodobiOznake();
    st.azimut = drevo.views?.elevation?.azimuth_deg ?? 180;
    const pcs = drevo.pointclouds;
    const [raw, clean] = await Promise.all([preberiBin(drevoUrl, pcs.web_raw), preberiBin(drevoUrl, pcs.web_clean)]);
    const mn = [0, 1, 2].map((i) => Math.min(raw.glava.bbox_m[0][i], clean.glava.bbox_m[0][i]));
    const mx = [0, 1, 2].map((i) => Math.max(raw.glava.bbox_m[1][i], clean.glava.bbox_m[1][i]));
    st.bbox = [mn, mx];
    st.bboxPrileg = clean.glava.bbox_m;
    st.rocno = false;
    for (const [ime, d] of [['raw', raw], ['clean', clean]]) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(d.poz, 3));
      geo.setAttribute('rgb', new T.Uint8BufferAttribute(d.rgb, 3, true));
      geo.computeBoundingSphere();
      const mat = new T.ShaderMaterial({
        uniforms: { uVel: { value: ime === 'clean' ? 2.2 : 1.8 }, uDpr: { value: renderer.getPixelRatio() }, uNacin: { value: 1 },
          uZ: { value: new T.Vector2(mn[2], mx[2]) }, uTon: { value: new T.Vector3(0, 0, 0) }, uTonMoc: { value: 0 },
          uPoletje: { value: 0 }, uKrosnjaZ: { value: drevo.metrics?.crown_base_height_m?.value ?? (mx[2] * 0.25) }, uRezZ: { value: new T.Vector2(-999, 999) }, uObroba: { value: 0 } },
        vertexShader: VS, fragmentShader: FS,
      });
      const tocke = new T.Points(geo, mat);
      scena.add(tocke);
      // obroba deli uniforme s slojem (isti objekti { value }), razlikuje se samo uObroba
      const obroba = new T.Points(geo, new T.ShaderMaterial({ uniforms: { ...mat.uniforms, uObroba: { value: 1 } }, vertexShader: VS, fragmentShader: FS }));
      obroba.raycast = () => {};
      tocke.add(obroba);
      st.sloji[ime] = { geo, mat, tocke, poz: d.poz, n: d.glava.points };
    }
    nastaviSloj(st.sloj); nastaviBarvo(st.barva); nastaviRez(st.rez);
    velikost(); naris(false);
    return { raw: raw.glava.points, clean: clean.glava.points };
  }

  function nastaviSloj(s) {
    st.sloj = s;
    const { raw, clean } = st.sloji;
    if (!raw) return;
    raw.tocke.visible = s !== 'clean';
    clean.tocke.visible = s !== 'raw';
    // »dvobarvno« je navidezno poletje: očiščen les rjav, surove točke nad začetkom krošnje kot mehko listje
    const dvo = s === 'dvobarvno';
    raw.mat.uniforms.uPoletje.value = dvo ? 2 : 0;
    clean.mat.uniforms.uPoletje.value = dvo ? 1 : 0;
    nad.querySelector('.znacka3d').hidden = !dvo;
    clean.tocke.renderOrder = 1;
    narisi();
  }
  function nastaviBarvo(b) {
    st.barva = b;
    for (const s of Object.values(st.sloji)) s.mat.uniforms.uNacin.value = b === 'z' ? 1 : b === 'les' ? 2 : 0;
    narisi();
  }
  // rez po višini: null = cel oblak, sicer [spodaj, zgoraj] v metrih
  function nastaviRez(r) {
    st.rez = r;
    for (const s of Object.values(st.sloji)) s.mat.uniforms.uRezZ.value.set(r ? r[0] : -999, r ? r[1] : 999);
    narisi();
  }
  function povecaj(f) { st.rocno = true; cam.zoom *= f; cam.updateProjectionMatrix(); narisi(); }

  // ---------- 3D merjenje: najmanjši distanceToRay med vidnimi točkami ----------
  function izberiTocko(cx, cy) {
    const r = platno.getBoundingClientRect();
    const nx = ((cx - r.left) / r.width) * 2 - 1, ny = -((cy - r.top) / r.height) * 2 + 1;
    const o = new T.Vector3(nx, ny, -1).unproject(cam);
    const d = new T.Vector3(nx, ny, 1).unproject(cam).sub(o).normalize();
    const pxM = (cam.top - cam.bottom) / cam.zoom / r.height; // m na CSS px
    const prag = 12 * pxM;
    let best = null, bd = prag * prag;
    for (const s of Object.values(st.sloji)) {
      if (!s.tocke.visible) continue;
      const p = s.poz;
      for (let i = 0; i < p.length; i += 3) {
        const vx = p[i] - o.x, vy = p[i + 1] - o.y, vz = p[i + 2] - o.z;
        const t = vx * d.x + vy * d.y + vz * d.z;
        const ex = vx - t * d.x, ey = vy - t * d.y, ez = vz - t * d.z;
        const dd = ex * ex + ey * ey + ez * ez;
        if (dd < bd) { bd = dd; best = [p[i], p[i + 1], p[i + 2]]; }
      }
    }
    return best;
  }
  function posodobiOznake() {
    const r = { w: zaboj.clientWidth, h: zaboj.clientHeight };
    const zas = st.tocke.map((p) => { const v = new T.Vector3(...p).project(cam); return [(v.x + 1) / 2 * r.w, (1 - v.y) / 2 * r.h]; });
    oznake.forEach((o, i) => {
      o.hidden = !zas[i];
      if (zas[i]) o.style.transform = `translate(${zas[i][0]}px, ${zas[i][1]}px)`;
    });
    const imaDve = zas.length === 2;
    crta.parentNode.style.display = imaDve ? '' : 'none';
    if (imaDve) { crta.setAttribute('x1', zas[0][0]); crta.setAttribute('y1', zas[0][1]); crta.setAttribute('x2', zas[1][0]); crta.setAttribute('y2', zas[1][1]); }
    izid.hidden = !imaDve;
    if (imaDve) {
      const [a, b] = st.tocke;
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      izid.textContent = `Razdalja ${(dist).toFixed(2).replace('.', ',')} m · navpično ${Math.abs(a[2] - b[2]).toFixed(2).replace('.', ',')} m`;
    }
  }
  let dol = null;
  platno.addEventListener('pointerdown', (e) => {
    dol = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (!mobilni) ctl.enableZoom = true; // po kliku sme kolešček povečevati
  });
  platno.addEventListener('pointerleave', () => { if (!mobilni) ctl.enableZoom = false; });
  platno.addEventListener('wheel', (e) => { if (!mobilni && e.ctrlKey) ctl.enableZoom = true; }, { capture: true, passive: true });
  // dvojni klik ali dvojni dotik: nazaj na začetni pogled (telefon: drevo čez zaslon, namizje: 1:100 kot prej)
  const ponastavi = () => { if (st.merim) return; if (mobilni) { if (st.pogled === 'tloris') tloris(); else naris(false); } else naris(true); };
  platno.addEventListener('dblclick', ponastavi);
  let zadnjiDotik = 0;
  platno.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch' || !dol || Math.hypot(e.clientX - dol.x, e.clientY - dol.y) > 10) return;
    const t = performance.now();
    if (t - zadnjiDotik < 320) { zadnjiDotik = 0; ponastavi(); } else zadnjiDotik = t;
  });
  platno.addEventListener('pointerup', (e) => {
    if (!st.merim || !dol) return;
    if (Math.hypot(e.clientX - dol.x, e.clientY - dol.y) > 6 || performance.now() - dol.t > 600) return;
    const p = izberiTocko(e.clientX, e.clientY);
    if (!p) return;
    if (st.tocke.length >= 2) st.tocke = [];
    st.tocke.push(p);
    posodobiOznake(); narisi();
  });

  // izguba konteksta: 2D projekcija + »Znova naloži«
  platno.addEventListener('webglcontextlost', (e) => { e.preventDefault(); st.izgubljen = true; ob2D && ob2D(true); });
  platno.addEventListener('webglcontextrestored', () => { st.izgubljen = false; ob2D && ob2D(false); narisi(); });

  function nastaviInterakcijo(vkl) {
    ctl.enabled = vkl;
    platno.style.touchAction = vkl ? 'none' : 'pan-y'; // OrbitControls.connect() nastavi 'none'
  }

  return {
    naloziDrevo, nastaviSloj, nastaviBarvo, nastaviRez, get visina() { return st.bbox ? st.bbox[1][2] : 0; }, get pogled() { return st.pogled; }, naris, tloris, povecaj, nastaviInterakcijo, velikost,
    merjenje(v) { st.merim = v; if (!v) { st.tocke = []; posodobiOznake(); } narisi(); },
    dispose() {
      ro.disconnect(); sprostiSloje(); ctl.dispose(); renderer.dispose();
      renderer.forceContextLoss && renderer.forceContextLoss();
      platno.remove(); nad.remove();
    },
    get renderer() { return renderer; },
  };
}
