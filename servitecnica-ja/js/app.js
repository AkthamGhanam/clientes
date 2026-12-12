/**
 * Servitécnica J&A — interacción de la página.
 * Pinta los datos del local y el catálogo de repuestos (solo para ver: en la web no se
 * compra nada), arma la cita en el local y el mensaje de contacto, y abre WhatsApp.
 * La lógica de las citas y del horario vive en cita.js; aquí solo hay DOM y almacenamiento local.
 */
(function () {
  'use strict';

  if (!window.Servitecnica || !window.Cita) {
    const catalogo = document.getElementById('catalogo');
    if (catalogo) {
      catalogo.textContent = 'No pudimos cargar el catálogo de repuestos. Recarga la página o visítanos en el local.';
    }
    console.error('Servitécnica: no se cargó js/config.js o js/cita.js. Revisa que no tengan errores de escritura.');
    return;
  }

  const { TIENDA, CITAS, MOTIVOS, EQUIPOS, CATEGORIAS, PRODUCTOS } = window.Servitecnica;
  const C = window.Cita;

  const CLAVE_CLIENTE = 'stja:cliente:v2';
  // Claves de la versión anterior (lista de repuestos): se leen una vez y se borran.
  const CLAVES_VIEJAS = ['stja:carrito:v1', 'stja:cliente:v1', 'stja:servicio:v1'];
  const DURACION_AVISO_MS = 4500;
  const ACTUALIZAR_MS = 60 * 1000;
  const categoriaPorId = new Map(CATEGORIAS.map((c) => [c.id, c]));

  const $ = (selector, raiz = document) => raiz.querySelector(selector);
  const $$ = (selector, raiz = document) => Array.from(raiz.querySelectorAll(selector));
  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (valor) => String(valor).replace(/[&<>"']/g, (c) => ESCAPES[c]);
  const formatearNumero = (n) => n.toLocaleString('es-VE', { maximumFractionDigits: 0 });
  /** "10:00 p. m." no se parte en dos líneas. */
  const sinCortes = (texto) => texto.replace(/ ([ap])\. m\./g, ' $1. m.');
  const enMinuscula = (texto) => texto.charAt(0).toLocaleLowerCase('es-VE') + texto.slice(1);
  const enMayuscula = (texto) => texto.charAt(0).toLocaleUpperCase('es-VE') + texto.slice(1);
  /** "a, b y c" */
  function listaNatural(items) {
    if (typeof Intl !== 'undefined' && Intl.ListFormat) return new Intl.ListFormat('es', { type: 'conjunction' }).format(items);
    return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
  }

  /* ---------- Almacenamiento local (puede faltar en modo privado o estar lleno) ---------- */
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
        // Sin almacenamiento la web funciona igual; solo no recuerda el nombre.
      }
    },
    borrar(clave) {
      try {
        localStorage.removeItem(clave);
      } catch (error) {
        // Nada que hacer.
      }
    },
  };

  let whatsappValido = true;
  try {
    C.enlaceWhatsApp(TIENDA.whatsapp);
  } catch (error) {
    whatsappValido = false;
    console.error('Servitécnica: revisa el número de WhatsApp en js/config.js.', error);
  }

  /** Abre WhatsApp con el texto ya escrito, en otra pestaña (o en esta si el navegador la bloquea). */
  function abrirWhatsApp(texto) {
    const enlace = C.enlaceWhatsApp(TIENDA.whatsapp, texto);
    const ventana = window.open(enlace, '_blank');
    if (ventana) ventana.opener = null;
    else window.location.href = enlace;
  }

  /* ---------- Movimiento ---------- */
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const conMovimiento = () => !sinMovimiento.matches;

  /** Vuelve a correr una animación de CSS que se activa con una clase. */
  function reanimar(nodo, clase) {
    nodo.classList.remove(clase);
    void nodo.offsetWidth;
    nodo.classList.add(clase);
  }

  /* ---------- Avisos (visual) y anuncios (lectores de pantalla) ---------- */
  const aviso = $('#aviso');
  const anuncio = $('#anuncio');
  let temporizadorAviso = 0;

  function ocultarAviso() {
    if (aviso.hidden) return;
    if (!conMovimiento()) {
      aviso.hidden = true;
      return;
    }
    aviso.classList.add('saliendo');
    window.setTimeout(() => {
      if (!aviso.classList.contains('saliendo')) return; // otro aviso lo reutilizó
      aviso.classList.remove('saliendo');
      aviso.hidden = true;
    }, 200);
  }

  function avisar(texto) {
    $('.aviso__texto', aviso).textContent = texto;
    aviso.classList.remove('saliendo');
    if (!aviso.hidden) {
      // Reinicia la entrada para que se note que el aviso cambió.
      aviso.hidden = true;
      void aviso.offsetWidth;
    }
    aviso.hidden = false;
    anuncio.textContent = '';
    window.setTimeout(() => { anuncio.textContent = texto; }, 60);
    window.clearTimeout(temporizadorAviso);
    temporizadorAviso = window.setTimeout(ocultarAviso, DURACION_AVISO_MS);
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
      for (const cifra of $$('[data-contar]', nodo)) cifra.textContent = formatearNumero(0);
      if (!porContenedor.has(contenedor)) porContenedor.set(contenedor, []);
      porContenedor.get(contenedor).push(nodo);
      observador.observe(contenedor);
    }
  }

  /** Cuenta de 0 hasta la cifra final (17 repuestos, 4 tipos de equipo…). */
  function contar(nodo) {
    const final = Number(nodo.dataset.contar);
    if (!Number.isFinite(final)) return;
    const duracion = 1300;
    const inicio = performance.now();
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - inicio) / duracion);
      nodo.textContent = formatearNumero(final * (1 - (1 - t) ** 3));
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

  /** Marca en el menú (y en el botón de la cita) la sección que se está viendo. */
  function prepararNavegacion() {
    if (!('IntersectionObserver' in window)) return;
    const porSeccion = new Map();
    for (const enlace of $$('.nav a[href^="#"], .boton-cita')) {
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

  /* ---------- Catálogo (solo para ver) ---------- */
  const rutaFoto = (p, ancho) => `assets/fotos/productos/${p.id}-${ancho}.webp`;

  /** Foto del repuesto (ver herramientas/fotos.json y el README para cambiarlas). */
  function htmlImagen(p) {
    return `<img class="producto__foto" src="${esc(rutaFoto(p, 480))}"`
      + ` srcset="${esc(rutaFoto(p, 240))} 240w, ${esc(rutaFoto(p, 480))} 480w" sizes="(max-width: 760px) 46vw, 240px"`
      + ' alt="" width="480" height="360" loading="lazy" decoding="async">';
  }

  function htmlTarjeta(p) {
    const categoria = categoriaPorId.get(p.categoria);
    const opciones = Array.isArray(p.opciones) && p.opciones.length
      ? `<ul class="piezas">${p.opciones.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>`
      : '';
    return `<article class="producto cat-${esc(p.categoria)}" data-id="${esc(p.id)}" aria-labelledby="nombre-${esc(p.id)}">`
      + `<div class="producto__img">${htmlImagen(p)}<span class="rotulo">${esc(categoria ? categoria.nombre : '')}</span></div>`
      + `<h4 class="producto__nombre" id="nombre-${esc(p.id)}">${esc(p.nombre)}</h4>`
      + opciones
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

  function pintarCatalogo() {
    const catalogo = $('#catalogo');
    const grupos = CATEGORIAS
      .map((c) => ({ ...c, productos: PRODUCTOS.filter((p) => p.categoria === c.id) }))
      .filter((g) => g.productos.length > 0);
    catalogo.innerHTML = grupos.map(htmlCategoria).join('');
    // Las fotos aparecen suave al terminar de cargar. "load" y "error" no burbujean: se escuchan en captura.
    const lista = (e) => { if (e.target.classList?.contains('producto__foto')) e.target.classList.add('cargada'); };
    catalogo.addEventListener('load', lista, true);
    catalogo.addEventListener('error', lista, true);
    for (const foto of $$('.producto__foto', catalogo)) {
      if (foto.complete && foto.naturalWidth) foto.classList.add('cargada');
    }
    observarRevelado($$('.producto', catalogo));
  }

  /* ---------- Datos del local ---------- */
  function pintarEstado() {
    const ahora = new Date();
    const estadoHorario = C.estadoHorario(TIENDA.horario, ahora, TIENDA.zonaHoraria);
    for (const nodo of $$('[data-estado]')) {
      nodo.classList.toggle('abierto', estadoHorario.abierto);
      $('.estado__texto', nodo).textContent = sinCortes(estadoHorario.texto);
    }
    const grupos = C.resumirHorario(TIENDA.horario);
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
      const corta = (hhmm) => C.formatearHora(hhmm).replace(':00', '');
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
    for (const nodo of $$('[data-dir-cita]')) {
      nodo.textContent = [[d.calle, d.sector].filter(Boolean).join(', '), d.referencia && enMinuscula(d.referencia)].filter(Boolean).join(' · ');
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
    const llamadas = C.soloDigitos(TIENDA.llamadas || TIENDA.whatsapp);
    for (const a of $$('[data-llamar], [data-telefono-enlace]')) a.href = `tel:+${llamadas}`;
    if (whatsappValido) {
      const saludo = C.enlaceWhatsApp(TIENDA.whatsapp, `Hola, ${TIENDA.nombre}.`);
      for (const a of $$('[data-whatsapp]')) a.href = saludo;
    }
    const usuario = String(TIENDA.instagram || '').replace(/^@/, '').trim();
    if (/^[A-Za-z0-9._]{1,30}$/.test(usuario)) {
      $('#pie-instagram').hidden = false;
      $('#pie-instagram a').href = `https://www.instagram.com/${usuario}/`;
      $('#pie-instagram a').textContent = `Instagram @${usuario}`;
    }
    $('#anio').textContent = String(new Date().getFullYear());
    for (const nodo of $$('[data-pagos]')) nodo.textContent = listaNatural(TIENDA.formasDePago.map(enMinuscula));

    pintarEstado();
    // La ficha para Google (JSON-LD) está escrita en index.html; tests/sitio.test.js
    // comprueba que coincida con estos datos.
  }

  /* ---------- Cliente: el nombre y el teléfono se recuerdan en este navegador ---------- */
  function leerCliente() {
    const datos = {};
    for (const clave of [...CLAVES_VIEJAS, CLAVE_CLIENTE]) {
      try {
        const guardado = JSON.parse(almacen.leer(clave) || '{}');
        for (const campo of ['nombre', 'telefono']) {
          if (typeof guardado[campo] === 'string' && guardado[campo]) datos[campo] = guardado[campo].slice(0, 60);
        }
      } catch (error) {
        // Dato dañado: se ignora.
      }
    }
    for (const clave of CLAVES_VIEJAS) almacen.borrar(clave);
    return datos;
  }

  /* ---------- Contacto: el mensaje sale escrito a WhatsApp ---------- */
  const CAMPOS_CONTACTO = ['nombre', 'motivo', 'mensaje'];

  function prepararContacto(cliente) {
    const form = $('#form-contacto');
    if (!form) return;
    if (cliente.nombre && !form.elements.nombre.value) form.elements.nombre.value = cliente.nombre;
    let intento = false;
    const leer = () => ({
      nombre: C.limpiarTexto(form.elements.nombre.value, 60),
      motivo: C.limpiarTexto(form.elements.motivo.value, 60),
      mensaje: C.limpiarTexto(form.elements.mensaje.value, 500),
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
      abrirWhatsApp(`Hola, ${TIENDA.nombre}. Soy ${datos.nombre}.\nMotivo: ${datos.motivo}\n\n${datos.mensaje}`);
      avisar('Abrimos WhatsApp con tu mensaje. Solo falta tocar Enviar.');
    });
  }

  /* ---------- Cita en el local: sale escrita a WhatsApp ---------- */
  const CAMPOS_CITA = ['motivo', 'fecha', 'hora', 'equipo', 'detalle', 'nombre', 'telefono'];
  const TEXTO_DETALLE = {
    repuesto: { etiqueta: '¿Qué repuesto buscas?', ejemplo: 'Ej.: capacitor doble para un aire de 12.000 BTU' },
    reparacion: { etiqueta: '¿Qué le pasa al equipo?', ejemplo: 'Ej.: la nevera no enfría abajo y el motor suena mucho' },
    '': { etiqueta: '¿Qué necesitas?', ejemplo: 'Ej.: capacitor doble, o «la lavadora no desagua»' },
  };

  /** Devuelve la función que repinta los días y las horas (se llama cada minuto). */
  function prepararCita(cliente) {
    const form = $('#form-cita');
    if (!form) return () => {};
    const campos = form.elements;
    const ui = {
      motivos: $('#t-motivos'),
      dias: $('#t-dias'),
      hora: campos.hora,
      equipo: campos.equipo,
      detalle: campos.detalle,
      etiquetaDetalle: $('#t-detalle-etiqueta'),
      codigo: $('#cita-codigo'),
      ticket: $('.ticket'),
      tDia: $('#ticket-dia'),
      tHora: $('#ticket-hora'),
      tMotivo: $('#ticket-motivo'),
      tEquipo: $('#ticket-equipo'),
      sello: $('#ticket-sello'),
    };
    const valorRadio = (nombre) => ($(`input[name="${nombre}"]:checked`, form) || {}).value || '';
    const marcarRadio = (nombre, valor) => {
      for (const radio of $$(`input[name="${nombre}"]`, form)) radio.checked = radio.value === valor;
    };

    ui.motivos.innerHTML = MOTIVOS.map((m) => `<label><input type="radio" name="motivo" value="${esc(m.id)}"><span>${esc(m.nombre)}</span></label>`).join('');
    ui.equipo.innerHTML = '<option value="">Elige el equipo</option>'
      + EQUIPOS.map((e) => `<option value="${esc(e)}">${esc(e)}</option>`).join('');
    for (const campo of ['nombre', 'telefono']) {
      if (cliente[campo] && !campos[campo].value) campos[campo].value = cliente[campo];
    }

    // El número de la cita se ve en el papel desde el principio y viaja en el mensaje.
    let codigo = C.generarCodigo(new Date(), TIENDA.zonaHoraria, Math.random);
    ui.codigo.textContent = codigo;

    let dias = [];
    const diaElegido = () => dias.find((d) => d.fecha === valorRadio('fecha')) || null;

    function pintarHoras() {
      const dia = diaElegido();
      const firma = dia ? `${dia.fecha}|${dia.horas.join(',')}` : '';
      if (ui.hora.dataset.firma === firma && ui.hora.options.length) return; // nada cambió
      const anterior = ui.hora.value;
      ui.hora.dataset.firma = firma;
      if (!dia) {
        ui.hora.innerHTML = '<option value="">Primero elige el día</option>';
        return;
      }
      const franjas = new Map();
      for (const h of dia.horas) {
        const franja = C.franjaDe(h);
        if (!franjas.has(franja)) franjas.set(franja, []);
        franjas.get(franja).push(h);
      }
      ui.hora.innerHTML = '<option value="">Elige la hora</option>'
        + Array.from(franjas, ([franja, horas]) => `<optgroup label="En la ${esc(franja)}">`
          + horas.map((h) => `<option value="${esc(h)}">${esc(C.formatearHora(h))}</option>`).join('')
          + '</optgroup>').join('');
      if (dia.horas.includes(anterior)) ui.hora.value = anterior;
    }

    function pintarDias() {
      const anterior = valorRadio('fecha');
      dias = C.diasDeCita(TIENDA.horario, new Date(), TIENDA.zonaHoraria, CITAS);
      const firma = dias.map((d) => d.fecha).join(',');
      if (ui.dias.dataset.firma !== firma) {
        ui.dias.dataset.firma = firma;
        ui.dias.innerHTML = dias.length
          ? dias.map((d) => `<label class="dia"><input type="radio" name="fecha" value="${esc(d.fecha)}">`
            + `<span><small>${esc(d.corta)}</small><strong>${d.numero}</strong><small>${esc(d.mes)}</small></span></label>`).join('')
          : '<p class="nota">No hay horas libres en los próximos días. Escríbenos por WhatsApp y buscamos un momento.</p>';
        if (anterior) marcarRadio('fecha', anterior);
      }
      pintarHoras();
      pintarTicket();
    }

    function cambiarTexto(nodo, texto) {
      if (nodo.textContent === texto) return;
      nodo.textContent = texto;
      if (conMovimiento()) reanimar(nodo, 'cambia');
    }

    function pintarTicket() {
      const dia = diaElegido();
      const hora = dia && dia.horas.includes(ui.hora.value) ? ui.hora.value : '';
      const motivo = MOTIVOS.find((m) => m.id === valorRadio('motivo'));
      cambiarTexto(ui.tDia, dia ? enMayuscula(dia.relativa ? `${dia.relativa}, ${dia.larga}` : dia.larga) : 'Elige el día');
      let textoHora = dia ? 'Elige la hora' : 'y la hora';
      if (hora) {
        const legible = C.formatearHora(hora);
        textoHora = `${legible.startsWith('1:') ? 'a la' : 'a las'} ${legible}`;
      }
      cambiarTexto(ui.tHora, sinCortes(textoHora));
      cambiarTexto(ui.tMotivo, motivo ? motivo.nombre : 'Por elegir');
      cambiarTexto(ui.tEquipo, ui.equipo.value || 'Por elegir');
      ui.ticket.classList.toggle('ticket--listo', Boolean(hora));
    }

    function pintarDetalle() {
      const texto = TEXTO_DETALLE[valorRadio('motivo')] || TEXTO_DETALLE[''];
      ui.etiquetaDetalle.textContent = texto.etiqueta;
      ui.detalle.placeholder = texto.ejemplo;
    }

    const leer = () => ({
      motivo: valorRadio('motivo'),
      fecha: valorRadio('fecha'),
      hora: ui.hora.value,
      equipo: ui.equipo.value,
      marca: campos.marca.value,
      detalle: campos.detalle.value,
      nombre: campos.nombre.value,
      telefono: campos.telefono.value,
    });
    const validar = () => C.validarCita(leer(), { equipos: EQUIPOS, motivos: MOTIVOS, dias });
    const grupoDe = (campo) => (campo === 'motivo' ? ui.motivos : ui.dias).closest('fieldset');
    const controlDe = (campo) => (campo === 'motivo' || campo === 'fecha' ? grupoDe(campo) : campos[campo]);
    const focoDe = (campo) => {
      if (campo === 'motivo' || campo === 'fecha') return $(`input[name="${campo}"]`, form) || grupoDe(campo);
      return campos[campo];
    };
    const pintarErrores = (errores) => {
      for (const campo of CAMPOS_CITA) {
        $(`#et-${campo}`).textContent = errores[campo] || '';
        if (errores[campo]) controlDe(campo).setAttribute('aria-invalid', 'true');
        else controlDe(campo).removeAttribute('aria-invalid');
      }
    };

    let intento = false;
    const alCambiar = (e) => {
      if (e.target.name === 'fecha') pintarHoras();
      if (e.target.name === 'motivo') pintarDetalle();
      if (e.target.name === 'nombre' || e.target.name === 'telefono') {
        almacen.guardar(CLAVE_CLIENTE, JSON.stringify({ nombre: campos.nombre.value, telefono: campos.telefono.value }));
      }
      ui.sello.hidden = true;
      pintarTicket();
      if (intento) pintarErrores(validar().errores);
    };
    form.addEventListener('input', alCambiar);
    form.addEventListener('change', alCambiar);

    // Los botones "Agendar…" del catálogo y de la reparación dejan elegido el motivo y el equipo.
    for (const enlace of $$('a[href="#cita"][data-motivo], a[href="#cita"][data-equipo]')) {
      enlace.addEventListener('click', () => {
        if (enlace.dataset.motivo) marcarRadio('motivo', enlace.dataset.motivo);
        if (EQUIPOS.includes(enlace.dataset.equipo)) ui.equipo.value = enlace.dataset.equipo;
        pintarDetalle();
        pintarTicket();
        if (intento) pintarErrores(validar().errores);
        if (conMovimiento()) reanimar(form, 'resaltar');
      });
    }
    form.addEventListener('animationend', (e) => { if (e.target === form) form.classList.remove('resaltar'); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      intento = true;
      pintarDias(); // la hora elegida pudo pasar mientras la página estaba abierta
      const resultado = validar();
      pintarErrores(resultado.errores);
      const primero = CAMPOS_CITA.find((c) => resultado.errores[c]);
      if (primero) {
        focoDe(primero).focus();
        avisar('Revisa los datos marcados en rojo.');
        return;
      }
      if (!whatsappValido) {
        avisar('Falta configurar el número de WhatsApp del local.');
        return;
      }
      abrirWhatsApp(C.construirMensajeCita({ tienda: TIENDA, datos: resultado.datos, dia: resultado.dia, codigo, motivos: MOTIVOS }));
      avisar(`Abrimos WhatsApp con tu cita ${codigo}. Solo falta tocar Enviar.`);
      ui.sello.hidden = false;
      if (conMovimiento()) reanimar(ui.sello, 'estampa');
      // La próxima cita lleva otro número.
      codigo = C.generarCodigo(new Date(), TIENDA.zonaHoraria, Math.random);
      window.setTimeout(() => { ui.codigo.textContent = codigo; }, 1200);
    });

    pintarDetalle();
    pintarDias();
    return pintarDias;
  }

  /* ---------- Arranque ---------- */
  const cliente = leerCliente();
  pintarTienda();
  prepararRevelado();
  pintarCatalogo();
  prepararCabecera();
  prepararContacto(cliente);
  const repintarCita = prepararCita(cliente);
  prepararAnimar();
  prepararParalaje();
  prepararPortada();
  prepararNavegacion();
  window.setInterval(() => {
    pintarEstado();
    repintarCita();
  }, ACTUALIZAR_MS);
})();
