// Correos de eventos (Magia Estacional): invitación y recordatorio.
//
// INVITACIÓN (solo a personas de Monterrey / Nuevo León):
//   node scripts/enviar-evento.js invitacion pedidos.csv [--excluir rsvps.csv] [--prueba | --vista]
//   pedidos.csv = pestaña "Pedidos" de Google Sheets descargada como CSV.
//   Filtra por estado Nuevo León, pedidos con Pick up en Monterrey, o (si el pedido no tiene dirección)
//   teléfono con lada 81. Quien compró la Agenda Lunar 2027
//   (o el Bundle) recibe la versión "entrada gratis" con su código; el resto, la versión de $250.
//   --excluir rsvps.csv quita a quienes ya se registraron.
//   --quitar correo@x.com,otro@y.com  quita correos de la lista
//   --agregar "correo@x.com|Nombre"   agrega a alguien (versión $250); se puede repetir
//   Una lista sin columnas de ubicación (p. ej. suscriptoras) solo se envía con --sin-filtro.
//
// RECORDATORIO (a quienes ya se registraron):
//   node scripts/enviar-evento.js recordatorio rsvps.csv [--prueba | --vista]
//   rsvps.csv = pestaña "RSVPs" de Google Sheets descargada como CSV.
//
// Opcional: --evento visionboard-party-2026 (por defecto, el primer evento de EVENTOS)
// Opcional: --programar 2026-12-11T08:00:00-06:00  (Resend los envía a esa hora, aunque la compu esté apagada)
// Requiere un archivo .env en la raíz con RESEND_API_KEY (y opcional RESEND_FROM_EMAIL)

const fs = require('fs');
const path = require('path');
const { EVENTOS, ubicacionEventoHtml, ubicacionEventoTexto, CODIGO_AGENDA, MAGIA_ESTACIONAL, brandEmailShell, escapeHtml } = require('../netlify/functions/lib/order-processing');

try { process.loadEnvFile(path.join(__dirname, '..', '.env')); } catch {}

const SITIO = 'https://lectoradeestrellas.com';
const MI_CORREO = 'lalectorade.estrellas@gmail.com';
const LINK_EVENTOS = `${SITIO}/eventos.html#proximos`;
const LINK_AGENDA = `${SITIO}/producto-agenda-lunar-2027.html`;
const PROXIMOS_2027 = MAGIA_ESTACIONAL.filter(e => e.iso.startsWith('2027')).map(e => [e.nombre, e.fecha]);
const proximosHtml = PROXIMOS_2027.map(([n, f]) => `&nbsp;&nbsp;· <strong>${n}</strong> · ${f}`).join('<br>');
const proximosTexto = PROXIMOS_2027.map(([n, f]) => `  · ${n} · ${f}`).join('\n');
const BAJA = 'Recibes este correo porque eres parte de la comunidad de Lectora de Estrellas. Si ya no quieres recibir correos, responde a este mensaje con la palabra "baja".';

// ── CSV ──────────────────────────────────────────────────────────────
function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split('\n')[0];
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some(v => v.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell); if (row.some(v => v.trim())) rows.push(row);
  return rows.map(r => r.map(v => v.trim()));
}

const esEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');
// Correos de prueba / de relleno que no son clientas reales
const esDePrueba = v => /@(email|example|ejemplo|test|prueba)\.(com|mx)$/i.test(v || '');
const nombrePropio = v => v ? v.charAt(0).toUpperCase() + v.slice(1).toLowerCase() : '';
function leerTabla(file) {
  const rows = parseCsv(fs.readFileSync(file, 'utf8'));
  const header = rows[0].map(h => h.toLowerCase());
  const col = re => header.findIndex(h => re.test(h));
  const c = {
    email: col(/correo|e-?mail/),
    nombre: col(/^nombre|cliente|customer|^name/),
    productos: col(/producto/),
    estado: col(/^estado|state/),
    ciudad: col(/ciudad|city/),
    direccion: col(/direcci|address/),
    paqueteria: col(/paqueter|carrier/),
    telefono: col(/tel[eé]fono|phone|celular/),
    evento: col(/^evento/),
  };
  if (c.email < 0) throw new Error(`No encontré la columna de correo en ${path.basename(file)}`);
  const get = (r, k) => (c[k] >= 0 ? r[c[k]] || '' : '');
  return {
    tieneUbicacion: c.estado >= 0 || c.ciudad >= 0 || c.paqueteria >= 0 || c.telefono >= 0,
    tieneEvento: c.evento >= 0,
    filas: rows.slice(1).map(r => ({
      email: get(r, 'email').toLowerCase(), nombre: nombrePropio(get(r, 'nombre').split(/\s+/)[0] || ''),
      productos: get(r, 'productos'), estado: get(r, 'estado'), ciudad: get(r, 'ciudad'),
      direccion: get(r, 'direccion'), paqueteria: get(r, 'paqueteria'), telefono: get(r, 'telefono'), evento: get(r, 'evento'),
    })).filter(f => esEmail(f.email) && !esDePrueba(f.email)),
  };
}

const MUNICIPIOS = /monterrey|san pedro|garza garc|guadalupe|apodaca|escobedo|santa catarina|san nicol[aá]s|ju[aá]rez|santiago|garc[ií]a|cadereyta|zuazua|pesquer[ií]a|salinas victoria/i;
// Lada 81 = área metropolitana de Monterrey (acepta +52, 52 y 521 al inicio)
const telDeMty = tel => /^(52)?1?81\d{8}$/.test(String(tel || '').replace(/\D/g, ''));
const esDeMty = f => {
  if (/pick ?up|recoger/i.test(f.paqueteria)) return true;
  if (f.estado) return /nuevo le[oó]n|^n\.?\s?l\.?$/i.test(f.estado.trim());
  if (f.ciudad || f.direccion) return MUNICIPIOS.test(`${f.ciudad} ${f.direccion}`);
  // Sin dirección (productos digitales, lecturas): se usa la lada del teléfono
  return telDeMty(f.telefono);
};
const tieneAgenda = f => /agenda lunar 2027|bundle lunar 2027/i.test(f.productos);

// ── Correos ──────────────────────────────────────────────────────────
let IMG = ev => `${SITIO}/images/eventos/${ev.id}.jpg`;
const fila = (k, v) => `
        <tr>
          <td style="padding:7px 0;font-size:13px;color:#9b7a9e;vertical-align:top;width:90px;">${k}</td>
          <td style="padding:7px 0;font-size:15px;color:#1a1118;">${v}</td>
        </tr>`;
const boton = (texto, url) => `
    <div style="text-align:center;margin:0 0 26px;">
      <a href="${escapeHtml(url)}" style="display:inline-block;background:#6b4471;color:#ffffff;font-size:13px;font-weight:bold;letter-spacing:0.5px;text-decoration:none;padding:14px 28px;border-radius:999px;">${texto}</a>
    </div>`;
const cierre = (extra = '') => `
    <p style="font-size:13px;color:#9b7a9e;line-height:1.6;margin:0 0 12px;">Cualquier duda responde a este correo o escríbeme en Instagram <a href="https://instagram.com/lectoradeestrellas" style="color:#6b4471;">@lectoradeestrellas</a></p>${extra ? `
    <p style="font-size:11px;color:#b9a5bb;line-height:1.5;margin:0;">${extra}</p>` : ''}`;

