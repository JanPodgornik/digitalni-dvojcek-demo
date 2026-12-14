#!/usr/bin/env python3
"""Ustvari sintetično vzorčno drevo za spletni demo (ni meritev).

Vse nastane iz te skripte: proceduralno drevo (deblo, veje, vejice v krošnji
elipsoidne oblike), oblak točk v obliki DDT1, mere, izračunane iz oblaka,
preproste risbe SVG in ekološke ocene z enačbami dema (vzorec/eko.mjs).

Uporaba (v korenski mapi repozitorija):  python3 vzorec/ustvari_vzorec.py
Potrebuje samo Python 3 in Node.js (za vzorec/eko.mjs). Rezultat je ponovljiv (seme 2026).
"""
import gzip, hashlib, json, math, os, random, struct, subprocess

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ID = 'vzorec'
CILJ = os.path.join(KOREN, 'drevesa', ID)
R = random.Random(2026)

# ---------------------------------------------------------------- parametri izmišljenega drevesa (lipovec)
H = 15.0            # višina vrha (m)
D13 = 0.48          # prsni premer (m)
ZK = 3.6            # začetek krošnje (m)
CX, CY = 0.55, -0.35  # odmik težišča krošnje od osi debla (m)
RX, RY = 5.3, 4.7   # vodoravna polmera krošnje (m)
ZC = (ZK + H) / 2   # središče krošnje
RZ = (H - ZK) / 2


def v_krosnji(x, y, z, rob=1.0):
    return ((x - CX) / RX) ** 2 + ((y - CY) / RY) ** 2 + ((z - ZC) / RZ) ** 2 <= rob


def polmer_debla(z):
    # rahlo stožčasto deblo z razširitvijo pri tleh
    r = D13 / 2 * (1 - 0.018 * (z - 1.3))
    if z < 0.8:
        r *= 1 + 0.35 * (0.8 - z) / 0.8
    return max(r, 0.04)


def valj(tocke, a, b, r0, r1, n):
    ax, ay, az = a
    dx, dy, dz = b[0] - ax, b[1] - ay, b[2] - az
    L = math.sqrt(dx * dx + dy * dy + dz * dz) or 1e-6
    ux, uy, uz = dx / L, dy / L, dz / L
    # pravokotni bazi
    px, py, pz = (-uy, ux, 0.0) if abs(uz) < 0.9 else (0.0, -uz, uy)
    pl = math.sqrt(px * px + py * py + pz * pz)
    px, py, pz = px / pl, py / pl, pz / pl
    qx, qy, qz = uy * pz - uz * py, uz * px - ux * pz, ux * py - uy * px
    for _ in range(n):
        t = R.random()
        f = R.random() * 2 * math.pi
        r = (r0 + (r1 - r0) * t) * (1 + R.gauss(0, 0.04))
        c, s = math.cos(f), math.sin(f)
        tocke.append((ax + dx * t + r * (c * px + s * qx), ay + dy * t + r * (c * py + s * qy), az + dz * t + r * (c * pz + s * qz)))


def drevo():
    les = []
    # deblo do vrha, v krošnji se tanjša
    koraki = 60
    for i in range(koraki):
        z0, z1 = H * 0.78 * i / koraki, H * 0.78 * (i + 1) / koraki
        r0 = polmer_debla(z0) if z0 < ZK else polmer_debla(ZK) * (1 - (z0 - ZK) / (H * 0.8 - ZK)) + 0.03
        r1 = polmer_debla(z1) if z1 < ZK else polmer_debla(ZK) * (1 - (z1 - ZK) / (H * 0.8 - ZK)) + 0.03
        n = int(900 * (r0 / (D13 / 2)) ** 0.6) if z0 < ZK else 260
        valj(les, (0, 0, z0), (0, 0, z1), r0, r1, n)
    # glavne veje: spirala od začetka krošnje navzgor, rastejo proti robu elipsoida
    konci = []
    for k in range(11):
        z = ZK + 0.2 + k * (H * 0.62 - ZK) / 11
        az = k * 2.4 + R.uniform(-0.3, 0.3)
        nagib = R.uniform(0.55, 0.95)
        a = (0.0, 0.0, z)
        dolz = 0.0
        for _ in range(60):  # podaljšuj do 85 % elipsoida
            dolz += 0.15
            b = (a[0] + math.cos(az) * dolz * math.cos(nagib), a[1] + math.sin(az) * dolz * math.cos(nagib), a[2] + dolz * math.sin(nagib))
            if not v_krosnji(*b, rob=0.72):
                break
        r0 = polmer_debla(ZK) * R.uniform(0.38, 0.55)
        valj(les, a, b, r0, 0.035, int(1300 * dolz / 5))
        konci.append((a, b))
    # stranske veje in vejice: rekurzivno, dokler so v krošnji
    def vejica(a, smer, dolz, r, nivo):
        b = (a[0] + smer[0] * dolz, a[1] + smer[1] * dolz, a[2] + smer[2] * dolz)
        if not v_krosnji(*b, rob=1.02):
            return
        valj(les, a, b, r, r * 0.7, max(6, int(dolz * 260 * (r / 0.03) ** 0.4)))
        if nivo >= 4:
            return
        for _ in range(2 if nivo < 2 else 3):
            th = R.uniform(0.35, 0.8)
            f = R.uniform(0, 2 * math.pi)
            nx = smer[0] * math.cos(th) + math.sin(th) * math.cos(f) * 0.9
            ny = smer[1] * math.cos(th) + math.sin(th) * math.sin(f) * 0.9
            nz = smer[2] * math.cos(th) + math.sin(th) * 0.35
            l = math.sqrt(nx * nx + ny * ny + nz * nz)
            vejica(b, (nx / l, ny / l, nz / l), dolz * 0.72, r * 0.62, nivo + 1)
    for a, b in konci:
        for j in range(4):
            t = 0.25 + j * 0.2
            p = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)
            f = R.uniform(0, 2 * math.pi)
            s = (math.cos(f) * 0.7, math.sin(f) * 0.7, 0.55)
            l = math.sqrt(sum(c * c for c in s))
            vejica(p, (s[0] / l, s[1] / l, s[2] / l), 1.6, 0.028, 1)
    # vrh: šop vejic
    for _ in range(10):
        f = R.uniform(0, 2 * math.pi)
        s = (math.cos(f) * 0.5, math.sin(f) * 0.5, 0.85)
        vejica((0, 0, H * 0.78), (s[0], s[1], s[2]), 1.4, 0.03, 1)
    # obod krošnje: drobne vejice tik ob elipsoidu, da je obris zapolnjen (zimski videz)
    obod = 0
    while obod < 30000:
        u, w = R.uniform(-1, 1), R.uniform(0, 2 * math.pi)
        s = math.sqrt(1 - u * u)
        k = R.uniform(0.86, 1.0)
        x, y, z = CX + RX * k * s * math.cos(w), CY + RY * k * s * math.sin(w), ZC + RZ * k * u
        if z < ZK + 0.6:
            continue
        les.append((x + R.gauss(0, 0.05), y + R.gauss(0, 0.05), z + R.gauss(0, 0.05)))
        obod += 1
    # redčenje na spletno velikost (približno 55.000 točk), najvišja točka natanko na H
    les = R.sample(les, min(len(les), 55000))
    les.append((CX * 0.2, CY * 0.2, H))
    return les


