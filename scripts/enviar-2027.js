// Correo "¿Lista para recibir el 2027?": promociona la Agenda Lunar 2027, el Bundle, el Diario, los calendarios y el calendario digital.
// Uso:
//   node scripts/enviar-2027.js lista.csv [otra-lista.csv ...] [--excluir ya-compraron.csv] [--compradoras] [--prueba]
//   --excluir      CSV con correos que NO deben recibirlo (p. ej. quienes ya compraron la Agenda 2027)
//   --compradoras  cambia el saludo y el pie para quienes compraron una agenda en años pasados
//   --prueba       solo te lo manda a ti, no envía nada a la lista
//   --programar 2026-12-16T09:00:00-06:00   lo deja programado en Resend para esa hora (hora de Monterrey = -06:00)
// Vista previa (no envía nada): node scripts/enviar-2027.js --vista ["Nombre"] [--compradoras]
// Las listas se juntan sin repetir correos. El CSV necesita una columna de correos; "nombre"/"name" se usa en el saludo.
// Requiere un archivo .env en la raíz con RESEND_API_KEY (y opcional RESEND_FROM_EMAIL)

const fs = require('fs');
const path = require('path');
const { brandEmailShell, escapeHtml } = require('../netlify/functions/lib/order-processing');

try { process.loadEnvFile(path.join(__dirname, '..', '.env')); } catch {}

const SITE = 'https://lectoradeestrellas.com';
const MI_CORREO = 'lalectorade.estrellas@gmail.com';
const ASUNTO = '¿Lista para recibir el 2027?';
let IMG_BASE = `${SITE}/images/productos/`; // en --vista se usan copias locales

const URL = {
  agenda: `${SITE}/producto-agenda-lunar-2027.html`,
  diario: `${SITE}/producto-diario-lunar-2027.html`,
  mini: `${SITE}/producto-calendario-mini-lunar-2027.html`,
  print: `${SITE}/producto-print-calendario-lunar-2027.html`,
  digital: `${SITE}/producto-calendario-astrologico-digital-2027.html`,
};

const IMAGENES = ['agenda-lunar-2027-1.jpg', 'bundle-lunar-2027-1.jpg', 'diario-lunar-2027-1.jpg', 'calendario-mini-lunar-2027-1.jpg', 'print-calendario-lunar-2027-1.jpg', 'calendario-astro-digital-2027-1.jpg'];

let COMPRADORAS = false;

const intro = () => COMPRADORAS
  ? 'Ya me acompañaste con la luna en otros años y aprecio muchísimo que hayas elegido mi agenda. Por eso quería compartirte la colección 2027, por si te vibra volver a conectar con la luna y contigo misma este nuevo año, de una forma más consciente y especial.'
  : 'El 2027 ya está a la vuelta de la esquina y quiero que lo vivas de una forma especial: más consciente, más conectada contigo y con los ciclos de la luna. Por eso preparé con mucho amor estas herramientas para acompañarte todo el año.';
const pie = () => COMPRADORAS
  ? 'Recibes este correo porque compraste una agenda de Lectora de Estrellas. Si ya no quieres recibir correos, responde a este mensaje con la palabra "baja".'
  : 'Recibes este correo porque te suscribiste a Lectora de Estrellas. Si ya no quieres recibir correos, responde a este mensaje con la palabra "baja".';

const P = 'font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 16px;';
const boton = (href, texto) => `<a href="${href}" style="display:inline-block;background:#6b4471;color:#ffffff;font-size:13px;font-weight:bold;letter-spacing:0.5px;text-decoration:none;padding:14px 28px;border-radius:999px;">${texto}</a>`;
const img = (file, alt, href) => `<a href="${href}" style="display:block;"><img src="${IMG_BASE}${file}" alt="${alt}" width="100%" style="display:block;width:100%;height:auto;border-radius:10px;"></a>`;
const titulo = (t) => `<p style="font-size:11px;color:#9b7a9e;margin:28px 0 12px;text-transform:uppercase;letter-spacing:1.5px;">${t}</p>`;

