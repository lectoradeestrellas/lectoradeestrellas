// netlify/functions/lib/order-processing.js
// Lógica compartida para procesar pedidos (Stripe y PayPal):
// Google Sheets, Supabase user_orders y emails de confirmación/notificación/descarga
// Emails al cliente (confirmación, descarga) vía Resend — RESEND_API_KEY, RESEND_FROM_EMAIL
// Notificación a Andrea y registro de usuaria vía Formspree — FORMSPREE_ENDPOINT

// ── Comisión estimada (solo si la plataforma no da la cifra real) ──
// Tarifas sin IVA; se les suma 16% de IVA. Revisar si Stripe/PayPal cambian precios.
function estimateFee(total, plan) {
  const t = Number(total) || 0;
  const p = (plan || '').toLowerCase();
  let fee;
  if (p.startsWith('paypal'))   fee = t * 0.0395 + 4;
  else if (p.startsWith('oxxo')) fee = t * 0.04 + 3;
  else {
    fee = t * 0.036 + 3;                       // tarjeta nacional
    if (p.includes('3 msi')) fee += t * 0.05;  // meses sin intereses
    if (p.includes('6 msi')) fee += t * 0.075;
  }
  fee = Math.round(fee * 1.16 * 100) / 100;
  return { fee, net: Math.round((t - fee) * 100) / 100 };
}

// ── Eventos presenciales ──────────────────────────────────
// Datos de cada evento (para Sheets, correos y registro gratis con la agenda).
// Debe coincidir con EVENTOS en eventos.html. Cambia aquí fecha y horario si cambian.
const EVENTOS = {
  'visionboard-party-2026': {
    nombre: 'Visionboard Party',
    fecha: 'Domingo 27 de diciembre de 2026',
    fechaISO: '2026-12-27',
    horario: '4:00 a 7:00 pm',
    lugar: 'La Mano Oculta Café · San Pedro Garza García',
    direccion: 'Río Orinoco #175 L-13, Plaza de Marssella, San Pedro Garza García, N.L.',
    nota: 'No olvides llevar tu Agenda Lunar 2027: tiene una sección especial de visionboard y lo haremos directo ahí.',
  },
};
const textoEvento = ev => `${ev.fecha} · ${ev.horario}`;

// Ciclo Magia Estacional: entrada gratis con la Agenda Lunar 2027 (el código va en el PDF bonus del QR).
// Se puede cambiar sin tocar el código con la variable CODIGO_AGENDA en Netlify.
const CODIGO_AGENDA = (process.env.CODIGO_AGENDA || 'MAGIALUNAR27').toUpperCase();
const MAGIA_ESTACIONAL = [
  { id: 'visionboard-party-2026', nombre: 'Visionboard Party', fecha: 'domingo 27 de diciembre', iso: '2026-12-27' },
  { nombre: 'Árbol de Intenciones', fecha: 'domingo 21 de marzo', iso: '2027-03-21' },
  { nombre: 'Portal 8/8', fecha: 'domingo 8 de agosto', iso: '2027-08-08' },
  { nombre: 'Ritual 13 Intenciones', fecha: 'domingo 31 de octubre', iso: '2027-10-31' },
];
const hoyMty = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Monterrey' });
const proximosMagiaEstacional = () => MAGIA_ESTACIONAL.filter(e => e.iso >= hoyMty());
const compraAgenda2027 = products => /agenda lunar 2027|bundle lunar 2027/i.test(products || '');
// ¿El pedido es de Monterrey / Nuevo León? (Pick up, estado NL, municipio del área metro o, sin dirección, lada 81)
const MUNICIPIOS_MTY = /monterrey|san pedro|garza garc|guadalupe|apodaca|escobedo|santa catarina|san nicol[aá]s|ju[aá]rez|santiago|garc[ií]a|cadereyta|zuazua|pesquer[ií]a|salinas victoria/i;
const esPedidoMty = (order) => {
  if (/pick ?up|recoger/i.test(order.carrier || '')) return true;
  if (String(order.state || '').trim()) return /nuevo le[oó]n|^n\.?\s?l\.?$/i.test(String(order.state).trim());
  if (String(order.city || order.address || '').trim()) return MUNICIPIOS_MTY.test(`${order.city || ''} ${order.address || ''}`);
  return /^(52)?1?81\d{8}$/.test(String(order.phone || '').replace(/\D/g, ''));
};
const mapaEvento = ev => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ev.lugar.split(' · ')[0]}, ${ev.direccion}`)}`;
// Dirección + botón al mapa para los correos de eventos
const ubicacionEventoHtml = ev => ev.direccion ? `
      <p style="font-size:13px;color:#3d2e3a;margin:10px 0 14px;line-height:1.5;">📍 ${escapeHtml(ev.direccion)}</p>
      <a href="${escapeHtml(mapaEvento(ev))}" style="display:inline-block;background:#6b4471;color:#ffffff;font-size:13px;font-weight:bold;letter-spacing:0.5px;text-decoration:none;padding:10px 20px;border-radius:999px;">Ver ubicación en el mapa ✦</a>` : '';