def tla_in_sum(n_tla=5000, n_sum=300):
    t = []
    for _ in range(n_tla):
        x, y = R.uniform(-9, 9), R.uniform(-9, 9)
        t.append((x, y, 0.02 * x - 0.01 * y + R.gauss(0, 0.03)))
    for _ in range(n_sum):
        t.append((R.uniform(-8, 8), R.uniform(-8, 8), R.uniform(0, 3)))
    return t


# ---------------------------------------------------------------- DDT1
def morton(ix, iy, iz):
    def razsiri(v):
        v &= 0x3FF
        v = (v | (v << 16)) & 0x030000FF
        v = (v | (v << 8)) & 0x0300F00F
        v = (v | (v << 4)) & 0x030C30C3
        v = (v | (v << 2)) & 0x09249249
        return v
    return razsiri(ix) | (razsiri(iy) << 1) | (razsiri(iz) << 2)


def zapisi_ddt1(pot, tocke, intenziteta, opis):
    S = 0.001
    mn = [min(p[i] for p in tocke) for i in range(3)]
    mx = [max(p[i] for p in tocke) for i in range(3)]
    sp = [max(mx[i] - mn[i], 1e-6) for i in range(3)]
    red = sorted(range(len(tocke)), key=lambda i: morton(*[int((tocke[i][k] - mn[k]) / sp[k] * 1023) for k in range(3)]))
    glava = {"points": len(tocke), "scale_m": S, "has_rgb": False, "color": "intensity",
             "bbox_m": [[round(v, 3) for v in mn], [round(v, 3) for v in mx]], "order": "morton",
             "origin": [0, 0, 0], "up": "z", "offset": [0, 0, 0], "crs": None, "vir": opis}
    g = json.dumps(glava, ensure_ascii=False).encode()
    g += b' ' * ((4 - (8 + len(g)) % 4) % 4)  # poravnava za Int16Array
    q = bytearray()
    for i in red:
        q += struct.pack('<hhh', *[int(round(tocke[i][k] / S)) for k in range(3)])
    c = bytearray()
    for i in red:
        c += bytes([intenziteta[i]] * 3)
    data = b'DDT1' + struct.pack('<I', len(g)) + g + bytes(q) + bytes(c)
    with open(pot, 'wb') as f:
        f.write(data)
    gz = gzip.compress(data, compresslevel=9, mtime=0)
    with open(pot + '.gz', 'wb') as f:
        f.write(gz)
    return {"format": "DDT1", "order": "morton", "points": len(tocke), "scale_m": S,
            "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
            "gz_bytes": len(gz), "gz_sha256": hashlib.sha256(gz).hexdigest(),
            "bbox_m": glava["bbox_m"]}