function invitacion(ev, { nombre, agenda }) {
  const saludo = nombre ? `Hola ${escapeHtml(nombre)}! ✦` : 'Hola! ✦';
  const asunto = agenda
    ? `Tu entrada a la ${ev.nombre} es gratis`
    : `Te invito a la ${ev.nombre} · ${ev.fecha.split(' de 20')[0].toLowerCase()} en San Pedro`;
  const intro = agenda
    ? `Como tienes tu <strong>Agenda Lunar 2027</strong>, tienes <strong>entrada gratis</strong> a los encuentros de Magia Estacional, y el primero ya está aquí: la <strong>${escapeHtml(ev.nombre)}</strong>, para cerrar el 2026 y empezar el 2027 sin trabas.`
    : `Quiero invitarte a cerrar el año conmigo en la <strong>${escapeHtml(ev.nombre)}</strong>: una tarde para soltar lo que ya no va contigo, limpiar tu energía y darle forma visual a todo lo que quieres crear en el 2027.`;
  const precio = agenda
    ? `<div style="background:#f5ede0;border-left:3px solid #d4a853;border-radius:8px;padding:14px 18px;margin:0 0 22px;">
      <p style="font-size:14px;color:#3d2e3a;line-height:1.6;margin:0;">Para registrarte, elige <strong>"Tengo mi Agenda Lunar 2027"</strong> y usa tu código: <strong style="letter-spacing:1px;">${CODIGO_AGENDA}</strong><br>Y llévala ese día: tiene su propia sección de visionboard y lo haremos directo ahí.</p>
    </div>
    <p style="font-size:14px;color:#3d2e3a;line-height:1.7;margin:0 0 22px;">Y recuerda que tu agenda también te da entrada gratis a los encuentros de Magia Estacional del 2027:<br>${proximosHtml}</p>`
    : `<p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 18px;">✦ <strong>Entrada: $250 MXN</strong> · cupo limitado a 15 lugares</p>
    <div style="background:#f5ede0;border-left:3px solid #d4a853;border-radius:8px;padding:14px 18px;margin:0 0 22px;">
      <p style="font-size:14px;color:#3d2e3a;line-height:1.7;margin:0 0 10px;"><strong>¿Sabías que con la Agenda Lunar 2027 entras gratis?</strong> Tu agenda incluye la entrada a este encuentro y a los 3 de Magia Estacional del 2027:<br>${proximosHtml}</p>
      <p style="font-size:14px;color:#3d2e3a;line-height:1.6;margin:0 0 14px;">Son $1,000 en entradas incluidas en una agenda de $1,050. Al comprarla te llega tu código por correo para registrarte gratis.</p>
      <div style="text-align:center;"><a href="${LINK_AGENDA}" style="display:inline-block;background:#d4a853;color:#3d1f45;font-size:13px;font-weight:bold;letter-spacing:0.5px;text-decoration:none;padding:11px 22px;border-radius:999px;">Comprar mi Agenda Lunar 2027 ✦</a></div>
    </div>`;

  const html = brandEmailShell(`
    <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">${saludo}</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 22px;">${intro}</p>
    <a href="${LINK_EVENTOS}" style="display:block;margin:0 0 22px;"><img src="${IMG(ev)}" alt="${escapeHtml(ev.nombre)}" width="100%" style="display:block;width:100%;max-width:520px;height:auto;border-radius:12px;margin:0 auto;"></a>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#faf6f0;border-radius:12px;margin:0 0 22px;">
      <tr><td style="padding:12px 20px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
          ${fila('Cuándo', `${escapeHtml(ev.fecha)}<br>${escapeHtml(ev.horario)}`)}
          ${fila('Dónde', `<strong>${escapeHtml(ev.lugar.split(' · ')[0])}</strong><br><span style="font-size:13px;color:#5e4d61;">${escapeHtml(ev.direccion || ev.lugar)}</span>`)}
          ${fila('Incluye', 'Todos los materiales · reset energético con limpia · meditación guiada canalizada')}
        </table>
      </td></tr>
    </table>
    ${precio}
    ${boton(agenda ? 'Registrarme gratis ✦' : 'Separar mi lugar ✦', LINK_EVENTOS)}
    ${cierre(BAJA)}
  `);
  const text = `${nombre ? `Hola ${nombre}! ✦` : 'Hola! ✦'}

${intro.replace(/<[^>]+>/g, '')}

Cuándo: ${ev.fecha}, ${ev.horario}
Dónde: ${ev.lugar}${ev.direccion ? ` (${ev.direccion})` : ''}
Incluye: todos los materiales, reset energético con limpia y meditación guiada canalizada.

${agenda
    ? `Para registrarte, elige "Tengo mi Agenda Lunar 2027" y usa tu código: ${CODIGO_AGENDA}. Y llévala ese día: tiene su propia sección de visionboard.\n\nY recuerda que tu agenda también te da entrada gratis a los encuentros de Magia Estacional del 2027:\n${proximosTexto}`
    : `Entrada: $250 MXN · cupo limitado a 15 lugares.\n\n¿Sabías que con la Agenda Lunar 2027 entras gratis? Tu agenda incluye la entrada a este encuentro y a los 3 de Magia Estacional del 2027:\n${proximosTexto}\nSon $1,000 en entradas incluidas en una agenda de $1,050. Al comprarla te llega tu código por correo para registrarte gratis.\nComprar mi Agenda Lunar 2027: ${LINK_AGENDA}`}

${agenda ? 'Registrarme' : 'Separar mi lugar'}: ${LINK_EVENTOS}

Con amor cósmico,
Andrea ✦ Lectora de Estrellas

${BAJA}`;
  return { asunto, html, text, baja: true };
}

