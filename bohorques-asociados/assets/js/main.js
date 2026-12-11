/* ==========================================================================
   Bohorques & Asociados — Interacciones de la página de inicio
   Sin dependencias. Todo es mejora progresiva: sin JS, la página funciona
   (enlaces a WhatsApp, teléfono y contenido visibles).
   ========================================================================== */
(() => {
  'use strict';

  const CONFIG = Object.freeze({
    whatsappNumber: '584123622495',
    defaultMessage: 'Hola, vengo de la web de Bohorques & Asociados y quiero una evaluación de mi caso.',
    productionHosts: ['asesoriajuridicabohorques.com', 'www.asesoriajuridicabohorques.com'],
    cf7: Object.freeze({
      endpoint: '/wp-json/contact-form-7/v1/contact-forms/402/feedback',
      formId: '402',
      unitTag: 'wpcf7-f402-p392-o1',
      containerPost: '392',
      maxFieldLength: 400,
    }),
    office: Object.freeze({ timeZone: 'America/Caracas', days: [1, 2, 3, 4, 5], openMin: 8 * 60 + 30, closeMin: 16 * 60 }),
    nudgeDelayMs: 25000,
    nudgeScrollRatio: 0.45,
    requestTimeoutMs: 10000,
    hoursWindow: 48,
  });

  const STORAGE_KEYS = Object.freeze({ nudgeDismissed: 'bohorques_nudge_dismissed' });
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* ---------------- Utilidades ---------------- */

  function track(eventName, params = {}) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, params);
        return;
      }
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: eventName, ...params });
    } catch (error) {
      console.warn('[analítica] No se pudo registrar el evento', eventName, error);
    }
  }

  function buildWhatsAppUrl(message) {
    const text = (message || CONFIG.defaultMessage).trim();
    return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
  }

  const storage = {
    get(key) {
      try { return window.sessionStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { window.sessionStorage.setItem(key, value); } catch { /* modo privado: se ignora a propósito */ }
    },
  };

  function onVisible(elements, callback, options = {}) {
    const list = Array.isArray(elements) ? elements : [elements];
    if (!('IntersectionObserver' in window)) {
      list.forEach((el) => callback(el));
      return null;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        callback(entry.target);
        if (options.once !== false) observer.unobserve(entry.target);
      });
    }, { threshold: options.threshold ?? 0.15, rootMargin: options.rootMargin ?? '0px 0px -8% 0px' });
    list.forEach((el) => observer.observe(el));
    return observer;
  }

  /* ---------------- Bucle de scroll (medir → aplicar) ---------------- */

  const scrollEffects = [];
  let frameRequested = false;

  function runScrollEffects() {
    frameRequested = false;
    const viewport = { y: window.scrollY, h: window.innerHeight };
    const measurements = scrollEffects.map((effect) => effect.measure(viewport));
    scrollEffects.forEach((effect, index) => effect.apply(measurements[index], viewport));
  }

  function requestScrollFrame() {
    if (frameRequested) return;
    frameRequested = true;
    window.requestAnimationFrame(runScrollEffects);
  }

  function addScrollEffect(effect) {
    scrollEffects.push(effect);
  }

  /* ---------------- Módulos ---------------- */

  function initWhatsAppLinks() {
    $$('[data-wa]').forEach((link) => {
      link.href = buildWhatsAppUrl(link.dataset.wa);
      link.target = '_blank';
      link.rel = 'noopener';
      link.addEventListener('click', () => track('whatsapp_click', { placement: link.dataset.trackPlace || 'desconocido' }));
    });
    $$('[data-track]').forEach((el) => {
      el.addEventListener('click', () => track(el.dataset.track, { placement: el.dataset.trackPlace || 'desconocido' }));
    });
  }

  function getCaracasTime() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: CONFIG.office.timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date());
    const value = (type) => parts.find((p) => p.type === type)?.value;
    const weekdays = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: weekdays[value('weekday')], minutes: Number(value('hour')) * 60 + Number(value('minute')) };
  }

  function initOfficeStatus() {
    const badge = $('[data-office-status]');
    if (!badge) return;
    const { day, minutes } = getCaracasTime();
    const { days, openMin, closeMin } = CONFIG.office;
    const isOpen = days.includes(day) && minutes >= openMin && minutes < closeMin;
    badge.classList.toggle('is-closed', !isOpen);
    $('[data-office-text]', badge).textContent = isOpen
      ? 'Abierto ahora · Atención inmediata'
      : 'Fuera de horario · Escríbenos por WhatsApp';
  }

  function initHeaderAndProgress() {
    const header = $('[data-header]');
    const bar = $('.scroll-progress span');
    addScrollEffect({
      measure: ({ y, h }) => ({ scrolled: y > 24, ratio: clamp(y / Math.max(1, document.documentElement.scrollHeight - h), 0, 1) }),
      apply: ({ scrolled, ratio }) => {
        header?.classList.toggle('is-scrolled', scrolled);
        if (bar) bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      },
    });
  }

  function initMobileMenu() {
    const menu = $('[data-menu]');
    const toggle = $('[data-menu-toggle]');
    const close = $('[data-menu-close]');
    if (!menu || !toggle) return;

    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      document.documentElement.style.overflow = open ? 'hidden' : '';
      if (open) {
        menu.hidden = false;
        window.requestAnimationFrame(() => menu.classList.add('is-open'));
        close?.focus();
        return;
      }
      menu.classList.remove('is-open');
      const hide = () => { menu.hidden = true; };
      if (reducedMotion) hide(); else menu.addEventListener('transitionend', hide, { once: true });
      toggle.focus({ preventScroll: true });
    };

    toggle.addEventListener('click', () => setOpen(true));
    close?.addEventListener('click', () => setOpen(false));
    menu.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !menu.hidden) setOpen(false);
    });
  }

  function initReveal() {
    $$('[data-stagger]').forEach((group) => {
      $$('[data-reveal]', group).forEach((el, index) => el.style.setProperty('--i', String(index % 6)));
    });
    onVisible($$('[data-reveal]'), (el) => el.classList.add('is-in'));
  }

  function initHeroMotion() {
    const hero = $('[data-hero]');
    if (!hero || reducedMotion) return;
    const portrait = $('[data-parallax]', hero);
    const emblem = $('.hero-emblem', hero);
    const isDesktop = window.matchMedia('(min-width: 961px)');

    addScrollEffect({
      measure: ({ y, h }) => ({ y, active: y < h * 1.1 }),
      apply: ({ y, active }) => {
        if (!active) return;
        if (portrait) portrait.style.transform = `translate3d(0, ${(y * 0.08).toFixed(1)}px, 0)`;
        if (emblem && isDesktop.matches) emblem.style.transform = `translateY(-50%) rotate(${(y * 0.02).toFixed(2)}deg)`;
      },
    });

    if (!finePointer) return;
    let pointerFrame = 0;
    hero.addEventListener('pointermove', (event) => {
      if (pointerFrame) return;
      pointerFrame = window.requestAnimationFrame(() => {
        pointerFrame = 0;
        const rect = hero.getBoundingClientRect();
        hero.style.setProperty('--mx', `${((event.clientX - rect.left) / rect.width) * 100}%`);
        hero.style.setProperty('--my', `${((event.clientY - rect.top) / rect.height) * 100}%`);
      });
    });
  }

  function initTriage() {
    const root = $('[data-triage]');
    if (!root) return;
    const tabs = $$('[role="tab"]', root);
    const panelsWrap = $('.triage-panels', root);
    const isStacked = window.matchMedia('(max-width: 960px)');

    const select = (tab, { focus = false, userAction = false } = {}) => {
      tabs.forEach((candidate) => {
        const selected = candidate === tab;
        candidate.setAttribute('aria-selected', String(selected));
        candidate.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(candidate.getAttribute('aria-controls'));
        if (!panel) return;
        panel.hidden = !selected;
        if (selected && !reducedMotion) {
          panel.classList.remove('is-entering');
          void panel.offsetWidth; // reinicia la animación de entrada
          panel.classList.add('is-entering');
        }
      });
      if (focus) tab.focus();
      if (!userAction) return;
      track('triage_select', { situation: tab.id.replace('tab-', '') });
      if (isStacked.matches && panelsWrap) {
        panelsWrap.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab, { userAction: true }));
      tab.addEventListener('keydown', (event) => {
        const keyMoves = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        let nextIndex = null;
        if (event.key in keyMoves) nextIndex = (index + keyMoves[event.key] + tabs.length) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex === null) return;
        event.preventDefault();
        select(tabs[nextIndex], { focus: true });
      });
    });
  }

  function initUrgencyClock() {
    const section = $('[data-urgency]');
    if (!section) return;
    const timeline = $('[data-timeline]', section);
    const fill = $('.clock-fill', section);
    const number = $('[data-clock-num]', section);
    const steps = $$('[data-step]', section);
    let lastHours = -1;

    if (steps.length) steps[0].classList.add('is-active');
    if ('IntersectionObserver' in window) {
      const stepObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          steps.forEach((step) => step.classList.toggle('is-active', step === entry.target));
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach((step) => stepObserver.observe(step));
    }

    const renderClock = (progress) => {
      if (fill) {
        fill.style.strokeDashoffset = String(100 - progress * 100);
        fill.style.opacity = progress > 0.004 ? '1' : '0';
      }
      const hours = Math.round(progress * CONFIG.hoursWindow);
      if (number && hours !== lastHours) {
        number.textContent = String(hours).padStart(2, '0');
        lastHours = hours;
      }
    };

    // Escritorio: el reloj sigue el scroll (columna fija). Móvil: el reloj no es fijo,
    // así que se anima una sola vez al aparecer en pantalla.
    const scrollLinked = window.matchMedia('(min-width: 961px)');
    addScrollEffect({
      measure: ({ h }) => {
        if (!scrollLinked.matches) return null;
        const rect = timeline.getBoundingClientRect();
        return clamp((h * 0.55 - rect.top) / Math.max(1, rect.height), 0, 1);
      },
      apply: (progress) => { if (progress !== null) renderClock(progress); },
    });

    const clock = $('[data-clock]', section);
    if (!clock) return;
    onVisible(clock, () => {
      if (scrollLinked.matches) return;
      if (reducedMotion) { renderClock(1); return; }
      const duration = 2200;
      const start = performance.now();
      const tick = (now) => {
        const t = clamp((now - start) / duration, 0, 1);
        renderClock(1 - Math.pow(1 - t, 3));
        if (t < 1) window.requestAnimationFrame(tick);
      };
      window.requestAnimationFrame(tick);
    }, { threshold: 0.5, rootMargin: '0px' });
  }

  function initProcessLine() {
    const list = $('[data-process-steps]');
    if (!list) return;
    const steps = $$('.process-step', list);
    addScrollEffect({
      measure: ({ h }) => {
        const rect = list.getBoundingClientRect();
        const progress = clamp((h * 0.62 - rect.top) / Math.max(1, rect.height), 0, 1);
        const lit = steps.map((step) => step.getBoundingClientRect().top + 24 < h * 0.62);
        return { progress, lit };
      },
      apply: ({ progress, lit }) => {
        list.style.setProperty('--fill', progress.toFixed(3));
        steps.forEach((step, index) => step.classList.toggle('is-lit', lit[index]));
      },
    });
  }

  function animateCounter(el) {
    const target = Number(el.dataset.count);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    if (!Number.isFinite(target)) return;
    const render = (value) => { el.textContent = `${prefix}${value}${suffix}`; };
    if (reducedMotion) { render(target); return; }
    const duration = 1600;
    const start = performance.now();
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
    const step = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      render(Math.round(target * easeOutCubic(t)));
      if (t < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }

  function initCounters() {
    onVisible($$('[data-count]'), animateCounter, { threshold: 0.6, rootMargin: '0px' });
  }

  function initTilt() {
    if (!finePointer || reducedMotion) return;
    $$('[data-tilt]').forEach((card) => {
      let frame = 0;
      card.addEventListener('pointermove', (event) => {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          const rect = card.getBoundingClientRect();
          const px = (event.clientX - rect.left) / rect.width;
          const py = (event.clientY - rect.top) / rect.height;
          card.style.setProperty('--ry', `${((px - 0.5) * 7).toFixed(2)}deg`);
          card.style.setProperty('--rx', `${((0.5 - py) * 5).toFixed(2)}deg`);
          card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        });
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  function initMagnetic() {
    if (!finePointer || reducedMotion) return;
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (event) => {
        const rect = el.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        el.style.translate = `${(dx * 0.15).toFixed(1)}px ${(dy * 0.25).toFixed(1)}px`;
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  function initCarousel() {
    const track = $('[data-carousel]');
    if (!track) return;
    const prev = $('[data-carousel-prev]');
    const next = $('[data-carousel-next]');
    const stepSize = () => {
      const card = track.firstElementChild;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    };
    const updateButtons = () => {
      const maxScroll = track.scrollWidth - track.clientWidth - 2;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= maxScroll;
    };
    const scrollByCards = (direction) => {
      track.scrollBy({ left: direction * stepSize(), behavior: reducedMotion ? 'auto' : 'smooth' });
    };
    prev?.addEventListener('click', () => scrollByCards(-1));
    next?.addEventListener('click', () => scrollByCards(1));
    track.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') { event.preventDefault(); scrollByCards(1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); scrollByCards(-1); }
    });
    let frame = 0;
    track.addEventListener('scroll', () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => { frame = 0; updateButtons(); });
    }, { passive: true });
    window.addEventListener('resize', updateButtons, { passive: true });
    updateButtons();
  }

  function initMap() {
    const wrap = $('.map-wrap');
    if (wrap) onVisible(wrap, (el) => el.classList.add('is-in'), { threshold: 0.35 });
  }

  function initLazyBackground() {
    const bg = $('.contact-bg');
    if (bg) onVisible(bg, (el) => el.classList.add('bg-on'), { threshold: 0, rootMargin: '600px 0px' });
  }

  function initFaqTracking() {
    $$('.faq-item').forEach((item) => {
      item.addEventListener('toggle', () => {
        if (item.open) track('faq_open', { question: $('h3', item)?.textContent.trim() || '' });
      });
    });
  }

  /* Barra móvil, botón flotante y mensaje de cortesía */
  function initFloatingContact() {
    const heroActions = $('[data-hero-actions]');
    const contact = $('[data-contact]');
    const mobileBar = $('[data-mobile-bar]');
    const fab = $('[data-fab]');
    const nudge = $('[data-nudge]');
    const state = { pastHero: false, contactVisible: false, nudgeShown: false, formActive: false };

    const hideNudge = (remember) => {
      if (!nudge) return;
      nudge.hidden = true;
      if (remember) storage.set(STORAGE_KEYS.nudgeDismissed, '1');
    };

    const render = () => {
      const show = state.pastHero && !state.contactVisible && !state.formActive;
      mobileBar?.classList.toggle('is-visible', show);
      fab?.classList.toggle('is-visible', show);
      if (nudge && !nudge.hidden && (state.contactVisible || state.formActive)) hideNudge(false);
    };

    const showNudge = () => {
      if (!nudge || state.nudgeShown || storage.get(STORAGE_KEYS.nudgeDismissed)) return;
      if (state.contactVisible || state.formActive || !state.pastHero) return;
      if (document.documentElement.style.overflow === 'hidden') return; // menú abierto
      state.nudgeShown = true;
      nudge.hidden = false;
      track('nudge_shown');
    };

    if ('IntersectionObserver' in window) {
      if (heroActions) {
        new IntersectionObserver(([entry]) => {
          state.pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
          render();
        }).observe(heroActions);
      }
      if (contact) {
        new IntersectionObserver(([entry]) => {
          state.contactVisible = entry.isIntersecting;
          render();
        }, { threshold: 0.12 }).observe(contact);
      }
    }

    document.addEventListener('focusin', (event) => {
      if (event.target.matches('input, textarea')) { state.formActive = true; render(); }
    });
    document.addEventListener('focusout', (event) => {
      if (event.target.matches('input, textarea')) { state.formActive = false; render(); }
    });

    if (!nudge) return;
    $('[data-nudge-close]', nudge)?.addEventListener('click', () => { hideNudge(true); track('nudge_dismissed'); });
    $('a', nudge)?.addEventListener('click', () => hideNudge(true));
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !nudge.hidden) hideNudge(true); });

    window.setTimeout(showNudge, CONFIG.nudgeDelayMs);
    addScrollEffect({
      measure: ({ y, h }) => y / Math.max(1, document.documentElement.scrollHeight - h),
      apply: (ratio) => { if (ratio > CONFIG.nudgeScrollRatio) showNudge(); },
    });
  }

  /* ---------------- Formulario por pasos ---------------- */

  const FORM_RULES = Object.freeze({
    area: (data) => (data.area ? '' : 'Elige una opción para continuar.'),
    caso: (data) => (data.caso.length >= 10 ? '' : 'Cuéntanos un poco más (mínimo 10 caracteres).'),
    nombre: (data) => (data.nombre.length >= 2 ? '' : 'Escribe tu nombre para poder dirigirnos a ti.'),
    telefono: (data) => {
      const digits = data.telefono.replace(/\D/g, '');
      return digits.length >= 7 && digits.length <= 15 ? '' : 'Escribe un número válido, por ejemplo 0412-000-0000.';
    },
  });
  const STEP_FIELDS = Object.freeze({ 1: ['area'], 2: ['caso'], 3: ['nombre', 'telefono'] });

  function readForm(form) {
    const fd = new FormData(form);
    const text = (name) => String(fd.get(name) || '').replace(/\s+/g, ' ').trim();
    return {
      area: text('area'),
      caso: String(fd.get('caso') || '').trim(),
      urgencia: text('urgencia') || 'Es urgente',
      nombre: text('nombre'),
      telefono: text('telefono'),
      honeypot: text('sitio_web'),
    };
  }

  function composeLeadMessage(data) {
    return [
      'Hola, Dr. Bohorques. Solicito una evaluación gratuita de mi caso.',
      '',
      `• Área: ${data.area}`,
      `• Urgencia: ${data.urgencia}`,
      `• Caso: ${data.caso}`,
      `• Nombre: ${data.nombre}`,
      `• Teléfono: ${data.telefono}`,
    ].join('\n');
  }

  async function sendToContactForm7(data) {
    const { cf7, requestTimeoutMs } = CONFIG;
    const body = new FormData();
    body.append('_wpcf7', cf7.formId);
    body.append('_wpcf7_unit_tag', cf7.unitTag);
    body.append('_wpcf7_container_post', cf7.containerPost);
    body.append('Howtoassitsyou', `[${data.area} · ${data.urgencia}] ${data.caso}`.slice(0, cf7.maxFieldLength));
    body.append('Yourname', data.nombre.slice(0, cf7.maxFieldLength));
    body.append('Phonenumber', data.telefono.slice(0, cf7.maxFieldLength));

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), requestTimeoutMs);
    try {
      const response = await fetch(cf7.endpoint, { method: 'POST', body, signal: controller.signal, credentials: 'same-origin' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      if (result.status !== 'mail_sent') throw new Error(`CF7: ${result.status}`);
      return 'sent';
    } catch (error) {
      console.error('[formulario] El envío a Contact Form 7 falló; se ofrece WhatsApp.', error);
      return 'failed';
    } finally {
      window.clearTimeout(timer);
    }
  }

  function initLeadForm() {
    const form = $('[data-lead-form]');
    const done = $('[data-form-done]');
    if (!form || !done) return;

    const steps = $$('[data-form-step]', form);
    const totalSteps = steps.length;
    const bar = $('[data-form-bar]', form);
    const label = $('[data-form-step-label]', form);
    const backBtn = $('[data-form-back]', form);
    const nextBtn = $('[data-form-next]', form);
    const submitBtn = $('[data-form-submit]', form);
    const textarea = $('textarea[name="caso"]', form);
    const charCount = $('[data-char-count]', form);
    const submitLabel = submitBtn ? submitBtn.textContent : '';
    let current = 1;
    let submitting = false;

    $$('[data-error-for]', form).forEach((el) => {
      const name = el.dataset.errorFor;
      el.id = `error-${name}`;
      $$(`[name="${name}"]`, form).forEach((input) => input.setAttribute('aria-describedby', el.id));
    });

    const setError = (name, message) => {
      const errorEl = $(`[data-error-for="${name}"]`, form);
      if (errorEl) errorEl.textContent = message;
      $$(`[name="${name}"]`, form).forEach((input) => {
        if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      });
    };

    const validateStep = (step) => {
      const data = readForm(form);
      const fields = STEP_FIELDS[step] || [];
      let firstInvalid = null;
      fields.forEach((name) => {
        const message = FORM_RULES[name](data);
        setError(name, message);
        if (message && !firstInvalid) firstInvalid = $(`[name="${name}"]`, form);
      });
      firstInvalid?.focus();
      return !firstInvalid;
    };

    const goTo = (step) => {
      current = clamp(step, 1, totalSteps);
      steps.forEach((fieldset) => {
        const isCurrent = Number(fieldset.dataset.formStep) === current;
        fieldset.hidden = !isCurrent;
        if (isCurrent && !reducedMotion) {
          fieldset.classList.remove('is-entering');
          void fieldset.offsetWidth;
          fieldset.classList.add('is-entering');
        }
      });
      if (bar) bar.style.width = `${(current / totalSteps) * 100}%`;
      if (label) label.textContent = `Paso ${current} de ${totalSteps}`;
      if (backBtn) backBtn.hidden = current === 1;
      if (nextBtn) nextBtn.hidden = current === totalSteps;
      if (submitBtn) submitBtn.hidden = current !== totalSteps;
    };

    const focusStep = () => {
      const firstField = $(`[data-form-step="${current}"] input:not([type="radio"]), [data-form-step="${current}"] textarea`, form);
      firstField?.focus({ preventScroll: true });
    };

    const next = () => {
      if (!validateStep(current)) return;
      track('form_step_complete', { step: current });
      goTo(current + 1);
      focusStep();
    };

    nextBtn?.addEventListener('click', next);
    backBtn?.addEventListener('click', () => { goTo(current - 1); });

    // Elegir un área con el dedo o el ratón avanza solo: menos clics, más conversiones.
    // Con teclado (flechas) no se avanza, para no sacar al usuario del grupo de opciones.
    $$('input[name="area"]', form).forEach((radio) => {
      radio.addEventListener('change', () => setError('area', ''));
      radio.addEventListener('click', (event) => {
        if (event.detail > 0 && current === 1) window.setTimeout(next, reducedMotion ? 0 : 220);
      });
    });

    textarea?.addEventListener('input', () => {
      if (charCount) charCount.textContent = String(textarea.value.length);
      if (textarea.value.trim().length >= 10) setError('caso', '');
    });
    $$('input[name="nombre"], input[name="telefono"]', form).forEach((input) => {
      input.addEventListener('input', () => setError(input.name, ''));
    });

    const showDone = (status, data) => {
      const firstName = data.nombre.split(' ')[0] || '';
      const copy = {
        sent: {
          title: `¡Gracias, ${firstName}!`,
          text: 'Recibimos tu solicitud. Para una respuesta más rápida, envíanos también tu caso por WhatsApp: el mensaje ya está redactado.',
        },
        handoff: {
          title: `Último paso, ${firstName}`,
          text: 'Tu mensaje ya está redactado. Ábrelo en WhatsApp y pulsa enviar para que el abogado lo reciba.',
        },
        failed: {
          title: `Casi listo, ${firstName}`,
          text: 'No pudimos enviar el formulario en este momento, pero puedes enviarnos tu caso por WhatsApp: el mensaje ya está redactado.',
        },
      }[status];
      $('[data-done-title]', done).textContent = copy.title;
      $('[data-done-text]', done).textContent = copy.text;
      const waLink = $('[data-done-wa]', done);
      waLink.href = buildWhatsAppUrl(composeLeadMessage(data));
      waLink.onclick = () => track('whatsapp_click', { placement: 'formulario_final' });
      form.hidden = true;
      done.hidden = false;
      done.focus({ preventScroll: true });
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (current < totalSteps) { next(); return; }
      if (submitting || !validateStep(current)) return;

      const data = readForm(form);
      if (data.honeypot) { showDone('handoff', data); return; } // bot: no se envía nada

      submitting = true;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Enviando…'; }
      const isProduction = CONFIG.productionHosts.includes(window.location.hostname);
      const status = isProduction ? await sendToContactForm7(data) : 'handoff';
      track('generate_lead', { method: status, area: data.area, urgency: data.urgencia });
      showDone(status, data);
      submitting = false;
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitLabel; }
    });

    $('[data-form-reset]', done)?.addEventListener('click', () => {
      form.reset();
      ['area', 'caso', 'nombre', 'telefono'].forEach((name) => setError(name, ''));
      if (charCount) charCount.textContent = '0';
      done.hidden = true;
      form.hidden = false;
      goTo(1);
    });

    goTo(1);
  }

  function initYear() {
    const el = $('[data-year]');
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ---------------- Arranque ---------------- */

  const modules = {
    initWhatsAppLinks, initOfficeStatus, initHeaderAndProgress, initMobileMenu, initReveal, initHeroMotion,
    initTriage, initUrgencyClock, initProcessLine, initCounters, initTilt, initMagnetic, initCarousel,
    initMap, initLazyBackground, initFaqTracking, initFloatingContact, initLeadForm, initYear,
  };

  Object.entries(modules).forEach(([name, init]) => {
    try {
      init();
    } catch (error) {
      console.error(`[${name}] falló al iniciar; el resto de la página sigue funcionando.`, error);
    }
  });

  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame, { passive: true });
  requestScrollFrame();
})();
