// Avisa a una clienta con entrega "Pick up en Monterrey" que su pedido ya está listo para recoger.
// Uso:
//   node scripts/enviar-pickup.js clienta@email.com "Nombre" "Producto" LDE-123 [--imagen images/productos/foto.jpg]
// Vista previa (no envía nada): agrega --vista
// Prueba (solo a tu correo): agrega --prueba
// Recordatorio (para quien aún no recoge): agrega --recordatorio
// Requiere un archivo .env en la raíz con RESEND_API_KEY (y opcional RESEND_FROM_EMAIL)

const fs = require('fs');
const path = require('path');
const { brandEmailShell, escapeHtml } = require('../netlify/functions/lib/order-processing');

try { process.loadEnvFile(path.join(__dirname, '..', '.env')); } catch {}

// ── Datos de la entrega (cámbialos para la próxima entrega) ──────────
const FECHA_ENTREGA = 'viernes 11 de diciembre a las 4 pm';
const ENTREGO_EN_PERSONA = false; // true si Andrea estará en el café entregando ese día
const LUGAR = 'La Mano Oculta Café';
const DIRECCION = 'Río Orinoco #175 L-13, Plaza de Marssella, San Pedro Garza García';
const MAPA = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${LUGAR}, ${DIRECCION}, Nuevo León`)}`;

const MI_CORREO = 'lalectorade.estrellas@gmail.com';
const SITIO = 'https://lectoradeestrellas.com';
const ASUNTO = '✦ Tu pedido está listo para recoger en Monterrey — Lectora de Estrellas';
const ASUNTO_RECORDATORIO = '✦ Recordatorio: tu pedido te espera en La Mano Oculta Café — Lectora de Estrellas';
let RECORDATORIO = false;

const intro = (producto) => RECORDATORIO
  ? `Te escribo para recordarte que tu pedido de <strong>${escapeHtml(producto)}</strong> sigue listo y esperándote en ${escapeHtml(LUGAR)}. ¡Ya quiero que lo tengas en tus manos!`
  : `Muchas gracias por tu paciencia. Cada pieza se prepara a mano y con mucho cariño, y me emociona contarte que tu pedido de <strong>${escapeHtml(producto)}</strong> ya está listo para que lo recojas.`;
const cuando = () => RECORDATORIO ? 'Ya disponible, dentro de los horarios del café' : `A partir del ${FECHA_ENTREGA}`;
const cierre = () => RECORDATORIO
  ? `Puedes pasar a recogerlo el día que mejor te acomode, dentro de los horarios del café. Al recogerlo, menciona tu nombre y muestra una identificación.`
  : ENTREGO_EN_PERSONA
    ? `Ese día yo estaré en el café haciendo las entregas personalmente y me encantará saludarte. Si no puedes asistir, no te preocupes: tu pedido se quedará en ${LUGAR} y puedes pasar a recogerlo el día que mejor te acomode, dentro de los horarios del café. Al recogerlo, menciona tu nombre y muestra una identificación.`
    : `Tu pedido estará esperándote en ${LUGAR}: puedes pasar por él a partir de esa fecha, el día que mejor te acomode, dentro de los horarios del café. Al recogerlo, menciona tu nombre y muestra una identificación.`;

