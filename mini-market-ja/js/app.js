/**
 * Mini Market J&A — interacción de la página.
 * Pinta los datos de la tienda, el catálogo y el pedido; arma el mensaje y abre WhatsApp.
 * Toda la lógica de negocio vive en pedido.js; aquí solo hay DOM y almacenamiento local.
 */
(function () {
  'use strict';

  if (!window.MiniMarket || !window.Pedido) {
    const catalogo = document.getElementById('catalogo');
    if (catalogo) {
      catalogo.textContent = 'No pudimos cargar la lista de productos. Recarga la página o visítanos en el local.';
    }
    console.error('Mini Market: no se cargó js/config.js o js/pedido.js. Revisa que no tengan errores de escritura.');
    return;
  }

  const { TIENDA, UNIDADES, CATEGORIAS, PRODUCTOS } = window.MiniMarket;
  const P = window.Pedido;

  const CLAVES = Object.freeze({ carrito: 'mmja:carrito:v1', cliente: 'mmja:cliente:v1' });
  const DURACION_AVISO_MS = 4500;
  const DURACION_DESHACER_MS = 7000;
  const ACTUALIZAR_HORARIO_MS = 60 * 1000;
  const TODAS = 'todas';
  const porId = new Map(PRODUCTOS.map((p) => [p.id, p]));

  const $ = (selector, raiz = document) => raiz.querySelector(selector);
  const $$ = (selector, raiz = document) => Array.from(raiz.querySelectorAll(selector));
  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (valor) => String(valor).replace(/[&<>"']/g, (c) => ESCAPES[c]);
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  /* ---------- Almacenamiento local (puede faltar en modo privado o estar lleno) ---------- */
  let avisoAlmacen = false;
  const almacen = {
    leer(clave) {
      try {
        return localStorage.getItem(clave);
      } catch (error) {
        return null;
      }
    },
    guardar(clave, valor) {
      try {
        localStorage.setItem(clave, valor);
      } catch (error) {
        if (!avisoAlmacen) console.warn('Mini Market: este navegador no deja guardar el pedido entre visitas.', error);
        avisoAlmacen = true;
      }
    },
  };

  /* ---------- Estado ---------- */
  const estado = {
    carrito: P.restaurarCarrito(almacen.leer(CLAVES.carrito), porId, UNIDADES),
    categoria: TODAS,
    consulta: '',
    opcion: new Map(), // id del producto → opción elegida en su tarjeta
    intentoEnvio: false,
    codigo: null, // se mantiene igual hasta empezar otro pedido
    ultimoMensaje: '',
  };

  const el = {
    catalogo: $('#catalogo'),
    chips: $('#chips'),
    buscar: $('#buscar'),
    resultado: $('#resultado-busqueda'),
    contador: $('#contador'),
    abrir: $('#abrir-carrito'),
    barra: $('#barra-pedido'),
    barraTexto: $('#barra-texto'),
    dialogo: $('#carrito'),
    cerrar: $('#cerrar-carrito'),
    vacio: $('#carrito-vacio'),
    lista: $('#carrito-lista'),
    form: $('#form-pedido'),
    pie: $('#carrito-pie'),
    total: $('#carrito-total'),
    enviar: $('#enviar'),
    copiar: $('#copiar-pedido'),
    vaciar: $('#vaciar'),
    vistaPedido: $('#vista-pedido'),
    vistaEnviado: $('#vista-enviado'),
    enviadoTitulo: $('#enviado-titulo'),
    enviadoCodigo: $('#enviado-codigo'),
    enviadoTexto: $('#enviado-texto'),
    bloqueDelivery: $('#bloque-delivery'),
    pago: $('#f-pago'),
    aviso: $('#aviso'),
    avisoCarrito: $('#aviso-carrito'),
    anuncio: $('#anuncio'),
    anuncioCarrito: $('#anuncio-carrito'),
  };

  let whatsappValido = true;
  try {
    P.enlaceWhatsApp(TIENDA.whatsapp);
  } catch (error) {
    whatsappValido = false;
    console.error('Mini Market: revisa el número de WhatsApp en js/config.js.', error);
  }

  /* ---------- Movimiento ---------- */
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const conMovimiento = () => !sinMovimiento.matches;

  /* ---------- Utilidades de producto ---------- */
  const opcionDe = (p) => estado.opcion.get(p.id) ?? (p.opciones?.[0] || '');
  const descripcion = (p, opcion) => `${p.nombre}${opcion ? ` ${opcion}` : ''}`.toLocaleLowerCase('es-VE');
  const rutaFoto = (p, ancho) => `assets/fotos/productos/${p.id}-${ancho}.webp`;
  const enPedido = (id) => estado.carrito.some((l) => l.id === id);

  /** Foto real del local si la hay; si no, la ilustración de la marca. */
  function htmlImagen(p, { miniatura = false } = {}) {
    if (p.foto) {
      return `<img class="producto__foto" src="${esc(rutaFoto(p, miniatura ? 240 : 480))}"`
        + (miniatura ? '' : ` srcset="${esc(rutaFoto(p, 240))} 240w, ${esc(rutaFoto(p, 480))} 480w" sizes="(max-width: 760px) 46vw, 240px"`)
        + ` alt="" width="${miniatura ? 240 : 480}" height="${miniatura ? 180 : 360}" loading="lazy" decoding="async">`;
    }
    return `<img class="producto__dibujo" src="assets/productos/${esc(p.id)}.svg" alt="" width="120" height="120" loading="lazy" decoding="async">`;
  }

  /* ---------- Avisos (visual) y anuncios (lectores de pantalla) ---------- */
  let temporizadorAviso = 0;

  function anunciar(texto) {
    const region = el.dialogo.open ? el.anuncioCarrito : el.anuncio;
    region.textContent = '';
    window.setTimeout(() => { region.textContent = texto; }, 60);
  }

  function ocultarAviso(caja, { animar = true } = {}) {
    if (caja.hidden) return;
    if (!animar || !conMovimiento()) {
      caja.classList.remove('saliendo');
      caja.hidden = true;
      return;
    }
    caja.classList.add('saliendo');
    window.setTimeout(() => {
      if (!caja.classList.contains('saliendo')) return; // otro aviso lo reutilizó
      caja.classList.remove('saliendo');
      caja.hidden = true;
    }, 200);
  }

  function avisar(texto, { deshacer } = {}) {
    const caja = el.dialogo.open ? el.avisoCarrito : el.aviso;
    const otra = caja === el.aviso ? el.avisoCarrito : el.aviso;
    const boton = $('[data-deshacer]', caja);
    ocultarAviso(otra, { animar: false });
    $('.aviso__texto', caja).textContent = texto;
    boton.hidden = !deshacer;
    boton.onclick = deshacer
      ? () => {
        ocultarAviso(caja);
        deshacer();
      }
      : null;
    caja.classList.remove('saliendo');
    if (!caja.hidden) {
      // Reinicia la entrada para que se note que el aviso cambió.
      caja.hidden = true;
      void caja.offsetWidth;
    }
    caja.hidden = false;
    anunciar(texto);
    window.clearTimeout(temporizadorAviso);
    temporizadorAviso = window.setTimeout(() => ocultarAviso(caja), deshacer ? DURACION_DESHACER_MS : DURACION_AVISO_MS);
  }

  /* ---------- Animaciones ---------- */
  let observarRevelado = () => {};

  /** Aparición al hacer scroll. Lo que ya está a la vista al cargar no se esconde. */
  function prepararRevelado() {
    if (!conMovimiento() || !('IntersectionObserver' in window)) return;
    const alto = window.innerHeight || document.documentElement.clientHeight;
    const observador = new IntersectionObserver((entradas) => {
      const visibles = entradas.filter((e) => e.isIntersecting).map((e) => e.target);
      visibles.forEach((nodo, i) => {
        const retardo = Math.min(i, 6) * 80;
        nodo.style.setProperty('--retardo', `${retardo}ms`);
        nodo.classList.add('visto');
        observador.unobserve(nodo);
        // Al terminar, el elemento recupera sus propias transiciones (hover, etc.).
        window.setTimeout(() => nodo.classList.remove('revelar', 'visto'), retardo + 900);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    observarRevelado = (nodos) => {
      for (const nodo of nodos) {
        if (nodo.getBoundingClientRect().top < alto * 0.94) continue;
        nodo.classList.add('revelar');
        observador.observe(nodo);
      }
    };
    observarRevelado($$('[data-revelar]'));
  }

  /** La foto del producto vuela hasta la bolsa del pedido. */
  function volarAlPedido(tarjeta) {
    if (!conMovimiento() || !tarjeta || typeof Element.prototype.animate !== 'function') return;
    const origen = $('.producto__img > img', tarjeta);
    // En pantallas grandes la barra inferior no se muestra (CSS): se vuela al botón de la cabecera.
    const barraVisible = !el.barra.hidden && el.barra.getClientRects().length > 0;
    const destino = barraVisible ? el.barra : el.abrir;
    if (!origen) return;
    const a = origen.getBoundingClientRect();
    const b = (destino === el.barra ? destino : el.contador).getBoundingClientRect();
    if (!a.width || !b.width) return;

    const tam = Math.min(a.width, a.height, 110);
    const x0 = a.left + a.width / 2 - tam / 2;
    const y0 = a.top + a.height / 2 - tam / 2;
    const dx = b.left + b.width / 2 - (x0 + tam / 2);
    const dy = b.top + b.height / 2 - (y0 + tam / 2);

    // Dos capas: una lleva el movimiento horizontal y la otra el vertical, así el recorrido hace curva.
    const capa = document.createElement('div');
    capa.className = 'volando';
    capa.style.left = `${x0}px`;
    capa.style.top = `${y0}px`;
    capa.style.width = `${tam}px`;
    capa.style.height = `${tam}px`;
    const clon = document.createElement('img');
    clon.src = origen.currentSrc || origen.src;
    clon.alt = '';
    if (origen.classList.contains('producto__dibujo')) clon.className = 'volando__dibujo';
    capa.append(clon);
    document.body.append(capa);

    const duracion = 720;
    const curvaY = dy > 0 ? 'cubic-bezier(.45,-0.55,.75,.95)' : 'cubic-bezier(.2,.6,.35,1)';
    capa.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }],
      { duration: duracion, easing: dy > 0 ? 'linear' : 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
    const vuelo = clon.animate([
      { transform: 'translateY(0) scale(1) rotate(0)', opacity: 1 },
      { transform: `translateY(${dy}px) scale(.16) rotate(-25deg)`, opacity: 0.55 },
    ], { duration: duracion, easing: curvaY, fill: 'forwards' });
    const terminar = () => {
      capa.remove();
      destino.classList.remove('recibe');
      void destino.offsetWidth;
      destino.classList.add('recibe');
    };
    vuelo.onfinish = terminar;
    vuelo.oncancel = terminar;
  }

  /** Sombra de la cabecera cuando la página ya bajó. */
  function prepararCabecera() {
    const cabecera = $('#cabecera');
    let pendiente = false;
    const revisar = () => {
      pendiente = false;
      cabecera.classList.toggle('con-sombra', window.scrollY > 8);
    };
    window.addEventListener('scroll', () => {
      if (pendiente) return;
      pendiente = true;
      window.requestAnimationFrame(revisar);
    }, { passive: true });
    revisar();
  }

  /* ---------- Foco: al repintar, el foco vuelve al mismo control (o al más cercano) ---------- */
  function alternativasDeFoco(clave) {
    const corte = clave.indexOf(':');
    const tipo = clave.slice(0, corte);
    const resto = clave.slice(corte + 1);
    const id = resto.split('|')[0];
    switch (tipo) {
      case 'menos': return [`mas:${resto}`, `agregar:${id}`];
      case 'mas': return [`menos:${resto}`];
      case 'agregar': return porId.has(id) ? [`mas:${P.claveLinea(id, opcionDe(porId.get(id)))}`] : [];
      case 'cmenos': return [`cmas:${resto}`];
      case 'cmas': return [`cmenos:${resto}`];
      default: return [];
    }
  }

  function conservarFoco(repintar) {
    const activo = document.activeElement;
    const clave = activo && activo.dataset ? activo.dataset.foco : '';
    repintar();
    if (!clave || (activo.isConnected && document.activeElement === activo)) return;
    for (const candidata of [clave, ...alternativasDeFoco(clave)]) {
      const nodo = document.querySelector(`[data-foco="${CSS.escape(candidata)}"]`);
      if (nodo && !nodo.disabled) {
        nodo.focus({ preventScroll: true });
        return;
      }
    }
    if (el.dialogo.open) ($('[data-foco^="cmenos:"]', el.lista) || el.cerrar).focus({ preventScroll: true });
  }

  /* ---------- Controles de cantidad (tarjeta y pedido) ---------- */
  function htmlPaso(p, opcion, cantidad, enCarrito) {
    const unidad = UNIDADES[p.unidad];
    const reglas = P.reglasDe(p, UNIDADES);
    const nombre = descripcion(p, opcion);
    const clave = P.claveLinea(p.id, opcion);
    const prefijo = enCarrito ? 'c' : '';
    const etiquetaMenos = cantidad <= reglas.minimo
      ? `Quitar ${nombre} del pedido`
      : `Quitar ${P.formatearCantidad(reglas.paso, unidad)} de ${nombre}`;
    const etiquetaMas = `Agregar ${P.formatearCantidad(reglas.paso, unidad)} más de ${nombre}`;
    const datos = `data-id="${esc(p.id)}" data-linea="${esc(opcion)}"`;
    return `<div class="paso${enCarrito ? ' paso--mini' : ''}">`
      + `<button type="button" data-accion="menos" ${datos} data-foco="${prefijo}menos:${esc(clave)}" aria-label="${esc(etiquetaMenos)}">−</button>`
      + `<output>${esc(P.formatearCantidad(cantidad, unidad))}</output>`
      + `<button type="button" data-accion="mas" ${datos} data-foco="${prefijo}mas:${esc(clave)}" aria-label="${esc(etiquetaMas)}"${cantidad >= reglas.maximo ? ' disabled' : ''}>+</button>`
      + '</div>';
  }

  function htmlAccion(p) {
    const opcion = opcionDe(p);
    const cantidad = P.cantidadEn(estado.carrito, p.id, opcion);
    if (cantidad > 0) return htmlPaso(p, opcion, cantidad, false);
    const minimo = P.formatearCantidad(P.reglasDe(p, UNIDADES).minimo, UNIDADES[p.unidad]);
    return `<button class="agregar" type="button" data-accion="mas" data-id="${esc(p.id)}" data-foco="agregar:${esc(p.id)}"`
      + ` aria-label="${esc(`Agregar ${minimo} de ${descripcion(p, opcion)}`)}">Agregar</button>`;
  }

  /* ---------- Catálogo ---------- */
  function htmlPrecio(p) {
    const unidad = UNIDADES[p.unidad];
    if (!P.tienePrecio(p)) return `<span class="etiqueta">${esc(unidad.por)}</span>`;
    return `<span class="producto__precio">${esc(P.formatearPrecio(p.precio, TIENDA.moneda))}</span>`
      + `<span class="etiqueta">${esc(unidad.etiqueta)}</span>`;
  }

  function htmlOpciones(p) {
    if (!p.opciones || p.opciones.length === 0) return '';
    const elegida = opcionDe(p);
    const botones = p.opciones.map((o) => '<label class="opcion">'
      + `<input type="radio" name="op-${esc(p.id)}" value="${esc(o)}" data-opcion="${esc(p.id)}"${o === elegida ? ' checked' : ''}>`
      + `<span>${esc(o)}</span></label>`).join('');
    return `<fieldset class="opciones"><legend class="sr">${esc(p.nombre)}: ¿cómo lo quieres?</legend>${botones}</fieldset>`;
  }

  function htmlTarjeta(p) {
    return `<article class="producto${p.foto ? ' producto--foto' : ''}" data-id="${esc(p.id)}" aria-labelledby="nombre-${esc(p.id)}">`
      + `<div class="producto__img">${htmlImagen(p)}</div>`
      + `<h4 class="producto__nombre" id="nombre-${esc(p.id)}">${esc(p.nombre)}</h4>`
      + `<p class="producto__info">${htmlPrecio(p)}</p>`
      + htmlOpciones(p)
      + '<div class="producto__accion"></div>'
      + '</article>';
  }

  function htmlCategoria(grupo) {
    return `<section class="categoria" aria-labelledby="cat-${esc(grupo.id)}">`
      + '<div class="categoria__cabeza">'
      + `<h3 id="cat-${esc(grupo.id)}">${esc(grupo.nombre)}</h3>`
      + (grupo.nota ? `<p class="categoria__nota">${esc(grupo.nota)}</p>` : '')
      + '</div>'
      + `<div class="rejilla">${grupo.productos.map(htmlTarjeta).join('')}</div>`
      + '</section>';
  }

  function htmlSinResultados(consulta) {
    let enlace = '';
    if (whatsappValido) {
      const pregunta = `Hola, ${TIENDA.nombre}. ¿Tienen ${P.limpiarTexto(consulta, 40)}?`;
      enlace = `<a class="boton boton--verde" href="${esc(P.enlaceWhatsApp(TIENDA.whatsapp, pregunta))}" target="_blank" rel="noopener">Preguntar por WhatsApp</a>`;
    }
    return '<div class="sin-resultados">'
      + `<p><strong>No encontramos «${esc(consulta)}» en la lista.</strong></p>`
      + '<p>Pregúntanos por WhatsApp y te decimos si lo hay en el local.</p>'
      + enlace + '</div>';
  }

  const ultimaAccion = new WeakMap(); // tarjeta → HTML pintado (evita repintar lo que no cambió)

  function actualizarTarjetas() {
    conservarFoco(() => {
      for (const tarjeta of $$('.producto', el.catalogo)) {
        const producto = porId.get(tarjeta.dataset.id);
        const html = htmlAccion(producto);
        const anterior = ultimaAccion.get(tarjeta);
        if (anterior !== html) {
          const accion = $('.producto__accion', tarjeta);
          accion.innerHTML = html;
          // El control de cantidad entra con un pequeño salto cuando reemplaza a "Agregar".
          if (anterior && anterior.includes('class="agregar"') && !html.includes('class="agregar"')) {
            $('.paso', accion)?.classList.add('paso--nuevo');
          }
          ultimaAccion.set(tarjeta, html);
        }
        const elegido = enPedido(producto.id);
        tarjeta.classList.toggle('en-pedido', elegido);
        const sello = $('.producto__sello', tarjeta);
        if (elegido && !sello) {
          const img = document.createElement('img');
          img.className = 'producto__sello';
          img.src = 'assets/logos/sello-color.svg';
          img.alt = '';
          img.width = 54;
          img.height = 40;
          tarjeta.append(img);
        } else if (!elegido && sello) {
          sello.remove();
        }
      }
    });
  }

  let catalogoPintado = false;

  function pintarCatalogo() {
    const visibles = PRODUCTOS.filter((p) => (estado.categoria === TODAS || p.categoria === estado.categoria)
      && P.coincide(p, estado.consulta));
    if (visibles.length === 0) {
      el.catalogo.innerHTML = htmlSinResultados(estado.consulta.trim());
    } else {
      const grupos = CATEGORIAS
        .map((c) => ({ ...c, productos: visibles.filter((p) => p.categoria === c.id) }))
        .filter((g) => g.productos.length > 0);
      el.catalogo.innerHTML = grupos.map(htmlCategoria).join('');
      actualizarTarjetas();
      const tarjetas = $$('.producto', el.catalogo);
      if (!catalogoPintado) {
        // Primera vez: las tarjetas aparecen al llegar a ellas.
        observarRevelado(tarjetas);
      } else if (conMovimiento()) {
        // Al filtrar o buscar: entran en cascada corta.
        tarjetas.forEach((t, i) => t.style.setProperty('--retardo', `${Math.min(i, 10) * 30}ms`));
        el.catalogo.classList.remove('cambiando');
        void el.catalogo.offsetWidth;
        el.catalogo.classList.add('cambiando');
      }
    }
    catalogoPintado = true;
    const consulta = estado.consulta.trim();
    el.resultado.textContent = consulta ? `${plural(visibles.length, 'producto', 'productos')} para «${consulta}».` : '';
  }

  function pintarChips() {
    const opciones = [{ id: TODAS, nombre: 'Todo' }, ...CATEGORIAS];
    el.chips.innerHTML = opciones.map((c) => `<button class="chip" type="button" data-categoria="${esc(c.id)}"`
      + ` aria-pressed="${c.id === estado.categoria}">${esc(c.nombre)}</button>`).join('');
  }

  function elegirCategoria(id) {
    estado.categoria = id;
    for (const chip of $$('.chip', el.chips)) chip.setAttribute('aria-pressed', String(chip.dataset.categoria === id));
    pintarCatalogo();
  }

  /* ---------- Pedido ---------- */
  function cambiarCarrito(nuevo) {
    estado.carrito = nuevo;
    almacen.guardar(CLAVES.carrito, P.serializarCarrito(nuevo));
    if (!el.vistaEnviado.hidden) mostrarVista('pedido');
    refrescarPedido();
  }

  function refrescarPedido() {
    actualizarTarjetas();
    pintarCarrito();
    actualizarContador();
  }

  function cambiarCantidad(producto, opcion, direccion, tarjeta = null) {
    const antes = P.cantidadEn(estado.carrito, producto.id, opcion);
    cambiarCarrito(P.ajustarCantidad(estado.carrito, producto, opcion, direccion, UNIDADES));
    const despues = P.cantidadEn(estado.carrito, producto.id, opcion);
    const nombre = descripcion(producto, opcion);
    if (tarjeta && despues > antes) volarAlPedido(tarjeta);
    if (antes === 0 && despues > 0) {
      avisar(`Agregaste ${P.formatearCantidad(despues, UNIDADES[producto.unidad])} de ${nombre}.`);
    } else if (despues === 0 && antes > 0) {
      avisar(`Quitaste ${nombre} del pedido.`);
    } else if (despues !== antes) {
      anunciar(`${nombre}: ${P.formatearCantidad(despues, UNIDADES[producto.unidad])}.`);
    }
  }

  function alPulsarCantidad(evento) {
    const boton = evento.target.closest('[data-accion]');
    if (!boton || boton.disabled) return;
    const producto = porId.get(boton.dataset.id);
    if (!producto) return;
    const opcion = boton.dataset.linea ?? opcionDe(producto);
    cambiarCantidad(producto, opcion, boton.dataset.accion === 'mas' ? 1 : -1, boton.closest('.producto'));
  }

  function htmlLinea(linea) {
    const { producto, opcion, cantidad, subtotal } = linea;
    const unidad = UNIDADES[producto.unidad];
    const detalle = [
      opcion,
      subtotal !== null ? P.formatearPrecio(subtotal, TIENDA.moneda) : unidad.por,
    ].filter(Boolean).join(' · ');
    return `<li class="linea${lineasNuevas.has(linea.clave) ? ' linea--nueva' : ''}">`
      + `<div class="linea__img">${htmlImagen(producto, { miniatura: true })}</div>`
      + '<div>'
      + `<p class="linea__nombre">${esc(producto.nombre)}</p>`
      + `<p class="linea__detalle">${esc(detalle)}</p>`
      + `<button class="enlace enlace--peligro" type="button" data-quitar="${esc(linea.clave)}"`
      + ` aria-label="${esc(`Quitar ${descripcion(producto, opcion)} del pedido`)}">Quitar</button>`
      + '</div>'
      + htmlPaso(producto, opcion, cantidad, true)
      + '</li>';
  }

  let lineasPintadas = null; // claves de la última vez, para animar solo las nuevas
  let lineasNuevas = new Set();

  function pintarCarrito() {
    const lineas = P.detallarLineas(estado.carrito, porId);
    const vacio = lineas.length === 0;
    el.vacio.hidden = !vacio;
    el.lista.hidden = vacio;
    el.form.hidden = vacio;
    el.pie.hidden = vacio;
    lineasNuevas = new Set(lineasPintadas ? lineas.map((l) => l.clave).filter((c) => !lineasPintadas.has(c)) : []);
    lineasPintadas = new Set(lineas.map((l) => l.clave));
    conservarFoco(() => { el.lista.innerHTML = lineas.map(htmlLinea).join(''); });

    const total = P.totalEstimado(lineas);
    const cuantos = plural(lineas.length, 'producto', 'productos');
    el.total.innerHTML = total.completo
      ? `${esc(cuantos)} · Total estimado <strong>${esc(P.formatearPrecio(total.total, TIENDA.moneda))}</strong>`
      : `${esc(cuantos)} · <strong>Precio del día</strong>. Te confirmamos el total por WhatsApp.`;
  }

  function actualizarContador() {
    const n = estado.carrito.length;
    if (el.contador.textContent !== String(n)) {
      el.contador.textContent = String(n);
      el.contador.classList.remove('pop');
      void el.contador.offsetWidth; // reinicia la animación
      el.contador.classList.add('pop');
    }
    el.contador.setAttribute('aria-label', plural(n, 'producto', 'productos'));
    el.barraTexto.textContent = `Ver mi pedido · ${plural(n, 'producto', 'productos')}`;
    actualizarBarra();
  }

  function actualizarBarra() {
    const visible = estado.carrito.length > 0 && !el.dialogo.open;
    el.barra.hidden = !visible;
    document.body.classList.toggle('con-barra', visible);
  }

  function abrirCarrito() {
    el.dialogo.classList.remove('cerrando');
    if (!el.dialogo.open) el.dialogo.showModal();
    actualizarBarra();
  }

  /** Cierra el pedido deslizándolo hacia afuera (o de golpe si se pidió menos movimiento). */
  function cerrarCarrito() {
    if (!el.dialogo.open || el.dialogo.classList.contains('cerrando')) return;
    if (!conMovimiento()) {
      el.dialogo.close();
      return;
    }
    el.dialogo.classList.add('cerrando');
    window.setTimeout(() => {
      if (!el.dialogo.classList.contains('cerrando')) return; // se volvió a abrir
      el.dialogo.classList.remove('cerrando');
      el.dialogo.close();
    }, 200);
  }

  function mostrarVista(vista) {
    const enviado = vista === 'enviado';
    el.vistaPedido.hidden = enviado;
    el.vistaEnviado.hidden = !enviado;
    el.avisoCarrito.hidden = true;
    if (enviado) {
      el.enviadoCodigo.textContent = estado.codigo;
      el.enviadoTexto.value = estado.ultimoMensaje;
      el.enviadoTitulo.focus();
    }
  }

  /* ---------- Datos del cliente ---------- */
  const CAMPOS = ['nombre', 'telefono', 'entrega', 'direccion', 'referencia', 'pago', 'notas'];
  const CAMPOS_CON_ERROR = ['nombre', 'telefono', 'entrega', 'direccion', 'pago'];

  function leerFormulario() {
    const datos = new FormData(el.form);
    return Object.fromEntries(CAMPOS.map((c) => [c, datos.get(c) ?? '']));
  }

  function validar() {
    return P.validarDatos(leerFormulario(), { formasDePago: TIENDA.formasDePago, deliveryActivo: TIENDA.delivery.activo });
  }

  function controlDe(campo) {
    return campo === 'entrega' ? $('fieldset', el.form) : el.form.elements[campo];
  }

  function mostrarErrores(errores) {
    for (const campo of CAMPOS_CON_ERROR) {
      const mensaje = errores[campo] || '';
      $(`#e-${campo}`).textContent = mensaje;
      if (mensaje) controlDe(campo).setAttribute('aria-invalid', 'true');
      else controlDe(campo).removeAttribute('aria-invalid');
    }
  }

  function enfocarPrimerError(errores) {
    const campo = CAMPOS_CON_ERROR.find((c) => errores[c]);
    if (!campo) return;
    const control = campo === 'entrega' ? $('input[name="entrega"]', el.form) : controlDe(campo);
    control.focus();
  }

  function guardarCliente() {
    almacen.guardar(CLAVES.cliente, JSON.stringify(leerFormulario()));
  }

  function restaurarCliente() {
    let guardado = {};
    try {
      guardado = JSON.parse(almacen.leer(CLAVES.cliente) || '{}') || {};
    } catch (error) {
      guardado = {};
    }
    for (const campo of ['nombre', 'telefono', 'direccion', 'referencia', 'notas']) {
      if (typeof guardado[campo] === 'string') el.form.elements[campo].value = guardado[campo].slice(0, 300);
    }
    if (TIENDA.formasDePago.includes(guardado.pago)) el.pago.value = guardado.pago;
    let entrega = ['retiro', 'delivery'].includes(guardado.entrega) ? guardado.entrega : '';
    if (!TIENDA.delivery.activo) entrega = 'retiro';
    if (entrega) $(`input[name="entrega"][value="${entrega}"]`, el.form).checked = true;
    actualizarDelivery();
  }

  function actualizarDelivery() {
    el.bloqueDelivery.hidden = el.form.elements.entrega.value !== 'delivery';
  }

  /** Valida y arma el mensaje. Devuelve null (y señala los errores) si falta algo. */
  function prepararPedido() {
    const lineas = P.detallarLineas(estado.carrito, porId);
    if (lineas.length === 0) return null;
    if (!whatsappValido) {
      avisar('Falta configurar el número de WhatsApp de la tienda.');
      return null;
    }
    estado.intentoEnvio = true;
    const resultado = validar();
    mostrarErrores(resultado.errores);
    if (!resultado.valido) {
      enfocarPrimerError(resultado.errores);
      avisar('Revisa los datos marcados en rojo.');
      return null;
    }
    estado.codigo = estado.codigo || P.generarCodigo(new Date(), TIENDA.zonaHoraria);
    estado.ultimoMensaje = P.construirMensaje({
      tienda: TIENDA, lineas, datos: resultado.datos, codigo: estado.codigo, unidades: UNIDADES,
    });
    return estado.ultimoMensaje;
  }

  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      avisar('Pedido copiado. Pégalo en el chat de WhatsApp.');
    } catch (error) {
      // Sin permiso de portapapeles: mostramos el texto seleccionado para copiarlo a mano.
      mostrarVista('enviado');
      const detalles = $('.enviado__mensaje', el.vistaEnviado);
      detalles.open = true;
      el.enviadoTexto.focus();
      el.enviadoTexto.select();
      avisar('No pudimos copiarlo solos. El texto ya está seleccionado: cópialo.');
    }
  }

  function empezarOtroPedido() {
    estado.codigo = null;
    estado.intentoEnvio = false;
    el.form.elements.notas.value = '';
    guardarCliente();
    mostrarErrores({});
    cambiarCarrito([]);
    mostrarVista('pedido');
    cerrarCarrito();
    window.setTimeout(() => avisar('Listo. Puedes armar un pedido nuevo.'), conMovimiento() ? 220 : 0);
  }

  /* ---------- Datos de la tienda ---------- */
  function pintarEstado() {
    const ahora = new Date();
    const estadoHorario = P.estadoHorario(TIENDA.horario, ahora, TIENDA.zonaHoraria);
    for (const nodo of $$('[data-estado]')) {
      nodo.classList.toggle('abierto', estadoHorario.abierto);
      $('.estado__texto', nodo).textContent = estadoHorario.texto;
    }
    const grupos = P.resumirHorario(TIENDA.horario);
    for (const lista of [$('#horario'), $('#horario-pie')]) {
      lista.innerHTML = grupos.map((g) => `<li${g.dias.includes(estadoHorario.dia) ? ' class="hoy"' : ''}>`
        + `<span>${esc(g.etiqueta)}</span><span>${esc(g.horas)}</span></li>`).join('');
    }
  }

  const coordenadasValidas = () => Number.isFinite(TIENDA.coordenadas?.lat) && Number.isFinite(TIENDA.coordenadas?.lng);

  /** Ficha del local en Google Maps (o una búsqueda con la dirección si no hay enlace). */
  function enlaceFicha() {
    if (/^https:\/\//i.test(TIENDA.mapa || '')) return TIENDA.mapa;
    const d = TIENDA.direccion;
    const busqueda = [TIENDA.nombre, d.calle, d.sector, d.ciudad].filter(Boolean).join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(busqueda)}`;
  }

  /** "Cómo llegar": abre la ruta en Google Maps directo hacia el local. */
  function enlaceRuta() {
    if (!coordenadasValidas()) return enlaceFicha();
    const { lat, lng } = TIENDA.coordenadas;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
  }

  function cargarMapa() {
    const contenedor = $('#mapa');
    const { lat, lng } = TIENDA.coordenadas;
    const marco = document.createElement('iframe');
    marco.className = 'mapa__marco';
    marco.title = `Mapa de ${TIENDA.nombre} en Google Maps`;
    marco.src = `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&hl=es&z=17&output=embed`;
    marco.loading = 'lazy';
    marco.referrerPolicy = 'strict-origin-when-cross-origin';
    marco.allowFullscreen = true;
    contenedor.classList.add('mapa--cargado');
    contenedor.replaceChildren(marco);
    marco.focus();
  }

  function pintarTienda() {
    const d = TIENDA.direccion;
    $('#aviso-demo').hidden = !TIENDA.modoDemo;
    $('#dir-calle').textContent = [d.calle, d.sector].filter(Boolean).join(', ');
    $('#dir-ciudad').textContent = [d.ciudad, d.codigoPostal].filter(Boolean).join(' ');
    const referencia = [d.referencia && `Referencia: ${d.referencia}`, d.plusCode && `Código plus: ${d.plusCode}`].filter(Boolean);
    $('#dir-ref').textContent = referencia.join(' · ');
    for (const nodo of $$('[data-dir-corta]')) {
      nodo.textContent = [d.calle, d.sector, [d.ciudad, d.codigoPostal].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    }
    $('#como-llegar').href = enlaceRuta();
    for (const a of $$('[data-ficha], #sello-resenas a')) a.href = enlaceFicha();
    if (coordenadasValidas()) {
      $('#cargar-mapa').addEventListener('click', cargarMapa);
    } else {
      $('#mapa').hidden = true;
    }

    const resenas = TIENDA.resenas || {};
    if (Number.isFinite(resenas.nota) && resenas.total > 0) {
      $('[data-resena-nota]').textContent = resenas.nota.toLocaleString('es-VE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      $('[data-resena-total]').textContent = plural(resenas.total, 'reseña', 'reseñas');
    } else {
      $('#sello-resenas').hidden = true;
    }
    $('#sello-delivery').hidden = !TIENDA.delivery.activo;

    for (const nodo of $$('[data-telefono], [data-telefono-texto]')) nodo.textContent = TIENDA.telefono;
    const llamadas = P.soloDigitos(TIENDA.llamadas || TIENDA.whatsapp);
    for (const a of $$('[data-llamar], [data-telefono-enlace]')) a.href = `tel:+${llamadas}`;
    if (whatsappValido) {
      const saludo = P.enlaceWhatsApp(TIENDA.whatsapp, `Hola, ${TIENDA.nombre}.`);
      for (const a of $$('[data-whatsapp]')) a.href = saludo;
    }
    const usuario = String(TIENDA.instagram || '').replace(/^@/, '').trim();
    if (/^[A-Za-z0-9._]{1,30}$/.test(usuario)) {
      $('#pie-instagram').hidden = false;
      $('#pie-instagram a').href = `https://www.instagram.com/${usuario}/`;
      $('#pie-instagram a').textContent = `Instagram @${usuario}`;
    }
    $('#anio').textContent = String(new Date().getFullYear());

    el.pago.innerHTML = '<option value="">Elige una opción</option>'
      + TIENDA.formasDePago.map((f) => `<option value="${esc(f)}">${esc(f)}</option>`).join('');
    $('#nota-delivery').textContent = TIENDA.delivery.nota || '';
    $('#opcion-delivery').hidden = !TIENDA.delivery.activo;
    if (!TIENDA.delivery.activo) $('.segmentos', el.form).style.gridTemplateColumns = '1fr';

    pintarEstado();
    // La ficha para Google (JSON-LD) está escrita en index.html; tests/sitio.test.js
    // comprueba que coincida con estos datos.
  }

  /* ---------- Eventos ---------- */
  function conectarEventos() {
    el.chips.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-categoria]');
      if (chip) elegirCategoria(chip.dataset.categoria);
    });
    el.buscar.addEventListener('input', () => {
      estado.consulta = el.buscar.value;
      if (estado.consulta.trim() && estado.categoria !== TODAS) elegirCategoria(TODAS);
      else pintarCatalogo();
    });

    el.catalogo.addEventListener('click', alPulsarCantidad);
    el.catalogo.addEventListener('change', (e) => {
      const radio = e.target.closest('[data-opcion]');
      if (!radio) return;
      estado.opcion.set(radio.dataset.opcion, radio.value);
      actualizarTarjetas();
    });

    el.lista.addEventListener('click', (e) => {
      const quitar = e.target.closest('[data-quitar]');
      if (quitar) {
        const antes = estado.carrito;
        const linea = antes.find((l) => l.clave === quitar.dataset.quitar);
        cambiarCarrito(P.quitarLinea(antes, quitar.dataset.quitar));
        if (linea) avisar(`Quitaste ${descripcion(porId.get(linea.id), linea.opcion)}.`, { deshacer: () => cambiarCarrito(antes) });
        return;
      }
      alPulsarCantidad(e);
    });

    el.abrir.addEventListener('click', abrirCarrito);
    el.barra.addEventListener('click', abrirCarrito);
    el.cerrar.addEventListener('click', cerrarCarrito);
    el.dialogo.addEventListener('click', (e) => { if (e.target === el.dialogo) cerrarCarrito(); });
    el.dialogo.addEventListener('cancel', (e) => {
      // Escape: misma salida animada que el botón de cerrar.
      if (!conMovimiento()) return;
      e.preventDefault();
      cerrarCarrito();
    });
    el.dialogo.addEventListener('close', () => {
      el.dialogo.classList.remove('cerrando');
      el.avisoCarrito.hidden = true;
      actualizarBarra();
    });
    $('[data-cerrar-y-ver]').addEventListener('click', () => {
      cerrarCarrito();
      $('#productos').scrollIntoView({ behavior: conMovimiento() ? 'smooth' : 'auto' });
    });
    for (const boton of [el.abrir, el.barra]) {
      boton.addEventListener('animationend', () => boton.classList.remove('recibe'));
    }

    el.form.addEventListener('submit', (e) => e.preventDefault());
    el.form.addEventListener('input', () => {
      guardarCliente();
      if (estado.intentoEnvio) mostrarErrores(validar().errores);
    });
    el.form.addEventListener('change', (e) => {
      if (e.target.name === 'entrega') actualizarDelivery();
      guardarCliente();
      if (estado.intentoEnvio) mostrarErrores(validar().errores);
    });

    el.enviar.addEventListener('click', (e) => {
      const mensaje = prepararPedido();
      if (!mensaje) {
        e.preventDefault();
        return;
      }
      // El enlace sigue su curso y abre WhatsApp con el pedido ya escrito.
      el.enviar.href = P.enlaceWhatsApp(TIENDA.whatsapp, mensaje);
      window.setTimeout(() => mostrarVista('enviado'), 80);
    });
    el.copiar.addEventListener('click', () => {
      const mensaje = prepararPedido();
      if (mensaje) copiar(mensaje);
    });
    el.vaciar.addEventListener('click', () => {
      const antes = estado.carrito;
      cambiarCarrito([]);
      avisar('Vaciaste tu pedido.', { deshacer: () => cambiarCarrito(antes) });
    });

    $('#copiar-enviado').addEventListener('click', () => copiar(estado.ultimoMensaje));
    $('#nuevo-pedido').addEventListener('click', empezarOtroPedido);
    $('#volver-pedido').addEventListener('click', () => mostrarVista('pedido'));

    // Si el cliente tiene la web abierta en dos pestañas, ambas muestran el mismo pedido.
    window.addEventListener('storage', (e) => {
      if (e.key !== CLAVES.carrito) return;
      estado.carrito = P.restaurarCarrito(e.newValue, porId, UNIDADES);
      refrescarPedido();
    });
  }

  /* ---------- Arranque ---------- */
  pintarTienda();
  pintarChips();
  prepararRevelado();
  pintarCatalogo();
  restaurarCliente();
  refrescarPedido();
  conectarEventos();
  prepararCabecera();
  window.setInterval(pintarEstado, ACTUALIZAR_HORARIO_MS);
})();