function recordatorio(ev, { nombre }) {
  const saludo = nombre ? `Hola ${escapeHtml(nombre)}! ✦` : 'Hola! ✦';
  const dia = ev.fecha.split(' ')[0].toLowerCase();
  const asunto = `Nos vemos este ${dia} en la ${ev.nombre}`;
  const html = brandEmailShell(`
    <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">${saludo}</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 22px;">¡Ya casi! Te escribo para recordarte que este <strong>${escapeHtml(ev.fecha.toLowerCase().replace(/ de 20\d\d$/, ''))}</strong> nos vemos en la <strong>${escapeHtml(ev.nombre)}</strong>. Tengo todo listo para recibirte ✨</p>
    <div style="background:#f5ede0;border-radius:8px;padding:16px 20px;margin:0 0 22px;">
      <p style="font-size:14px;color:#3d2e3a;margin:0;line-height:1.7;">🗓 ${escapeHtml(ev.fecha)}<br>⏰ ${escapeHtml(ev.horario)}<br>📍 ${escapeHtml(ev.lugar)}</p>${ubicacionEventoHtml(ev)}
    </div>
    <p style="font-size:15px;color:#1a1118;font-weight:bold;margin:0 0 8px;">¿Qué llevar?</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 8px;">✦ Tu <strong>Agenda Lunar 2027</strong> si la tienes: tiene su propia sección de visionboard y lo haremos directo ahí.</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 8px;">✦ Todo lo demás lo pongo yo: revistas, cartulina, tijeras, pegamento y más.</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 22px;">✦ Te recomiendo llegar unos minutos antes para empezar a tiempo con la limpia.</p>
    <p style="font-size:14px;color:#3d2e3a;line-height:1.6;margin:0 0 22px;">Si al final no puedes asistir, avísame respondiendo este correo para liberar tu lugar y que alguien más pueda vivirlo.</p>
    ${cierre()}
  `);
  const text = `${nombre ? `Hola ${nombre}! ✦` : 'Hola! ✦'}

¡Ya casi! Te escribo para recordarte que este ${ev.fecha.toLowerCase().replace(/ de 20\d\d$/, '')} nos vemos en la ${ev.nombre}. Tengo todo listo para recibirte.

${ev.fecha} · ${ev.horario}
${ev.lugar}${ubicacionEventoTexto(ev)}

¿Qué llevar?
✦ Tu Agenda Lunar 2027 si la tienes: tiene su propia sección de visionboard y lo haremos directo ahí.
✦ Todo lo demás lo pongo yo: revistas, cartulina, tijeras, pegamento y más.
✦ Te recomiendo llegar unos minutos antes para empezar a tiempo con la limpia.

Si al final no puedes asistir, avísame respondiendo este correo para liberar tu lugar.

Con amor cósmico,
Andrea ✦ Lectora de Estrellas`;
  return { asunto, html, text };
}