# ---------------------------------------------------------------- geometrija
def ovojnica(pts):
    pts = sorted(set(pts))
    if len(pts) < 3:
        return pts
    def kriz(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    sp, zg = [], []
    for p in pts:
        while len(sp) >= 2 and kriz(sp[-2], sp[-1], p) <= 0:
            sp.pop()
        sp.append(p)
    for p in reversed(pts):
        while len(zg) >= 2 and kriz(zg[-2], zg[-1], p) <= 0:
            zg.pop()
        zg.append(p)
    return sp[:-1] + zg[:-1]


def ploscina(poly):
    return abs(sum(poly[i][0] * poly[i - 1][1] - poly[i - 1][0] * poly[i][1] for i in range(len(poly)))) / 2


def percentil(v, p):
    v = sorted(v)
    return v[min(len(v) - 1, max(0, int(round(p / 100 * (len(v) - 1)))))]


def kasa(xy):
    # prileganje kroga po Kåsi (najmanjši kvadrati), Cramerjevo pravilo za sistem 3 x 3
    sx = sy = sxx = syy = sxy = sz = sxz = syz = 0.0
    n = len(xy)
    for x, y in xy:
        z = x * x + y * y
        sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sz += z; sxz += x * z; syz += y * z
    A = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]]
    b = [sxz, syz, sz]
    def det(m):
        return (m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
                + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]))
    d = det(A)
    sol = []
    for k in range(3):
        m = [row[:] for row in A]
        for i in range(3):
            m[i][k] = b[i]
        sol.append(det(m) / d)
    a, bb, c = sol
    x0, y0 = a / 2, bb / 2
    r = math.sqrt(c + x0 * x0 + y0 * y0)
    rms = math.sqrt(sum((math.hypot(x - x0, y - y0) - r) ** 2 for x, y in xy) / n)
    return x0, y0, r, rms


# ---------------------------------------------------------------- risbe SVG
def svg_naris(pts, sirina_m, visina_m, k, barva, ime, ozadje='#fbfaf6', listje=False):
    W, Hpx = int(sirina_m * k), int(visina_m * k)
    ox, oy = W / 2, Hpx - 0.4 * k
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{Hpx}" viewBox="0 0 {W} {Hpx}">',
         f'<title>{ime}</title><rect width="{W}" height="{Hpx}" fill="{ozadje}"/>']
    if listje:
        s.append(f'<ellipse cx="{ox + CX * k:.1f}" cy="{oy - ZC * k:.1f}" rx="{RX * k:.1f}" ry="{RZ * k:.1f}" fill="#9cbf6b" fill-opacity="0.55"/>')
    s.append(f'<path fill="{barva}" d="' + ''.join(f'M{ox + x * k:.0f} {oy - z * k:.0f}h2v2h-2z' for x, y, z in pts) + '"/>')
    s.append(f'<line x1="0" y1="{oy:.1f}" x2="{W}" y2="{oy:.1f}" stroke="#6d4c41" stroke-width="2"/>')
    s.append('</svg>')
    return '\n'.join(s), {"px_per_m": k, "origin_px": [ox, oy], "width_px": W, "height_px": Hpx}


def svg_tloris(pts, polmer_m, k, barva, ime, ozadje='#fbfaf6'):
    W = int(2 * polmer_m * k)
    o = W / 2
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{W}" viewBox="0 0 {W} {W}">',
         f'<title>{ime}</title><rect width="{W}" height="{W}" fill="{ozadje}"/>',
         f'<ellipse cx="{o + CX * k:.1f}" cy="{o - CY * k:.1f}" rx="{RX * k:.1f}" ry="{RY * k:.1f}" fill="#9cbf6b" fill-opacity="0.35" stroke="#52734d" stroke-width="2"/>',
         f'<path fill="{barva}" d="' + ''.join(f'M{o + x * k:.0f} {o - y * k:.0f}h2v2h-2z' for x, y, z in pts) + '"/>']
    s.append(f'<circle cx="{o}" cy="{o}" r="{D13 / 2 * k:.1f}" fill="#6d4c41"/></svg>')
    return '\n'.join(s), {"px_per_m": k, "origin_px": [o, o], "width_px": W, "height_px": W}


