/* ============================================================
   LECTORA DE ESTRELLAS — Catálogo de productos
   Fuente única de verdad. Edita aquí para actualizar todo.
   ============================================================ */

const PRODUCTS = {

  /* ── AGENDAS & CALENDARIOS ──────────────────────────── */

  'agenda-lunar-2027': {
    id: 'agenda-lunar-2027',
    name: 'Agenda Lunar 2027',
    category: 'agendas',
    price: 1050,
    badge: 'Nuevo',
    badgeType: 'new',
    sku: 'AGENDALUNAR27',
    digital: false,
    images: [
      'images/productos/agenda-lunar-2027-1.jpg?v=2',
      'images/productos/agenda-lunar-2027-2.jpg',
      'images/productos/agenda-lunar-2027-3.jpg',
      'images/productos/agenda-lunar-2027-4.jpg',
      'images/productos/agenda-lunar-2027-5.jpg',
      'images/productos/agenda-lunar-2027-6.jpg',
      'images/productos/agenda-lunar-2027-7.jpg',
      'images/productos/agenda-lunar-2027-8.jpg',
      'images/productos/agenda-lunar-2027-9.jpg',
      'images/productos/agenda-lunar-2027-10.jpg',
      'images/productos/agenda-lunar-2027-11.jpg',
      'images/productos/agenda-lunar-2027-12.jpg',
      'images/productos/bundle-lunar-2027-1.jpg',
    ],
    description: `La Agenda Lunar 2027 es tu compañera cósmica para sincronizarte con los ciclos de la luna cada día del año. Realizada a mano con intención y magia para ayudarte a planear, reflexionar y crecer alineada al cosmos.`,
    features: [
      'Portada ilustrada edición 2027 con acabados especiales',
      'Vista semanal con fases lunares marcadas',
      'Secciones de intención mensual y reflexión lunar',
      'Calendario de retrógrados y eventos astrológicos',
      'Edición numerada',
      'Papel de alta calidad 90g, tapa dura con espiral plateado',
      'Listón separador',
      'Incluye stickers y separadores con pestañas',
    ],
    specs: 'Media carta (14 × 21.6 cm) · 328 páginas con separadores · Espiral plateado · Tapa dura',
    shipping: true,
    shippingNote: 'Envío a todo el mundo',
  },

  'diario-lunar-2027': {
    id: 'diario-lunar-2027',
    name: 'Diario Lunar 2027 · Edición Limitada',
    category: 'agendas',
    price: 250,
    badge: 'Nuevo',
    badgeType: 'new',
    sku: 'DIARIOLUNARLIM27',
    digital: false,
    images: [
      'images/productos/diario-lunar-2027-1.jpg',
      'images/productos/diario-lunar-2027-2.jpg',
    ],
    description: `El Diario Lunar 2027 Edición Limitada es el espacio sagrado para tu escritura intuitiva, seguimiento de sueños y conexión con los ciclos de la luna. Edición limitada.`,
    features: [
      'Edición limitada',
      'Páginas pautadas para journaling libre',
      'Listón separador',
      'Liga con ojillos',
      'Tapa ilustrada exclusiva',
    ],
    specs: 'Media carta (14 × 21.6 cm) · 200 páginas · Espiral plateado',
    shipping: true,
    shippingNote: 'De regalo en el Bundle Lunar 2027',
  },

  'calendario-mini-lunar-2027': {
    id: 'calendario-mini-lunar-2027',
    name: 'Calendario Mini de Escritorio Lunar 2027',
    category: 'agendas',
    price: 150,
    badge: 'Nuevo',
    badgeType: 'new',
    sku: 'CALMINI27',
    digital: false,
    images: [
      'images/productos/calendario-mini-lunar-2027-1.jpg',
      'images/productos/calendario-mini-lunar-2027-2.jpg',
      'images/productos/calendario-mini-lunar-2027-3.jpg',
    ],
    description: `El calendario mini de escritorio lunar 2027 es el accesorio perfecto para tener el cosmos siempre a la vista. Compacto, funcional y lleno de magia lunar.`,
    features: [
      'Formato mini de escritorio',
      'Las 4 fases lunares principales: luna nueva, cuarto creciente, luna llena y cuarto menguante',
      'Diseño ilustrado colección 2027',
      'Hojas laminadas',
      'Base de cartón integrada, todo unido con arillo',
    ],
    specs: '10×14 cm · 13 hojas laminadas · Base de cartón · Arillo',
    shipping: true,
    shippingNote: 'Envío a todo el mundo',
  },

  'print-calendario-lunar-2027': {
    id: 'print-calendario-lunar-2027',
    name: 'Print Calendario Lunar 2027',
    category: 'prints',
    price: 300,
    badge: 'Nuevo',
    badgeType: 'new',
    sku: 'PRINTCAL27',
    digital: false,
    images: [
      'images/productos/print-calendario-lunar-2027-1.jpg',
      'images/productos/print-calendario-lunar-2027-2.jpg',
      'images/productos/print-calendario-lunar-2027-3.jpg',
    ],
    description: `El print del calendario lunar 2027 con todas las fases del año en un diseño ilustrado, con marco blanco listo para colgar en tu espacio sagrado.`,
    features: [
      'Incluye marco blanco para colgar',
      'Cubierta de plástico HD',
      'Todas las fases lunares del año 2027',
      'Impresión de alta resolución en papel premium',
      'Diseño ilustrado exclusivo Lectora de Estrellas',
    ],
    specs: 'Print 20.2 × 25.35 cm · Marco blanco 8 × 10 pulgadas · Cubierta de plástico HD',
    shipping: true,
    shippingNote: 'Envío a todo el mundo',
  },

  'bundle-lunar-2027': {
    id: 'bundle-lunar-2027',
    name: 'Bundle Lunar 2027',
    category: 'agendas',
    price: 1500,
    originalPrice: 1750,
    badge: 'Nuevo',
    badgeType: 'new',
    sku: 'BUNDLELUNAR27',
    digital: false,
    images: [
      'images/productos/bundle-lunar-2027-1.jpg',
    ],
    description: `Agenda Lunar 2027 + Print Calendario Lunar 2027 + Calendario Mini de Escritorio Lunar 2027, con el Diario Lunar 2027 de regalo. Se vende desde la página de la Agenda Lunar 2027.`,
    features: [
      'Agenda Lunar 2027',
      'Print Calendario Lunar 2027 con marco',
      'Calendario Mini de Escritorio Lunar 2027',
      'Diario Lunar 2027 · Edición Limitada de regalo',
    ],
    shipping: true,
    shippingNote: 'Valor real $1,750 · Ahorras $250',
  },

  /* ── CUADERNOS DE TRABAJO ───────────────────────────── */

  'workbook-zodiac-elements-duo': {
    id: 'workbook-zodiac-elements-duo',
    name: 'Workbook Zodiac Elements Duo',
    category: 'cuadernos',
    price: 350,
    sku: 'WBZODIAC',
    digital: false,
    images: [
      'images/productos/workbook-zodiac-1.jpg',
      'images/productos/workbook-zodiac-2.jpg',
    ],
    description: `Explora los cuatro elementos a través de los signos zodiacales en este workbook de trabajo profundo. Una herramienta guiada para profundizar en tu autoconocimiento a través de la astrología práctica.`,
    features: [
      'Ejercicios guiados por elemento (fuego, tierra, aire, agua)',
      'Perfil astrológico de cada signo del zodíaco',
      'Espacio para reflexión y escritura intuitiva',
      'Papel de alta calidad 90g',
    ],
    specs: 'Tamaño A5 · Espiral dorado · Edición bilingüe',
    shipping: true,
    shippingNote: 'Envío a todo el mundo',
  },

  'workbook-emociones-ciclos': {
    id: 'workbook-emociones-ciclos',
    name: 'La Astrología de mis Emociones y Ciclos de Vida',
    category: 'cuadernos',
    price: 350,
    sku: 'WBEMOCIONES',
    digital: false,
    images: [
      'images/productos/emociones-ciclos-1.jpg',
      'images/productos/emociones-ciclos-2.jpg',
    ],
    description: `Aprende a usar la astrología para entender tus emociones y los ciclos de tu vida. Una guía práctica para conectar los tránsitos planetarios con tu mundo emocional y tus etapas de vida.`,
    features: [
      'Guía de emociones por signo y elemento',
      'Mapa de ciclos de vida astrológicos',
      'Ejercicios de reflexión emocional',
      'Disponible en inglés · Español próximamente',
    ],
    specs: 'Tamaño A5 · Espiral dorado · English version available',
    languageOptions: [
      { id: 'es', label: 'Español', available: false, note: 'Próximamente' },
      { id: 'en', label: 'English', available: true },
    ],
    shipping: true,
    shippingNote: 'Envío a todo el mundo',
  },

  /* ── LIBRETAS ───────────────────────────────────────── */

  'libretas': {
    id: 'libretas',
    name: 'Libretas Artesanales',
    category: 'libretas',
    price: 250, // base price, some at 200
    sku: 'LIBRETA',
    digital: false,
    images: [
      'images/productos/libreta-mistica-1.jpg',
      'images/productos/libreta-sol-luna-1.jpg',
      'images/productos/libreta-fases-1.jpg',
      'images/productos/libreta-as-above-1.jpg',
      'images/productos/libreta-power-1.jpg',
      'images/productos/libreta-musa-1.jpg',
    ],
    description: `Libretas artesanales creadas con intención y magia. Ideales para journaling intuitivo, diarios personales, grimorios de tus aprendizajes witchy, introspección y escritura emocional. Cada página es un espacio sagrado para conectar contigo y dejar que tu luz se exprese.`,
    features: [
      'Papel de alta calidad 90g sin ácido',
      'Tapas ilustradas con diseños exclusivos',
      'Espiral dorado resistente',
      'Formato A5 · 200 páginas pautadas',
    ],
    specs: 'Tamaño A5 · 200 páginas · Espiral dorado',
    designs: [
      { id: 'mistica', name: 'Libreta Mística', price: 250, image: 'images/productos/libreta-mistica-1.jpg', sku: 'LIB-MIST' },
      { id: 'sol-luna', name: 'Libreta Sol & Luna', price: 250, image: 'images/productos/libreta-sol-luna-1.jpg', sku: 'LIB-SOL' },
      { id: 'fases-lunares', name: 'Libreta Fases Lunares', price: 200, image: 'images/productos/libreta-fases-1.jpg', sku: 'LIB-FASES' },
      { id: 'as-above', name: 'Libreta As Above So Below', price: 250, image: 'images/productos/libreta-as-above-1.jpg', sku: 'LIB-ASABOVE' },
      { id: 'power-of-your-light', name: 'Libreta Power of Your Light', price: 250, image: 'images/productos/libreta-power-1.jpg', sku: 'LIB-POWER' },
      { id: 'musa-lunar', name: 'Libreta Musa Lunar', price: 200, image: 'images/productos/libreta-musa-1.jpg', sku: 'LIB-MUSA' },
    ],
    shipping: true,
    shippingNote: 'Envío a todo el mundo',
  },

  /* ── BUNDLES ────────────────────────────────────────── */

  'bundles': {
    id: 'bundles',
    name: 'Bundles',
    category: 'bundles',
    price: 570, // base price
    sku: 'BUNDLE',
    digital: false,
    images: [
      'images/productos/bundle-mistica-1.jpg',
      'images/productos/bundle-sol-luna-1.jpg',
    ],
    description: `Los bundles incluyen una libreta artesanal de tu diseño favorito más una mini libreta y un notepad de regalo. El kit perfecto para tu práctica de journaling y escritura intuitiva.`,
    features: [
      '1 Libreta artesanal A5 del diseño elegido',
      '1 Mini libreta de regalo',
      '1 Notepad de regalo',
      'Empaque especial para regalo',
    ],
    specs: 'Libreta A5 + Mini libreta + Notepad · Empaque regalo',
    designs: [
      { id: 'mistica', name: 'Bundle Mística', price: 570, image: 'images/productos/bundle-mistica-1.jpg', sku: 'BUN-MIST' },
      { id: 'sol-luna', name: 'Bundle Sol & Luna', price: 570, image: 'images/productos/bundle-sol-luna-1.jpg', sku: 'BUN-SOL' },
      { id: 'fases-lunares', name: 'Bundle Fases Lunares', price: 500, image: 'images/productos/bundle-fases-1.jpg', sku: 'BUN-FASES' },
      { id: 'as-above', name: 'Bundle As Above So Below', price: 570, image: 'images/productos/bundle-as-above-1.jpg', sku: 'BUN-ASABOVE' },
      { id: 'power-of-your-light', name: 'Bundle Power of Your Light', price: 570, image: 'images/productos/bundle-power-1.jpg', sku: 'BUN-POWER' },
      { id: 'musa-lunar', name: 'Bundle Musa Lunar', price: 500, image: 'images/productos/bundle-musa-1.jpg', sku: 'BUN-MUSA' },
    ],
    shipping: true,
    shippingNote: 'Envío a todo el mundo',
  },

  /* ── DIARIO ZODIACAL ────────────────────────────────── */

  'diario-zodiacal': {
    id: 'diario-zodiacal',
    name: 'Diario Zodiacal',
    category: 'libretas',
    price: 200,
    sku: 'DIARIOZOD',
    digital: false,
    images: [
      'images/productos/diario-zodiacal-aries.jpg',
      'images/productos/diario-zodiacal-tauro.jpg',
    ],
    description: `El Diario Zodiacal es tu compañero para explorar la energía de tu signo solar. Elige la portada de tu signo zodiacal — mismo interior, cada uno con la ilustración característica de su signo.`,
    features: [
      'Portada ilustrada con tu signo zodiacal',
      'Interior idéntico con páginas para journaling libre',
      'Papel de alta calidad 90g',
      'Espiral dorado',
    ],
    specs: 'Tamaño A5 · 200 páginas · Espiral dorado',
    signs: [
      { id: 'aries', name: 'Aries ♈', image: 'images/productos/diario-zodiacal-aries.jpg' },
      { id: 'tauro', name: 'Tauro ♉', image: 'images/productos/diario-zodiacal-tauro.jpg' },
      { id: 'geminis', name: 'Géminis ♊', image: 'images/productos/diario-zodiacal-geminis.jpg' },
      { id: 'cancer', name: 'Cáncer ♋', image: 'images/productos/diario-zodiacal-cancer.jpg' },
      { id: 'leo', name: 'Leo ♌', image: 'images/productos/diario-zodiacal-leo.jpg' },
      { id: 'virgo', name: 'Virgo ♍', image: 'images/productos/diario-zodiacal-virgo.jpg' },
      { id: 'libra', name: 'Libra ♎', image: 'images/productos/diario-zodiacal-libra.jpg' },
      { id: 'escorpio', name: 'Escorpio ♏', image: 'images/productos/diario-zodiacal-escorpio.jpg' },
      { id: 'sagitario', name: 'Sagitario ♐', image: 'images/productos/diario-zodiacal-sagitario.jpg' },
      { id: 'capricornio', name: 'Capricornio ♑', image: 'images/productos/diario-zodiacal-capricornio.jpg' },
      { id: 'acuario', name: 'Acuario ♒', image: 'images/productos/diario-zodiacal-acuario.jpg' },
      { id: 'piscis', name: 'Piscis ♓', image: 'images/productos/diario-zodiacal-piscis.jpg' },
    ],
    shipping: true,
    shippingNote: 'Envío a todo el mundo',
  },

  /* ── PRINTS ─────────────────────────────────────────── */

  'print-carta-astral': {
    id: 'print-carta-astral',
    name: 'Print Carta Astral',
    category: 'prints',
    price: 650,
    sku: 'PRINTCARTA',
    digital: false,
    images: [
      'images/productos/print-carta-astral-normal.jpg',
    ],
    description: `Tu carta astral única, ilustrada a mano y enmarcada. Diseño clásico con todos los planetas, casas y aspectos de tu carta natal, con presentación premium lista para colgar.`,
    features: [
      'Diseño único basado en tus datos de nacimiento exactos',
      'Impresión de alta resolución en papel premium',
      'Enmarcada lista para colgar',
      'Incluye datos de planetas, casas y aspectos',
      'Tiempo de producción: 5-7 días hábiles',
    ],
    specs: '30×40 cm enmarcada · Papel 250g · Marco incluido',
    requiresForm: true,
    formFields: [
      { id: 'nombre', label: 'Nombre', type: 'text', required: true },
      { id: 'apellido', label: 'Apellido', type: 'text', required: true },
      { id: 'dia', label: 'Día de nacimiento', type: 'number', min: 1, max: 31, required: true },
      { id: 'mes', label: 'Mes de nacimiento', type: 'select', required: true,
        options: ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'] },
      { id: 'anio', label: 'Año de nacimiento', type: 'number', min: 1920, max: 2010, required: true },
      { id: 'hora', label: 'Hora de nacimiento', type: 'time', required: true },
      { id: 'ampm', label: 'AM / PM', type: 'select', required: true, options: ['AM', 'PM'] },
      { id: 'lugar', label: 'Lugar de nacimiento', type: 'text', placeholder: 'Ciudad, País', required: true },
    ],
    shipping: true,
    shippingNote: 'Envío a todo el mundo — producción 5-7 días hábiles',
  },

  'print-carta-astral-infantil': {
    id: 'print-carta-astral-infantil',
    name: 'Print Carta Astral Infantil',
    category: 'prints',
    price: 650,
    sku: 'PRINTCARTAINF',
    digital: false,
    images: [
      'images/productos/print-carta-astral-infantil.jpg',
    ],
    description: `La carta astral de tu bebé o niñ@ en un diseño ilustrado especial. Perfecta como regalo de nacimiento o cumpleaños. Elige el color de fondo, ingresa los datos de nacimiento y recibe un print único hecho a mano.`,
    features: [
      'Diseño ilustrado infantil exclusivo',
      '5 colores de fondo disponibles: azul, rosa, lila, amarillo, verde',
      'Diseño único basado en los datos de nacimiento',
      'Impresión de alta resolución en papel premium',
      'Enmarcada lista para colgar',
      'Tiempo de producción: 5-7 días hábiles',
    ],
    specs: '30×40 cm enmarcada · Papel 250g · Marco incluido',
    requiresForm: true,
    colorOptions: [
      { id: 'azul',     name: 'Azul',     hex: '#7BB8E8' },
      { id: 'rosa',     name: 'Rosa',     hex: '#F0A8C0' },
      { id: 'lila',     name: 'Lila',     hex: '#C4A0D4' },
      { id: 'amarillo', name: 'Amarillo', hex: '#F5D87A' },
      { id: 'verde',    name: 'Verde',    hex: '#8ECFA0' },
    ],
    formFields: [
      { id: 'nombre', label: 'Nombre', type: 'text', required: true },
      { id: 'apellido', label: 'Apellido', type: 'text', required: true },
      { id: 'dia', label: 'Día de nacimiento', type: 'number', min: 1, max: 31, required: true },
      { id: 'mes', label: 'Mes de nacimiento', type: 'select', required: true,
        options: ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'] },
      { id: 'anio', label: 'Año de nacimiento', type: 'number', min: 1920, max: 2030, required: true },
      { id: 'hora', label: 'Hora de nacimiento', type: 'time', required: true },
      { id: 'ampm', label: 'AM / PM', type: 'select', required: true, options: ['AM', 'PM'] },
      { id: 'lugar', label: 'Lugar de nacimiento', type: 'text', placeholder: 'Ciudad, País', required: true },
    ],
    shipping: true,
    shippingNote: 'Envío a todo el mundo — producción 5-7 días hábiles',
  },

  /* ── DIGITALES ──────────────────────────────────────── */

  'agenda-lunar-2026-digital': {
    id: 'agenda-lunar-2026-digital',
    name: 'Agenda Lunar 2026 Digital Interactiva',
    category: 'digitales',
    price: 299,
    badge: 'Digital',
    badgeType: 'digital',
    sku: 'AGENDADIGITAL26',
    digital: true,
    images: [
      'images/productos/agenda-digital-1.jpg',
      'images/productos/agenda-digital-2.jpg',
    ],
    description: `La versión digital e interactiva de la Agenda Lunar 2026. Descárgala en PDF y úsala en tu tablet o dispositivo favorito con todos los hipervínculos y elementos interactivos funcionales.`,
    features: [
      'PDF interactivo con hipervínculos internos',
      'Compatible con GoodNotes, Notability y cualquier app de PDF',
      'Fases lunares y eventos astrológicos 2026',
      'Descarga inmediata al comprar',
      'Acceso permanente al archivo',
    ],
    specs: 'Formato PDF · Descarga digital · Sin envío físico',
    shipping: false,
    downloadNote: 'Recibes el link de descarga en tu email al confirmar el pago',
    downloadUrl: 'https://drive.google.com/file/d/19-dxPsVDaT1ON00t10NnjZi8yBd3dKW5/view?usp=share_link',
  },

  'calendario-astrologico-digital-2026': {
    id: 'calendario-astrologico-digital-2026',
    name: 'Calendario Astrológico Digital 2026',
    category: 'digitales',
    price: 199,
    badge: 'Digital',
    badgeType: 'digital',
    sku: 'CALASTRODIGITAL26',
    digital: true,
    images: [
      'images/productos/calendario-astro-digital-1.jpg',
    ],
    description: `El calendario astrológico 2026 completo en formato digital. Todos los tránsitos, retrógrados, lunas llenas y nuevas, temporadas zodiacales y eventos cósmicos del año.`,
    features: [
      'Todos los eventos astrológicos 2026',
      'Fases lunares y eclipses',
      'Retrógrados planetarios',
      'Formato PDF de alta resolución',
      'Descarga inmediata al comprar',
    ],
    specs: 'Formato PDF · Descarga digital · Sin envío físico',
    shipping: false,
    downloadNote: 'Recibes el link de descarga en tu email al confirmar el pago',
    downloadUrl: 'https://drive.google.com/file/d/1DiKupYBO9yw-n1rbFbernhOTc312SMsf/view?usp=share_link',
  },
  'calendario-astrologico-digital-2027': {
    id: 'calendario-astrologico-digital-2027',
    name: 'Calendario Astrológico Digital 2027',
    category: 'digitales',
    price: 350,
    badge: 'Digital',
    badgeType: 'digital',
    sku: 'CALASTRODIGITAL27',
    digital: true,
    images: [
      'images/productos/calendario-astro-digital-2027-1.jpg',
      'images/productos/calendario-astro-digital-2027-2.jpg',
      'images/productos/calendario-astro-digital-2027-3.jpg',
    ],
    description: `El calendario astrológico 2027 completo en formato digital. Todos los tránsitos, retrógrados, lunas llenas y nuevas, temporadas zodiacales y eventos cósmicos del año. Incluido con la Agenda Lunar 2027.`,
    features: [
      'Todos los eventos astrológicos 2027',
      'Fases lunares y eclipses',
      'Retrógrados planetarios',
      'Archivo .ics para Google Calendar, iCal y Outlook',
      'Descarga inmediata al comprar',
    ],
    specs: 'Archivo .ics · Descarga digital · Sin envío físico',
    shipping: false,
    downloadNote: 'Recibes el link de descarga en tu email al confirmar el pago',
    downloadUrl: 'https://drive.google.com/drive/folders/11ttCZ9WLmgv0fJI_Zv73w2ZnLBq7s6HB?usp=share_link',
  },
  /* ── EVENTOS & TALLERES ─────────────────────────────── */

  'taller-libreta-magica': {
    id: 'taller-libreta-magica',
    name: 'Taller Libreta Mágica',
    category: 'eventos',
    price: 1200,
    sku: 'TALLERLIBRETA',
    digital: true,
    shipping: false,
    images: [
      'images/eventos/taller-libreta-magica-2026.jpg',
    ],
    description: `Taller presencial para crear tu propia libreta artesanal y comenzar tu journaling intuitivo usando cartas. Sábado 4 de julio de 2026, 10:00 am – 1:00 pm en La Mano Oculta Café (SPGG, Monterrey). Cupo limitado a 6 personas.`,
  },
};

// Category labels for display
const CATEGORIES = {
  agendas:   { label: 'Agendas & Calendarios', icon: '🌙' },
  cuadernos: { label: 'Cuadernos de trabajo',  icon: '📓' },
  libretas:  { label: 'Libretas & Bundles',     icon: '✨' },
  bundles:   { label: 'Bundles',                icon: '🎁' },
  prints:    { label: 'Prints',                 icon: '🖼️' },
  digitales: { label: 'Productos digitales',    icon: '💫' },
};

window.PRODUCTS = PRODUCTS;
window.CATEGORIES = CATEGORIES;
