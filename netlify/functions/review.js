// netlify/functions/review.js
// Recibe las reseñas que las clientas dejan en las páginas de producto.
// No se publican solas: se guardan en la pestaña "Reseñas" de Google Sheets
// y le llegan por correo a Andrea, quien decide cuáles se suben a la página.
// Variables: GOOGLE_SHEETS_ID, GOOGLE_SERVICE_ACCOUNT_KEY, RESEND_API_KEY

const { getGoogleToken, sendResendEmail, brandEmailShell, escapeHtml } = require('./lib/order-processing');

const MI_CORREO = 'lalectorade.estrellas@gmail.com';
const TAB = 'Reseñas';
const ENCABEZADOS = ['Fecha', 'Producto', 'Nombre', 'Email', 'Calificación', 'Reseña', 'Diseño / variante', 'Página', '¿Publicada?'];

const json = (statusCode, obj) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(obj),
});

const limpiar = (v, max) => String(v || '').trim().slice(0, max);

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' };

  let data;
  try { data = JSON.parse(event.body); } catch { return { statusCode: 400, body: 'Invalid JSON' }; }

  // Campo oculto anti-spam: las personas no lo ven, los bots lo llenan
  if (data.website) return json(200, { success: true });

  const producto = limpiar(data.producto, 120) || 'Producto';
  const nombre = limpiar(data.nombre, 80);
  const email = limpiar(data.email, 160);
  const texto = limpiar(data.texto, 3000);
  const variante = limpiar(data.variante, 120);
  const pagina = limpiar(data.pagina, 200);
  const calificacion = Math.round(Number(data.calificacion));

  if (!nombre || !texto || !(calificacion >= 1 && calificacion <= 5)) {
    return json(400, { error: 'Completa tu nombre, calificación y reseña.' });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(400, { error: 'Revisa tu correo.' });
  }

  const estrellas = '★'.repeat(calificacion) + '☆'.repeat(5 - calificacion);
  const fecha = new Date().toLocaleString('es-MX', { timeZone: 'America/Monterrey' });

  let guardada = true;
  try {
    await guardarEnSheets([fecha, producto, nombre, email, estrellas, texto, variante, pagina, '']);
  } catch (err) {
    guardada = false;
    console.error('Reseña Sheets error:', err.message);
  }

  const filas = [
    ['Producto', escapeHtml(producto) + (variante ? ` · ${escapeHtml(variante)}` : '')],
    ['Calificación', `<span style="color:#d4a853;font-size:18px;letter-spacing:2px;">${estrellas}</span>`],
    ['Nombre', escapeHtml(nombre)],
    ['Email', email ? escapeHtml(email) : '<span style="color:#9b7a9e;">No lo dejó</span>'],
  ].map(([k, v]) => `
      <tr>
        <td style="padding:6px 0;font-size:13px;color:#9b7a9e;vertical-align:top;width:110px;">${k}</td>
        <td style="padding:6px 0;font-size:15px;color:#1a1118;">${v}</td>
      </tr>`).join('');

  await sendResendEmail({
    to: MI_CORREO,
    replyTo: email || undefined,
    subject: `⭐ Nueva reseña de ${nombre} · ${producto}`,
    text: `Nueva reseña en la página (aún no está publicada).\n\nProducto: ${producto}${variante ? ' · ' + variante : ''}\nCalificación: ${estrellas}\nNombre: ${nombre}\nEmail: ${email || 'No lo dejó'}\n\n"${texto}"\n\n${guardada ? 'También quedó guardada en la pestaña "Reseñas" de tu Google Sheet.' : 'Ojo: no se pudo guardar en Google Sheets, guarda este correo.'}\nSi quieres publicarla, pídele a Claude que la agregue a la página del producto.`,
    html: brandEmailShell(`
      <p style="font-size:17px;color:#1a1118;margin:0 0 6px;">¡Tienes una nueva reseña! ✦</p>
      <p style="font-size:13px;color:#9b7a9e;margin:0 0 18px;">Todavía no está publicada: tú decides si se sube a la página.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#faf6f0;border-radius:12px;margin:0 0 18px;">
        <tr><td style="padding:12px 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${filas}</table>
        </td></tr>
      </table>
      <p style="font-size:16px;font-style:italic;color:#3d2e3a;line-height:1.6;margin:0 0 20px;padding-left:14px;border-left:3px solid #d4a853;">“${escapeHtml(texto).replace(/\n/g, '<br>')}”</p>
      <p style="font-size:13px;color:#9b7a9e;line-height:1.6;margin:0;">${guardada
        ? 'También quedó guardada en la pestaña <strong>Reseñas</strong> de tu Google Sheet.'
        : '⚠️ No se pudo guardar en Google Sheets, guarda este correo.'}
        Si quieres publicarla, pídele a Claude que la agregue a la página del producto.${email ? ' Puedes responder a este correo para escribirle directamente.' : ''}</p>
    `),
  });

  return json(200, { success: true });
};

// Agrega la fila a la pestaña "Reseñas". Si la pestaña no existe, la crea con encabezados.
async function guardarEnSheets(row) {
  const sheetsId = process.env.GOOGLE_SHEETS_ID;
  const serviceAccountKey = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY || '{}');
  if (!sheetsId || !serviceAccountKey.client_email) throw new Error('Google Sheets no configurado');

  const token = await getGoogleToken(serviceAccountKey);
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${sheetsId}`;
  const append = (values) => fetch(
    `${base}/values/${encodeURIComponent(`'${TAB}'!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { method: 'POST', headers, body: JSON.stringify({ values }) },
  );

  let res = await append([row]);
  if (res.ok) return;

  const err = await res.text();
  if (!/Unable to parse range|not found/i.test(err)) throw new Error(err);

  const crear = await fetch(`${base}:batchUpdate`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ requests: [{ addSheet: { properties: { title: TAB } } }] }),
  });
  if (!crear.ok) throw new Error(await crear.text());

  res = await append([ENCABEZADOS, row]);
  if (!res.ok) throw new Error(await res.text());
}