def zapisi(pot, besedilo):
    os.makedirs(os.path.dirname(pot), exist_ok=True)
    with open(pot, 'w') as f:
        f.write(besedilo)
    b = besedilo.encode()
    return {"bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()}


def r1(v, n=1):
    return round(v, n)


# ---------------------------------------------------------------- glavno
def main():
    os.makedirs(os.path.join(CILJ, 'oblak'), exist_ok=True)
    clean = drevo()
    raw = clean + tla_in_sum()
    int_clean = [max(40, min(255, int(150 + 40 * (p[2] / H) + R.gauss(0, 20)))) for p in clean]
    int_raw = int_clean + [max(20, min(255, int(R.gauss(90, 25)))) for _ in raw[len(clean):]]
    pc_raw = zapisi_ddt1(os.path.join(CILJ, 'oblak', 'raw.bin'), raw, int_raw, 'sintetični vzorec (ustvari_vzorec.py), ne meritev')
    pc_clean = zapisi_ddt1(os.path.join(CILJ, 'oblak', 'clean.bin'), clean, int_clean, 'sintetični vzorec (ustvari_vzorec.py), ne meritev')

    # ------------------------------------------------ mere iz oblaka
    zs = [p[2] for p in clean]
    h = max(zs)
    h995 = percentil(zs, 99.5)
    krosnja = [p for p in clean if p[2] >= ZK]
    xy = [(r1(p[0], 2), r1(p[1], 2)) for p in krosnja]
    ov = ovojnica(xy)
    A = ploscina(ov)
    # širina krošnje: 12 smeri po 15 stopinj, 0,5. do 99,5. percentil projekcije
    sir = []
    for i in range(12):
        f = math.radians(i * 15)
        pr = [p[0] * math.cos(f) + p[1] * math.sin(f) for p in krosnja]
        sir.append(percentil(pr, 99.5) - percentil(pr, 0.5))
    i_max = max(range(12), key=lambda i: sir[i])
    O = (sir[i_max] + sir[(i_max + 6) % 12]) / 2
    # mreža 0,2 m (manjša ploščina kot konveksna ovojnica)
    celice = {(int(math.floor(x / 0.2)), int(math.floor(y / 0.2))) for x, y in xy}
    A_mreza = len(celice) * 0.04
    # prostornina: 16 rezin
    rez, V = [], 0.0
    dz = (h - ZK) / 16
    for i in range(16):
        z0 = ZK + i * dz
        sl = [(r1(p[0], 2), r1(p[1], 2)) for p in krosnja if z0 <= p[2] < z0 + dz]
        poly = ovojnica(sl) if len(sl) >= 3 else []
        V += ploscina(poly) * dz if poly else 0
        if poly:
            rez.append({"z_m": r1(z0 + dz / 2, 2), "poly": [[r1(x, 2), r1(y, 2)] for x, y in poly[::max(1, len(poly) // 14)]]})
    # prsni premer: Kåsa na rezu 1,25 do 1,35 m
    rezd = [(p[0], p[1]) for p in clean if 1.25 <= p[2] <= 1.35]
    _, _, rr, rms = kasa(rezd)
    dbh = 2 * rr * 100
    # asimetrija krošnje
    tx = sum(p[0] for p in krosnja) / len(krosnja)
    ty = sum(p[1] for p in krosnja) / len(krosnja)
    tz = sum(p[2] for p in krosnja) / len(krosnja)
    asim = math.hypot(tx, ty)
    azim = (math.degrees(math.atan2(tx, ty)) + 360) % 360
    rpa = min(12 * dbh / 100, 15.0)

    # ------------------------------------------------ eko (enačbe dema)
    vhod = {"rod": "Tilia", "d": r1(dbh), "dd": 2.0, "H": r1(h, 2), "dH": r1(h - h995, 2) or 0.3, "O": r1(O, 2), "dO": 0.5}
    e = json.loads(subprocess.check_output(['node', os.path.join(KOREN, 'vzorec', 'eko.mjs'), json.dumps(vhod)], cwd=KOREN))
    s, rz, nad = e['s'], e['razpon'], e['nad']
    lai = s['lai']
    listna = A * lai
    T = [math.exp(-0.5 * 6.5), math.exp(-0.5 * 4.5)]
    transp = [listna * 0.12, listna * 0.45]
    sonce = A * 6.0 * (1 - math.exp(-0.5 * lai))
    rr2 = lambda a, n=1: [r1(a[0], n), r1(a[1], n)]
    o2 = rz['o2Leto']
    storitve = rz['storitve']
    eco = {
        "label": "ocena (sintetični vzorec)",
        "inputs": {"dbh_cm": r1(dbh), "dbh_estimated": False, "crown_projection_area_m2": r1(A), "modeled_summer_lai": lai, "source_scan_season": "sintetični vzorec"},
        "virtual_foliage": {"mode": "navidezno olistano (modelirano za demo)", "reason": "Vzorčni oblak je sintetičen in brez listja.",
                            "modeled_lai": lai, "estimated_leaf_area_m2": r1(listna), "modeled_light_transmittance": r1(math.exp(-0.5 * lai), 3),
                            "leaf_litter_dry_kg_per_year": [r1(listna * 0.05), r1(listna * 0.09)], "lai_range": [4.5, 6.5],
                            "lai_range_source": "vrstni razpon iz izmeri/eko_izracun.js", "leaf_area_range_m2": [r1(A * 4.5), r1(A * 6.5)]},
        "equation": {"form": "ln(AGB kg) = b0 + b1 · ln(prsni premer cm)", "source": "CHJ14", "group": e['sk']['ime'],
                     "b0": e['sk']['b0'], "b1": e['sk']['b1'], "valid_dbh_cm": e['sk']['veljavno'], "extrapolated": e['ekstrapolirano']},
        "aboveground_biomass_kg": r1(s['agbKg'], 0),
        "carbon_t": rr2(s['ogljikT'], 2), "co2_t": rr2(rz['co2T'], 2),
        "co2_per_year_kg": rr2(rz['co2Leto'], 0), "o2_per_year_kg": rr2(o2, 0),
        "o2_person_kg_per_year": e['KISIK_CLOVEK_KG'], "o2_person_share": [r1(o2[0] / e['KISIK_CLOVEK_KG'], 2), r1(o2[1] / e['KISIK_CLOVEK_KG'], 2)],
        "transpiration_l_per_hot_day": rr2(transp, 0), "evaporation_energy_kw": [r1(t * 2.45e6 / 1000 / 36000, 1) for t in transp],
        "shade_blocked_solar_kwh_per_sunny_day": r1(sonce, 0), "equivalent_young_trees_crown": max(1, round(A / 3.1)),
        "rain_interception_share_in_leaf": [0.25, 0.4],
        "stormwater_retained_m3_per_year": rr2(rz['dez']), "stormwater_single_storm_l": [r1(A * 1.0, 0), r1(A * 2.0, 0)],
        "pm25_g_per_year": rr2(rz['pm25'], 0), "pm10_g_per_year": {"median": r1(s['pm10'], 0), "range": rr2(rz['pm10'], 0)},
        "particles_ljubljana": {"pm10_g_per_year": {"in_leaf": r1(e['pm10List'], 0), "leafless": r1(e['pm10Brez'], 0), "total": r1(s['pm10'], 0)},
                                "inputs": {"lai": lai, "bai": e['LJ']['bai'], "pm10_ug_m3": e['LJ']['pm10'], "pm25_ug_m3": e['LJ']['pm25'], "leaf_days": e['LJ']['dniListi'],
                                           "vd_pm10_m_s": e['LJ']['vdPm10'], "vd_pm25_m_s": e['LJ']['vdPm25'], "pm25_resuspension": e['LJ']['ponovniDvig'], "wind_m_s": 1.0}, "pm25_g_per_year": r1(s['pm25'], 0), "label": "model",
                                "pm10_g_per_year_range": rr2(rz['pm10'], 2), "pm25_g_per_year_range": rr2(rz['pm25'], 2)},
        "gases_g_per_year": {"label": "ni izračunano za vzorec"},
        "voc": "Ni podatka (sintetični vzorec).",
        "economics": {"currency": "EUR", "label": "ocena (sintetični vzorec)",
                      "air_quality_health_eur_per_year": rr2(e['zrak']), "carbon_annual_scc_eur_per_year": rr2(e['ogljikLetno']),
                      "carbon_stored_scc_eur": rr2(e['ogljikZaloga'], 0), "total_annual_services_eur_per_year": rr2(storitve, 0),
                      "replacement_capital_eur": rr2(rz['nalozba'], -2), "basal_area_cm2": r1(math.pi * dbh * dbh / 4, 0),
                      "note": "Izračunano z enačbami dema iz izmišljenih mer vzorčnega drevesa."},
        "method": "Enačbe dema (izmeri/eko_izracun.js, js/vrednost.js) na merah, izračunanih iz sintetičnega oblaka.",
        "limits": "Sintetični vzorec za preizkus prikaza. Ne opisuje nobenega resničnega drevesa.",
        "sources": [{"id": "VZOREC", "text": "Sintetični vzorec, ne meritev (vzorec/ustvari_vzorec.py).", "url": None}],
        "pm10_g_per_year_lj_range": rr2(rz['pm10'], 2), "pm25_g_per_year_lj_range": rr2(rz['pm25'], 2),
    }

    # ------------------------------------------------ risbe
    vz = [p for i, p in enumerate(clean) if i % 6 == 0]
    k_n, k_t = 60.0, 70.0
    sir_m = 2 * (max(RX, RY) + abs(CX) + 1.5)
    rd = os.path.join(CILJ, 'risbe')
    risbe = []
    for slog, ime, sezona, barva, listje in [('tus', 'Pero in tuš', 'zima', '#2b2622', False), ('tus', 'Pero in tuš', 'poletje', '#2b2622', True)]:
        txt, geo = svg_naris(vz, sir_m, H + 1.4, k_n, barva, f'Vzorčno drevo, {sezona}', listje=listje)
        f = f'risbe/{slog}-{sezona}-elevation.svg'
        vel = zapisi(os.path.join(CILJ, f), txt)
        risbe.append({"style": slog, "style_name": ime, "season": sezona, "view": "elevation", "scale": 100, **geo,
                      "encoding": "svg", "projection": "elevation", "files": {"webp_preview": f, "svg": f},
                      "sizes": {"webp_preview": vel, "svg": vel}, "source": "ustvari_vzorec.py", "survey": "s-vzorec"})
    txt, geo_t = svg_tloris(vz, sir_m / 2, k_t, '#2b2622', 'Vzorčno drevo, tloris')
    f = 'risbe/tloris-poletje-plan.svg'
    vel = zapisi(os.path.join(CILJ, f), txt)
    risbe.append({"style": "tloris", "style_name": "Tloris", "season": "poletje", "view": "plan", "scale": 100, **geo_t,
                  "encoding": "svg", "projection": "plan", "files": {"webp_preview": f, "svg": f},
                  "sizes": {"webp_preview": vel, "svg": vel}, "source": "ustvari_vzorec.py", "survey": "s-vzorec"})
    geo_n = {k: v for k, v in risbe[1].items() if k in ("px_per_m", "origin_px", "width_px", "height_px")}
    # projekciji za X-Ray (oblak brez ozadja)
    pn, _ = svg_naris(vz, sir_m, H + 1.4, k_n, '#4a3f35', 'Projekcija oblaka, naris', ozadje='none')
    pt, _ = svg_tloris(vz, sir_m / 2, k_t, '#4a3f35', 'Projekcija oblaka, tloris', ozadje='none')
    vn = zapisi(os.path.join(CILJ, 'projekcije', 'elevation.svg'), pn)
    vt = zapisi(os.path.join(CILJ, 'projekcije', 'plan.svg'), pt)
    sl_txt, _ = svg_naris(vz[::3], sir_m, H + 1.4, 12.0, '#2b2622', 'Vzorčno drevo')
    vs = zapisi(os.path.join(CILJ, 'slicica.svg'), sl_txt)

    licenca = {"data": "CC-BY-4.0", "drawings": "CC-BY-4.0", "attribution": "DrevoRez d.o.o.", "note": "sintetični vzorec, ne meritev"}
    pc = lambda ime, m: {"file": f"oblak/{ime}.bin", "file_gz": f"oblak/{ime}.bin.gz", **m, "voxel_m": None,
                         "description": "sintetični oblak (ustvari_vzorec.py)"}
    rng_h = [r1(h995, 2), r1(h, 2)]
    rng_k = sorted([r1(A_mreza, 1), r1(A, 1)])
    rng_d = [r1(dbh - 200 * rms, 1), r1(dbh + 200 * rms, 1)]
    rng_v = [r1(V * 0.8, 0), r1(V * 1.1, 0)]
    drevo_json = {
        "schemaVersion": "1.0.0", "id": ID, "slug": "vzorcno-drevo", "aliases": ["vzorec"],
        "name": {"sl": "Vzorčno drevo"},
        "taxon": {"scientificName": "Tilia cordata Mill.", "vernacularName": {"sl": "lipovec"}, "species": "../../vrste/tilia-sp.json"},
        "location": None,
        "surveys": [{"id": "s-vzorec", "date": "2026-12", "method": "sintetično", "season": "zima", "leaf_state": "brez listja",
                     "source": "sintetični vzorec, ne meritev", "note": "Proceduralno drevo iz vzorec/ustvari_vzorec.py."}],
        "planned_surveys": [],
        "registration": {"origin": [0.0, 0.0, 0.0], "up": "z", "crs": None, "offset": [0.0, 0.0, 0.0], "note": "origin = vznožje debla"},
        "views": {"elevation": {"azimuth_deg": 180, "azimut_st": 0, "convention": "opazovalec južno od drevesa"}, "plan": {"north_up": True}},
        "metrics": {
            "height_m": {"value": r1(h, 2), "method": "najvišja točka sintetičnega oblaka", "uncertainty": r1(h - h995, 2), "survey": "s-vzorec", "range": rng_h},
            "crown_spread_m": {"value": r1(O, 2), "method": "povprečje največje širine in širine pravokotno nanjo (12 smeri)", "max": r1(max(sir), 2), "min": r1(min(sir), 2), "survey": "s-vzorec"},
            "dbh_cm": {"value": r1(dbh), "at_height_m": 1.3, "method": "Kåsa krog na rezu 1,25-1,35 m", "survey": "s-vzorec", "range": rng_d, "kasa_rms_cm": r1(rms * 100, 2)},
            "crown_base_height_m": {"value": ZK, "method": "parameter vzorca", "survey": "s-vzorec"},
            "crown_projection_area_m2": {"value": r1(A, 1), "label": "ocena", "method": "konveksna ovojnica točk krošnje", "survey": "s-vzorec", "range": rng_k},
            "point_count": {"raw": len(raw), "clean": len(clean), "web": {"raw": len(raw), "clean": len(clean)}, "method": "sintetični oblak", "survey": "s-vzorec"},
            "crown_volume_m3": {"value": r1(V, 1), "label": "ocena", "method": "vsota ploščin 16 vodoravnih konveksnih rezin krošnje", "survey": "s-vzorec", "range": rng_v},
            "crown_asymmetry": {"offset_m": r1(asim, 2), "azimuth_deg": r1(azim, 1), "centroid_m": [r1(tx, 2), r1(ty, 2), r1(tz, 2)], "method": "odmik težišča krošnje od osi debla", "survey": "s-vzorec"},
            "slenderness_h_dbh": {"value": r1(h / (dbh / 100), 1), "method": "višina / prsni premer", "survey": "s-vzorec"},
            "root_protection_bs5837_m": {"radius_m": r1(rpa, 2), "area_m2": r1(math.pi * rpa * rpa, 0), "method": "polmer = 12 × d1,3, največ 15 m", "survey": "s-vzorec",
                                         "radius_range_m": [r1(min(12 * rng_d[0] / 100, 15), 2), r1(min(12 * rng_d[1] / 100, 15), 2)],
                                         "area_range_m2": [r1(math.pi * min(12 * rng_d[0] / 100, 15) ** 2, 0), r1(math.pi * min(12 * rng_d[1] / 100, 15) ** 2, 0)]},
        },
        "measurements": [],
        "pointclouds": {"raw": None, "clean": None, "web_raw": pc('raw', pc_raw), "web_clean": pc('clean', pc_clean), "copc": None},
        "projections": {
            "elevation": {**geo_n, "files": {"webp_preview": "projekcije/elevation.svg", "webp": "projekcije/elevation.svg"},
                          "sizes": {"webp_preview": vn, "webp": vn}, "coloring": "barva lesa", "source": "sintetični oblak"},
            "plan": {**geo_t, "files": {"webp_preview": "projekcije/plan.svg", "webp": "projekcije/plan.svg"},
                     "sizes": {"webp_preview": vt, "webp": vt}, "coloring": "barva lesa", "source": "sintetični oblak"},
        },
        "drawings": risbe,
        "habitat": {"survey": None, "microhabitats": [], "public": None, "expert": None},
        "media": {"photos": [], "audio": [], "ar": {"glb": None, "usdz": None, "poster": None}},
        "compare": {"groups": ["tilia"]},
        "carbon": {"label": "ocena", "stem_carbon_t": eco["carbon_t"], "method": "enačbe dema", "inputs": {"dbh_cm": r1(dbh), "height_m": r1(h, 2)}},
        "license": licenca,
        "sources": [{"id": "vzorec", "title": "sintetični vzorec, ne meritev", "url": None, "accessed": "2026-12-14"}],
        "eco": eco,
        "shadow_model": {"lat_deg": None, "lon_deg": None, "location_name": "brez lokacije (vzorec)", "north_up": True, "slices": rez,
                         "method": "16-slojna konveksna ovojnica iz sintetičnega oblaka", "transmittance_range": [r1(T[0], 4), r1(T[1], 4)],
                         "shade_hours_june21_north_crown": None, "effective_shade_hours_range": None,
                         "blocked_solar_kwh_day_range": [r1(sonce * 0.9, 1), r1(sonce * 1.05, 1)], "range_method": "Beer-Lambert na vrstnem razponu LAI"},
        "ranges": {"h": rng_h, "k": rng_k, "dbh_cm": rng_d, "crown_volume_m3": rng_v,
                   "root_protection_radius_m": eco and [r1(min(12 * rng_d[0] / 100, 15), 2), r1(min(12 * rng_d[1] / 100, 15), 2)],
                   "dez": rr2(rz['dez'], 2), "co2": rr2(rz['co2T'], 2), "o2": rr2(o2, 0), "pm10": rr2(rz['pm10'], 2), "pm25": rr2(rz['pm25'], 2),
                   "eur": rr2(storitve), "lai": [4.5, 6.5], "leaf_area_m2": [r1(A * 4.5), r1(A * 6.5)], "light_transmittance": [r1(T[0], 4), r1(T[1], 4)]},
        "ranges_method": {"h": "99,5. percentil in najvišja točka sintetičnega oblaka.", "k": "Mreža 0,2 m in konveksna ovojnica.",
                          "dbh_cm": "Ostanek prileganja kroga Kåsa.", "crown_volume_m3": "16 rezin, ±10 do 20 %."},
    }
    zapisi(os.path.join(CILJ, 'drevo.json'), json.dumps(drevo_json, ensure_ascii=False, indent=1))

    # ------------------------------------------------ katalog
    katalog = {
        "schemaVersion": "1.0.0", "updated": "2026-12-14", "title": "Digitalni dvojček parka · sintetično vzorčno drevo",
        "base_url": "./", "license": "CC-BY-4.0",
        "trees": [{
            "id": ID, "slug": drevo_json["slug"], "aliases": drevo_json["aliases"], "name": "Vzorčno drevo",
            "taxon": {k: drevo_json["taxon"][k] for k in ("scientificName", "vernacularName")} | {"species": "./vrste/tilia-sp.json"},
            "thumbnail": {"file": f"./drevesa/{ID}/slicica.svg", **vs},
            "summary": {"height_m": r1(h, 2), "crown_spread_m": r1(O, 2), "dbh_cm": r1(dbh), "dbh_estimated": False,
                        "crown_projection_area_m2": r1(A, 1), "crown_volume_m3": r1(V, 1), "crown_asymmetry_m": r1(asim, 1),
                        "root_protection_radius_m": r1(rpa, 2),
                        "eco": {"carbon_t": eco["carbon_t"], "co2_t": eco["co2_t"], "co2_per_year_kg": eco["co2_per_year_kg"],
                                "o2_per_year_kg": eco["o2_per_year_kg"], "pm10_g_per_year_lj": r1(s['pm10'], 0), "pm25_g_per_year_lj": r1(s['pm25'], 0),
                                "o2_person_share": eco["o2_person_share"], "transpiration_l_per_hot_day": eco["transpiration_l_per_hot_day"],
                                "stormwater_retained_m3_per_year": eco["stormwater_retained_m3_per_year"],
                                "equivalent_young_trees_crown": eco["equivalent_young_trees_crown"],
                                "total_annual_services_eur_per_year": eco["economics"]["total_annual_services_eur_per_year"],
                                "replacement_capital_eur": eco["economics"]["replacement_capital_eur"],
                                "pm10_g_per_year_lj_range": eco["pm10_g_per_year_lj_range"], "pm25_g_per_year_lj_range": eco["pm25_g_per_year_lj_range"],
                                "co2_qsm_range_t": eco["co2_t"]},
                        "height_range_m": rng_h, "crown_projection_range_m2": rng_k, "dbh_range_cm": rng_d, "crown_volume_range_m3": rng_v},
            "compare_media": {"elevation": {"file": f"./drevesa/{ID}/risbe/tus-poletje-elevation.svg", **geo_n},
                              "plan": {"file": f"./drevesa/{ID}/risbe/tloris-poletje-plan.svg", **geo_t}},
            "seasons": ["zima", "poletje"], "styles": ["tus", "tloris"], "views": ["risba", "xray", "3d"],
            "tree_file": f"./drevesa/{ID}/drevo.json",
        }],
    }
    zapisi(os.path.join(KOREN, 'podatki', 'katalog.json'), json.dumps(katalog, ensure_ascii=False, indent=1))

    # ------------------------------------------------ okolica in ekonomika (samo za vzorec, brez stavb)
    okolica = {"method": "vzorec: brez stavb in brez neprepustnih tal", "source": "sintetični vzorec", "date": "2026-12-14",
               "defaults": {"radius_m": 18.0}, "trees": {ID: {"size_weight": 1.0, "buildings_within_18_m": [],
                "cooling_kwh_per_year": [0.0, 0.0], "cooling_eur_per_year": [0.0, 0.0], "impervious_share_under_crown": 0.0,
                "stormwater_avoided_m3_per_year": [0.0, 0.0], "stormwater_avoided_eur_per_year": [0.0, 0.0]}}}
    zapisi(os.path.join(KOREN, 'podatki', 'okolica.json'), json.dumps(okolica, ensure_ascii=False, indent=1))
    ekon = {"label": "modelne ocene (sintetični vzorec)", "date": "2026-12-14",
            "prices": {"carbon_eur_per_t_co2": e['UBA_EUR_T'], "pm25_eur_per_kg": r1(e['DEFRA_EUR_KG'], 1)},
            "trees": {ID: {"dbh_cm": r1(dbh), "dbh_estimated": False, "equation_extrapolated": e['ekstrapolirano'],
                           "air_pm25_eur_per_year": rr2(e['zrak'], 2), "carbon_annual_eur_per_year": rr2(e['ogljikLetno'], 2),
                           "services_eur_per_year": rr2(storitve, 2), "carbon_stored_eur": rr2(e['ogljikZaloga'], 0),
                           "stormwater_avoided_eur_per_year": [0.0, 0.0], "cooling_eur_per_year": [0.0, 0.0],
                           "cavat_eur": r1(e['cavat'], 0), "investment_value_eur": r1(nad['nalozba'], 0), "removal_total_eur": r1(nad['posekSkupaj'], 0),
                           "wood_m3": r1(nad['m3'], 2),
                           "vienna_rule": {"saplings": nad['sadik'], "planted": nad['posajenih'], "cost_eur": r1(nad['dunaj'], 0)}}}}
    zapisi(os.path.join(KOREN, 'podatki', 'ekonomika.json'), json.dumps(ekon, ensure_ascii=False, indent=1))

    # ------------------------------------------------ referenca za primerjavo: vrednosti iz rezerve v js/primerjava.js, obrisi preprosti SVG
    ref = {}
    for slug, ime, hh, dd, k, oy, Hpx, met in [
        ('hrast-10let', 'Hrast (10 let)', 7.0, 4.0, 180, 1460, 1536, {"h": 7.0, "d": 4.0, "k": 12.6, "dbh_cm": 14.5, "dez": 3.4, "co2": 0.17, "o2": 17, "pm10": 17, "pm25": 2.2, "nad": 6900, "nadN": 4, "nadPos": 6, "eur": 8.5, "vr": 6700, "aln": 5000}),
        ('sadika', 'Sadika lipe', 3.8, 1.4, 340, 1460, 1536, {"h": 3.8, "d": 1.4, "k": 1.5, "dbh_cm": 3.9, "dez": 0.4, "co2": 0.0048, "o2": 2.0, "pm10": 1.8, "pm25": 0.19, "nad": 530, "nadN": 1, "nadPos": 1, "eur": 1.0, "vr": 530, "aln": 530})]:
        med = {}
        for pog in ('elevation', 'plan'):
            if pog == 'elevation':
                cy = oy - (hh * 0.6) * k
                txt = (f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="{Hpx}" viewBox="0 0 1024 {Hpx}">'
                       f'<rect x="{512 - 0.06 * k:.0f}" y="{oy - hh * 0.4 * k:.0f}" width="{0.12 * k:.0f}" height="{hh * 0.4 * k:.0f}" fill="#6d4c41"/>'
                       f'<ellipse cx="512" cy="{cy:.0f}" rx="{dd / 2 * k:.0f}" ry="{hh * 0.4 * k:.0f}" fill="#7cb342" fill-opacity="0.8"/></svg>')
                g = {"width_px": 1024, "height_px": Hpx, "px_per_m": k, "origin_px": [512, oy]}
            else:
                kp = 500 if slug == 'sadika' else 180
                txt = (f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">'
                       f'<circle cx="512" cy="512" r="{dd / 2 * kp:.0f}" fill="#7cb342" fill-opacity="0.7"/></svg>')
                g = {"width_px": 1024, "height_px": 1024, "px_per_m": kp, "origin_px": [512, 512]}
            f = f'podatki/referenca/vzorec-{slug}-{pog}.svg'
            zapisi(os.path.join(KOREN, f), txt)
            med[pog] = {"file": f, **g}
        ref[slug] = {"slug": slug, "name": ime, "metrics": met, "media": med, "note": "preprost sintetični obris za vzorec"}
    zapisi(os.path.join(KOREN, 'podatki', 'referenca', 'referenca.json'), json.dumps(ref, ensure_ascii=False, indent=1))

    print(json.dumps({"tock_raw": len(raw), "tock_clean": len(clean), "visina_m": r1(h, 2), "dbh_cm": r1(dbh), "krosnja_m": r1(O, 2),
                      "ploscina_m2": r1(A, 1), "prostornina_m3": r1(V, 1)}, ensure_ascii=False))


if __name__ == '__main__':
    main()
