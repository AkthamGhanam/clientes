/* ==========================================================================
   Bohorques & Asociados — Landing de anuncios
   Sin dependencias. Sin JavaScript, los enlaces de WhatsApp siguen abriendo
   el chat. El calificador arma el mensaje y no muestra una pantalla intermedia.
   ========================================================================== */
(() => {
  'use strict';

  // Pega aquí el ID del Pixel de Meta. Vacío = no se carga el script.
  // Ejemplo: const META_PIXEL_ID = '123456789012345';
  const META_PIXEL_ID = '';

  const CONFIG = Object.freeze({
    whatsappNumber: '584123622495',
    defaultMessage: 'Hola, Dr. Daniel Bohorques. Quiero una evaluación inicial confidencial.',
  });

  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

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

  function selectedArea() {
    return clean($('input[name="situacion"]:checked')?.value, 120);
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
        const area = selectedArea();
        track('whatsapp_click', { placement, area, ...utm });
        trackPixel('Contact', { content_name: placement, content_category: area || placement });
      });
    });

    $$('[data-track]').forEach((el) => {
      el.addEventListener('click', () => {
        track(el.dataset.track, { placement: el.dataset.trackPlace || 'desconocido', ...utm });
      });
    });
  }

  function scrollRoot() {
    const shell = $('[data-page-scroll]');
    if (shell && getComputedStyle(shell).overflowY === 'auto') return shell;
    return window;
  }

  function scrollTop() {
    const root = scrollRoot();
    return root === window ? window.scrollY : root.scrollTop;
  }

  function headerOffset() {
    const header = $('[data-header]');
    return (header?.getBoundingClientRect().height || 76) + 18;
  }

  function scrollToTarget(target, behavior = 'smooth') {
    if (!target) return;
    const root = scrollRoot();
    const top = target.getBoundingClientRect().top;
    const current = root === window ? window.scrollY : root.scrollTop;
    const next = Math.max(0, current + top - headerOffset());
    if (root === window) window.scrollTo({ top: next, behavior });
    else root.scrollTo({ top: next, behavior });
    const settle = () => settleChrome();
    if (behavior === 'smooth') window.setTimeout(settle, 420);
    else requestAnimationFrame(settle);
  }

  function scrollByRoot(delta) {
    if (Math.abs(delta) < 1) return;
    const root = scrollRoot();
    if (root === window) window.scrollBy({ top: delta, behavior: 'auto' });
    else root.scrollBy({ top: delta, behavior: 'auto' });
  }

  function visibleNodes(selector) {
    return $$(selector).filter((el) => {
      if (el.closest('.site-header, .mobile-bar, [hidden]')) return false;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 2 && rect.height > 2;
    });
  }

  function foldBottom() {
    const shell = $('[data-page-scroll]');
    if (shell && getComputedStyle(shell).overflowY === 'auto') return shell.getBoundingClientRect().bottom;
    return window.innerHeight;
  }

  function settleChrome() {
    const header = $('[data-header]');
    if (!header) return;

    const headingSafe = (delta) => {
      const headerBottom = header.getBoundingClientRect().bottom;
      return visibleNodes('h1, h2').every((el) => {
        const box = el.getBoundingClientRect();
        if (box.bottom < headerBottom || box.top > foldBottom()) return true;
        const nextTop = box.top - delta;
        const nextBottom = box.bottom - delta;
        return nextTop >= headerBottom + 8 || nextBottom <= headerBottom + 2;
      });
    };

    const revealSectionStart = () => {
      const headerBottom = header.getBoundingClientRect().bottom;
      const sliced = visibleNodes('.hero-status, .section .eyebrow, .section h1, .section h2')
        .map((el) => ({ el, rect: el.getBoundingClientRect() }))
        .filter(({ rect }) => rect.top < headerBottom + 8 && rect.bottom > headerBottom + 1)
        .sort((a, b) => b.rect.bottom - a.rect.bottom)[0];
      if (!sliced) return;
      const section = sliced.el.closest('.hero, .section');
      const anchor = section?.querySelector('.hero-status, .eyebrow, h1, h2') || sliced.el;
      const delta = anchor.getBoundingClientRect().top - (headerBottom + 8);
      if (delta < -1) scrollByRoot(delta);
    };

    const clearHeaderSlices = () => {
      for (let pass = 0; pass < 4; pass += 1) {
        revealSectionStart();
        const headerBottom = header.getBoundingClientRect().bottom;
        const slicedHeading = visibleNodes('h1, h2')
          .map((el) => ({ el, rect: el.getBoundingClientRect() }))
          .filter(({ rect }) => rect.top < headerBottom - 1 && rect.bottom > headerBottom + 2)
          .sort((a, b) => a.rect.top - b.rect.top)[0];
        if (slicedHeading) {
          const visibleBelow = slicedHeading.rect.bottom - headerBottom;
          const delta = visibleBelow >= slicedHeading.rect.height * 0.55
            ? slicedHeading.rect.top - headerBottom - 12
            : slicedHeading.rect.bottom - headerBottom + 12;
          scrollByRoot(delta);
          continue;
        }

        const sliced = visibleNodes('h3, p, .btn, .hero-proof, .hero-status, .hero-micro, .portrait-caption, .lawyer-caption, .portrait-frame, .lawyer-photo img')
          .map((el) => ({ el, rect: el.getBoundingClientRect() }))
          .filter(({ rect }) => rect.top < headerBottom - 1 && rect.bottom > headerBottom + 2)
          .sort((a, b) => a.rect.top - b.rect.top)[0];
        if (!sliced) break;
        const delta = sliced.rect.bottom - headerBottom + 12;
        if (delta > 0 && delta < 220 && headingSafe(delta)) scrollByRoot(delta);
        else break;
      }
    };

    revealSectionStart();
    clearHeaderSlices();

    const headerBottom = header.getBoundingClientRect().bottom;
    const fold = foldBottom();
    const foldSliced = visibleNodes('h1, h2, h3, .section-lead, .btn')
      .map((el) => el.getBoundingClientRect())
      .filter((rect) => {
        const visible = Math.min(rect.bottom, fold) - Math.max(rect.top, headerBottom);
        const mostlyBelow = visible < rect.height * 0.35;
        return rect.top < fold - 2 && rect.bottom > fold + 0.5 && (!mostlyBelow || rect.height <= 72);
      })
      .sort((a, b) => a.top - b.top)[0];
    if (foldSliced) {
      const delta = foldSliced.bottom - fold + 6;
      if (delta > 0 && delta < 180 && headingSafe(delta)) scrollByRoot(delta);
      else {
        const hide = fold - foldSliced.top + 12;
        if (hide > 0 && hide < 220 && headingSafe(hide)) scrollByRoot(hide);
      }
    }

    clearHeaderSlices();
    revealSectionStart();
  }

  function hideSlicedHeadings() {
    settleChrome();
  }

  function initAnchorOffset() {
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const id = decodeURIComponent(link.getAttribute('href').slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      event.preventDefault();
      scrollToTarget(target);
      history.pushState(null, '', `#${id}`);
    });
    if (location.hash) {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) requestAnimationFrame(() => scrollToTarget(target, 'auto'));
    }
  }

  function initHeader() {
    const header = $('[data-header]');
    if (!header) return;
    const apply = () => header.classList.toggle('is-scrolled', scrollTop() > 8);
    apply();
    window.addEventListener('scroll', apply, { passive: true });
    $('[data-page-scroll]')?.addEventListener('scroll', apply, { passive: true });
  }

  function initScrollSettle() {
    let timer = 0;
    let settling = false;
    const run = () => {
      if (settling) return;
      settling = true;
      settleChrome();
      window.setTimeout(() => { settling = false; }, 40);
    };
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, 140);
    };
    window.addEventListener('scrollend', run);
    $('[data-page-scroll]')?.addEventListener('scrollend', run);
    window.addEventListener('scroll', schedule, { passive: true });
    $('[data-page-scroll]')?.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
  }

  function initCtaVisibility() {
    const heroCta = $('[data-hero-cta]');
    const close = $('[data-contact]');
    const headerCta = $('[data-header-cta]');
    const mobileBar = $('[data-mobile-bar]');
    if (!heroCta || !close) return;

    let heroVisible = true;
    let closeVisible = false;
    const mobileQuery = window.matchMedia('(max-width: 760px)');

    const observerRoot = () => {
      const shell = $('[data-page-scroll]');
      if (shell && getComputedStyle(shell).overflowY === 'auto') return shell;
      return null;
    };

    const heroCtaIsVisible = () => {
      const rect = heroCta.getBoundingClientRect();
      const headerBottom = $('[data-header]')?.getBoundingClientRect().bottom ?? 0;
      const viewBottom = observerRoot()?.getBoundingClientRect().bottom ?? window.innerHeight;
      const visibleTop = Math.max(rect.top, headerBottom);
      const visibleBottom = Math.min(rect.bottom, viewBottom);
      return visibleBottom - visibleTop >= rect.height * 0.4;
    };

    const closeIsActive = () => {
      const rect = close.getBoundingClientRect();
      const footer = document.querySelector('.site-footer')?.getBoundingClientRect();
      const viewBottom = observerRoot()?.getBoundingClientRect().bottom ?? window.innerHeight;
      return rect.top < viewBottom * 0.92 || Boolean(footer && footer.top < viewBottom);
    };

    const apply = () => {
      heroVisible = heroCtaIsVisible();
      closeVisible = closeIsActive();
      const showSecondary = !heroVisible && !closeVisible;
      if (headerCta) headerCta.classList.toggle('is-away', !showSecondary || mobileQuery.matches);
      if (mobileBar) {
        const showBar = showSecondary && mobileQuery.matches;
        const barChanged = mobileBar.hidden === showBar;
        mobileBar.hidden = !showBar;
        mobileBar.classList.toggle('is-visible', showBar);
        document.body.classList.toggle('has-mobile-bar', showBar);
        if (barChanged) {
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => settleChrome());
          });
        }
      }
    };

    if (!('IntersectionObserver' in window)) {
      heroVisible = false;
      apply();
      return;
    }

    let heroObserver;
    let closeObserver;
    const bindObservers = () => {
      heroObserver?.disconnect();
      closeObserver?.disconnect();
      const root = observerRoot();
      heroObserver = new IntersectionObserver(() => {
        apply();
      }, { root, threshold: [0, 0.4, 0.7, 1] });
      closeObserver = new IntersectionObserver(() => {
        apply();
      }, { root, threshold: [0, 0.08, 0.2, 0.4], rootMargin: '0px 0px -8% 0px' });
      heroObserver.observe(heroCta);
      closeObserver.observe(close);
    };

    bindObservers();
    window.addEventListener('scroll', apply, { passive: true });
    $('[data-page-scroll]')?.addEventListener('scroll', apply, { passive: true });
    window.addEventListener('resize', apply);
    mobileQuery.addEventListener('change', () => {
      bindObservers();
      apply();
    });
    apply();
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
      'Hola, Dr. Daniel Bohorques. Quiero una evaluación inicial confidencial.',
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
      situacion: (data) => (data.situacion ? '' : 'Elija la situación que más se parece a su caso.'),
      urgencia: (data) => (data.urgencia ? '' : 'Indique qué tan urgente es.'),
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
        area: data.situacion,
        urgency: data.urgencia,
        city: data.ciudad,
        ...utm,
      });
      trackPixel('Lead', { content_name: data.situacion, content_category: data.urgencia });
      track('whatsapp_click', { placement: 'calificador', area: data.situacion, ...utm });
      trackPixel('Contact', { content_name: 'calificador', content_category: data.situacion });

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

    $$('[data-preselect]').forEach((card) => {
      card.addEventListener('click', () => {
        const value = card.getAttribute('data-preselect');
        const input = $$(`input[name="situacion"]`, form).find((el) => el.value === value);
        if (input) {
          input.checked = true;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
        track('triage_select', { situation: value, ...utm });
      });
    });
  }

  const modules = [
    initMetaPixel,
    initWhatsAppLinks,
    initAnchorOffset,
    initHeader,
    initScrollSettle,
    initCtaVisibility,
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