let PROGRAMAR = null; // fecha ISO para que Resend envíe más tarde
async function enviar(email, { asunto, html, text, baja }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || 'Lectora de Estrellas <onboarding@resend.dev>',
      to: [email], reply_to: MI_CORREO, subject: asunto, html, text,
      ...(baja ? { headers: { 'List-Unsubscribe': `<mailto:${MI_CORREO}?subject=baja>` } } : {}),
      ...(PROGRAMAR ? { scheduled_at: PROGRAMAR } : {}),
    }),
  });
  if (!res.ok) throw new Error(await res.text());
  return (await res.json()).id;
}

// ── Main ─────────────────────────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : null; };
  const opts = (name) => { const out = []; let v; while ((v = opt(name)) !== null) out.push(v); return out; };
  const quitar = new Set(opts('--quitar').flatMap(v => v.split(',')).map(v => v.trim().toLowerCase()).filter(Boolean));
  const agregar = opts('--agregar').map(v => { const [email, nombre = ''] = v.split('|').map(x => x.trim()); return { email: email.toLowerCase(), nombre, mty: true, agenda: false }; }).filter(p => esEmail(p.email));
  const evId = opt('--evento') || Object.keys(EVENTOS)[0];
  PROGRAMAR = opt('--programar'); // p. ej. 2026-12-11T08:00:00-06:00 (hora de Monterrey)
  if (PROGRAMAR && isNaN(Date.parse(PROGRAMAR))) { console.error('Fecha de --programar no válida'); process.exit(1); }
  const excluir = opt('--excluir');
  const prueba = args.includes('--prueba'), vista = args.includes('--vista'), sinFiltro = args.includes('--sin-filtro');
  const [modo, archivo] = args.filter(a => !a.startsWith('--'));
  const ev = EVENTOS[evId] && { ...EVENTOS[evId], id: evId };

  if (!ev || !['invitacion', 'recordatorio'].includes(modo)) {
    console.log('Uso:\n  node scripts/enviar-evento.js invitacion pedidos.csv [--excluir rsvps.csv] [--prueba | --vista]\n  node scripts/enviar-evento.js recordatorio rsvps.csv [--prueba | --vista]');
    process.exit(1);
  }

  // Arma la lista de destinatarios
  let lista = [];
  if (archivo) {
    const { filas, tieneUbicacion, tieneEvento } = leerTabla(archivo);
    if (modo === 'recordatorio') {
      const delEvento = tieneEvento ? filas.filter(f => f.evento.toLowerCase().includes(ev.nombre.toLowerCase())) : filas;
      const vistos = new Map();
      delEvento.forEach(f => { if (!vistos.has(f.email)) vistos.set(f.email, { email: f.email, nombre: f.nombre }); });
      lista = [...vistos.values()];
    } else {
      if (!tieneUbicacion && !sinFiltro) {
        console.error('Esta lista no tiene ciudad ni estado, así que no puedo saber quién vive en Monterrey.\nSi aun así quieres enviarla a todas, agrega --sin-filtro.');
        process.exit(1);
      }
      const porEmail = new Map();
      for (const f of filas) {
        const p = porEmail.get(f.email) || { email: f.email, nombre: f.nombre, mty: false, agenda: false };
        p.nombre = p.nombre || f.nombre;
        p.mty = p.mty || !tieneUbicacion || esDeMty(f);
        p.agenda = p.agenda || tieneAgenda(f);
        porEmail.set(f.email, p);
      }
      agregar.forEach(p => { if (!porEmail.has(p.email)) porEmail.set(p.email, p); });
      quitar.forEach(e => porEmail.delete(e));
      const fuera = [...porEmail.values()].filter(p => !p.mty).length;
      lista = [...porEmail.values()].filter(p => p.mty);
      if (excluir) {
        const ya = new Set(leerTabla(excluir).filas.filter(f => !f.evento || f.evento.toLowerCase().includes(ev.nombre.toLowerCase())).map(f => f.email));
        const antes = lista.length; lista = lista.filter(p => !ya.has(p.email));
        console.log(`(${antes - lista.length} ya estaban registradas y no se les enviará)`);
      }
      console.log(`Lista: ${lista.length} personas de Monterrey/NL (${lista.filter(p => p.agenda).length} con Agenda Lunar 2027). Fuera de NL: ${fuera} (no se les envía).`);
    }
  }

  const armar = p => (modo === 'invitacion' ? invitacion(ev, p) : recordatorio(ev, p));

  if (vista) {
    const dir = require('os').tmpdir();
    fs.copyFileSync(path.join(__dirname, '..', 'images', 'eventos', `${evId}.jpg`), path.join(dir, `${evId}.jpg`));
    IMG = e => `${e.id}.jpg`;
    const variantes = modo === 'invitacion' ? [{ nombre: 'Andrea', agenda: false }, { nombre: 'Andrea', agenda: true }] : [{ nombre: 'Andrea' }];
    variantes.forEach((v, i) => {
      const file = path.join(dir, `vista-evento-${modo}-${i + 1}.html`);
      fs.writeFileSync(file, `<meta charset="utf-8">${armar(v).html}`);
      require('child_process').execSync(`open "${file}"`);
    });
    console.log('✓ Vista previa abierta en el navegador (no se envió nada)');
    return;
  }

  if (!process.env.RESEND_API_KEY) { console.error('Falta RESEND_API_KEY en el archivo .env'); process.exit(1); }

  if (prueba) {
    const variantes = modo === 'invitacion'
      ? [{ nombre: lista[0]?.nombre || 'Andrea', agenda: false }, { nombre: lista[0]?.nombre || 'Andrea', agenda: true }]
      : [{ nombre: lista[0]?.nombre || 'Andrea' }];
    for (const v of variantes) {
      const c = armar(v);
      await enviar(MI_CORREO, { ...c, asunto: `[PRUEBA] ${c.asunto}` });
    }
    console.log(`✓ ${variantes.length > 1 ? 'Pruebas enviadas' : 'Prueba enviada'} a ${MI_CORREO}${archivo ? ` (la lista tiene ${lista.length} personas; a ellas no se les envió nada)` : ''}`);
    return;
  }

  if (!lista.length) { console.log('No hay a quién enviar.'); return; }
  let enviados = 0; const ids = [];
  for (const p of lista) {
    try { const id = await enviar(p.email, armar(p)); ids.push(id); enviados++; console.log(`✓ ${p.email}${p.agenda ? ' (con agenda)' : ''}`); }
    catch (err) { console.error(`✗ No se pudo enviar a ${p.email}:`, err.message); }
    await new Promise(r => setTimeout(r, 600)); // Resend permite pocos envíos por segundo
  }
  if (PROGRAMAR) {
    const cuando = new Date(PROGRAMAR).toLocaleString('es-MX', { timeZone: 'America/Monterrey', dateStyle: 'full', timeStyle: 'short' });
    console.log(`\nListo: ${enviados} de ${lista.length} programados para el ${cuando} (hora de Monterrey).`);
    console.log(`IDs (para cancelar si hiciera falta): ${ids.join(' ')}`);
  } else console.log(`\nListo: ${enviados} de ${lista.length} enviados.`);
}

main();
