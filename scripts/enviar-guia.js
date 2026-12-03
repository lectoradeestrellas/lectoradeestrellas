// Avisa a una clienta que su pedido ya tiene número de guía y está esperando a ser recolectado.
// Uso:
//   node scripts/enviar-guia.js clienta@email.com "Nombre" "Producto" "Paquetería" NUMERO_GUIA "Dirección de envío" [--imagen images/productos/foto.jpg]
// Vista previa (no envía nada): agrega --vista
// Prueba (solo a tu correo): agrega --prueba
// Requiere un archivo .env en la raíz con RESEND_API_KEY (y opcional RESEND_FROM_EMAIL)

const fs = require('fs');
const path = require('path');
const { buildHtml, enviarCorreoGuia, MI_CORREO, SITIO } = require('../netlify/functions/lib/tracking-email');

try { process.loadEnvFile(path.join(__dirname, '..', '.env')); } catch {}

async function main() {
  const args = process.argv.slice(2);
  const vista = args.includes('--vista');
  const prueba = args.includes('--prueba');
  // --imagen ruta/del/sitio.jpg (o URL completa): foto del producto en el correo
  const iImg = args.indexOf('--imagen');
  let imagen = iImg >= 0 ? args.splice(iImg, 2)[1] : '';
  if (imagen && !/^https?:\/\//.test(imagen)) imagen = `${SITIO}/${imagen.replace(/^\//, '')}`;
  const [email, nombre, producto, paqueteria, guia, direccion] = args.filter((a) => !a.startsWith('--'));

  if (!email || !nombre || !producto || !paqueteria || !guia || !direccion) {
    console.log('Uso: node scripts/enviar-guia.js clienta@email.com "Nombre" "Producto" "Paquetería" NUMERO_GUIA "Dirección" [--vista | --prueba]');
    process.exit(1);
  }
  const datos = { email, nombre, producto, paqueteria, guia, direccion, imagen };

  if (vista) {
    const file = path.join(require('os').tmpdir(), 'vista-guia.html');
    fs.writeFileSync(file, `<meta charset="utf-8">${buildHtml(datos)}`);
    require('child_process').execSync(`open "${file}"`);
    console.log(`✓ Vista previa abierta en el navegador (no se envió nada). Se enviaría a ${email}`);
    return;
  }

  if (!process.env.RESEND_API_KEY) { console.error('Falta RESEND_API_KEY en el archivo .env'); process.exit(1); }

  const destino = prueba ? MI_CORREO : email;
  try { await enviarCorreoGuia(datos, { destino }); } catch (err) { console.error(err.message); process.exit(1); }
  console.log(prueba ? `✓ Prueba enviada a ${MI_CORREO} (a ${email} no se le envió nada)` : `✓ Correo enviado a ${email}`);
}

main();
