// netlify/functions/lib/tracking-email.js
// Correo "Tu pedido ya tiene número de guía". Lo usan scripts/enviar-guia.js (manual)
// y netlify/functions/sync-order-sheet.js (automático al poner la guía en Supabase).

const { brandEmailShell, escapeHtml } = require('./order-processing');

const MI_CORREO = 'lalectorade.estrellas@gmail.com';
const SITIO = 'https://lectoradeestrellas.com';
const ASUNTO = '✦ Tu pedido ya tiene número de guía — Lectora de Estrellas';

function rastreoUrl(paqueteria, guia) {
  const g = encodeURIComponent(guia);
  const urls = {
    estafeta: `https://www.estafeta.com/herramientas/rastreo?wayBillType=1&wayBill=${g}`,
    fedex:    `https://www.fedex.com/fedextrack/?trknbr=${g}`,
    dhl:      `https://www.dhl.com/mx-es/home/rastreo.html?tracking-id=${g}`,
    ups:      `https://www.ups.com/track?tracknum=${g}`,
    redpack:  `https://www.redpack.com.mx/es/rastreo/?guias=${g}`,
  };
  const key = Object.keys(urls).find((k) => paqueteria.toLowerCase().includes(k));
  return key ? urls[key] : `https://www.google.com/search?q=rastreo+${encodeURIComponent(paqueteria)}+${g}`;
}

const boton = (href, texto, solido = true) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;${solido ? 'background:#6b4471;color:#ffffff;' : 'background:#ffffff;color:#6b4471;border:1px solid #6b4471;'}font-size:13px;font-weight:bold;letter-spacing:0.5px;text-decoration:none;padding:11px 20px;border-radius:999px;margin:4px 4px 4px 0;">${texto}</a>`;

function buildHtml({ email, nombre, producto, paqueteria, guia, direccion, imagen }) {
  const fila = (etiqueta, valor) => `
      <tr>
        <td style="padding:8px 0;font-size:13px;color:#9b7a9e;vertical-align:top;width:120px;">${etiqueta}</td>
        <td style="padding:8px 0;font-size:15px;color:#1a1118;">${valor}</td>
      </tr>`;

  return brandEmailShell(`
    <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">Hola ${escapeHtml(nombre)}! ✦</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 16px;">Muchas gracias por tu paciencia. Cada pieza se prepara a mano y con mucho cariño, y me emociona contarte que tu pedido ya va en camino a ti.</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 20px;">Ya tiene número de guía y está listo, esperando a que la paquetería pase a recolectarlo. Estos son los datos de tu envío:</p>
${imagen ? `
    <img src="${escapeHtml(imagen)}" alt="${escapeHtml(producto)}" width="504" style="display:block;width:100%;max-width:504px;height:auto;border-radius:12px;margin:0 0 20px;">` : ''}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#faf6f0;border-radius:12px;margin:0 0 20px;">
      <tr><td style="padding:12px 20px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
          ${fila('Pedido', escapeHtml(producto))}
          ${fila('Paquetería', escapeHtml(paqueteria))}
          ${fila('Número de guía', `<strong style="letter-spacing:1px;">${escapeHtml(guia)}</strong>`)}
          ${fila('Dirección', escapeHtml(direccion))}
        </table>
      </td></tr>
    </table>

    <p style="margin:0 0 20px;">${boton(rastreoUrl(paqueteria, guia), 'Rastrear mi envío ✦')}</p>

    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 24px;">Ten en cuenta que el rastreo empezará a mostrar movimientos una vez que ${escapeHtml(paqueteria)} recolecte el paquete, lo cual puede tardar uno o dos días hábiles.</p>

    <p style="font-size:15px;color:#1a1118;font-weight:bold;margin:0 0 8px;">Sigue tu pedido desde tu cuenta</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 12px;">Si tienes cuenta en Lectora de Estrellas, inicia sesión para ver tu pedido y sus actualizaciones. Si aún no tienes, puedes crearla con este mismo correo (${escapeHtml(email)}) y ahí aparecerá tu pedido.</p>
    <p style="margin:0 0 24px;">${boton(`${SITIO}/login.html`, 'Iniciar sesión')}${boton(`${SITIO}/registro.html`, 'Crear cuenta', false)}</p>

    <p style="font-size:13px;color:#9b7a9e;line-height:1.6;margin:0;">Cualquier duda, responde a este correo o escríbeme en Instagram <a href="https://instagram.com/lectoradeestrellas" style="color:#6b4471;">@lectoradeestrellas</a></p>
  `);
}

function buildText({ email, nombre, producto, paqueteria, guia, direccion }) {
  return `Hola ${nombre}! ✦

Muchas gracias por tu paciencia. Cada pieza se prepara a mano y con mucho cariño, y me emociona contarte que tu pedido ya va en camino a ti.

Ya tiene número de guía y está listo, esperando a que la paquetería pase a recolectarlo. Estos son los datos de tu envío:

Pedido: ${producto}
Paquetería: ${paqueteria}
Número de guía: ${guia}
Dirección: ${direccion}

Rastrea tu envío aquí: ${rastreoUrl(paqueteria, guia)}

Ten en cuenta que el rastreo empezará a mostrar movimientos una vez que ${paqueteria} recolecte el paquete, lo cual puede tardar uno o dos días hábiles.

Sigue tu pedido desde tu cuenta: si tienes cuenta en Lectora de Estrellas, inicia sesión para ver tu pedido y sus actualizaciones. Si aún no tienes, puedes crearla con este mismo correo (${email}) y ahí aparecerá tu pedido.
Iniciar sesión: ${SITIO}/login.html
Crear cuenta: ${SITIO}/registro.html

Cualquier duda, responde a este correo o escríbeme en Instagram @lectoradeestrellas

Con amor cósmico,
Andrea ✦ Lectora de Estrellas`;
}

// Foto del producto según lo que compró (la primera que coincida)
function imagenProducto(productos) {
  const p = (productos || '').toLowerCase();
  const fotos = [
    ['bundle lunar 2027', 'bundle-lunar-2027-1.jpg'],
    ['agenda lunar 2027', 'agenda-lunar-2027-1.jpg'],
    ['diario lunar 2027', 'diario-lunar-2027-1.jpg'],
    ['calendario mini', 'calendario-mini-lunar-2027-1.jpg'],
    ['print calendario lunar 2027', 'print-calendario-lunar-2027-1.jpg'],
  ];
  const f = fotos.find(([clave]) => p.includes(clave));
  return f ? `${SITIO}/images/productos/${f[1]}` : '';
}

async function enviarCorreoGuia(datos, { destino, copiaAMi = false } = {}) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || 'Lectora de Estrellas <onboarding@resend.dev>',
      to: [destino || datos.email],
      ...(copiaAMi ? { bcc: [MI_CORREO] } : {}),
      reply_to: MI_CORREO,
      subject: ASUNTO,
      html: buildHtml(datos),
      text: buildText(datos),
    }),
  });
  if (!res.ok) throw new Error(`No se pudo enviar el correo de guía: ${await res.text()}`);
}

module.exports = { buildHtml, buildText, rastreoUrl, imagenProducto, enviarCorreoGuia, MI_CORREO, SITIO, ASUNTO };