const ubicacionEventoTexto = ev => ev.direccion ? `\nDirección: ${ev.direccion}\nMapa: ${mapaEvento(ev)}` : '';

// ── Google Sheets ─────────────────────────────────────────

// Detecta el tipo de cada product ID y escribe en la pestaña correspondiente
async function routeToSheets(order, productIds) {
  const isMasterclass = id => id.startsWith('masterclass-');
  const isCurso       = id => id.startsWith('curso-');
  const isSesion      = id => ['reporte-simbolos','tiradas-estacionales','tiradas-zodiacales','tirada-anual-2027'].includes(id);
  const isPhysical    = id => !isMasterclass(id) && !isCurso(id) && !isSesion(id);
  const cleanNum      = val => parseFloat((val || '0').replace(/[^0-9.]/g, '')) || 0;

  const writes = [];

  if (productIds.length === 0 || productIds.some(isPhysical)) {
    writes.push(writeToTab(order, 'Pedidos', [
      order.orderId, order.date, order.customer, order.email, order.phone,
      order.products, cleanNum(order.subtotal), cleanNum(order.shipping), cleanNum(order.total),
      order.address, order.postalCode, order.city, order.state, order.country,
      order.carrier,                                            // O: Paquetería
      order.payment_method || '',                               // P: Método de pago
      null,                                                     // Q: Nº Guía (se llena a mano; null = no tocar)
      order.status,                                             // R: Status
      (order.notes && order.notes !== '[]') ? order.notes : '', // S: Notas (vacío si no hay datos de nacimiento)
      null,                                                     // T: Total neto (fórmula de Andrea; no tocar)
      order.paymentPlan || '',                                  // U: Plan de pago
      order.fee != null ? Number(order.fee) : '',               // V: Comisión
      order.net != null ? Number(order.net) : '',               // W: Neto recibido
    ]));
  }

  // Eventos pagados: también a la lista de asistentes (pestaña RSVPs)
  for (const id of productIds.filter(id => EVENTOS[id])) {
    const ev = EVENTOS[id];
    writes.push(writeToTab(order, 'RSVPs', [
      order.date, order.customer, '', order.email, order.phone || '',
      `${ev.nombre} · Pagado en línea (${order.total})`, textoEvento(ev), ev.lugar, '',
    ]));
  }

  if (productIds.some(isMasterclass)) {
    const items = order.products.split(',').filter(p => p.toLowerCase().includes('masterclass'));
    writes.push(writeToTab(order, 'Masterclasses', [
      order.date, order.orderId, order.customer, order.email, order.phone,
      items.join(', ') || order.products, cleanNum(order.total), order.payment_method || '', order.status,
    ]));
  }

  if (productIds.some(isCurso)) {
    const items = order.products.split(',').filter(p => p.toLowerCase().includes('curso') || p.toLowerCase().includes('venus') || p.toLowerCase().includes('renacer'));
    writes.push(writeToTab(order, 'Cursos', [
      order.date, order.orderId, order.customer, order.email, order.phone,
      items.join(', ') || order.products, cleanNum(order.total), order.payment_method || '', order.status,
    ]));
  }

  if (productIds.some(isSesion)) {
    const isSimbolos = productIds.includes('reporte-simbolos') || productIds.includes('tirada-anual-2027');
    const isTirada = productIds.some(id => ['tiradas-estacionales','tiradas-zodiacales'].includes(id));
    const formato = isSimbolos ? 'PDF' : isTirada ? 'Nota de voz' : 'Google Meet';
    const duracion = isSimbolos ? '5-7 días hábiles' : isTirada ? '24-48 hrs' : '';

    writes.push(writeToTab(order, 'Sesiones', [
      order.date,              // Fecha reserva
      '',                      // Fecha sesión (no aplica)
      order.customer,          // Nombre
      order.email,             // Email
      order.products,          // Tipo de sesión
      duracion,                // Duración
      cleanNum(order.total),   // Precio
      order.payment_method || '', // Método de pago
      formato,                 // Formato
      order.notes,             // Datos nacimiento
      '',                      // Ciudad actual (no aplica)
      'Pagado',                // Status
      '',                      // Notas
    ]));
  }

  await Promise.all(writes);
}

