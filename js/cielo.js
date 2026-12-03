/* ============================================================
   LECTORA DE ESTRELLAS — Barra "Cielo actual" (index.html)
   Posiciones del día calculadas en el navegador con las mismas
   fórmulas de Jean Meeus que usa carta-astral.html.
   Precisión: Sol/Luna ~0.1°, planetas ~1° (suficiente para el signo);
   hora de lunación ±1 h (por eso solo se muestra la fecha).
   ============================================================ */
(function () {
  const el = document.getElementById('cielo-actual');
  if (!el) return;

  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const TZ = 'America/Monterrey';
  const SIGNOS = ['Aries','Tauro','Géminis','Cáncer','Leo','Virgo','Libra','Escorpio','Sagitario','Capricornio','Acuario','Piscis'];
  const GLIFOS = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'].map(g => g + '︎');
  const norm = x => ((x % 360) + 360) % 360;

  // ── Tiempo ──────────────────────────────────────────────
  function jd(date) {
    let y = date.getUTCFullYear(), m = date.getUTCMonth() + 1;
    const d = date.getUTCDate() + (date.getUTCHours() + date.getUTCMinutes() / 60) / 24;
    if (m <= 2) { y--; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  const T = date => (jd(date) - 2451545) / 36525;

  // ── Sol (Meeus cap. 25) ─────────────────────────────────
  function sol(t) {
    const M = norm(357.52911 + 35999.05029 * t) * D2R;
    const L0 = norm(280.46646 + 36000.76983 * t);
    const C = (1.914602 - 0.004817 * t) * Math.sin(M) + 0.019993 * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
    const O = (125.04 - 1934.136 * t) * D2R;
    return norm(L0 + C - 0.00569 - 0.00478 * Math.sin(O));
  }

  // ── Luna (Meeus cap. 47, términos principales) ──────────
  function luna(t) {
    const D = (297.85036 + 445267.11148 * t) * D2R;
    const M = (357.52772 + 35999.05034 * t) * D2R;
    const Mp = (134.96298 + 477198.867398 * t) * D2R;
    const F = (93.27191 + 483202.017538 * t) * D2R;
    const L0 = 218.3165 + 481267.8813 * t;
    const s = 6288774 * Math.sin(Mp) + 1274027 * Math.sin(2 * D - Mp) + 658314 * Math.sin(2 * D)
      + 213618 * Math.sin(2 * Mp) - 185116 * Math.sin(M) - 114332 * Math.sin(2 * F)
      + 58793 * Math.sin(2 * D - 2 * Mp) + 57066 * Math.sin(2 * D - M - Mp) + 53322 * Math.sin(2 * D + Mp)
      + 45758 * Math.sin(2 * D - M) - 40923 * Math.sin(M - Mp) - 34720 * Math.sin(D)
      - 30383 * Math.sin(M + Mp) + 15327 * Math.sin(2 * D - 2 * F) - 12528 * Math.sin(Mp + 2 * F)
      + 10980 * Math.sin(Mp - 2 * F) + 10675 * Math.sin(4 * D - Mp) + 10034 * Math.sin(3 * Mp)
      + 8548 * Math.sin(4 * D - 2 * Mp) - 7888 * Math.sin(2 * D + M - Mp) - 6766 * Math.sin(2 * D + M)
      - 5163 * Math.sin(D - Mp) + 4987 * Math.sin(D + M) + 4036 * Math.sin(2 * D - M + Mp)
      - 3994 * Math.sin(2 * D + 2 * Mp) - 3988 * Math.sin(4 * D);
    const O = (125.04452 - 1934.136261 * t) * D2R;
    return norm(L0 + s / 1e6 - 0.00478 * Math.sin(O));
  }

  // ── Planetas (elementos orbitales, Meeus) ───────────────
  // [L0, dL, a, e0, de, i0, di, w0, dw, O0, dO]
  const ELEM = {
    Mercurio: [252.2509, 149474.0714, 0.387098, 0.20563, -0.000059, 7.005, 0.0015, 77.456, 0.1590, 48.331, 1.1861],
    Venus:    [181.9798, 58519.2115, 0.723330, 0.00677, -0.000047, 3.395, 0.0008, 131.563, 0.0172, 76.680, 0.9167],
    Marte:    [355.4330, 19141.6964, 1.523688, 0.09341, 0.000090, 1.850, -0.0081, 336.059, 0.4438, 49.558, 0.7722],
    Júpiter:  [34.3515, 3034.9057, 5.202561, 0.04850, -0.000164, 1.303, -0.0019, 14.332, 0.2181, 100.454, 1.0167],
    Saturno:  [50.0774, 1222.1138, 9.554747, 0.05551, -0.000346, 2.489, 0.0067, 93.057, 0.5765, 113.663, 0.8702],
    Urano:    [314.0550, 429.8640, 19.21814, 0.04630, -0.000026, 0.773, -0.0034, 172.722, 0.0401, 73.978, 0.4461],
    Neptuno:  [304.3488, 219.8833, 30.11039, 0.00899, 0.000006, 1.770, -0.0097, 48.120, 0.3687, 131.781, -1.021],
    Plutón:   [238.9290, 145.2080, 39.48168, 0.24883, -0.000001, 17.142, -0.0039, 224.069, 0.0000, 110.299, 1.3673],
  };
  const PERSONALES = ['Mercurio', 'Venus', 'Marte'];   // se muestran con su signo
  const GLIFO_PLANETA = { Mercurio: '☿', Venus: '♀', Marte: '♂' };
  const TIERRA = [100.4665, 36000.7698, 1.000000, 0.01671, -0.000042, 0, 0, 102.9373, 0.3198, 0, 0];

  function helio(e, t) {
    const [L0, dL, a, e0, de, i0, di, w0, dw, O0, dO] = e;
    const ecc = e0 + de * t, i = (i0 + di * t) * D2R, w = (w0 + dw * t) * D2R, O = (O0 + dO * t) * D2R;
    const M = norm(L0 + dL * t - (w0 + dw * t)) * D2R;
    let E = M;
    for (let k = 0; k < 30; k++) { const dE = (M - (E - ecc * Math.sin(E))) / (1 - ecc * Math.cos(E)); E += dE; if (Math.abs(dE) < 1e-9) break; }
    const xp = a * (Math.cos(E) - ecc), yp = a * Math.sqrt(1 - ecc * ecc) * Math.sin(E);
    const cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), cw = Math.cos(w - O), sw = Math.sin(w - O);
    return {
      x: (cO * cw - sO * sw * ci) * xp + (-cO * sw - sO * cw * ci) * yp,
      y: (sO * cw + cO * sw * ci) * xp + (-sO * sw + cO * cw * ci) * yp,
    };
  }
  function planeta(nombre, t) {
    const p = helio(ELEM[nombre], t), tierra = helio(TIERRA, t);
    return norm(Math.atan2(p.y - tierra.y, p.x - tierra.x) * R2D);
  }
  function retro(nombre, date) {
    const a = planeta(nombre, T(new Date(date - 86400000))), b = planeta(nombre, T(new Date(+date + 86400000)));
    let d = b - a; if (d > 180) d -= 360; if (d < -180) d += 360;
    return d < 0;
  }

  // ── Fase lunar ──────────────────────────────────────────
  const elong = date => { const t = T(date); return norm(luna(t) - sol(t)); };
  function fase(e) {
    if (e < 6 || e >= 354) return ['Luna nueva', '🌑'];
    if (e < 84) return ['Luna creciente', '🌒'];
    if (e < 96) return ['Cuarto creciente', '🌓'];
    if (e < 174) return ['Gibosa creciente', '🌔'];
    if (e < 186) return ['Luna llena', '🌕'];
    if (e < 264) return ['Gibosa menguante', '🌖'];
    if (e < 276) return ['Cuarto menguante', '🌗'];
    return ['Luna menguante', '🌘'];
  }

  // Próxima Luna nueva (0°) o Luna llena (180°), la que llegue primero
  function proximaLunacion(desde) {
    const dist = (date, objetivo) => { let d = elong(date) - objetivo; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
    const paso = 3 * 3600000;
    for (const objetivo of [0, 180].sort((a, b) => norm(a - elong(desde)) - norm(b - elong(desde)))) {
      let a = new Date(+desde + 60000);
      for (let k = 0; k < 8 * 31; k++) {
        const b = new Date(+a + paso);
        const da = dist(a, objetivo), db = dist(b, objetivo);
        if (da < 0 && db >= 0) {
          let lo = a, hi = b;
          for (let j = 0; j < 30; j++) { const mid = new Date((+lo + +hi) / 2); if (dist(mid, objetivo) < 0) lo = mid; else hi = mid; }
          return { tipo: objetivo === 0 ? 'Luna nueva' : 'Luna llena', icono: objetivo === 0 ? '🌑' : '🌕', fecha: hi, signo: Math.floor(luna(T(hi)) / 30) };
        }
        a = b;
      }
      break; // el más cercano siempre se encuentra en el primer recorrido
    }
    return null;
  }

  // Próxima temporada zodiacal: cuando el Sol entra al siguiente signo
  function proximaTemporada(desde) {
    const objetivo = (Math.floor(sol(T(desde)) / 30) + 1) % 12;
    const dentro = d => Math.floor(sol(T(d)) / 30) === objetivo;
    let lo = desde, hi = new Date(+desde + 32 * 86400000);
    if (!dentro(hi)) return null;
    for (let j = 0; j < 40; j++) { const mid = new Date((+lo + +hi) / 2); if (dentro(mid)) hi = mid; else lo = mid; }
    return { signo: objetivo, fecha: hi };
  }

  // ── Render ──────────────────────────────────────────────
  const ahora = new Date();
  const t = T(ahora);
  const fmtFecha = (d, opts) => d.toLocaleDateString('es-MX', { timeZone: TZ, ...opts });
  const item = (glifo, texto, extra = '') =>
    `<li class="cielo-item"><span class="cielo-glifo" aria-hidden="true">${glifo}</span><span>${texto}${extra}</span></li>`;
  const enSigno = lon => { const s = Math.floor(lon / 30); return `en <strong>${SIGNOS[s]}</strong> <span class="cielo-signo" aria-hidden="true">${GLIFOS[s]}</span>`; };

  const e = elong(ahora);
  const [nombreFase, iconoFase] = fase(e);
  const ilum = Math.round((1 - Math.cos(e * D2R)) / 2 * 100);
  const prox = proximaLunacion(ahora);

  const items = [
    item('☉︎', `Sol ${enSigno(sol(t))}`),
    item(iconoFase, `Luna ${enSigno(luna(t))}`, ` <span class="cielo-nota">· ${nombreFase} (${ilum}%)</span>`),
    ...PERSONALES.map(n => item(GLIFO_PLANETA[n] + '\uFE0E',
      `${n} ${enSigno(planeta(n, t))}`, retro(n, ahora) ? ' <span class="cielo-retro" title="Retrógrado">℞</span>' : '')),
  ];
  if (prox) {
    items.push(item(prox.icono,
      `Próxima ${prox.tipo.toLowerCase()} en <strong>${SIGNOS[prox.signo]}</strong>`,
      ` <span class="cielo-nota">· ${fmtFecha(prox.fecha, { weekday: 'long', day: 'numeric', month: 'long' })}</span>`));
  }

  // Planetas retrógrados (de Mercurio a Plutón)
  const retrogrados = Object.keys(ELEM).filter(n => retro(n, ahora));
  items.push(item('<span class="cielo-retro">℞</span>',
    retrogrados.length
      ? `Retrógrados: <strong>${retrogrados.join(', ')}</strong>`
      : 'Sin planetas retrógrados'));

  // Próxima temporada zodiacal
  const temporada = proximaTemporada(ahora);
  if (temporada) {
    items.push(item(`<span class="cielo-signo">${GLIFOS[temporada.signo]}</span>`,
      `Temporada de <strong>${SIGNOS[temporada.signo]}</strong>`,
      ` <span class="cielo-nota">· inicia el ${fmtFecha(temporada.fecha, { weekday: 'long', day: 'numeric', month: 'long' })}</span>`));
  }

  const hoy = fmtFecha(ahora, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  el.querySelector('.cielo-fecha').textContent = hoy.charAt(0).toUpperCase() + hoy.slice(1);
  el.querySelector('.cielo-lista').innerHTML = items.join('');
  el.hidden = false;
})();
