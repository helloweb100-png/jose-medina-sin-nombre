/* ==========================================================
   TransPort Medina · «Hoja de llamado»
   JS vanilla, sin dependencias. Todo es mejora progresiva:
   si algo falla, el contenido ya es visible por CSS.
   ========================================================== */

// Único lugar donde vive el número de WhatsApp (formato internacional sin "+").
const WHATSAPP_NUMERO = "525522640458";

(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cssTimeline = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));
  let vw = window.innerWidth, vh = window.innerHeight;

  /* ---------- Cargador: listo en ≤ 1.8 s, se retira a 2.35 s ---------- */
  setTimeout(() => root.classList.add('is-ready'), reduce ? 500 : 1800);
  setTimeout(() => { const l = $('#loader'); if (l) l.style.display = 'none'; }, reduce ? 800 : 2450);

  try {

  /* ---------- WhatsApp ---------- */
  const waURL = (msg) => `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;
  if (!WHATSAPP_NUMERO) {
    root.classList.add('no-wa');
    const nw = $('#noWa'); if (nw) nw.hidden = false;
  } else {
    $$('[data-wa]').forEach((a) => {
      a.href = waURL(a.dataset.msg || 'Hola, quiero cotizar transporte para mi producción.');
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ---------- Navegación ---------- */
  const nav = $('#nav');
  const burger = $('#burger');
  const menu = $('#menu');
  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.setAttribute('aria-hidden', String(!open));
  };
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  const navLinks = $$('.nav__links a[href^="#"]:not(.btn)');
  const navTargets = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);

  /* ---------- Reveal general + respaldo por geometría ---------- */
  const revealEls = $$('.reveal');
  const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const end = parseInt(el.dataset.count, 10);
    if (reduce || isNaN(end)) { el.textContent = end; return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = clamp((now - t0) / 1400);
      el.textContent = Math.round(end * easeOutExpo(p));
      if (p < 1) requestAnimationFrame(step); else el.textContent = end;
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  }
  function doReveal(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    if (el.matches('[data-count]')) countUp(el);
    $$('[data-count]', el).forEach(countUp);
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { doReveal(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  }
  function geoReveal() {
    revealEls.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) doReveal(el);
    });
  }

  /* ---------- Manifiesto: palabras que se encienden ---------- */
  const mfText = $('#mfText');
  let mfWords = [];
  if (mfText) {
    const frag = document.createDocumentFragment();
    Array.from(mfText.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span');
          s.className = 'mf-w'; s.textContent = tok;
          frag.appendChild(s); mfWords.push(s);
        });
      } else {
        n.classList.add('mf-w'); frag.appendChild(n); mfWords.push(n);
      }
    });
    mfText.textContent = '';
    mfText.appendChild(frag);
    mfText.classList.add('mf-on');
  }
  function updateMf() {
    if (!mfWords.length) return;
    const r = mfText.getBoundingClientRect();
    const start = vh * 0.85, end = vh * 0.5;
    const p = reduce ? 1 : clamp((start - r.top) / (start - end + r.height));
    const n = mfWords.length;
    mfWords.forEach((w, i) => {
      const lit = clamp((p * (n + 6) - i) / 6);
      w.style.opacity = (0.16 + 0.84 * lit).toFixed(3);
    });
  }

  /* ---------- Flota: scroll horizontal fijado / carrusel ---------- */
  const flota = $('#flota');
  const flotaWrap = $('#flotaWrap');
  const track = $('#flotaTrack');
  const cards = $$('.fcard');
  const fBar = $('#flotaBar');
  const fCount = $('#flotaCount');
  let pinFlota = false, maxX = 0;
  const pad2 = (n) => String(n).padStart(2, '0');
  function layoutFlota() {
    const want = vw >= 900 && !reduce;
    if (want) {
      flota.classList.add('pin');
      track.style.transform = '';
      maxX = Math.max(0, track.scrollWidth - vw);
      flotaWrap.style.setProperty('--pinH', (maxX + vh) + 'px');
      pinFlota = true;
    } else {
      flota.classList.remove('pin');
      flotaWrap.style.removeProperty('--pinH');
      track.style.transform = '';
      cards.forEach((c) => c.style.removeProperty('--par'));
      pinFlota = false;
    }
  }
  function updateFlota() {
    if (pinFlota) {
      const r = flotaWrap.getBoundingClientRect();
      const total = Math.max(1, flotaWrap.offsetHeight - vh);
      const p = clamp(-r.top / total);
      track.style.transform = `translate3d(${(-p * maxX).toFixed(1)}px,0,0)`;
      cards.forEach((c) => {
        const cx = c.offsetLeft - p * maxX + c.offsetWidth / 2;
        const off = clamp((cx - vw / 2) / vw, -1, 1);
        c.style.setProperty('--par', (-off * 6).toFixed(2) + '%');
      });
      fBar.style.transform = `scaleX(${Math.max(0.04, p).toFixed(3)})`;
      fCount.textContent = `${pad2(Math.round(p * (cards.length - 1)) + 1)} / ${pad2(cards.length)}`;
    }
  }
  track.addEventListener('scroll', () => {
    if (pinFlota) return;
    const max = track.scrollWidth - track.clientWidth;
    const p = max > 0 ? clamp(track.scrollLeft / max) : 0;
    fBar.style.transform = `scaleX(${Math.max(0.04, p).toFixed(3)})`;
    fCount.textContent = `${pad2(Math.round(p * (cards.length - 1)) + 1)} / ${pad2(cards.length)}`;
  }, { passive: true });
  if (finePointer && !reduce) {
    cards.forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', (px * 100) + '%');
        c.style.setProperty('--my', (py * 100) + '%');
        c.style.transform = `perspective(900px) rotateX(${((0.5 - py) * 10).toFixed(2)}deg) rotateY(${((px - 0.5) * 10).toFixed(2)}deg)`;
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  }

  /* ---------- Áreas: miniatura flotante ---------- */
  const tf = $('#thumbFloat');
  if (tf && finePointer) {
    const tfImg = $('img', tf);
    let tx = 0, ty = 0, cx = 0, cy = 0, running = false;
    const loop = () => {
      cx = lerp(cx, tx, 0.16); cy = lerp(cy, ty, 0.16);
      tf.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) scale(${tf.classList.contains('on') ? 1 : 0.85})`;
      if (running) requestAnimationFrame(loop);
    };
    $$('.arow').forEach((row) => {
      row.addEventListener('mouseenter', (e) => {
        if (vw < 900) return;
        tfImg.src = row.dataset.thumb;
        tx = cx = e.clientX + 24; ty = cy = e.clientY - 75;
        tf.classList.add('on');
        if (!running) { running = true; requestAnimationFrame(loop); }
      });
      row.addEventListener('mousemove', (e) => { tx = e.clientX + 24; ty = e.clientY - 75; });
      row.addEventListener('mouseleave', () => { tf.classList.remove('on'); running = false; tf.style.transform += ' '; });
    });
  }

  /* ---------- Ruta: trazo que se dibuja ---------- */
  const ruta = $('#ruta');
  const rPath = $('#rutaProg');
  const rTruck = $('#rutaTruck');
  const rNodes = $$('.rnode');
  let rLen = 0, rNodeLens = [];
  if (ruta && rPath && !reduce) {
    rLen = rPath.getTotalLength();
    rPath.style.strokeDasharray = rLen;
    rPath.style.strokeDashoffset = rLen;
    rNodeLens = rNodes.map((n) => {
      const x = +n.dataset.x, y = +n.dataset.y;
      let best = 0, bd = 1e9;
      for (let l = 0; l <= rLen; l += rLen / 400) {
        const pt = rPath.getPointAtLength(l);
        const d = (pt.x - x) ** 2 + (pt.y - y) ** 2;
        if (d < bd) { bd = d; best = l; }
      }
      return best;
    });
    rNodes.forEach((n) => n.classList.remove('is-on'));
    ruta.classList.add('pin');
  }
  function updateRuta() {
    if (!ruta.classList.contains('pin')) return;
    const r = ruta.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, ruta.offsetHeight - vh));
    const l = p * rLen;
    rPath.style.strokeDashoffset = (rLen - l).toFixed(1);
    const a = rPath.getPointAtLength(l);
    const b = rPath.getPointAtLength(Math.min(rLen, l + 2));
    const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    rTruck.setAttribute('transform', `translate(${a.x.toFixed(1)},${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
    rNodes.forEach((n, i) => n.classList.toggle('is-on', l >= rNodeLens[i] - 2));
  }

  /* ---------- Interior: la imagen se abre ---------- */
  const interior = $('#interior');
  const frame = $('#expFrame');
  const frameImg = $('img', frame);
  if (interior && !reduce) interior.classList.add('pin');
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function updateInterior() {
    if (!interior.classList.contains('pin')) return;
    const r = interior.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, interior.offsetHeight - vh));
    const e = easeIO(clamp(p / 0.6));
    const small = vw < 760;
    const w0 = (small ? 0.76 : 0.62) * vw, h0 = (small ? 0.3 : 0.34) * vh;
    frame.style.setProperty('--w', lerp(w0, vw, e).toFixed(1) + 'px');
    frame.style.setProperty('--h', lerp(h0, vh, e).toFixed(1) + 'px');
    frame.style.setProperty('--r', lerp(28, 0, e).toFixed(1) + 'px');
    frame.style.setProperty('--isc', lerp(1.25, 1, e).toFixed(3));
    const title = $('.interior__title', interior);
    title.style.opacity = (1 - clamp(e * 2.2)).toFixed(3);
    interior.classList.toggle('on', p > 0.65);
  }

  /* ---------- Banda cinética: empuje por velocidad ---------- */
  const kinRows = $$('.kin__row');
  const kinSec = $('.kin');
  let kinCur = 0, kinOn = false, kinLastY = window.scrollY;
  function kinLoop() {
    const dy = window.scrollY - kinLastY; kinLastY = window.scrollY;
    const target = clamp(dy * 3, -160, 160);
    kinCur += (target - kinCur) * 0.08;
    kinRows.forEach((row) => {
      row.style.transform = `translate3d(${(kinCur * (+row.dataset.dir)).toFixed(1)}px,0,0)`;
    });
    if (kinOn) requestAnimationFrame(kinLoop);
  }
  if (kinSec && !reduce && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      const on = es[0].isIntersecting;
      if (on && !kinOn) { kinOn = true; kinLastY = window.scrollY; requestAnimationFrame(kinLoop); }
      else if (!on) kinOn = false;
    }, { rootMargin: '100px' }).observe(kinSec);
  }

  /* ---------- Proceso: claqueta ---------- */
  const steps = $$('.step');
  const clap = $('#clap');
  const toma = $('#toma');
  let curStep = 0;
  function setStep(i, hit) {
    if (i === curStep && !hit) return;
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    toma.textContent = `${i + 1} / ${steps.length}`;
    if (i !== curStep && !reduce) {
      clap.classList.remove('hit'); void clap.offsetWidth; clap.classList.add('hit');
    }
    curStep = i;
  }
  if ('IntersectionObserver' in window && steps.length) {
    const sio = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) setStep(steps.indexOf(e.target)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => sio.observe(s));
  }
  function updateSteps() {
    const mid = vh * 0.5;
    for (let i = 0; i < steps.length; i++) {
      const r = steps[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { setStep(i); break; }
    }
  }

  /* ---------- Sello: tilt 3D con puntero ---------- */
  const logoTilt = $('#logoTilt');
  const marca = $('#marca');
  if (logoTilt && finePointer && !reduce) {
    $('.logo3d__sway').style.animation = 'none';
    marca.addEventListener('pointermove', (e) => {
      const r = logoTilt.getBoundingClientRect();
      const px = clamp((e.clientX - (r.left + r.width / 2)) / (vw / 2), -1, 1);
      const py = clamp((e.clientY - (r.top + r.height / 2)) / (vh / 2), -1, 1);
      logoTilt.style.transform = `rotateY(${(px * 12).toFixed(2)}deg) rotateX(${(-py * 12).toFixed(2)}deg)`;
    });
    marca.addEventListener('pointerleave', () => { logoTilt.style.transform = ''; });
  }

  /* ---------- Bento: foco que sigue al puntero ---------- */
  $$('.bc').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Parallax por data-speed ---------- */
  const speeds = $$('[data-speed]');
  function updateSpeeds() {
    if (reduce) return;
    speeds.forEach((el) => {
      const pr = el.parentElement.getBoundingClientRect();
      if (pr.bottom < -200 || pr.top > vh + 200) return;
      const d = pr.top + pr.height / 2 - vh / 2;
      el.style.transform = `translate3d(0,${(-d * parseFloat(el.dataset.speed)).toFixed(1)}px,0)`;
    });
  }

  /* ---------- FAQ animado (details nativos) ---------- */
  $$('.faq__it').forEach((d) => {
    const sum = $('summary', d);
    const body = $('.faq__body', d);
    sum.addEventListener('click', (e) => {
      e.preventDefault();
      if (d.open && d.classList.contains('is-open')) {
        d.classList.remove('is-open');
        const done = () => { if (!d.classList.contains('is-open')) d.open = false; };
        if (reduce) done(); else { body.addEventListener('transitionend', done, { once: true }); setTimeout(done, 600); }
      } else {
        d.open = true;
        requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
      }
    });
  });

  /* ---------- Formulario → WhatsApp ---------- */
  const form = $('#form');
  const status = $('#formStatus');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form.elements;
    const nombre = f.nombre.value.trim();
    const unidad = f.unidad.value.trim();
    $$('.field', form).forEach((x) => x.classList.remove('is-bad'));
    status.classList.remove('ok');
    if (!nombre || !unidad) {
      if (!nombre) f.nombre.closest('.field').classList.add('is-bad');
      if (!unidad) f.unidad.closest('.field').classList.add('is-bad');
      status.textContent = !nombre ? 'Escribe tu nombre para poder dirigirnos a ti.' : 'Elige la unidad que necesitas.';
      (!nombre ? f.nombre : f.unidad).focus();
      return;
    }
    if (!WHATSAPP_NUMERO) { status.textContent = 'Escríbenos pronto por aquí: estamos activando nuestro WhatsApp.'; return; }
    const prod = f.productora.value.trim();
    const loc = f.loc.value.trim();
    const extra = f.msg.value.trim();
    let fecha = '';
    if (f.fecha.value) {
      const d = new Date(f.fecha.value + 'T12:00:00');
      if (!isNaN(d)) fecha = d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    const texto = `Hola, soy ${nombre}${prod ? ' de ' + prod : ''}. Necesito ${unidad}${fecha ? ' para el ' + fecha : ''}.${loc ? ' Locación/ruta: ' + loc + '.' : ''}${extra ? ' ' + extra : ''}`;
    status.classList.add('ok');
    status.textContent = 'Abriendo WhatsApp con tu solicitud…';
    const w = window.open(waURL(texto), '_blank', 'noopener');
    if (!w) window.location.href = waURL(texto);
  });

  /* ---------- Botón flotante: burbuja ---------- */
  const bubble = $('#waBubble');
  let bubbleTimer;
  if (bubble && WHATSAPP_NUMERO && finePointer && vw >= 900) {
    bubbleTimer = setTimeout(() => {
      bubble.classList.add('show');
      setTimeout(() => bubble.classList.remove('show'), 7000);
    }, 5000);
  }

  /* ---------- Pie ---------- */
  const footWord = $('#footWord');
  const foot = $('.foot');
  $('#toTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  function updateFoot() {
    if (reduce || !foot) return;
    const r = foot.getBoundingClientRect();
    const p = clamp(1 - r.top / vh);
    footWord.style.setProperty('--fx', lerp(-10, 10, p).toFixed(2) + '%');
  }

  /* ---------- Botones magnéticos ---------- */
  if (finePointer && !reduce) {
    $$('.mag').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = `translate(${(dx * 8).toFixed(1)}px,${(dy * 8).toFixed(1)}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ---------- HERO: timecode, polvo y parallax ---------- */
  const hero = $('#inicio');
  const heroPhoto = $('#heroPhoto');
  const heroContent = $('#heroContent');
  const tc = $('#tc');
  const cv = $('#dust');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, parts = [];
  let mx = -999, my = -999, px = 0, py = 0, tpx = 0, tpy = 0;
  let heroVisible = true, heroRunning = false, heroT0 = performance.now(), lastFrame = performance.now();

  function seedDust() {
    const n = W < 760 ? 60 : 140;
    parts = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: 0.6 + Math.random() * 1.8,
      vy: -(0.08 + Math.random() * 0.32), vx: (Math.random() - 0.5) * 0.12,
      ph: Math.random() * 6.28, a: 0.3 + Math.random() * 0.6, ox: 0, oy: 0
    }));
  }
  function sizeDust() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedDust();
  }
  function drawDust(t, dt) {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.y += p.vy * dt; p.x += p.vx * dt + Math.sin(t * 0.0006 + p.ph) * 0.12 * dt;
      if (p.y < -6) { p.y = H + 6; p.x = Math.random() * W; }
      if (p.x < -6) p.x = W + 6; else if (p.x > W + 6) p.x = -6;
      const dx = p.x + p.ox - mx, dy = p.y + p.oy - my, d2 = dx * dx + dy * dy;
      if (d2 < 14400) { const d = Math.sqrt(d2) || 1, f = (120 - d) / 120; p.ox += (dx / d) * f * 3; p.oy += (dy / d) * f * 3; }
      p.ox *= 0.94; p.oy *= 0.94;
      const bx = p.x / W, beam = 0.45 + 0.55 * Math.exp(-Math.pow(bx - (0.62 - 0.3 * (p.y / H)), 2) / 0.05);
      const al = p.a * (0.55 + 0.45 * Math.sin(t * 0.0016 + p.ph)) * beam;
      ctx.fillStyle = `rgba(247,221,138,${al.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x + p.ox, p.y + p.oy, p.r, 0, 6.2832); ctx.fill();
      if (p.r > 1.6) { ctx.fillStyle = `rgba(247,221,138,${(al * 0.18).toFixed(3)})`; ctx.beginPath(); ctx.arc(p.x + p.ox, p.y + p.oy, p.r * 3.2, 0, 6.2832); ctx.fill(); }
    }
  }
  function fmtTC(ms) {
    const f = Math.floor(ms / 1000 * 24);
    const ff = f % 24, s = Math.floor(f / 24) % 60, m = Math.floor(f / 1440) % 60, h = Math.floor(f / 86400);
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}:${pad2(ff)}`;
  }
  function heroLoop(now) {
    if (!heroRunning) return;
    const dt = Math.min(3, (now - lastFrame) / 16.67); lastFrame = now;
    tc.textContent = fmtTC(now - heroT0);
    drawDust(now, dt);
    px = lerp(px, tpx, 0.07); py = lerp(py, tpy, 0.07);
    const sy = Math.min(window.scrollY, vh * 1.2);
    heroPhoto.style.transform = `translate3d(${(px * 6).toFixed(1)}px,${(py * 6 + sy * 0.12).toFixed(1)}px,0)`;
    if (finePointer) {
      heroContent.style.transform = `translate3d(${(px * 24).toFixed(1)}px,${(py * 14).toFixed(1)}px,0)`;
      cv.style.transform = `translate3d(${(px * 14).toFixed(1)}px,${(py * 14).toFixed(1)}px,0)`;
    }
    requestAnimationFrame(heroLoop);
  }
  function startHero() {
    if (heroRunning || reduce || !heroVisible || document.hidden) return;
    heroRunning = true; lastFrame = performance.now(); requestAnimationFrame(heroLoop);
  }
  sizeDust();
  if (reduce) { drawDust(0, 0); } else { startHero(); }
  if (finePointer && !reduce) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      tpx = (e.clientX / vw - 0.5) * 2; tpy = (e.clientY / vh - 0.5) * 2;
    });
    hero.addEventListener('pointerleave', () => { mx = my = -999; tpx = tpy = 0; });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      heroVisible = es[0].isIntersecting;
      if (heroVisible) startHero(); else heroRunning = false;
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) heroRunning = false; else startHero(); });

  /* ---------- Bucle de scroll (rAF) ---------- */
  const prog = $('#prog');
  let ticking = false, lastY = window.scrollY, bubbleHid = false;
  function tick() {
    ticking = false;
    const y = window.scrollY;
    nav.classList.toggle('is-solid', y > 40);
    if (!cssTimeline) {
      const max = document.documentElement.scrollHeight - vh;
      prog.style.transform = `scaleX(${max > 0 ? clamp(y / max).toFixed(4) : 0})`;
    }
    // enlace activo
    let cur = null;
    navTargets.forEach((s) => { const r = s.getBoundingClientRect(); if (r.top <= vh * 0.4 && r.bottom > vh * 0.4) cur = s.id; });
    navLinks.forEach((a) => a.classList.toggle('is-cur', a.getAttribute('href') === '#' + cur));
    geoReveal();
    updateMf();
    updateFlota();
    updateRuta();
    updateInterior();
    updateSteps();
    updateSpeeds();
    updateFoot();
    if (bubble && Math.abs(y - lastY) > 60 && !bubbleHid) { bubble.classList.remove('show'); bubbleHid = true; }
    lastY = y;
  }
  const schedule = () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } };
  window.addEventListener('scroll', schedule, { passive: true });

  let rzT;
  function onResize() {
    vw = window.innerWidth; vh = window.innerHeight;
    layoutFlota();
    sizeDust();
    schedule();
  }
  window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(onResize, 120); schedule(); });
  window.addEventListener('load', () => { layoutFlota(); schedule(); });

  layoutFlota();
  tick();
  setTimeout(() => { layoutFlota(); tick(); }, 2000);

  } catch (err) {
    // Si algo falla, el contenido ya es visible por CSS; solo se pierde la mejora.
    console.error('TPM: error en mejoras de interfaz', err);
    $$('.reveal,.hin').forEach((el) => el.classList.add('is-in'));
    root.classList.remove('js');
  }
})();