async function writeToTab(order, tabName, row) {
  const sheetsId = process.env.GOOGLE_SHEETS_ID;
  const serviceAccountKey = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY || '{}');

  if (!sheetsId || !serviceAccountKey.client_email) {
    console.warn('Google Sheets no configurado — omitiendo');
    return;
  }

  const token = await getGoogleToken(serviceAccountKey);

  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetsId}/values/${encodeURIComponent(tabName)}!A1:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [row] }),
    }
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Sheets error en ${tabName}: ${err}`);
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
  const data = await res.json();
  return data.access_token;
}

// ── Supabase ───────────────────────────────────────────────

async function saveToSupabase(order, products, paymentId, paymentMethod) {
  try {
    const { createClient } = require('@supabase/supabase-js');
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_KEY,
      // Node 20 no trae WebSocket nativo y Supabase lo exige al crear el cliente
      { realtime: { transport: require('ws') } }
    );

    const { error: sbError } = await supabase.from('user_orders').insert({
      email:             order.email,
      order_number:      order.orderId,
      products:          products || [],
      subtotal:          parseFloat((order.subtotal || '0').replace(/[^0-9.]/g, '')) || 0,
      shipping:          parseFloat((order.shipping || '0').replace(/[^0-9.]/g, '')) || 0,
      total:             parseFloat((order.total || '0').replace(/[^0-9.]/g, '')) || 0,
      shipping_address:  order.address || '',
      city:              order.city || '',
      state:             order.state || '',
      country:           order.country || 'MX',
      carrier:           order.carrier || '',
      tracking_number:   null,
      status:            'Nuevo',
      payment_id:        paymentId || '',
      payment_method:    paymentMethod || '',
    });
    if (sbError) throw new Error(sbError.message);

    console.log('✓ Order saved to Supabase:', order.email);
  } catch (err) {
    console.error('Supabase order save error:', err.message);
    // No bloqueamos el flujo si Supabase falla
  }
}

// Convierte "1x Producto A, 2x Producto B" en [{name, qty}, ...]
function parseProductsString(productsStr) {
  return (productsStr || '').split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const m = s.match(/^(\d+)x\s+(.+)$/);
    return m ? { name: m[2], qty: Number(m[1]) } : { name: s, qty: 1 };
  });
}

// ── Stock limitado ─────────────────────────────────────────

// Productos con cupo limitado — agregar aquí futuros productos con stock.
// Clave: ID del producto en el carrito → valor: fila de product_stock que descuenta.
const STOCK_LIMITED_PRODUCTS = {
  'taller-libreta-magica': 'taller-libreta-magica',
  'visionboard-party-2026': 'visionboard-party-2026',
};

// Descuenta del stock las unidades de cada producto de cupo limitado del pedido.
// `items` es una lista de { id, qty } (o de IDs sueltos, que cuentan como 1)
async function decrementLimitedStock(items) {
  const totals = {};
  for (const item of items) {
    const id = typeof item === 'string' ? item : item.id;
    const qty = typeof item === 'string' ? 1 : Number(item.qty) || 1;
    const stockId = STOCK_LIMITED_PRODUCTS[id];
    if (stockId) totals[stockId] = (totals[stockId] || 0) + qty;
  }

  for (const [productId, quantity] of Object.entries(totals)) {
    try {
      await fetch(`${process.env.URL}/.netlify/functions/decrement-stock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity }),
      });
      console.log(`✓ Stock decremented for ${productId}: -${quantity}`);
    } catch (err) {
      console.error('Stock decrement error:', err.message);
    }
  }
}

