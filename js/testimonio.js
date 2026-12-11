/* ============================================================
   LECTORA DE ESTRELLAS — Formulario "Deja tu testimonio" (sesiones)
   Se agrega debajo de .testimonials-grid en sesiones.html y en/sesiones.html.
   No publica nada: envía el testimonio a Andrea (correo + pestaña "Reseñas"
   de Google Sheets) mediante /.netlify/functions/review.
   Link directo para abrir el formulario: sesiones.html#testimonio
   ============================================================ */
(function () {
  const EN = (document.documentElement.lang || '').startsWith('en');

  // value = nombre en español (así le llega a Andrea), label = lo que ve la clienta
  const SESIONES = [
    ['Lecturas', 'Readings', [
      ['Lectura Natal', 'Natal Reading'],
      ['Lectura Kármica', 'Karmic Reading'],
      ['Ciclo Anual', 'Annual Cycle'],
      ['Momento Actual', 'Current Moment'],
      ['Encrucijada', 'Crossroads'],
      ['Símbolos', 'Symbols'],
    ]],
    ['Oráculo', 'Oracle', [
      ['Tirada Express', 'Tirada Express'],
      ['Guía del Alma', 'Soul Guide'],
      ['Tirada de Camino', 'Path Reading'],
      ['Guía del Año', 'Year Guide'],
      ['Tirada Anual 2027', 'Tirada Anual 2027'],
      ['Tiradas Estacionales', 'Seasonal Readings'],
      ['Tiradas Zodiacales', 'Zodiac Readings'],
    ]],
  ];

  const T = EN ? {
    cta: 'Share your experience ✦',
    ctaSub: 'Did you have a reading with me? I would love to hear how it went.',
    title: 'Share your experience ✦',
    sub: 'Your words help others find their way here.',
    rating: 'Rating', name: 'Name', namePh: 'Your name',
    email: 'Email (not published)', session: 'Which reading did you have?', choose: 'Choose...', other: 'Other',
    text: 'Your experience', textPh: 'Tell me about your reading...',
    send: 'Send ✦', sending: 'Sending...',
    missing: 'Please add your name, rating and experience.',
    thanksTitle: (n) => `Thank you, ${n}! ✦`,
    thanks: 'I received your words with so much love. I will add them to this page soon 🌙',
    close: 'Close', error: 'Could not send it', retry: 'Please try again in a moment.',
  } : {
    cta: 'Deja tu testimonio ✦',
    ctaSub: '¿Ya tuviste una lectura conmigo? Me encantaría saber cómo te fue.',
    title: 'Deja tu testimonio ✦',
    sub: 'Tus palabras ayudan a que otras personas encuentren su camino hasta aquí.',
    rating: 'Calificación', name: 'Nombre', namePh: 'Tu nombre',
    email: 'Email (no se publica)', session: '¿Qué lectura tomaste?', choose: 'Selecciona...', other: 'Otra',
    text: 'Tu experiencia', textPh: 'Cuéntame cómo te fue con tu lectura...',
    send: 'Enviar testimonio ✦', sending: 'Enviando...',
    missing: 'Por favor completa tu nombre, calificación y testimonio.',
    thanksTitle: (n) => `¡Gracias, ${n}! ✦`,
    thanks: 'Recibí tus palabras con mucho cariño. Las agregaré a esta página muy pronto 🌙',
    close: 'Cerrar', error: 'No se pudo enviar', retry: 'Intenta de nuevo en un momento.',
  };

  const css = `
    .tst-cta { text-align:center; margin-top:2.25rem; }
    .tst-cta p { font-size:0.95rem; color:var(--ink-soft); margin-bottom:0.9rem; }
    .tst-overlay { display:none; position:fixed; inset:0; z-index:600; background:rgba(21,13,30,0.6); backdrop-filter:blur(4px); align-items:center; justify-content:center; padding:1rem; }
    .tst-overlay.open { display:flex; }
    .tst-box { background:var(--parchment); border-radius:var(--radius-lg); padding:2rem 2rem 1.75rem; max-width:500px; width:100%; max-height:92vh; overflow-y:auto; position:relative; box-shadow:var(--shadow-lg); }
    .tst-close { position:absolute; top:0.9rem; right:1.1rem; font-size:1.5rem; line-height:1; color:var(--ink-soft); background:none; border:none; cursor:pointer; }
    .tst-box h3 { font-size:1.35rem; margin-bottom:0.3rem; color:var(--ink); }
    .tst-sub { font-size:0.9rem; color:var(--ink-soft); line-height:1.55; margin-bottom:1.1rem; }
    .tst-field { display:flex; flex-direction:column; gap:0.3rem; margin-bottom:0.8rem; }
    .tst-label { font-family:var(--font-ui); font-size:0.72rem; font-weight:500; color:var(--ink-soft); }
    .tst-input { padding:0.65rem 0.875rem; border:1.5px solid rgba(155,122,158,0.25); border-radius:var(--radius-sm); font-family:var(--font-ui); font-size:0.9rem; color:var(--ink); background:white; outline:none; width:100%; }
    .tst-input:focus { border-color:var(--plum); }
    textarea.tst-input { min-height:120px; resize:vertical; font-family:var(--font-body); font-size:1rem; line-height:1.55; }
    .tst-row { display:grid; grid-template-columns:1fr 1fr; gap:0.75rem; }
    .tst-stars { display:flex; gap:0.25rem; font-size:1.7rem; color:rgba(155,122,158,0.3); cursor:pointer; user-select:none; }
    .tst-stars span.lit { color:var(--gold); }
    .tst-hp { position:absolute; left:-9999px; width:1px; height:1px; opacity:0; }
    .tst-send { width:100%; margin-top:0.4rem; justify-content:center; }
    .tst-done { text-align:center; padding:1rem 0 0.5rem; }
    .tst-done h3 { margin-bottom:0.6rem; }
    @media (max-width:560px) { .tst-row { grid-template-columns:1fr; } .tst-box { padding:1.75rem 1.25rem 1.5rem; } }
  `;

  const opciones = SESIONES.map(([gEs, gEn, items]) =>
    `<optgroup label="${EN ? gEn : gEs}">${items.map(([es, en]) => `<option value="${es}">${EN ? en : es}</option>`).join('')}</optgroup>`
  ).join('') + `<option value="Otra">${T.other}</option>`;

  function init() {
    const grid = document.querySelector('.testimonials-grid');
    if (!grid) return;

    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    const cta = document.createElement('div');
    cta.className = 'tst-cta';
    cta.innerHTML = `<p>${T.ctaSub}</p><button type="button" class="btn btn-primary" id="tst-open">${T.cta}</button>`;
    grid.after(cta);

    const overlay = document.createElement('div');
    overlay.className = 'tst-overlay';
    overlay.id = 'testimonio';
    overlay.innerHTML = `
      <div class="tst-box" role="dialog" aria-modal="true" aria-labelledby="tst-title">
        <button type="button" class="tst-close" aria-label="${T.close}">×</button>
        <div id="tst-body">
          <h3 id="tst-title">${T.title}</h3>
          <p class="tst-sub">${T.sub}</p>
          <div class="tst-field">
            <span class="tst-label">${T.rating}</span>
            <div class="tst-stars" id="tst-stars">${[1, 2, 3, 4, 5].map(n => `<span data-val="${n}" role="button" aria-label="${n}">★</span>`).join('')}</div>
          </div>
          <div class="tst-row">
            <label class="tst-field"><span class="tst-label">${T.name}</span><input class="tst-input" id="tst-name" type="text" placeholder="${T.namePh}" maxlength="80"></label>
            <label class="tst-field"><span class="tst-label">${T.email}</span><input class="tst-input" id="tst-email" type="email" placeholder="tu@email.com" maxlength="160"></label>
          </div>
          <label class="tst-field"><span class="tst-label">${T.session}</span><select class="tst-input" id="tst-session"><option value="">${T.choose}</option>${opciones}</select></label>
          <label class="tst-field"><span class="tst-label">${T.text}</span><textarea class="tst-input" id="tst-text" placeholder="${T.textPh}" maxlength="3000"></textarea></label>
          <input type="text" class="tst-hp" id="tst-website" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button type="button" class="btn btn-primary tst-send" id="tst-send">${T.send}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    let rating = 0;
    const stars = overlay.querySelectorAll('#tst-stars span');
    const paint = (v) => stars.forEach((s, i) => s.classList.toggle('lit', i < v));
    stars.forEach(s => {
      s.addEventListener('mouseenter', () => paint(+s.dataset.val));
      s.addEventListener('click', () => { rating = +s.dataset.val; paint(rating); });
    });
    overlay.querySelector('#tst-stars').addEventListener('mouseleave', () => paint(rating));

    const open = () => { overlay.classList.add('open'); document.body.style.overflow = 'hidden'; };
    const close = () => { overlay.classList.remove('open'); document.body.style.overflow = ''; };
    document.getElementById('tst-open').addEventListener('click', open);
    overlay.querySelector('.tst-close').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlay.classList.contains('open')) close(); });

    document.getElementById('tst-send').addEventListener('click', async () => {
      const name = document.getElementById('tst-name').value.trim();
      const email = document.getElementById('tst-email').value.trim();
      const session = document.getElementById('tst-session').value;
      const text = document.getElementById('tst-text').value.trim();
      if (!name || !text || !rating) { alert(T.missing); return; }

      const btn = document.getElementById('tst-send');
      btn.disabled = true; btn.textContent = T.sending;
      try {
        const res = await fetch('/.netlify/functions/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            producto: session ? `Sesión · ${session}` : 'Sesión',
            nombre: name,
            email,
            calificacion: rating,
            texto: text,
            variante: EN ? 'Página en inglés' : '',
            pagina: location.pathname,
            website: document.getElementById('tst-website').value,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || T.error);
        document.getElementById('tst-body').innerHTML = `
          <div class="tst-done">
            <h3>${T.thanksTitle(name.replace(/[<>&"]/g, ''))}</h3>
            <p class="tst-sub">${T.thanks}</p>
            <button type="button" class="btn btn-ghost" id="tst-ok">${T.close}</button>
          </div>`;
        document.getElementById('tst-ok').addEventListener('click', close);
        cta.innerHTML = `<p>${T.thanks}</p>`;
      } catch (err) {
        alert(`${T.error}: ${err.message}. ${T.retry}`);
        btn.disabled = false; btn.textContent = T.send;
      }
    });

    // Link directo desde el correo de la lectura: sesiones.html#testimonio
    if (location.hash === '#testimonio') {
      cta.scrollIntoView({ block: 'center' });
      open();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
