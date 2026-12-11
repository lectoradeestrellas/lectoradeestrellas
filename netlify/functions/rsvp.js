// netlify/functions/rsvp.js
// Recibe RSVP de eventos.html y escribe fila en Google Sheets (pestaña RSVPs)
// Variables requeridas: GOOGLE_SHEETS_ID, GOOGLE_SERVICE_ACCOUNT_KEY

const { createClient } = require('@supabase/supabase-js');
const { EVENTOS, textoEvento, ubicacionEventoHtml, ubicacionEventoTexto, sendResendEmail, brandEmailShell, escapeHtml } = require('./lib/order-processing');

// Código para entrar gratis con la Agenda Lunar 2027 (va en el PDF del Drive del QR).
// Se puede cambiar sin tocar el código con la variable CODIGO_AGENDA en Netlify.
const CODIGO_AGENDA = (process.env.CODIGO_AGENDA || 'MAGIALUNAR27').toUpperCase();

const json = (statusCode, obj) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(obj),
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' };
  }

  let data;
  try {
    data = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: 'Invalid JSON' };
  }

  // Registro gratis con la Agenda Lunar 2027
  if (data.eventoId) return registroConAgenda(data);

  const { nombre, apellido, email, telefono, diseno, evento, fechaEvento, lugar } = data;
  if (!nombre || !email || !evento) {
    return json(400, { error: 'Faltan campos requeridos' });
  }

  const row = [
    new Date().toLocaleString('es-MX', { timeZone: 'America/Monterrey' }),
    nombre,
    apellido || '',
    email,
    telefono || '',
    evento,
    fechaEvento || '',
    lugar || '',
    '',  // Asistió — se llena manualmente
  ];

  try {
    await writeToSheets(row);
    return json(200, { success: true });
  } catch (err) {
    console.error('RSVP Sheets error:', err.message);
    // Retornamos 200 para que la UI no muestre error al usuario
    // (el RSVP se recibió aunque no se guardó en Sheets)
    return json(200, { success: true, sheetsError: err.message });
  }
};

async function registroConAgenda({ eventoId, nombre, email, telefono, codigo }) {
  const ev = EVENTOS[eventoId];
  nombre = String(nombre || '').trim().slice(0, 120);
  email = String(email || '').trim().slice(0, 160);
  telefono = String(telefono || '').trim().slice(0, 40);

  if (!ev) return json(400, { error: 'Evento no encontrado' });
  if (!nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !telefono) {
    return json(400, { error: 'Completa tu nombre, correo y teléfono.' });
  }
  if (String(codigo || '').trim().toUpperCase() !== CODIGO_AGENDA) {
    return json(400, { error: 'codigo', message: 'El código no es válido. Lo encuentras en el PDF de tu Agenda Lunar 2027 (código QR).' });
  }

  // Cupo: descuenta un lugar de product_stock (si el evento tiene fila de cupo)
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, { realtime: { transport: require('ws') } });
    const { data: stock } = await supabase
      .from('product_stock')
      .select('stock_available')
      .eq('product_id', eventoId)
      .single();
    if (stock) {
      if (stock.stock_available <= 0) return json(200, { success: false, lleno: true });
      await supabase
        .from('product_stock')
        .update({ stock_available: stock.stock_available - 1, updated_at: new Date().toISOString() })
        .eq('product_id', eventoId);
    } else {
      console.warn(`Sin fila de cupo para ${eventoId} en product_stock`);
    }
  } catch (err) {
    console.error('Cupo error:', err.message);
  }

  try {
    await writeToSheets([
      new Date().toLocaleString('es-MX', { timeZone: 'America/Monterrey' }),
      nombre, '', email, telefono,
      `${ev.nombre} · Con Agenda Lunar (gratis)`, textoEvento(ev), ev.lugar, '',
    ]);
  } catch (err) {
    console.error('RSVP Sheets error:', err.message);
  }

  const horario = /confirmar/i.test(ev.horario)
    ? 'Te avisaré por correo el horario exacto.'
    : `Horario: ${ev.horario}.`;
  await sendResendEmail({
    to: email,
    subject: `✦ Tu lugar en la ${ev.nombre} está confirmado`,
    text: `Hola ${nombre}! Tu lugar en la ${ev.nombre} está confirmado gracias a tu Agenda Lunar 2027.\n\n${ev.fecha}\n${ev.lugar}\n${horario}${ubicacionEventoTexto(ev)}\n${ev.nota ? '\n' + ev.nota + '\n' : ''}\nCon amor cósmico,\nAndrea ✦ Lectora de Estrellas`,
    html: brandEmailShell(`
      <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">Hola ${escapeHtml(nombre)}! ✦</p>
      <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 20px;">Tu lugar en la <strong>${escapeHtml(ev.nombre)}</strong> está confirmado. Como tienes tu Agenda Lunar 2027, tu entrada es un regalo 💜</p>
      <div style="background:#f5ede0;border-radius:8px;padding:16px 20px;margin-bottom:20px;">
        <p style="font-size:14px;color:#3d2e3a;margin:0;line-height:1.7;">🗓 ${escapeHtml(ev.fecha)}<br>📍 ${escapeHtml(ev.lugar)}<br>⏰ ${escapeHtml(horario)}</p>${ubicacionEventoHtml(ev)}
      </div>
      ${ev.nota ? `<p style="font-size:14px;color:#3d2e3a;line-height:1.6;margin:0 0 14px;">📖 ${escapeHtml(ev.nota)}</p>` : ''}
      <p style="font-size:14px;color:#3d2e3a;line-height:1.6;margin:0;">Si al final no puedes asistir, avísame para liberar tu lugar. Cualquier duda escríbeme a lalectorade.estrellas@gmail.com o por Instagram @lectoradeestrellas.</p>
    `),
  });

  return json(200, { success: true });
}

async function writeToSheets(row) {
  const sheetsId = process.env.GOOGLE_SHEETS_ID;
  const serviceAccountKey = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY || '{}');

  if (!sheetsId || !serviceAccountKey.client_email) {
    console.warn('Google Sheets no configurado — omitiendo');
    return;
  }

  const token = await getGoogleToken(serviceAccountKey);

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetsId}/values/RSVPs!A:I:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [row] }),
    }
  );

  if (!res.ok) {
    throw new Error(`Sheets API: ${await res.text()}`);
  }
}

async function getGoogleToken(serviceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const claim = {
    iss: serviceAccount.client_email,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  };

  const encode = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const { createSign } = require('crypto');
  const signingInput = `${encode(header)}.${encode(claim)}`;
  const sign = createSign('RSA-SHA256');
  sign.update(signingInput);
  const signature = sign.sign(serviceAccount.private_key, 'base64url');
  const jwt = `${signingInput}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });
  const tokenData = await res.json();
  return tokenData.access_token;
}