// ── Emails transaccionales vía Resend (al cliente) ──────────

// Escapa HTML para que datos ingresados por el cliente (nombre, dirección, etc.)
// no rompan el markup del correo
function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// Envoltura visual de marca — header morado + footer, colores/fuentes de css/styles.css
function brandEmailShell(bodyHtml) {
  return `
<body style="margin:0;padding:0;background:#faf6f0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf6f0;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(107,68,113,0.15);">
        <tr><td style="background:linear-gradient(135deg,#3d1f45,#6b4471);padding:36px 24px;text-align:center;">
          <div style="font-family:Georgia,'Times New Roman',serif;font-size:22px;letter-spacing:3px;color:#d4a853;">✦ LECTORA DE ESTRELLAS ✦</div>
        </td></tr>
        <tr><td style="padding:32px 28px;font-family:Arial,Helvetica,sans-serif;">
          ${bodyHtml}
        </td></tr>
        <tr><td style="background:#faf6f0;padding:20px 28px;text-align:center;border-top:1px solid #f5ede0;">
          <p style="font-family:Georgia,'Times New Roman',serif;font-size:13px;color:#6b4471;margin:0;">Con amor cósmico,<br>Andrea ✦ Lectora de Estrellas</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>`;
}

async function sendResendEmail({ to, subject, text, html, replyTo }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || 'Lectora de Estrellas <onboarding@resend.dev>',
        to: [to],
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject,
        text,
        html,
      }),
    });

    if (!res.ok) throw new Error(await res.text());
  } catch (err) {
    console.error('Resend email error:', err.message);
    // No bloqueamos el flujo si el envío de correo falla
  }
}

// Debe coincidir con PICKUP_RATE.carrier en checkout.html
const PICKUP_CARRIER = 'Recoger en Monterrey';
const PICKUP_MESSAGE = 'Elegiste recoger tu pedido en el área metropolitana de Monterrey. Cuando esté listo te enviaré un correo con el día, el horario y el lugar de entrega.';

// Aviso para pedidos de la Colección Lunar 2027 (hechos a mano). Cambia el tiempo aquí.
const TIEMPO_ARTESANAL = 'en un plazo de 3 a 10 días hábiles a partir de la confirmación de tu pago, según la carga de producción';
const esColeccionLunar = products => /lunar 2027/i.test(products || '');
function avisoArtesanal(isPickup) {
  return `Cada pieza de la Colección Lunar 2027 se elabora de forma artesanal, con mucho cuidado y atención al detalle, por lo que tu pedido estará listo ${TIEMPO_ARTESANAL}. Los pedidos se preparan en el orden en que se reciben y ${isPickup ? 'te avisaré por correo en cuanto el tuyo esté listo para recoger' : 'te avisaré por correo con tu número de guía en cuanto el tuyo esté listo. Por ser temporada alta, la paquetería puede tardar un poco más de lo habitual en entregar'}. ¡Gracias por tu paciencia, vale la pena la espera! ✦`;
}