function tarjeta({ file, nombre, precio, texto, href }) {
  return `
        <td width="33%" style="padding:0 6px;vertical-align:top;">
          ${img(file, nombre, href)}
          <p style="font-size:13px;color:#1a1118;font-weight:bold;margin:10px 0 2px;line-height:1.3;"><a href="${href}" style="color:#1a1118;text-decoration:none;">${nombre}</a></p>
          <p style="font-size:13px;color:#6b4471;margin:0 0 4px;">${precio}</p>
          <p style="font-size:12px;color:#7a6a78;line-height:1.4;margin:0;">${texto}</p>
        </td>`;
}

function buildHtml(nombre) {
  const saludo = nombre ? `Hola ${escapeHtml(nombre)}! ✦` : 'Hola! ✦';
  return brandEmailShell(`
    <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">${saludo}</p>
    <p style="${P}">${intro()}</p>

    <p style="font-size:22px;color:#3d1f45;text-align:center;margin:24px 0 20px;letter-spacing:0.5px;">Vive un 2027 especial 🌙</p>

    ${img('agenda-lunar-2027-1.jpg', 'Agenda Lunar 2027', URL.agenda)}

    <p style="font-size:18px;color:#1a1118;font-weight:bold;margin:20px 0 4px;">Agenda Lunar 2027 · $1,050 MXN</p>
    <p style="${P}">Tu compañera para sincronizarte con la luna cada día del año, hecha a mano con intención y magia. Además de la agenda, incluye:</p>
    <p style="${P}margin-bottom:6px;">✦ El <strong>Calendario Astrológico Digital 2027</strong> con todos los tránsitos, retrógrados y lunas del año</p>
    <p style="${P}margin-bottom:6px;">✦ <strong>Entrada gratis</strong> a los encuentros de <strong>Magia Estacional</strong> en San Pedro</p>
    <p style="${P}">✦ Acceso exclusivo a la <strong>Tirada Anual 2027</strong>, tu guía del año en cartas</p>
    <div style="text-align:center;margin:8px 0 8px;">${boton(URL.agenda, 'Quiero mi Agenda Lunar 2027 ✦')}</div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#f5ede0;border-radius:12px;margin:28px 0 0;">
      <tr>
        <td width="40%" style="padding:16px;vertical-align:middle;">${img('bundle-lunar-2027-1.jpg', 'Bundle Lunar 2027', URL.agenda)}</td>
        <td style="padding:16px 16px 16px 0;vertical-align:middle;">
          <p style="font-size:11px;color:#9b7a9e;margin:0 0 4px;text-transform:uppercase;letter-spacing:1.5px;">La colección completa</p>
          <p style="font-size:16px;color:#1a1118;font-weight:bold;margin:0 0 6px;">Bundle Lunar 2027 · $1,500 MXN</p>
          <p style="font-size:13px;color:#3d2e3a;line-height:1.5;margin:0 0 6px;">Agenda + Print Calendario Lunar con marco + Calendario Mini de Escritorio, con el <strong>Diario Lunar 2027 de regalo</strong>.</p>
          <p style="font-size:13px;color:#6b4471;margin:0;">Valor real $1,750 · ahorras $250</p>
        </td>
      </tr>
    </table>

    ${titulo('Completa tu 2027')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 -6px;">
      <tr>${[
        tarjeta({ file: 'diario-lunar-2027-1.jpg', nombre: 'Diario Lunar 2027', precio: '$250 MXN', texto: 'Para tu escritura intuitiva y tus sueños. Edición limitada.', href: URL.diario }),
        tarjeta({ file: 'calendario-mini-lunar-2027-1.jpg', nombre: 'Calendario Mini de Escritorio', precio: '$150 MXN', texto: 'La luna siempre a la vista en tu escritorio.', href: URL.mini }),
        tarjeta({ file: 'print-calendario-lunar-2027-1.jpg', nombre: 'Print Calendario Lunar', precio: '$300 MXN', texto: 'Todas las fases del año, con marco listo para colgar.', href: URL.print }),
      ].join('')}
      </tr>
    </table>

    ${titulo('Para empezar desde el 1 de enero')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
      <tr>
        <td width="35%" style="vertical-align:middle;padding-right:16px;">${img('calendario-astro-digital-2027-1.jpg', 'Calendario Astrológico Digital 2027', URL.digital)}</td>
        <td style="vertical-align:middle;">
          <p style="font-size:15px;color:#1a1118;font-weight:bold;margin:0 0 4px;"><a href="${URL.digital}" style="color:#1a1118;text-decoration:none;">Calendario Astrológico Digital 2027</a> · $350 MXN</p>
          <p style="font-size:13px;color:#3d2e3a;line-height:1.5;margin:0;">Tránsitos, retrógrados, lunas llenas y nuevas y temporadas zodiacales de todo el año. Lo descargas al momento. Ya viene incluido con la Agenda.</p>
        </td>
      </tr>
    </table>

    <div style="background:#f5ede0;border-left:3px solid #d4a853;border-radius:8px;padding:14px 18px;margin:28px 0 24px;">
      <p style="font-size:14px;color:#3d2e3a;line-height:1.6;margin:0;">Cada pieza se elabora a mano: tu pedido se prepara en 3 a 10 días hábiles a partir de la confirmación de tu pago, en el orden en que llegan los pedidos. Por temporada alta, la paquetería puede tardar un poco más. Si estás en Monterrey, también puedes elegir recogerlo en La Mano Oculta Café.</p>
    </div>

    <p style="${P}">Gracias por dejar que la luna te acompañe. Que tu 2027 esté lleno de intención y magia 💜</p>

    <p style="font-size:13px;color:#9b7a9e;line-height:1.6;margin:0 0 16px;">Cualquier duda responde a este correo o escríbeme en Instagram <a href="https://instagram.com/lectoradeestrellas" style="color:#6b4471;">@lectoradeestrellas</a></p>
    <p style="font-size:11px;color:#b9a5bb;line-height:1.5;margin:0;">${pie()}</p>
  `);
}

