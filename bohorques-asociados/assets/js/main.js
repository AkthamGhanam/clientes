/* ==========================================================================
   Bohorques & Asociados — Landing de anuncios
   Sin dependencias. Sin JavaScript, los botones de WhatsApp siguen abriendo
   el chat. El calificador arma el mensaje y no muestra una pantalla intermedia.
   ========================================================================== */
(() => {
  'use strict';

  // Pega aquí el ID del Pixel de Meta. Vacío = no se carga el script.
  // Ejemplo: const META_PIXEL_ID = '123456789012345';
  const META_PIXEL_ID = '';

  const CONFIG = Object.freeze({
    whatsappNumber: '584123622495',
    defaultMessage: 'Hola, Dr. Daniel Bohorques. Quiero una evaluación inicial gratuita y confidencial.',
  });

  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function clean(value, max = 160) {
    return String(value || '')
      .replace(/[\u0000-\u001F\u007F]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max);
  }

  function readUtm() {
    const params = new URLSearchParams(window.location.search);
    const utm = {};
    UTM_KEYS.forEach((key) => {
      const value = clean(params.get(key), 80);
      if (value) utm[key] = value;
    });
    return utm;
  }

  const utm = readUtm();

  function campaignLine() {
    const parts = [];
    if (utm.utm_source) parts.push(utm.utm_source);
    if (utm.utm_medium) parts.push(utm.utm_medium);
    if (utm.utm_campaign) parts.push(utm.utm_campaign);
    if (utm.utm_content) parts.push(`contenido: ${utm.utm_content}`);
    if (utm.utm_term) parts.push(`término: ${utm.utm_term}`);
    return parts.length ? `\n• Origen: ${parts.join(' · ')}` : '';
  }

  function buildWhatsAppUrl(message) {
    const text = clean(message || CONFIG.defaultMessage, 900);
    return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
  }

  function withCampaign(message) {
    const base = clean(message || CONFIG.defaultMessage, 700);
    return `${base}${campaignLine()}`;
  }

  function track(eventName, params = {}) {
    try {
      window.dataLayer = window.dataLayer || [];
      const payload = { event: eventName };
      Object.entries(params).forEach(([key, value]) => {
        if (value !== '' && value != null) payload[key] = value;
      });
      window.dataLayer.push(payload);
    } catch {
      /* la página sigue funcionando si el dataLayer no está disponible */
    }
  }

  function trackPixel(eventName, params) {
    try {
      if (typeof window.fbq === 'function') window.fbq('track', eventName, params);
    } catch {
      /* un pixel mal configurado no debe romper el clic */
    }
  }

  function initMetaPixel() {
    const pixelId = clean(META_PIXEL_ID, 32);
    if (!pixelId) return;
    if (typeof window.fbq !== 'function') {
      const queue = function fbqShim() {
        queue.callMethod ? queue.callMethod.apply(queue, arguments) : queue.queue.push(arguments);
      };
      if (!window._fbq) window._fbq = queue;
      queue.push = queue;
      queue.loaded = true;
      queue.version = '2.0';
      queue.queue = [];
      window.fbq = queue;
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
    window.fbq('init', pixelId);
    window.fbq('track', 'PageView');
  }

  function initWhatsAppLinks() {
    $$('[data-wa]').forEach((link) => {
      const apply = () => {
        link.href = buildWhatsAppUrl(withCampaign(link.dataset.wa));
      };
      apply();
      link.addEventListener('click', () => {
        apply();
        const placement = link.dataset.trackPlace || 'desconocido';
        track('whatsapp_click', { placement, ...utm });
        trackPixel('Contact', { content_name: placement });
      });
    });

    $$('[data-track]').forEach((el) => {
      el.addEventListener('click', () => {
        track(el.dataset.track, { placement: el.dataset.trackPlace || 'desconocido', ...utm });
      });
    });
  }

  function initHeader() {
    const header = $('[data-header]');
    if (!header) return;
    const apply = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
    apply();
    window.addEventListener('scroll', apply, { passive: true });
  }

  function onVisible(elements, callback, options = {}) {
    const list = Array.isArray(elements) ? elements : [elements];
    if (!('IntersectionObserver' in window)) {
      list.forEach((el) => callback(el));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        callback(entry.target);
        if (options.once !== false) observer.unobserve(entry.target);
      });
    }, { threshold: options.threshold ?? 0.15, rootMargin: options.rootMargin ?? '0px 0px -8% 0px' });
    list.forEach((el) => observer.observe(el));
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
    let frame = 0;

    const applyScroll = () => {
      frame = 0;
      const y = window.scrollY;
      if (y > window.innerHeight * 1.1) return;
      if (portrait) portrait.style.transform = `translate3d(0, ${(y * 0.08).toFixed(1)}px, 0)`;
      if (emblem && isDesktop.matches) emblem.style.transform = `translateY(-50%) rotate(${(y * 0.02).toFixed(2)}deg)`;
    };

    window.addEventListener('scroll', () => {
      if (frame) return;
      frame = window.requestAnimationFrame(applyScroll);
    }, { passive: true });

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

  function initProcessLine() {
    const list = $('[data-process-steps]');
    if (!list) return;
    const steps = $$('.process-step', list);
    let frame = 0;
    const apply = () => {
      frame = 0;
      const rect = list.getBoundingClientRect();
      const progress = clamp((window.innerHeight * 0.62 - rect.top) / Math.max(1, rect.height), 0, 1);
      list.style.setProperty('--fill', progress.toFixed(3));
      steps.forEach((step) => {
        step.classList.toggle('is-lit', step.getBoundingClientRect().top + 24 < window.innerHeight * 0.62);
      });
    };
    window.addEventListener('scroll', () => {
      if (frame) return;
      frame = window.requestAnimationFrame(apply);
    }, { passive: true });
    apply();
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

  function composeLead(data) {
    const lines = [
      'Hola, Dr. Daniel Bohorques. Quiero una evaluación inicial gratuita y confidencial.',
      '',
      `• Situación: ${data.situacion}`,
      `• Urgencia: ${data.urgencia}`,
    ];
    if (data.ciudad) lines.push(`• Ciudad o estado: ${data.ciudad}`);
    const origin = campaignLine().replace(/^\n/, '');
    if (origin) lines.push(origin);
    return lines.join('\n');
  }

  function initQualifier() {
    const form = $('[data-qualifier]');
    const send = $('[data-qualifier-send]');
    if (!form || !send) return;

    const fields = {
      situacion: (data) => (data.situacion ? '' : 'Elige la situación que más se parece a tu caso.'),
      urgencia: (data) => (data.urgencia ? '' : 'Indica qué tan urgente es.'),
    };

    const read = () => ({
      situacion: clean($('input[name="situacion"]:checked', form)?.value, 120),
      urgencia: clean($('input[name="urgencia"]:checked', form)?.value, 40),
      ciudad: clean($('input[name="ciudad"]', form)?.value, 80),
    });

    const setError = (name, message) => {
      const errorEl = $(`[data-error-for="${name}"]`, form);
      if (errorEl) errorEl.textContent = message;
      $$(`input[name="${name}"]`, form).forEach((input) => {
        if (message) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      });
    };

    const refresh = () => {
      const data = read();
      const ready = Boolean(data.situacion && data.urgencia);
      send.href = buildWhatsAppUrl(ready ? composeLead(data) : withCampaign(CONFIG.defaultMessage));
    };

    const go = (event) => {
      const data = read();
      let firstInvalid = '';
      Object.entries(fields).forEach(([name, rule]) => {
        const message = rule(data);
        setError(name, message);
        if (message && !firstInvalid) firstInvalid = name;
      });
      refresh();
      if (firstInvalid) {
        event?.preventDefault();
        $(`input[name="${firstInvalid}"]`, form)?.focus();
        return;
      }

      track('generate_lead', {
        placement: 'calificador',
        situation: data.situacion,
        urgency: data.urgencia,
        city: data.ciudad,
        ...utm,
      });
      trackPixel('Lead', { content_name: data.situacion, content_category: data.urgencia });
      track('whatsapp_click', { placement: 'calificador', ...utm });
      trackPixel('Contact', { content_name: 'calificador' });

      if (event?.type === 'submit') {
        event.preventDefault();
        window.location.assign(send.href);
      }
    };

    form.addEventListener('change', () => {
      const data = read();
      if (data.situacion) setError('situacion', '');
      if (data.urgencia) setError('urgencia', '');
      refresh();
    });
    form.addEventListener('input', refresh);
    send.addEventListener('click', go);
    form.addEventListener('submit', go);
    refresh();
  }

  const modules = [
    initMetaPixel,
    initWhatsAppLinks,
    initHeader,
    initReveal,
    initHeroMotion,
    initProcessLine,
    initTilt,
    initMagnetic,
    initLazyBackground,
    initFaqTracking,
    initQualifier,
  ];

  modules.forEach((init) => {
    try {
      init();
    } catch (error) {
      console.error('[landing] Un módulo no pudo iniciar. El resto de la página sigue disponible.', error);
    }
  });
})();