async function sendConfirmationEmail(order) {
  const isPickup = order.carrier === PICKUP_CARRIER;
  const artesanal = esColeccionLunar(order.products) ? avisoArtesanal(isPickup) : '';
  // Pedidos sin dirección = digitales, reportes o tiradas (no llevan envío)
  const sinEnvio = !isPickup && !String(order.address || '').trim();
  const shippingLabel = isPickup ? 'Gratis · Recoger en Monterrey' : sinEnvio ? 'Sin envío' : order.shipping;
  const eventoPedido = Object.values(EVENTOS).find(ev => (order.products || '').toLowerCase().includes(ev.nombre.toLowerCase()));
  const entregaSinEnvio = eventoPedido
    ? `¡Tu lugar en la ${eventoPedido.nombre} está confirmado! Te espero el ${eventoPedido.fecha.toLowerCase()} en ${eventoPedido.lugar}. ${/confirmar/i.test(eventoPedido.horario) ? 'Te avisaré por correo el horario exacto.' : 'Horario: ' + eventoPedido.horario + '.'} ✨`
    : /tirada anual|símbolos/i.test(order.products || '')
    ? 'Recibirás tu reporte PDF por email en 5 a 7 días hábiles. Lo prepararé con mucha intención para ti ✨'
    : /tiradas (estacionales|zodiacales)/i.test(order.products || '')
      ? 'Recibirás tu tirada por email en 24 a 48 horas hábiles ✨'
      : 'Te llegará un correo aparte con la descarga o el acceso a tu producto ✨';

  const row = (label, value) => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #f5ede0;color:#9b7a9e;font-size:13px;">${label}</td>
      <td style="padding:8px 0;border-bottom:1px solid #f5ede0;text-align:right;color:#3d2e3a;font-size:14px;">${escapeHtml(value)}</td>
    </tr>`;

  const html = brandEmailShell(`
    <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">Hola ${escapeHtml(order.customer)}! ✦</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 24px;">Tu pedido ha sido confirmado. Aquí está el resumen:</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px;">
      ${row('Número de pedido', order.orderId)}
      ${row('Fecha', order.date)}
      ${row('Productos', order.products)}
      ${row('Subtotal', order.subtotal)}
      ${row('Envío', shippingLabel)}
      <tr>
        <td style="padding:14px 0 0;color:#3d1f45;font-weight:bold;font-size:16px;">Total</td>
        <td style="padding:14px 0 0;text-align:right;color:#3d1f45;font-weight:bold;font-size:16px;">${escapeHtml(order.total)}</td>
      </tr>
    </table>
    ${sinEnvio ? `
    <div style="background:#f5ede0;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="font-size:12px;color:#9b7a9e;margin:0 0 6px;text-transform:uppercase;letter-spacing:1px;">${eventoPedido ? 'Tu evento' : 'Entrega'}</p>
      <p style="font-size:14px;color:#3d2e3a;margin:0;line-height:1.5;">${entregaSinEnvio}</p>${eventoPedido ? ubicacionEventoHtml(eventoPedido) : ''}
    </div>` : isPickup ? `
    <div style="background:#f5ede0;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="font-size:12px;color:#9b7a9e;margin:0 0 6px;text-transform:uppercase;letter-spacing:1px;">Recoger en Monterrey</p>
      <p style="font-size:14px;color:#3d2e3a;margin:0;line-height:1.5;">${PICKUP_MESSAGE}</p>
    </div>` : `
    <div style="background:#f5ede0;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="font-size:12px;color:#9b7a9e;margin:0 0 6px;text-transform:uppercase;letter-spacing:1px;">Dirección de entrega</p>
      <p style="font-size:14px;color:#3d2e3a;margin:0;line-height:1.5;">
        ${escapeHtml(order.address)}<br>
        ${escapeHtml(order.city)}, ${escapeHtml(order.state)} ${escapeHtml(order.postalCode)}<br>
        ${escapeHtml(order.country)}
      </p>
    </div>
    ${artesanal ? '' : '<p style="font-size:14px;color:#3d2e3a;line-height:1.6;margin:0 0 20px;">Te avisaremos cuando tu pedido esté en camino con el número de guía.</p>'}`}
    ${artesanal ? `
    <div style="border:1px solid #e8d9c4;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="font-size:12px;color:#9b7a9e;margin:0 0 6px;text-transform:uppercase;letter-spacing:1px;">✦ Hecho a mano para ti</p>
      <p style="font-size:14px;color:#3d2e3a;margin:0;line-height:1.6;">${artesanal}</p>
    </div>` : ''}
    <p style="font-size:13px;color:#9b7a9e;line-height:1.6;margin:0;">Cualquier duda escríbeme a lalectorade.estrellas@gmail.com o en Instagram <a href="https://instagram.com/lectoradeestrellas" style="color:#6b4471;">@lectoradeestrellas</a></p>
  `);

  await sendResendEmail({
    to: order.email,
    subject: `Confirmación de pedido ${order.orderId} — Lectora de Estrellas`,
    html,
    text: `
Hola ${order.customer}! ✦

Tu pedido ha sido confirmado. Aquí está el resumen:

Número de pedido: ${order.orderId}
Fecha: ${order.date}

Productos: ${order.products}
Subtotal: ${order.subtotal}
Envío: ${shippingLabel}
Total: ${order.total}

${sinEnvio ? entregaSinEnvio + (eventoPedido ? ubicacionEventoTexto(eventoPedido) : '') : isPickup ? PICKUP_MESSAGE : `Dirección de entrega:
${order.address}
${order.city}, ${order.state} ${order.postalCode}
${order.country}
${artesanal ? '' : '\nTe avisaremos cuando tu pedido esté en camino con el número de guía.'}`}
${artesanal ? `\n✦ Hecho a mano para ti\n${artesanal}\n` : ''}

Cualquier duda escríbeme a lalectorade.estrellas@gmail.com o en Instagram @lectoradeestrellas

Con amor cósmico,
Andrea ✦ Lectora de Estrellas
    `.trim(),
  });
}

async function sendAdminNotification(order) {
  const endpoint = process.env.FORMSPREE_ENDPOINT;
  if (!endpoint) return;

  await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      _replyto: 'lalectorade.estrellas@gmail.com',
      _subject: `🛒 Nuevo pedido ${order.orderId} — ${order.total}`,
      message: `
NUEVO PEDIDO ${order.orderId}

Cliente: ${order.customer}
Email: ${order.email}
Teléfono: ${order.phone}

Productos: ${order.products}
Total: ${order.total}

${order.carrier === PICKUP_CARRIER ? '📍 RECOGE EN MONTERREY — no generar guía' : `Envío: ${order.carrier}`}
Dirección: ${order.address}, ${order.city}, ${order.state} ${order.postalCode}

${order.notes ? `Datos especiales:\n${order.notes}` : ''}
      `.trim(),
    }),
  });
}

// Foto del producto digital para el correo de descarga
const DIGITAL_FOTOS = [
  ['calendario astrológico digital 2027', 'calendario-astro-digital-2027-1.jpg'],
  ['calendario astrológico digital', 'calendario-astro-digital-1.jpg'],
  ['agenda lunar 2026 digital', 'agenda-digital-1.jpg'],
];
function fotoDigital(nombre) {
  const n = (nombre || '').toLowerCase();
  const f = DIGITAL_FOTOS.find(([clave]) => n.includes(clave));
  return f ? `https://lectoradeestrellas.com/images/productos/${f[1]}` : '';
}