function buildText(nombre) {
  return `${nombre ? `Hola ${nombre}!` : 'Hola!'} ✦

${intro()}

VIVE UN 2027 ESPECIAL

Agenda Lunar 2027 · $1,050 MXN
Tu compañera para sincronizarte con la luna cada día del año, hecha a mano con intención y magia. Además de la agenda, incluye:
✦ El Calendario Astrológico Digital 2027 con todos los tránsitos, retrógrados y lunas del año
✦ Entrada gratis a los encuentros de Magia Estacional en San Pedro
✦ Acceso exclusivo a la Tirada Anual 2027, tu guía del año en cartas
${URL.agenda}

Bundle Lunar 2027 · $1,500 MXN (valor real $1,750, ahorras $250)
Agenda + Print Calendario Lunar con marco + Calendario Mini de Escritorio, con el Diario Lunar 2027 de regalo.
${URL.agenda}

COMPLETA TU 2027
- Diario Lunar 2027 · $250 MXN: ${URL.diario}
- Calendario Mini de Escritorio Lunar 2027 · $150 MXN: ${URL.mini}
- Print Calendario Lunar 2027 · $300 MXN: ${URL.print}

PARA EMPEZAR DESDE EL 1 DE ENERO
Calendario Astrológico Digital 2027 · $350 MXN. Lo descargas al momento. Ya viene incluido con la Agenda.
${URL.digital}

Cada pieza se elabora a mano: tu pedido se prepara en 3 a 10 días hábiles a partir de la confirmación de tu pago, en el orden en que llegan los pedidos. Por temporada alta, la paquetería puede tardar un poco más. Si estás en Monterrey, también puedes elegir recogerlo en La Mano Oculta Café.

Gracias por dejar que la luna te acompañe. Que tu 2027 esté lleno de intención y magia.

Cualquier duda responde a este correo o escríbeme en Instagram @lectoradeestrellas

Con amor cósmico,
Andrea ✦ Lectora de Estrellas

${pie()}`;
}

// Lee el CSV: detecta la columna de correos y, si existe, la de nombres
function leerLista(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
  const first = raw.split('\n')[0];
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = raw.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(sep).map((c) => c.trim().replace(/^"|"$/g, '')));
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const header = rows[0].some(isEmail) ? null : rows[0].map((h) => h.toLowerCase());
  const data = header ? rows.slice(1) : rows;
  const emailCol = header?.findIndex((h) => /correo|email|e-mail|mail/.test(h)) ?? -1;
  const nameCol = header?.findIndex((h) => /nombre|name/.test(h)) ?? -1;
  return data.map((row) => ({
    email: (emailCol >= 0 ? row[emailCol] : row.find(isEmail) || '').toLowerCase(),
    nombre: nameCol >= 0 ? (row[nameCol] || '').split(/\s+/)[0] : '',
  })).filter((p) => isEmail(p.email));
}

