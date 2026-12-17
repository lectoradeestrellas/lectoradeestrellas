/* ============================================================
   LECTORA DE ESTRELLAS — Shared Product Page Logic
   ============================================================ */

let qty = 1;
let currentImages = [];
let currentImgIndex = 0;
let reviewRating = 0;
let CURRENT_PRODUCT = null;

// ── Gallery ───────────────────────────────────────────────
function initGallery(images) {
  currentImages = images;
  currentImgIndex = 0;
  renderThumbs();
  setMainImage(images[0], 0);
}

function renderThumbs() {
  const container = document.getElementById('gallery-thumbs');
  if (!container) return;
  container.innerHTML = currentImages.map((src, i) => `
    <div class="gallery-thumb ${i === 0 ? 'active' : ''}" onclick="setMainImage('${src}', ${i})">
      <img src="${src}" alt="" loading="lazy" onerror="this.src='images/placeholder.svg'">
    </div>`).join('');
}

function setMainImage(src, index) {
  currentImgIndex = index;
  const img = document.getElementById('main-img');
  if (!img) return;
  img.style.opacity = '0.4';
  setTimeout(() => { img.src = src; img.style.opacity = '1'; img.style.transition = 'opacity 0.2s'; }, 120);
  document.querySelectorAll('.gallery-thumb').forEach((t, i) => {
    t.classList.toggle('active', i === index);
  });
  // Update zoom
  const zoomImg = document.getElementById('zoom-img');
  if (zoomImg) zoomImg.src = src;
}

function prevImg() {
  const next = (currentImgIndex - 1 + currentImages.length) % currentImages.length;
  setMainImage(currentImages[next], next);
}

function nextImg() {
  const next = (currentImgIndex + 1) % currentImages.length;
  setMainImage(currentImages[next], next);
}

function openZoom() {
  document.getElementById('zoom-overlay')?.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeZoom() {
  document.getElementById('zoom-overlay')?.classList.remove('active');
  document.body.style.overflow = '';
  // Si se abrió una foto de reseña, regresa el zoom a la imagen de la galería
  const zoomImg = document.getElementById('zoom-img');
  if (zoomImg && currentImages[currentImgIndex]) zoomImg.src = currentImages[currentImgIndex];
}

function openReviewPhoto(src) {
  const zoomImg = document.getElementById('zoom-img');
  if (zoomImg) zoomImg.src = src;
  openZoom();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeZoom();
  if (e.key === 'ArrowLeft') prevImg();
  if (e.key === 'ArrowRight') nextImg();
});

// ── Quantity ──────────────────────────────────────────────
function changeQty(delta) {
  qty = Math.max(1, Math.min(10, qty + delta));
  const el = document.getElementById('qty-display');
  if (el) el.textContent = qty;
}

// ── Add to Cart (simple product) ─────────────────────────
function addToCart() {
  if (!CURRENT_PRODUCT) return;
  for (let i = 0; i < qty; i++) {
    Cart.add({
      id: CURRENT_PRODUCT.id,
      name: CURRENT_PRODUCT.name,
      price: CURRENT_PRODUCT.price,
      image: currentImages[0] || 'images/placeholder.svg',
      sku: CURRENT_PRODUCT.sku || '',
    });
  }
  flashAddBtn();
}

function flashAddBtn() {
  const btn = document.getElementById('add-btn');
  if (!btn) return;
  const original = btn.innerHTML;
  btn.innerHTML = '✦ Agregado al carrito';
  btn.classList.add('added');
  setTimeout(() => { btn.innerHTML = original; btn.classList.remove('added'); }, 2500);
}

// ── Accordion ─────────────────────────────────────────────
function toggleDetail(btn) {
  btn.classList.toggle('open');
  btn.nextElementSibling?.classList.toggle('open');
}

// ── Reviews ───────────────────────────────────────────────
// Las reseñas nuevas no se publican solas: se envían a Andrea (correo + pestaña
// "Reseñas" de Google Sheets) y ella decide cuáles se agregan como featuredReviews.
let REVIEW_PRODUCT_NAME = '';