async function sendDownloadLink(order, downloadLinksJson) {
  if (!downloadLinksJson) return;

  let links;
  try { links = JSON.parse(downloadLinksJson); }
  catch { return; }
  if (!Array.isArray(links) || !links.length) return;

  const html = brandEmailShell(`
    <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">Hola ${escapeHtml(order.customer)}! ✦</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 24px;">¡Muchas gracias por tu compra! Me hace muy feliz que este producto te acompañe. Ya está listo para descargar:</p>
    ${links.map(l => {
      const foto = fotoDigital(l.name);
      return `
      <div style="margin-bottom:24px;">
        ${foto ? `<img src="${escapeHtml(foto)}" alt="${escapeHtml(l.name)}" width="504" style="display:block;width:100%;max-width:504px;height:auto;border-radius:12px;margin:0 0 14px;">` : ''}
        <p style="font-size:15px;color:#1a1118;margin:0 0 10px;font-weight:bold;">${escapeHtml(l.name)}</p>
        <a href="${escapeHtml(l.url)}" style="display:inline-block;background:#6b4471;color:#ffffff;font-size:13px;font-weight:bold;letter-spacing:0.5px;text-decoration:none;padding:12px 24px;border-radius:999px;">Descargar ✦</a>
      </div>`;
    }).join('')}
    <p style="font-size:14px;color:#3d2e3a;line-height:1.6;margin:0 0 20px;">Dentro encontrarás las instrucciones paso a paso. El acceso es permanente, así que puedes volver a este correo cuando lo necesites.</p>
    <div style="background:#f5ede0;border-radius:12px;padding:16px 20px;margin:0 0 20px;">
      <p style="font-size:14px;color:#6b4471;line-height:1.6;margin:0;">✦ <strong>Un favor especial:</strong> este link es para tu uso personal. Apreciaría muchísimo que no lo compartieras; así apoyas el trabajo artesanal y a una creadora independiente que pone todo su corazón en cada pieza. 💜</p>
    </div>
    <p style="font-size:13px;color:#9b7a9e;line-height:1.6;margin:0;">Cualquier duda, responde a este correo o escríbeme en Instagram <a href="https://instagram.com/lectoradeestrellas" style="color:#6b4471;">@lectoradeestrellas</a></p>
  `);

  await sendResendEmail({
    to: order.email,
    subject: `Tu descarga está lista — Lectora de Estrellas`,
    html,
    text: `
Hola ${order.customer}! ✦

¡Muchas gracias por tu compra! Me hace muy feliz que este producto te acompañe. Ya está listo para descargar:

${links.map(l => `${l.name}:\n${l.url}`).join('\n\n')}

Dentro encontrarás las instrucciones paso a paso. El acceso es permanente, así que puedes volver a este correo cuando lo necesites.

✦ Un favor especial: este link es para tu uso personal. Apreciaría muchísimo que no lo compartieras; así apoyas el trabajo artesanal y a una creadora independiente que pone todo su corazón en cada pieza.

Cualquier duda, responde a este correo o escríbeme en Instagram @lectoradeestrellas

Con amor cósmico,
Andrea ✦ Lectora de Estrellas
    `.trim(),
  });
}

