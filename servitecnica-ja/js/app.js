/**
 * Servitécnica J&A — interacción de la página.
 * Pinta los datos del local, el catálogo de repuestos, la lista y la orden de servicio;
 * arma los mensajes y abre WhatsApp.
 * Toda la lógica de negocio vive en pedido.js; aquí solo hay DOM y almacenamiento local.
 */
(function () {
  'use strict';

  if (!window.Servitecnica || !window.Pedido) {
    const catalogo = document.getElementById('catalogo');
    if (catalogo) {
      catalogo.textContent = 'No pudimos cargar la lista de repuestos. Recarga la página o visítanos en el local.';
    }
    console.error('Servitécnica: no se cargó js/config.js o js/pedido.js. Revisa que no tengan errores de escritura.');
    return;
  }

  const { TIENDA, UNIDADES, CATEGORIAS, PRODUCTOS, EQUIPOS, MOMENTOS } = window.Servitecnica;
  const P = window.Pedido;

  const CLAVES = Object.freeze({ carrito: 'stja:carrito:v1', cliente: 'stja:cliente:v1', servicio: 'stja:servicio:v1' });
  const DURACION_AVISO_MS = 4500;
  const DURACION_DESHACER_MS = 7000;
  const ACTUALIZAR_HORARIO_MS = 60 * 1000;
  const TODAS = 'todas';
  const porId = new Map(PRODUCTOS.map((p) => [p.id, p]));
  const categoriaPorId = new Map(CATEGORIAS.map((c) => [c.id, c]));

  const $ = (selector, raiz = document) => raiz.querySelector(selector);
  const $$ = (selector, raiz = document) => Array.from(raiz.querySelectorAll(selector));
  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (valor) => String(valor).replace(/[&<>"']/g, (c) => ESCAPES[c]);
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const formatearNumero = (n, decimales = 0) => n.toLocaleString('es-VE', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
  /** "10:00 p. m." no se parte en dos líneas. */
  const sinCortes = (texto) => texto.replace(/ ([ap])\. m\./g, '\u00a0$1.\u00a0m.');
  const enMinuscula = (texto) => texto.charAt(0).toLocaleLowerCase('es-VE') + texto.slice(1);
  /** "a, b y c" */
  function listaNatural(items) {
    if (typeof Intl !== 'undefined' && Intl.ListFormat) return new Intl.ListFormat('es', { type: 'conjunction' }).format(items);
    return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
  }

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
        if (!avisoAlmacen) console.warn('Servitécnica: este navegador no deja guardar la lista entre visitas.', error);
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
    console.error('Servitécnica: revisa el número de WhatsApp en js/config.js.', error);
  }

  /* ---------- Movimiento ---------- */
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const conMovimiento = () => !sinMovimiento.matches;

  /* ---------- Utilidades de producto ---------- */
  const opcionDe = (p) => estado.opcion.get(p.id) ?? (p.opciones?.[0] || '');
  const descripcion = (p, opcion) => P.nombreLinea(p, opcion);
  const rutaFoto = (p, ancho) => `assets/fotos/productos/${p.id}-${ancho}.webp`;
  const enPedido = (id) => estado.carrito.some((l) => l.id === id);

  /** Foto del producto (ver herramientas/fotos.json y el README para cambiarlas). */
  function htmlImagen(p, { miniatura = false } = {}) {
    return `<img class="producto__foto" src="${esc(rutaFoto(p, miniatura ? 240 : 480))}"`
      + (miniatura ? '' : ` srcset="${esc(rutaFoto(p, 240))} 240w, ${esc(rutaFoto(p, 480))} 480w" sizes="(max-width: 760px) 46vw, 240px"`)
      + ` alt="" width="${miniatura ? 240 : 480}" height="${miniatura ? 180 : 360}" loading="lazy" decoding="async">`;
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

  /** Sombra de la cabecera cuando la página ya bajó, y la barrita naranja de cuánto falta por ver. */
  function prepararCabecera() {
    const cabecera = $('#cabecera');
    let pendiente = false;
    const revisar = () => {
      pendiente = false;
      const y = window.scrollY;
      const recorrido = document.documentElement.scrollHeight - window.innerHeight;
      cabecera.classList.toggle('con-sombra', y > 8);
      cabecera.style.setProperty('--avance', recorrido > 0 ? Math.min(1, y / recorrido).toFixed(4) : '0');
    };
    const pedir = () => {
      if (pendiente) return;
      pendiente = true;
      window.requestAnimationFrame(revisar);
    };
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir, { passive: true });
    revisar();
  }

  /** Detalles que se animan una sola vez al llegar a ellos (atributo data-animar).
   *  Se observa al contenedor: el detalle puede estar oculto (clip-path) y así no contaría como visible. */
  function prepararAnimar() {
    if (!conMovimiento() || !('IntersectionObserver' in window)) return;
    const porContenedor = new Map();
    const observador = new IntersectionObserver((entradas) => {
      for (const entrada of entradas) {
        if (!entrada.isIntersecting) continue;
        observador.unobserve(entrada.target);
        for (const nodo of porContenedor.get(entrada.target) || []) {
          nodo.classList.remove('por-animar');
          nodo.classList.add('en-vista');
          for (const cifra of $$('[data-contar]', nodo)) contar(cifra);
        }
      }
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    for (const nodo of $$('[data-animar]')) {
      const contenedor = nodo.parentElement;
      nodo.classList.add('por-animar');
      for (const cifra of $$('[data-contar]', nodo)) cifra.textContent = formatearNumero(0, Number(cifra.dataset.decimales || 0));
      if (!porContenedor.has(contenedor)) porContenedor.set(contenedor, []);
      porContenedor.get(contenedor).push(nodo);
      observador.observe(contenedor);
    }
  }

  /** Cuenta de 0 hasta la cifra final (24 repuestos, 4 tipos de equipo…). */
  function contar(nodo) {
    const final = Number(nodo.dataset.contar);
    const decimales = Number(nodo.dataset.decimales || 0);
    if (!Number.isFinite(final)) return;
    const duracion = 1300;
    const inicio = performance.now();
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - inicio) / duracion);
      nodo.textContent = formatearNumero(final * (1 - (1 - t) ** 3), decimales);
      if (t < 1) window.requestAnimationFrame(paso);
    };
    window.requestAnimationFrame(paso);
  }

  /** La foto de la franja del emblema se desplaza más lento que la página (paralaje). */
  function prepararParalaje() {
    const seccion = $('#taller');
    const foto = $('.taller__fondo img', seccion);
    if (!seccion || !foto || !conMovimiento() || !('IntersectionObserver' in window)) return;
    let activa = false;
    let pendiente = false;
    const mover = () => {
      pendiente = false;
      const caja = seccion.getBoundingClientRect();
      const alto = window.innerHeight;
      const avance = (alto - caja.top) / (alto + caja.height); // 0 → 1 mientras cruza la pantalla
      const rango = caja.height * 0.12;
      foto.style.setProperty('--desplazar', `${((avance - 0.5) * 2 * rango).toFixed(1)}px`);
    };
    const pedir = () => {
      if (!activa || pendiente) return;
      pendiente = true;
      window.requestAnimationFrame(mover);
    };
    new IntersectionObserver(([entrada]) => {
      activa = entrada.isIntersecting;
      pedir();
    }).observe(seccion);
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir, { passive: true });
  }

  /** Portada: al terminar la entrada las cajas quedan libres; con mouse, las piezas se mueven con el puntero. */
  function prepararPortada() {
    const arte = $('#portada-arte');
    if (!arte || !conMovimiento()) return;
    const ultima = $('.orden__sello', arte);
    const listo = () => arte.classList.add('listo');
    ultima.addEventListener('animationend', (e) => { if (e.target === ultima) listo(); });
    window.setTimeout(listo, 4200); // por si la animación no llegó a correr

    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const portada = arte.closest('.portada');
    let pendiente = false;
    let x = 0;
    let y = 0;
    const aplicar = () => {
      pendiente = false;
      arte.style.setProperty('--mx', x.toFixed(3));
      arte.style.setProperty('--my', y.toFixed(3));
    };
    const pedir = () => {
      if (pendiente) return;
      pendiente = true;
      window.requestAnimationFrame(aplicar);
    };
    portada.addEventListener('pointermove', (e) => {
      const caja = portada.getBoundingClientRect();
      x = ((e.clientX - caja.left) / caja.width - 0.5) * 2;
      y = ((e.clientY - caja.top) / caja.height - 0.5) * 2;
      pedir();
    });
    portada.addEventListener('pointerleave', () => {
      x = 0;
      y = 0;
      pedir();
    });
  }

  /** Marca en el menú la sección que se está viendo. */
  function prepararNavegacion() {
    if (!('IntersectionObserver' in window)) return;
    const porSeccion = new Map();
    for (const enlace of $$('.nav a[href^="#"]')) {
      const seccion = document.getElementById(enlace.getAttribute('href').slice(1));
      if (seccion) porSeccion.set(seccion, enlace);
    }
    const visibles = new Set();
    const observador = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (e.isIntersecting) visibles.add(e.target);
        else visibles.delete(e.target);
      }
      for (const [seccion, enlace] of porSeccion) enlace.classList.toggle('activo', visibles.has(seccion));
    }, { rootMargin: '-45% 0px -50% 0px' });
    for (const seccion of porSeccion.keys()) observador.observe(seccion);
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
      ? `Quitar ${nombre} de la lista`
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
    return `<fieldset class="opciones"><legend class="sr">${esc(p.nombre)}: ¿cuál necesitas?</legend>${botones}</fieldset>`;
  }

  function htmlTarjeta(p) {
    const categoria = categoriaPorId.get(p.categoria);
    return `<article class="producto cat-${esc(p.categoria)}" data-id="${esc(p.id)}" aria-labelledby="nombre-${esc(p.id)}">`
      + `<div class="producto__img">${htmlImagen(p)}<span class="rotulo">${esc(categoria ? categoria.nombre : '')}</span></div>`
      + `<h4 class="producto__nombre" id="nombre-${esc(p.id)}">${esc(p.nombre)}</h4>`
      + `<p class="producto__info">${htmlPrecio(p)}</p>`
      + htmlOpciones(p)
      + '<div class="producto__accion"></div>'
      + '</article>';
  }

  function htmlCategoria(grupo) {
    return `<section class="categoria cat-${esc(grupo.id)}" aria-labelledby="cat-${esc(grupo.id)}">`
      + '<div class="categoria__cabeza">'
      + `<h3 id="cat-${esc(grupo.id)}">${esc(grupo.nombre)}</h3>`
      + (grupo.equipo ? `<p class="categoria__nota">${esc(grupo.equipo)}</p>` : '')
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
      + `<p><strong>No encontramos «${esc(consulta)}» en el catálogo.</strong></p>`
      + '<p>Pregúntanos por WhatsApp: tenemos más piezas de las que caben aquí.</p>'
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
          img.src = 'assets/logos/emblema-color.svg';
          img.alt = '';
          img.width = 44;
          img.height = 44;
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
      for (const foto of $$('.producto__foto', el.catalogo)) {
        if (foto.complete && foto.naturalWidth) foto.classList.add('cargada');
      }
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
    el.resultado.textContent = consulta ? `${plural(visibles.length, 'repuesto', 'repuestos')} para «${consulta}».` : '';
  }

  function pintarChips() {
    const opciones = [{ id: TODAS, nombre: 'Todos' }, ...CATEGORIAS];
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
      avisar(`Quitaste ${nombre} de la lista.`);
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
      + ` aria-label="${esc(`Quitar ${descripcion(producto, opcion)} de la lista`)}">Quitar</button>`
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
    const cuantos = plural(lineas.length, 'repuesto', 'repuestos');
    el.total.innerHTML = total.completo
      ? `${esc(cuantos)} · Total estimado <strong>${esc(P.formatearPrecio(total.total, TIENDA.moneda))}</strong>`
      : `${esc(cuantos)} · <strong>Precio por confirmar</strong>. Te lo decimos por WhatsApp según tu equipo.`;
  }

  function actualizarContador() {
    const n = estado.carrito.length;
    if (el.contador.textContent !== String(n)) {
      el.contador.textContent = String(n);
      el.contador.classList.remove('pop');
      void el.contador.offsetWidth; // reinicia la animación
      el.contador.classList.add('pop');
    }
    el.contador.setAttribute('aria-label', plural(n, 'repuesto', 'repuestos'));
    el.barraTexto.textContent = `Ver mi lista · ${plural(n, 'repuesto', 'repuestos')}`;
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

  /** Cierra la lista deslizándola hacia afuera (o de golpe si se pidió menos movimiento). */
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
  const CAMPOS = ['nombre', 'telefono', 'equipo', 'instalacion', 'entrega', 'direccion', 'referencia', 'pago', 'notas'];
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
    for (const campo of ['nombre', 'telefono', 'equipo', 'direccion', 'referencia', 'notas']) {
      if (typeof guardado[campo] === 'string') el.form.elements[campo].value = guardado[campo].slice(0, 300);
    }
    el.form.elements.instalacion.checked = guardado.instalacion === 'si';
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
      avisar('Falta configurar el número de WhatsApp del local.');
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
    estado.codigo = estado.codigo || P.generarCodigo(new Date(), TIENDA.zonaHoraria, Math.random, 'ST');
    estado.ultimoMensaje = P.construirMensaje({
      tienda: TIENDA, lineas, datos: resultado.datos, codigo: estado.codigo, unidades: UNIDADES,
    });
    return estado.ultimoMensaje;
  }

  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      avisar('Lista copiada. Pégala en el chat de WhatsApp.');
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
    window.setTimeout(() => avisar('Listo. Puedes armar una lista nueva.'), conMovimiento() ? 220 : 0);
  }

  /* ---------- Datos de la tienda ---------- */
  function pintarEstado() {
    const ahora = new Date();
    const estadoHorario = P.estadoHorario(TIENDA.horario, ahora, TIENDA.zonaHoraria);
    for (const nodo of $$('[data-estado]')) {
      nodo.classList.toggle('abierto', estadoHorario.abierto);
      $('.estado__texto', nodo).textContent = sinCortes(estadoHorario.texto);
    }
    const grupos = P.resumirHorario(TIENDA.horario);
    for (const lista of [$('#horario'), $('#horario-pie')]) {
      lista.innerHTML = grupos.map((g) => `<li${g.dias.includes(estadoHorario.dia) ? ' class="hoy"' : ''}>`
        + `<span>${esc(g.etiqueta)}</span><span>${esc(g.horas)}</span></li>`).join('');
    }
    const resumen = grupos.map((g) => `${g.etiqueta}, ${g.horas}`).join('; ');
    for (const nodo of $$('[data-horario-texto]')) nodo.textContent = sinCortes(resumen);
    // La cifra "7 a. m. a 10 p. m." solo tiene sentido si el horario es igual toda la semana.
    const cifra = $('.cifras__horas');
    const unico = grupos.length === 1 && grupos[0].dias.length === 7 && grupos[0].horas !== 'Cerrado';
    cifra.parentElement.hidden = !unico;
    if (unico) {
      const turno = TIENDA.horario.find(Boolean);
      const corta = (hhmm) => P.formatearHora(hhmm).replace(':00', '');
      cifra.textContent = sinCortes(`${corta(turno.abre)} a ${corta(turno.cierra)}`);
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
    for (const a of $$('[data-ficha]')) a.href = enlaceFicha();

    if (TIENDA.vecino && /^https:\/\//i.test(TIENDA.vecino.web || '')) {
      for (const a of $$('[data-vecino]')) a.href = TIENDA.vecino.web;
    }
    const cifraProductos = $('#cifra-productos');
    cifraProductos.textContent = String(PRODUCTOS.length);
    cifraProductos.dataset.contar = String(PRODUCTOS.length);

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
    $('.segmentos', el.form).classList.toggle('segmentos--uno', !TIENDA.delivery.activo);

    // Preguntas frecuentes y contacto
    for (const nodo of $$('[data-pagos]')) nodo.textContent = listaNatural(TIENDA.formasDePago.map(enMinuscula));
    for (const nodo of $$('[data-nota-delivery]')) nodo.textContent = TIENDA.delivery.nota || '';
    $('#pregunta-delivery').hidden = !TIENDA.delivery.activo;
    // Servicio técnico a domicilio
    const domicilio = TIENDA.domicilio || { activo: false };
    for (const nodo of $$('[data-nota-domicilio]')) nodo.textContent = domicilio.nota || '';
    $('#pregunta-domicilio').hidden = !domicilio.activo;
    $('#motivo-domicilio').hidden = !domicilio.activo;
    $('#opcion-domicilio').hidden = !domicilio.activo;
    $('#paso-costo').textContent = domicilio.activo
      ? 'Te confirmamos el día y el costo de la visita antes de ir.'
      : 'Te confirmamos cuándo puedes traer el equipo al local.';
    $('.segmentos', $('#form-servicio')).classList.toggle('segmentos--uno', !domicilio.activo);

    pintarEstado();
    // La ficha para Google (JSON-LD) está escrita en index.html; tests/sitio.test.js
    // comprueba que coincida con estos datos.
  }

  /* ---------- Contacto: el mensaje sale escrito a WhatsApp ---------- */
  const CAMPOS_CONTACTO = ['nombre', 'motivo', 'mensaje'];

  function prepararContacto() {
    const form = $('#form-contacto');
    if (!form) return;
    let intento = false;
    const leer = () => ({
      nombre: P.limpiarTexto(form.elements.nombre.value, 60),
      motivo: P.limpiarTexto(form.elements.motivo.value, 60),
      mensaje: P.limpiarTexto(form.elements.mensaje.value, 500),
    });
    const revisar = (datos) => {
      const errores = {};
      if (datos.nombre.length < 2) errores.nombre = 'Escribe tu nombre.';
      if (!datos.motivo) errores.motivo = 'Elige de qué se trata.';
      if (datos.mensaje.length < 3) errores.mensaje = 'Escribe tu mensaje.';
      return errores;
    };
    const pintarErrores = (errores) => {
      for (const campo of CAMPOS_CONTACTO) {
        $(`#ec-${campo}`).textContent = errores[campo] || '';
        if (errores[campo]) form.elements[campo].setAttribute('aria-invalid', 'true');
        else form.elements[campo].removeAttribute('aria-invalid');
      }
    };
    const alCambiar = () => { if (intento) pintarErrores(revisar(leer())); };
    form.addEventListener('input', alCambiar);
    form.addEventListener('change', alCambiar);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      intento = true;
      const datos = leer();
      const errores = revisar(datos);
      pintarErrores(errores);
      const primero = CAMPOS_CONTACTO.find((c) => errores[c]);
      if (primero) {
        form.elements[primero].focus();
        avisar('Revisa los datos marcados en rojo.');
        return;
      }
      if (!whatsappValido) {
        avisar('Falta configurar el número de WhatsApp del local.');
        return;
      }
      const texto = `Hola, ${TIENDA.nombre}. Soy ${datos.nombre}.\nMotivo: ${datos.motivo}\n\n${datos.mensaje}`;
      const enlace = P.enlaceWhatsApp(TIENDA.whatsapp, texto);
      const ventana = window.open(enlace, '_blank');
      if (ventana) ventana.opener = null;
      else window.location.href = enlace; // el navegador bloqueó la pestaña nueva
      avisar('Abrimos WhatsApp con tu mensaje. Solo falta tocar Enviar.');
    });
  }

  /* ---------- Orden de servicio: sale escrita a WhatsApp ---------- */
  const CAMPOS_SERVICIO = ['nombre', 'telefono', 'equipo', 'marca', 'falla', 'lugar', 'direccion', 'referencia', 'momento'];
  const CAMPOS_SERVICIO_ERROR = ['nombre', 'telefono', 'equipo', 'falla', 'lugar', 'direccion'];

  function prepararServicio() {
    const form = $('#form-servicio');
    if (!form) return;
    const domicilioActivo = Boolean(TIENDA.domicilio && TIENDA.domicilio.activo);
    const opciones = (lista, vacia) => `<option value="">${esc(vacia)}</option>`
      + lista.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
    form.elements.equipo.innerHTML = opciones(EQUIPOS, 'Elige el equipo');
    form.elements.momento.innerHTML = opciones(MOMENTOS, 'Cuando puedan');

    // El número de la orden se ve en el papel desde el principio y viaja en el mensaje.
    let codigo = P.generarCodigo(new Date(), TIENDA.zonaHoraria, Math.random, 'OS');
    $('#orden-codigo').textContent = codigo;

    const bloqueDomicilio = $('#bloque-domicilio');
    const actualizarLugar = () => { bloqueDomicilio.hidden = form.elements.lugar.value !== 'domicilio'; };
    const leer = () => Object.fromEntries(CAMPOS_SERVICIO.map((c) => [c, (form.elements[c] && form.elements[c].value) || '']));
    const validar = () => P.validarServicio(leer(), { equipos: EQUIPOS, momentos: MOMENTOS, domicilioActivo });
    const controlDe = (campo) => (campo === 'lugar' ? $('fieldset', form) : form.elements[campo]);
    const pintarErrores = (errores) => {
      for (const campo of CAMPOS_SERVICIO_ERROR) {
        $(`#es-${campo}`).textContent = errores[campo] || '';
        if (errores[campo]) controlDe(campo).setAttribute('aria-invalid', 'true');
        else controlDe(campo).removeAttribute('aria-invalid');
      }
    };
    const guardar = () => {
      const datos = leer();
      almacen.guardar(CLAVES.servicio, JSON.stringify({
        nombre: datos.nombre, telefono: datos.telefono, direccion: datos.direccion, referencia: datos.referencia,
      }));
    };

    // Lo que el cliente ya escribió antes (aquí o en su lista de repuestos).
    let guardado = {};
    try {
      guardado = { ...JSON.parse(almacen.leer(CLAVES.cliente) || '{}'), ...JSON.parse(almacen.leer(CLAVES.servicio) || '{}') };
    } catch (error) {
      guardado = {};
    }
    for (const campo of ['nombre', 'telefono', 'direccion', 'referencia']) {
      if (typeof guardado[campo] === 'string' && !form.elements[campo].value) form.elements[campo].value = guardado[campo].slice(0, 160);
    }
    if (!domicilioActivo) $('input[name="lugar"][value="local"]', form).checked = true;
    actualizarLugar();

    let intento = false;
    const alCambiar = (e) => {
      if (e.target.name === 'lugar') actualizarLugar();
      guardar();
      if (intento) pintarErrores(validar().errores);
    };
    form.addEventListener('input', alCambiar);
    form.addEventListener('change', alCambiar);

    // "Pedir técnico" en una tarjeta de servicio deja elegido ese equipo en la orden.
    for (const boton of $$('[data-equipo]')) {
      boton.addEventListener('click', () => {
        if (EQUIPOS.includes(boton.dataset.equipo)) form.elements.equipo.value = boton.dataset.equipo;
        if (intento) pintarErrores(validar().errores);
        form.classList.remove('resaltar');
        void form.offsetWidth;
        form.classList.add('resaltar');
      });
    }
    form.addEventListener('animationend', () => form.classList.remove('resaltar'));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      intento = true;
      const resultado = validar();
      pintarErrores(resultado.errores);
      const primero = CAMPOS_SERVICIO_ERROR.find((c) => resultado.errores[c]);
      if (primero) {
        (primero === 'lugar' ? $('input[name="lugar"]', form) : form.elements[primero]).focus();
        avisar('Revisa los datos marcados en rojo.');
        return;
      }
      if (!whatsappValido) {
        avisar('Falta configurar el número de WhatsApp del local.');
        return;
      }
      const texto = P.construirMensajeServicio({ tienda: TIENDA, datos: resultado.datos, codigo });
      const enlace = P.enlaceWhatsApp(TIENDA.whatsapp, texto);
      const ventana = window.open(enlace, '_blank');
      if (ventana) ventana.opener = null;
      else window.location.href = enlace; // el navegador bloqueó la pestaña nueva
      avisar(`Abrimos WhatsApp con tu orden ${codigo}. Solo falta tocar Enviar.`);
      // La próxima orden lleva otro número.
      codigo = P.generarCodigo(new Date(), TIENDA.zonaHoraria, Math.random, 'OS');
      window.setTimeout(() => { $('#orden-codigo').textContent = codigo; }, 1200);
    });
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
    // "load" y "error" no burbujean: se escuchan en captura para todas las fotos del catálogo.
    const fotoLista = (e) => { if (e.target.classList?.contains('producto__foto')) e.target.classList.add('cargada'); };
    el.catalogo.addEventListener('load', fotoLista, true);
    el.catalogo.addEventListener('error', fotoLista, true);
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
      $('#repuestos').scrollIntoView({ behavior: conMovimiento() ? 'smooth' : 'auto' });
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
      avisar('Vaciaste tu lista.', { deshacer: () => cambiarCarrito(antes) });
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
  prepararContacto();
  prepararServicio();
  prepararAnimar();
  prepararParalaje();
  prepararPortada();
  prepararNavegacion();
  window.setInterval(pintarEstado, ACTUALIZAR_HORARIO_MS);
})();