function buildHtml({ nombre, producto, pedido, imagen }) {
  const fila = (etiqueta, valor) => `
      <tr>
        <td style="padding:8px 0;font-size:13px;color:#9b7a9e;vertical-align:top;width:110px;">${etiqueta}</td>
        <td style="padding:8px 0;font-size:15px;color:#1a1118;">${valor}</td>
      </tr>`;

  return brandEmailShell(`
    <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">Hola ${escapeHtml(nombre)}! ✦</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 16px;">${intro(producto)}</p>
${imagen ? `
    <img src="${escapeHtml(imagen)}" alt="${escapeHtml(producto)}" width="504" style="display:block;width:100%;max-width:504px;height:auto;border-radius:12px;margin:0 0 20px;">` : ''}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#faf6f0;border-radius:12px;margin:0 0 20px;">
      <tr><td style="padding:12px 20px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
          ${fila('Pedido', `${escapeHtml(producto)}<br><span style="font-size:13px;color:#9b7a9e;">${escapeHtml(pedido)}</span>`)}
          ${fila('Cuándo', escapeHtml(cuando()))}
          ${fila('Dónde', `<strong>${escapeHtml(LUGAR)}</strong><br>📍 ${escapeHtml(DIRECCION)}`)}
        </table>
      </td></tr>
    </table>

    <p style="margin:0 0 24px;"><a href="${escapeHtml(MAPA)}" style="display:inline-block;background:#6b4471;color:#ffffff;font-size:13px;font-weight:bold;letter-spacing:0.5px;text-decoration:none;padding:11px 20px;border-radius:999px;">Ver ubicación en el mapa ✦</a></p>

    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 16px;">${escapeHtml(cierre())}</p>

    <p style="font-size:13px;color:#9b7a9e;line-height:1.6;margin:0;">Cualquier duda, responde a este correo o escríbeme en Instagram <a href="https://instagram.com/lectoradeestrellas" style="color:#6b4471;">@lectoradeestrellas</a></p>
  `);
}

function buildText({ nombre, producto, pedido }) {
  return `Hola ${nombre}! ✦

${intro(producto).replace(/<\/?strong>/g, '')}

Pedido: ${producto} (${pedido})
Cuándo: ${cuando()}
Dónde: ${LUGAR}
📍 ${DIRECCION}
Mapa: ${MAPA}

${cierre()}

Cualquier duda, responde a este correo o escríbeme en Instagram @lectoradeestrellas

Con amor cósmico,
Andrea ✦ Lectora de Estrellas`;
}

async function main() {
  const args = process.argv.slice(2);
  const vista = args.includes('--vista');
  const prueba = args.includes('--prueba');
  RECORDATORIO = args.includes('--recordatorio');
  const iImg = args.indexOf('--imagen');
  let imagen = iImg >= 0 ? args.splice(iImg, 2)[1] : '';
  if (imagen && !/^https?:\/\//.test(imagen)) imagen = `${SITIO}/${imagen.replace(/^\//, '')}`;
  const [email, nombre, producto, pedido] = args.filter((a) => !a.startsWith('--'));

  if (!email || !nombre || !producto || !pedido) {
    console.log('Uso: node scripts/enviar-pickup.js clienta@email.com "Nombre" "Producto" LDE-123 [--imagen images/productos/foto.jpg] [--vista | --prueba]');
    process.exit(1);
  }
  const datos = { nombre, producto, pedido, imagen };

  if (vista) {
    const file = path.join(require('os').tmpdir(), 'vista-pickup.html');
    fs.writeFileSync(file, `<meta charset="utf-8">${buildHtml(datos)}`);
    require('child_process').execSync(`open "${file}"`);
    console.log(`✓ Vista previa abierta en el navegador (no se envió nada). Se enviaría a ${email}`);
    return;
  }

  if (!process.env.RESEND_API_KEY) { console.error('Falta RESEND_API_KEY en el archivo .env'); process.exit(1); }

  const destino = prueba ? MI_CORREO : email;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || 'Lectora de Estrellas <onboarding@resend.dev>',
      to: [destino],
      reply_to: MI_CORREO,
      subject: RECORDATORIO ? ASUNTO_RECORDATORIO : ASUNTO,
      html: buildHtml(datos),
      text: buildText(datos),
    }),
  });
  if (!res.ok) { console.error('No se pudo enviar:', await res.text()); process.exit(1); }
  console.log(prueba ? `✓ Prueba enviada a ${MI_CORREO} (a ${email} no se le envió nada)` : `✓ Correo enviado a ${email}`);
}

main();
