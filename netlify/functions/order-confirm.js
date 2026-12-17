// netlify/functions/order-confirm.js
// Se dispara cuando Stripe confirma un pago
// Escribe fila en Google Sheets + envía email de confirmación
// Variables: STRIPE_WEBHOOK_SECRET, GOOGLE_SHEETS_ID, GOOGLE_SERVICE_ACCOUNT_KEY, FORMSPREE_ENDPOINT, RESEND_API_KEY

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const {
  routeToSheets,
  saveToSupabase,
  parseProductsString,
  sendConfirmationEmail,
  sendAdminNotification,
  sendDownloadLink,
  decrementLimitedStock,
  estimateFee,
  sendCodigoMagiaEstacional,
} = require('./lib/order-processing');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' };
  }

  // Verify Stripe webhook signature
  const sig = event.headers['stripe-signature'];
  let stripeEvent;

  try {
    stripeEvent = stripe.webhooks.constructEvent(
      event.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature error:', err.message);
    return { statusCode: 400, body: `Webhook Error: ${err.message}` };
  }

  const metadata = stripeEvent.data.object.metadata || {};
  if (!metadata.products && !metadata.productIds) {
    console.log('Pago sin metadata del sitio — probablemente Cal.com, ignorando');
    return { statusCode: 200, body: 'ignored' };
  }

  // Only process successful payments
  if (stripeEvent.type !== 'payment_intent.succeeded' &&
      stripeEvent.type !== 'checkout.session.completed') {
    return { statusCode: 200, body: 'Ignored event type' };
  }

  const session = stripeEvent.data.object;

  try {
    const orderData = {
      orderId:    `LDE-${Date.now()}`,
      date:       new Date().toLocaleString('es-MX', { timeZone: 'America/Monterrey' }),
      customer:   metadata.customerName || session.customer_details?.name || 'N/A',
      email:      metadata.customerEmail || session.customer_details?.email || 'N/A',
      phone:      metadata.customerPhone || 'N/A',
      address:    metadata.shippingAddress || 'N/A',
      postalCode: metadata.postalCode || 'N/A',
      city:       metadata.city || 'N/A',
      state:      metadata.state || 'N/A',
      country:    metadata.country || 'MX',
      products:   metadata.products || 'N/A',
      // Un PaymentIntent no trae amount_subtotal: el subtotal es el total menos el envío
      subtotal:   `$${(session.amount_subtotal ? session.amount_subtotal / 100 : session.amount / 100 - (parseFloat(metadata.shippingCost) || 0)).toFixed(2)} MXN`,
      shipping:   metadata.shippingCost ? `$${metadata.shippingCost} MXN` : 'Por calcular',
      total:      `$${(session.amount / 100).toFixed(2)} MXN`,
      carrier:    metadata.carrier || 'N/A',
      status:     'Pagado',
      notes:      metadata.birthData || '', // For carta astral orders
      payment_method: 'stripe',
    };

    // Plan de pago y comisión real de Stripe (no detiene el pedido si falla)
    Object.assign(orderData, await getStripePaymentInfo(stripeEvent, session));

    // 1. Write to Google Sheets (tab según tipo de producto)
    const productIds = (metadata.productIds || '').split(',').map(s => s.trim()).filter(Boolean);
    await routeToSheets(orderData, productIds);

    // 2. Guardar en Supabase user_orders
    await saveToSupabase(orderData, parseProductsString(metadata.products), session.id, 'stripe');

    // 3. Send confirmation email to customer
    await sendConfirmationEmail(orderData);
    await sendCodigoMagiaEstacional(orderData); // código de eventos si compró la Agenda Lunar 2027

    // 4. Send notification to you (Andrea)
    await sendAdminNotification(orderData);

    // 5. If digital product, send download link
    if (metadata.isDigital === 'true') {
      await sendDownloadLink(orderData, metadata.downloadLinks);
    }

    // 6. Decrementar stock de productos con cupo limitado (ej. talleres)
    // productQtys: "id:qty,id:qty" — si no viene (pedidos viejos), cada ID cuenta como 1
    const stockItems = metadata.productQtys
      ? metadata.productQtys.split(',').map(s => { const [id, qty] = s.split(':'); return { id: id.trim(), qty: Number(qty) || 1 }; })
      : productIds;
    await decrementLimitedStock(stockItems);

    console.log(`Order ${orderData.orderId} processed successfully`);
    return { statusCode: 200, body: JSON.stringify({ success: true, orderId: orderData.orderId }) };

  } catch (err) {
    console.error('Order processing error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};

// Lee el cargo para saber cómo pagó (contado, 3/6 MSI, OXXO, Apple Pay…) y la comisión/neto reales
async function getStripePaymentInfo(stripeEvent, pi) {
  const total = (pi.amount || 0) / 100;
  let plan = 'Tarjeta · Contado';
  try {
    if (stripeEvent.type === 'payment_intent.succeeded' && pi.latest_charge) {
      const charge = await stripe.charges.retrieve(pi.latest_charge, { expand: ['balance_transaction'] });
      const d = charge.payment_method_details || {};
      if (d.type === 'card') {
        const wallet = d.card?.wallet?.type;
        const meses = d.card?.installments?.plan?.count;
        const base = wallet === 'apple_pay' ? 'Apple Pay' : wallet === 'google_pay' ? 'Google Pay' : 'Tarjeta';
        plan = meses ? `${base} · ${meses} MSI` : `${base} · Contado`;
      } else if (d.type === 'oxxo') {
        plan = 'OXXO';
      } else if (d.type) {
        plan = d.type;
      }
      const bt = charge.balance_transaction;
      if (bt && typeof bt === 'object') {
        return { paymentPlan: plan, fee: bt.fee / 100, net: bt.net / 100 };
      }
    }
  } catch (err) {
    console.error('No se pudo leer el cargo de Stripe:', err.message);
  }
  const est = estimateFee(total, plan);
  return { paymentPlan: plan, fee: est.fee, net: est.net };
}
