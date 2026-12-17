// Pregunta a quienes ya recibieron su Agenda Lunar 2027 qué les pareció y las invita a dejar una reseña en la página.
// Uso: node scripts/enviar-pedir-resena.js "Nombre" correo@email.com ["Nombre 2" correo2@email.com ...]
// Vista previa (no envía nada): node scripts/enviar-pedir-resena.js --vista ["Nombre"]
// Prueba (solo a tu correo): agrega --prueba
// Requiere un archivo .env en la raíz con RESEND_API_KEY (y opcional RESEND_FROM_EMAIL)

const path = require('path');
const fs = require('fs');
const { brandEmailShell, escapeHtml } = require('../netlify/functions/lib/order-processing');

try { process.loadEnvFile(path.join(__dirname, '..', '.env')); } catch {}

const MI_CORREO = 'lalectorade.estrellas@gmail.com';
const LINK_RESENA = 'https://lectoradeestrellas.com/producto-agenda-lunar-2027.html#write-review';
const ASUNTO = '¿Qué te pareció tu Agenda Lunar 2027?';

function buildHtml(nombre) {
  const p = (t, extra = '') => `<p style="font-size:15px;color:#3d2e3a;line-height:1.6;margin:0 0 16px;${extra}">${t}</p>`;
  return brandEmailShell(`
    <p style="font-size:17px;color:#1a1118;margin:0 0 16px;">Hola ${escapeHtml(nombre)}! ✦</p>
    ${p('Ya tienes tu <strong>Agenda Lunar 2027</strong> en tus manos y quería preguntarte: <strong>¿qué te pareció?</strong> Espero de corazón que te haya gustado.')}
    ${p('Cada agenda la armo a mano, pensando en quien la va a usar, así que me haría muy feliz saber qué sentiste al abrirla, qué es lo que más te gustó o si hay algo que te gustaría ver en la próxima edición.')}
    ${p('Si tienes un minutito, me ayudaría muchísimo que dejaras tu reseña en la página. Así otras personas pueden conocer la agenda a través de tu experiencia:')}

    <div style="text-align:center;margin:8px 0 28px;">
      <a href="${LINK_RESENA}" style="display:inline-block;background:#6b4471;color:#ffffff;font-size:13px;font-weight:bold;letter-spacing:0.5px;text-decoration:none;padding:14px 28px;border-radius:999px;">Dejar mi reseña ✦</a>
    </div>

    ${p('Y si quieres compartirme una foto de tu agenda, o simplemente contarme qué te pareció, puedes responder a este correo. Leo cada mensaje 💜')}
    ${p('Gracias por acompañarme un año más con la luna.', 'margin-bottom:24px;')}

    <p style="font-size:13px;color:#9b7a9e;line-height:1.6;margin:0;">También me encuentras en Instagram <a href="https://instagram.com/lectoradeestrellas" style="color:#6b4471;">@lectoradeestrellas</a></p>
  `);
}

function buildText(nombre) {
  return `Hola ${nombre}! ✦

Ya tienes tu Agenda Lunar 2027 en tus manos y quería preguntarte: ¿qué te pareció? Espero de corazón que te haya gustado.

Cada agenda la armo a mano, pensando en quien la va a usar, así que me haría muy feliz saber qué sentiste al abrirla, qué es lo que más te gustó o si hay algo que te gustaría ver en la próxima edición.

Si tienes un minutito, me ayudaría muchísimo que dejaras tu reseña en la página. Así otras personas pueden conocer la agenda a través de tu experiencia:
${LINK_RESENA}

Y si quieres compartirme una foto de tu agenda, o simplemente contarme qué te pareció, puedes responder a este correo. Leo cada mensaje.

Gracias por acompañarme un año más con la luna.

Con amor cósmico,
Andrea ✦ Lectora de Estrellas
Instagram: @lectoradeestrellas`;
}

async function enviar(nombre, email, asunto) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || 'Lectora de Estrellas <onboarding@resend.dev>',
      to: [email],
      reply_to: MI_CORREO,
      subject: asunto,
      html: buildHtml(nombre),
      text: buildText(nombre),
    }),
  });
  if (!res.ok) { console.error(`✗ No se pudo enviar a ${email}:`, await res.text()); return; }
  console.log(`✓ Enviado a ${nombre} (${email})`);
}

async function main() {
  let args = process.argv.slice(2);

  if (args[0] === '--vista') {
    const file = path.join(require('os').tmpdir(), 'vista-pedir-resena.html');
    fs.writeFileSync(file, `<meta charset="utf-8">${buildHtml(args[1] || 'Nombre')}`);
    require('child_process').execSync(`open "${file}"`);
    console.log('✓ Vista previa abierta en el navegador (no se envió nada)');
    return;
  }

  const prueba = args.includes('--prueba');
  args = args.filter(a => a !== '--prueba');

  if (args.length === 0 || args.length % 2 !== 0) {
    console.log('Uso: node scripts/enviar-pedir-resena.js "Nombre" correo@email.com ["Nombre 2" correo2@email.com ...] [--prueba]');
    console.log('Vista previa: node scripts/enviar-pedir-resena.js --vista ["Nombre"]');
    process.exit(1);
  }
  if (!process.env.RESEND_API_KEY) { console.error('Falta RESEND_API_KEY en el archivo .env'); process.exit(1); }

  // Un correo por persona, para que ninguna vea el correo de las demás
  for (let i = 0; i < args.length; i += 2) {
    const [nombre, email] = [args[i], args[i + 1]];
    if (prueba) await enviar(nombre, MI_CORREO, `[PRUEBA para ${email}] ${ASUNTO}`);
    else await enviar(nombre, email, ASUNTO);
  }
}

main();