// Correo aparte para quien compra la Agenda Lunar 2027 (o el Bundle) en línea y es de Monterrey/NL: su código para
// entrar gratis a los encuentros de Magia Estacional y cómo registrarse al próximo.
async function sendCodigoMagiaEstacional(order) {
  if (!compraAgenda2027(order.products) || !esPedidoMty(order)) return;
  const proximos = proximosMagiaEstacional();
  if (!proximos.length) return;
  const siguiente = proximos[0];
  const ev = siguiente.id && EVENTOS[siguiente.id];
  const resto = ev ? proximos.slice(1) : proximos;
  const linkEventos = 'https://lectoradeestrellas.com/eventos.html#proximos';
  const nombre = String(order.customer || '').split(/\s+/)[0];

  const bloqueEvento = ev ? `
    <p style="font-size:15px;color:#1a1118;font-weight:bold;margin:0 0 10px;">Tu próximo encuentro: ${escapeHtml(ev.nombre)}</p>
    <div style="background:#f5ede0;border-radius:8px;padding:16px 20px;margin:0 0 18px;">
      <p style="font-size:14px;color:#3d2e3a;margin:0;line-height:1.7;">🗓 ${escapeHtml(ev.fecha)}<br>⏰ ${escapeHtml(ev.horario)}<br>📍 ${escapeHtml(ev.lugar)}</p>${ubicacionEventoHtml(ev)}
    </div>
    ${ev.nota ? `<p style="font-size:14px;color:#3d2e3a;line-height:1.6;margin:0 0 18px;">📖 ${escapeHtml(ev.nota)} Si tu agenda aún no te llega, no te preocupes: lo hacemos en cartulina con los materiales incluidos.</p>` : ''}
    <div style="text-align:center;margin:0 0 24px;">
      <a href="${linkEventos}" style="display:inline-block;background:#6b4471;color:#ffffff;font-size:13px;font-weight:bold;letter-spacing:0.5px;text-decoration:none;padding:14px 28px;border-radius:999px;">Registrarme gratis ✦</a>
    </div>` : '';
  const lista = resto.length ? `
    <p style="font-size:14px;color:#3d2e3a;line-height:1.7;margin:0 0 22px;">${ev ? 'Y después, también con tu código:' : 'Estos son los próximos encuentros (te avisaré cuando abran los registros):'}<br>${resto.map(e => `&nbsp;&nbsp;· <strong>${escapeHtml(e.nombre)}</strong> · ${escapeHtml(e.fecha)}`).join('<br>')}</p>` : '';

  await sendResendEmail({
    to: order.email,
    subject: ev ? `Tu entrada gratis a la ${ev.nombre} con tu Agenda Lunar 2027` : 'Tu Agenda Lunar 2027 incluye entrada gratis a Magia Estacional',
    html: brandEmailShell(`
    <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">Hola ${escapeHtml(nombre)}! ✦</p>
    <p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 20px;">Gracias por elegir tu <strong>Agenda Lunar 2027</strong> 💜 Además de acompañarte todo el año, incluye <strong>entrada gratis</strong> a los encuentros de Magia Estacional en La Mano Oculta Café (San Pedro Garza García, Monterrey).</p>
    <div style="border:1.5px dashed #d4a853;border-radius:12px;padding:16px 20px;margin:0 0 22px;text-align:center;">
      <p style="font-size:12px;color:#9b7a9e;margin:0 0 4px;text-transform:uppercase;letter-spacing:1px;">Tu código</p>
      <p style="font-size:26px;color:#3d1f45;font-weight:bold;letter-spacing:3px;margin:0 0 8px;">${CODIGO_AGENDA}</p>
      <p style="font-size:13px;color:#5e4d61;line-height:1.5;margin:0;">Al registrarte, elige <strong>"Tengo mi Agenda Lunar 2027"</strong> y escribe este código. Es solo para quienes tienen la agenda, por favor no lo compartas.</p>
    </div>
    ${bloqueEvento}
    ${lista}
    <p style="font-size:13px;color:#9b7a9e;line-height:1.6;margin:0;">Cualquier duda escríbeme a lalectorade.estrellas@gmail.com o en Instagram <a href="https://instagram.com/lectoradeestrellas" style="color:#6b4471;">@lectoradeestrellas</a></p>
    `),
    text: `Hola ${nombre}! ✦

Gracias por elegir tu Agenda Lunar 2027. Además de acompañarte todo el año, incluye entrada gratis a los encuentros de Magia Estacional en La Mano Oculta Café (San Pedro Garza García, Monterrey).

Tu código: ${CODIGO_AGENDA}
Al registrarte, elige "Tengo mi Agenda Lunar 2027" y escribe este código. Es solo para quienes tienen la agenda, por favor no lo compartas.
${ev ? `
Tu próximo encuentro: ${ev.nombre}
${ev.fecha} · ${ev.horario}
${ev.lugar}${ubicacionEventoTexto(ev)}
Registrarme gratis: ${linkEventos}
` : ''}${resto.length ? `
${ev ? 'Y después, también con tu código:' : 'Próximos encuentros (te avisaré cuando abran los registros):'}
${resto.map(e => `  · ${e.nombre} · ${e.fecha}`).join('\n')}
` : ''}
Con amor cósmico,
Andrea ✦ Lectora de Estrellas`,
  });
}

module.exports = {
  estimateFee,
  getGoogleToken,
  routeToSheets,
  writeToTab,
  saveToSupabase,
  parseProductsString,
  sendConfirmationEmail,
  sendAdminNotification,
  sendDownloadLink,
  decrementLimitedStock,
  sendResendEmail,
  EVENTOS,
  textoEvento,
  ubicacionEventoHtml,
  ubicacionEventoTexto,
  CODIGO_AGENDA,
  MAGIA_ESTACIONAL,
  proximosMagiaEstacional,
  sendCodigoMagiaEstacional,
  brandEmailShell,
  escapeHtml,
};
