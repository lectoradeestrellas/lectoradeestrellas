// netlify/functions/resend-webhook.js
// Recibe avisos de Resend cuando un correo rebota o lo marcan como spam,
// y le manda un correo a Andrea para que se entere el mismo día.
//
// Configuración en Resend:
// Webhooks → Add Webhook
// URL: https://lectoradeestrellas.com/.netlify/functions/resend-webhook
// Events: email.bounced, email.complained
// Copia el "Signing Secret" (whsec_...) a Netlify como variable RESEND_WEBHOOK_SECRET

const crypto = require('crypto');
const { sendResendEmail, brandEmailShell, escapeHtml } = require('./lib/order-processing');

const MI_CORREO = 'lalectorade.estrellas@gmail.com';

// Resend firma los webhooks con Svix: HMAC-SHA256 de "id.timestamp.body"
function firmaValida(headers, body) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return false;
  const id = headers['svix-id'];
  const ts = headers['svix-timestamp'];
  const sigs = headers['svix-signature'];
  if (!id || !ts || !sigs) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 5 * 60) return false; // evita reenvíos viejos

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const esperada = crypto.createHmac('sha256', key).update(`${id}.${ts}.${body}`).digest();
  return sigs.split(' ').some((s) => {
    const [, sig] = s.split(',');
    if (!sig) return false;
    const recibida = Buffer.from(sig, 'base64');
    return recibida.length === esperada.length && crypto.timingSafeEqual(recibida, esperada);
  });
}

function explicar(type, bounce) {
  if (type === 'email.complained') {
    return 'La persona marcó tu correo como spam. Conviene no volver a mandarle correos de promoción.';
  }
  const sub = bounce?.subType || '';
  if (sub === 'MailboxFull') return 'Su buzón está lleno. No le llegará ningún correo hasta que libere espacio: escríbele por WhatsApp o Instagram.';
  if (bounce?.type === 'Permanent') return 'El correo no existe o está mal escrito (revisa si tiene un error, como "hotmsil" en vez de "hotmail"). Resend ya no volverá a intentar mandarle a esa dirección.';
  return 'Su proveedor de correo lo rechazó temporalmente. Puede que más adelante sí le lleguen correos.';
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };

  const body = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : (event.body || '');
  const headers = Object.fromEntries(Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
  if (!firmaValida(headers, body)) return { statusCode: 401, body: 'Firma inválida' };

  let payload;
  try { payload = JSON.parse(body); } catch { return { statusCode: 400, body: 'JSON inválido' }; }

  const { type, data = {} } = payload;
  if (type !== 'email.bounced' && type !== 'email.complained') return { statusCode: 200, body: 'ignorado' };

  const para = (data.to || []).join(', ');
  // Si el que rebotó es el propio aviso a Andrea, no mandamos otro (evita un ciclo)
  if ((data.to || []).some((t) => t.toLowerCase() === MI_CORREO)) return { statusCode: 200, body: 'ok' };

  const asuntoOriginal = data.subject || '(sin asunto)';
  const pedido = (asuntoOriginal.match(/LDE-\d+/) || [])[0];
  const titulo = type === 'email.complained' ? 'Marcaron un correo como spam' : 'Un correo no llegó';
  const explicacion = explicar(type, data.bounce);
  const detalle = data.bounce?.message || '';

  const fila = (k, v) => `<tr><td style="padding:6px 0;font-size:13px;color:#9b7a9e;vertical-align:top;width:120px;">${k}</td><td style="padding:6px 0;font-size:14px;color:#1a1118;">${v}</td></tr>`;
  const html = brandEmailShell(`
    <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">⚠️ ${titulo}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#faf6f0;border-radius:12px;margin:0 0 20px;">
      <tr><td style="padding:12px 20px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        ${fila('Para', escapeHtml(para))}
        ${fila('Correo', escapeHtml(asuntoOriginal))}
        ${pedido ? fila('Pedido', `<strong>${escapeHtml(pedido)}</strong> (búscalo en tu Sheet para ver su teléfono)`) : ''}
      </table></td></tr>
    </table>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 16px;">${escapeHtml(explicacion)}</p>
    ${detalle ? `<p style="font-size:12px;color:#9b7a9e;line-height:1.5;margin:0;">Detalle de Resend: ${escapeHtml(detalle)}</p>` : ''}
  `);
  const text = `${titulo}\n\nPara: ${para}\nCorreo: ${asuntoOriginal}${pedido ? `\nPedido: ${pedido} (búscalo en tu Sheet para ver su teléfono)` : ''}\n\n${explicacion}${detalle ? `\n\nDetalle de Resend: ${detalle}` : ''}`;

  await sendResendEmail({ to: MI_CORREO, subject: `⚠️ ${titulo}: ${para}`, text, html });
  return { statusCode: 200, body: 'ok' };
};