function renderReviews(reviewsKey, productName) {
  const section = document.getElementById('reviews-section');
  if (!section) return;
  REVIEW_PRODUCT_NAME = (CURRENT_PRODUCT && CURRENT_PRODUCT.name) || productName || document.title.split(/[—|–]/)[0].trim();

  // Reseñas fijas (escritas en el HTML de la página vía PRODUCT_DATA.featuredReviews)
  const featured = (CURRENT_PRODUCT && CURRENT_PRODUCT.featuredReviews) || [];
  const all = featured;
  const avg = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0;
  const avgDisplay = avg.toFixed(1);
  const fullStars = Math.round(avg);

  const featuredHtml = featured.length ? `
    <div class="reviews-grid">
      ${featured.map((r, i) => `
        <figure class="review-card review-card--featured${i >= FEATURED_VISIBLE ? ' review-card--extra' : ''}">
          <div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
          ${r.title ? `<h3 class="review-title">${r.title}</h3>` : ''}
          <blockquote class="review-quote">“${r.text}”</blockquote>
          ${r.image ? `<button type="button" class="review-photo" onclick="openReviewPhoto('${r.image}')" aria-label="Ver foto de ${r.name}"><img src="${r.image}" alt="Foto de ${r.name}" loading="lazy"></button>` : ''}
          <figcaption class="review-footer">
            <div class="reviewer-avatar">${r.initials || r.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}</div>
            <div>
              <div class="reviewer-name">${r.name}</div>
              ${r.tag ? `<div class="review-date">${r.tag}</div>` : ''}
            </div>
          </figcaption>
        </figure>`).join('')}
    </div>
    ${featured.length > FEATURED_VISIBLE ? `
    <div class="reviews-more">
      <button type="button" class="btn btn-ghost" onclick="toggleMoreReviews(this)" aria-expanded="false">Ver más reseñas (${featured.length - FEATURED_VISIBLE})</button>
    </div>` : ''}` : '';

  section.innerHTML = `
    <div class="reviews-header">
      <div>
        <h2>Reseñas</h2>
        <div class="rating-summary">
          <span class="stars">${'★'.repeat(fullStars)}${'☆'.repeat(5 - fullStars)}</span>
          <span class="rating-num">${all.length > 0 ? avgDisplay + ' · ' : ''}${all.length} reseña${all.length !== 1 ? 's' : ''}</span>
        </div>
      </div>
    </div>

    ${featuredHtml}

    ${featured.length ? '' : `<p style="color:var(--ink-soft);font-size:0.95rem;margin-bottom:1.5rem">Aún no hay reseñas. ¡Sé la primera en compartir tu experiencia! ✦</p>`}

    <div class="write-review" id="write-review">
      <h3>Deja tu reseña ✦</h3>
      <p class="subtitle">¿Ya tienes tu producto? Comparte tu experiencia.</p>

      <div class="star-selector" id="star-selector">
        <span data-val="1">★</span><span data-val="2">★</span>
        <span data-val="3">★</span><span data-val="4">★</span><span data-val="5">★</span>
      </div>

      <div class="form-row">
        <div class="form-field">
          <label class="form-label">Nombre</label>
          <input class="form-input" type="text" id="reviewer-name" placeholder="Tu nombre">
        </div>
        <div class="form-field">
          <label class="form-label">Email (no se publica)</label>
          <input class="form-input" type="email" id="reviewer-email" placeholder="tu@email.com">
        </div>
      </div>

      <textarea class="review-textarea" id="review-text" placeholder="Cuéntanos tu experiencia..."></textarea>
      <input type="text" id="review-website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">

      <button class="btn btn-primary" id="review-submit" onclick="submitReview()">Enviar reseña ✦</button>
    </div>`;

  // Init star selector
  initStarSelector();

  // Link directo al formulario (p. ej. desde el correo que pide reseñas)
  if (location.hash === '#write-review') {
    setTimeout(() => document.getElementById('write-review')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400);
  }
}

// Cuántas reseñas fijas se muestran antes del botón "Ver más reseñas"
const FEATURED_VISIBLE = 6;

function toggleMoreReviews(btn) {
  const grid = document.querySelector('#reviews-section .reviews-grid');
  if (!grid) return;
  const expanded = grid.classList.toggle('is-expanded');
  btn.setAttribute('aria-expanded', expanded);
  const hidden = grid.querySelectorAll('.review-card--extra').length;
  btn.textContent = expanded ? 'Ver menos reseñas' : `Ver más reseñas (${hidden})`;
  if (!expanded) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function initStarSelector() {
  reviewRating = 0;
  document.querySelectorAll('#star-selector span').forEach(star => {
    star.addEventListener('mouseenter', () => {
      const val = parseInt(star.dataset.val);
      document.querySelectorAll('#star-selector span').forEach((s, i) => s.classList.toggle('lit', i < val));
    });
    star.addEventListener('click', () => {
      reviewRating = parseInt(star.dataset.val);
      document.querySelectorAll('#star-selector span').forEach((s, i) => s.classList.toggle('lit', i < reviewRating));
    });
  });
  document.getElementById('star-selector')?.addEventListener('mouseleave', () => {
    document.querySelectorAll('#star-selector span').forEach((s, i) => s.classList.toggle('lit', i < reviewRating));
  });
}

async function submitReview(variantLabel) {
  const name = document.getElementById('reviewer-name')?.value.trim();
  const email = document.getElementById('reviewer-email')?.value.trim() || '';
  const text = document.getElementById('review-text')?.value.trim();

  if (!name || !text || !reviewRating) {
    alert('Por favor completa tu nombre, calificación y reseña.');
    return;
  }

  const btn = document.getElementById('review-submit');
  if (btn) { btn.disabled = true; btn.textContent = 'Enviando...'; }

  try {
    const res = await fetch('/.netlify/functions/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        producto: REVIEW_PRODUCT_NAME,
        nombre: name,
        email,
        calificacion: reviewRating,
        texto: text,
        variante: typeof variantLabel === 'string' ? variantLabel : '',
        pagina: location.pathname,
        website: document.getElementById('review-website')?.value || '',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'No se pudo enviar');

    const box = document.getElementById('write-review');
    if (box) box.innerHTML = `
      <h3>¡Gracias, ${name.replace(/[<>&"]/g, '')}! ✦</h3>
      <p class="subtitle" style="margin-bottom:0">Recibí tu reseña con mucho cariño. La revisaré y la publicaré pronto en esta página 🌙</p>`;
  } catch (err) {
    alert(`No se pudo enviar tu reseña: ${err.message}. Intenta de nuevo en un momento.`);
    if (btn) { btn.disabled = false; btn.textContent = 'Enviar reseña ✦'; }
  }
}

// ── Init (simple product, no variants) ───────────────────
function initProductPage(data) {
  CURRENT_PRODUCT = data;
  document.addEventListener('DOMContentLoaded', () => {
    if (window.ldeTrack) window.ldeTrack('view_item', [{ id: data.id, name: data.name, price: data.price }]);
    initGallery(data.images || [data.image]);
    renderReviews(data.reviewsKey, data.name);
  });
}