let PROGRAMAR = null;

async function enviar({ email, nombre }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || 'Lectora de Estrellas <onboarding@resend.dev>',
      to: [email],
      reply_to: MI_CORREO,
      subject: ASUNTO,
      html: buildHtml(nombre),
      text: buildText(nombre),
      headers: { 'List-Unsubscribe': `<mailto:${MI_CORREO}?subject=baja>` },
      ...(PROGRAMAR ? { scheduled_at: PROGRAMAR } : {}),
    }),
  });
  if (!res.ok) throw new Error(await res.text());
}

async function main() {
  let args = process.argv.slice(2);
  COMPRADORAS = args.includes('--compradoras');
  const prueba = args.includes('--prueba');
  let excluir = null;
  const i = args.indexOf('--excluir');
  if (i >= 0) { excluir = args[i + 1]; args.splice(i, 2); }
  const j = args.indexOf('--programar');
  if (j >= 0) {
    PROGRAMAR = args[j + 1];
    args.splice(j, 2);
    if (!PROGRAMAR || isNaN(Date.parse(PROGRAMAR)) || Date.parse(PROGRAMAR) <= Date.now()) { console.error('--programar necesita una fecha futura, p. ej. 2026-12-16T09:00:00-06:00'); process.exit(1); }
  }
  args = args.filter((a) => a !== '--compradoras' && a !== '--prueba');

  // Vista previa: abre el correo en el navegador sin enviar nada
  if (args[0] === '--vista') {
    const dir = require('os').tmpdir();
    // El navegador bloquea imágenes file:// del proyecto, así que se copian junto a la vista
    for (const f of IMAGENES) fs.copyFileSync(path.join(__dirname, '..', 'images', 'productos', f), path.join(dir, f));
    IMG_BASE = '';
    const file = path.join(dir, 'vista-2027.html');
    fs.writeFileSync(file, `<meta charset="utf-8">${buildHtml(args[1] || '')}`);
    require('child_process').execSync(`open "${file}"`);
    console.log('✓ Vista previa abierta en el navegador (no se envió nada)');
    return;
  }

  if (!args.length) {
    console.log('Uso: node scripts/enviar-2027.js lista.csv [otra.csv ...] [--excluir ya-compraron.csv] [--compradoras] [--prueba]');
    console.log('Vista previa: node scripts/enviar-2027.js --vista ["Nombre"] [--compradoras]');
    process.exit(1);
  }
  if (!process.env.RESEND_API_KEY) { console.error('Falta RESEND_API_KEY en el archivo .env'); process.exit(1); }

  const fuera = new Set(excluir ? leerLista(excluir).map((p) => p.email) : []);
  const vistos = new Set();
  const lista = [];
  let excluidas = 0;
  for (const p of args.flatMap(leerLista)) {
    if (vistos.has(p.email)) continue;
    vistos.add(p.email);
    if (fuera.has(p.email)) { excluidas++; continue; }
    lista.push(p);
  }
  console.log(`${lista.length} correos para enviar${excluir ? ` (${excluidas} excluidos por --excluir)` : ''}.`);

  if (prueba) {
    await enviar({ email: MI_CORREO, nombre: lista.find((p) => p.nombre)?.nombre || '' });
    console.log(`✓ Prueba enviada a ${MI_CORREO} (no se envió nada a la lista)`);
    return;
  }

  // Un correo por persona, para que nadie vea los correos de los demás
  let enviados = 0;
  for (const persona of lista) {
    try {
      await enviar(persona);
      enviados++;
      console.log(`✓ ${persona.email}${PROGRAMAR ? ` (programado ${PROGRAMAR})` : ''}`);
    } catch (err) {
      console.error(`✗ No se pudo enviar a ${persona.email}:`, err.message);
    }
    await new Promise((r) => setTimeout(r, 600)); // Resend permite pocos envíos por segundo
  }
  console.log(`\nListo: ${enviados} de ${lista.length} ${PROGRAMAR ? `programados para ${PROGRAMAR}` : 'enviados'}.`);
}

main();
