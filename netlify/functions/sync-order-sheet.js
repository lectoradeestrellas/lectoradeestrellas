// netlify/functions/sync-order-sheet.js
// Lo llama un Database Webhook de Supabase cuando cambia una fila de user_orders.
// Busca el pedido en la pestaña "Pedidos" de Google Sheets (columna A = número de pedido)
// y actualiza Q (Nº Guía) y R (Status) con lo que Andrea puso en Supabase.
// Además, la PRIMERA vez que se pone un número de guía, le manda a la clienta el correo
// "Tu pedido ya tiene número de guía" (con copia oculta a Andrea).
// Variables: SUPABASE_WEBHOOK_SECRET, GOOGLE_SHEETS_ID, GOOGLE_SERVICE_ACCOUNT_KEY, RESEND_API_KEY

const { getGoogleToken } = require('./lib/order-processing');
const { imagenProducto, enviarCorreoGuia } = require('./lib/tracking-email');

const TAB = 'Pedidos';

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' };

  // Solo Supabase conoce este secreto (se manda como header en el webhook)
  const secret = process.env.SUPABASE_WEBHOOK_SECRET;
  if (!secret || event.headers['x-webhook-secret'] !== secret) {
    return { statusCode: 401, body: 'Unauthorized' };
  }

  let payload;
  try { payload = JSON.parse(event.body); } catch { return { statusCode: 400, body: 'JSON inválido' }; }

  const record = payload.record || {};
  const old = payload.old_record || {};
  if (payload.type !== 'UPDATE' || !record.order_number) {
    return { statusCode: 200, body: 'ignorado' };
  }

  const guiaCambio = (record.tracking_number || '') !== (old.tracking_number || '');
  const statusCambio = (record.status || '') !== (old.status || '');
  if (!guiaCambio && !statusCambio) return { statusCode: 200, body: 'sin cambios' };

  try {
    const sheetsId = process.env.GOOGLE_SHEETS_ID;
    const serviceAccount = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY || '{}');
    if (!sheetsId || !serviceAccount.client_email) throw new Error('Google Sheets no configurado');
    const token = await getGoogleToken(serviceAccount);
    const api = `https://sheets.googleapis.com/v4/spreadsheets/${sheetsId}/values`;
    const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    // Buscar la fila del pedido en la columna A
    const res = await fetch(`${api}/${encodeURIComponent(`${TAB}!A:C`)}`, { headers: auth });
    if (!res.ok) throw new Error(`No se pudo leer la hoja: ${await res.text()}`);
    const filas = (await res.json()).values || [];
    const idx = filas.findIndex((f) => (f[0] || '').trim() === record.order_number.trim());
    if (idx < 0) {
      console.warn(`Pedido ${record.order_number} no encontrado en ${TAB}`);
      const correo = await correoGuiaSiAplica(record, old, '');
      return { statusCode: 200, body: JSON.stringify({ ok: false, motivo: 'pedido no encontrado en la hoja', correo }) };
    }
    const fila = idx + 1;

    // Actualizar solo lo que cambió
    const data = [];
    if (guiaCambio) data.push({ range: `${TAB}!Q${fila}`, values: [[record.tracking_number || '']] });
    if (statusCambio) data.push({ range: `${TAB}!R${fila}`, values: [[record.status || '']] });

    const up = await fetch(`${api}:batchUpdate`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ valueInputOption: 'RAW', data }),
    });
    if (!up.ok) throw new Error(`No se pudo actualizar la hoja: ${await up.text()}`);

    console.log(`✓ ${record.order_number} actualizado en fila ${fila}`);

    const correo = await correoGuiaSiAplica(record, old, filas[idx][2]);
    return { statusCode: 200, body: JSON.stringify({ ok: true, fila, correo }) };
  } catch (err) {
    console.error('sync-order-sheet error:', err.message);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};

// Manda el correo de guía la primera vez que el pedido recibe número de guía
async function correoGuiaSiAplica(record, old, nombreCompleto) {
  let correo = 'no aplica';
  const guiaNueva = !(old.tracking_number || '').trim() && (record.tracking_number || '').trim();
  if (guiaNueva && record.email && record.status !== 'Cancelado') {
    try {
      const productos = Array.isArray(record.products)
        ? record.products.map((p) => `${p.qty || 1}x ${p.name}`).join(', ')
        : String(record.products || 'Tu pedido');
      const carrier = (record.carrier || '').trim();
      const paqueteria = carrier ? carrier.charAt(0).toUpperCase() + carrier.slice(1) : 'la paquetería';
      const nombre = ((nombreCompleto || '').trim().split(/\s+/)[0]) || 'hermosa';
      const direccion = [record.shipping_address, record.city, record.state].filter(Boolean).join(', ');
      await enviarCorreoGuia({
        email: record.email, nombre, producto: productos, paqueteria,
        guia: record.tracking_number.trim(), direccion, imagen: imagenProducto(productos),
      }, { copiaAMi: true });
      correo = 'enviado';
      console.log(`✓ Correo de guía enviado a ${record.email}`);
    } catch (err) {
      correo = 'error';
      console.error('Correo de guía:', err.message);
    }
  }
  return correo;
}
