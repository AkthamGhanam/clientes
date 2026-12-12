/**
 * Servitécnica J&A — lógica de la lista de repuestos y de la orden de servicio.
 *
 * Funciones puras (sin DOM ni almacenamiento): cantidades, lista, validación,
 * mensajes de WhatsApp y horario. Se usan en el navegador (window.Pedido) y en
 * las pruebas de Node (require).
 */
(function (raiz, fabrica) {
  'use strict';
  const api = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else raiz.Pedido = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAXIMO_POR_LINEA = 30;
  const LOCALE = 'es-VE';
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const DIAS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const ENTREGAS = ['retiro', 'delivery'];
  const LUGARES = ['domicilio', 'local'];

  const LIMITES = Object.freeze({
    nombre: [2, 60],
    telefonoDigitos: [7, 15],
    direccion: [8, 160],
    referencia: [0, 120],
    notas: [0, 300],
    equipo: [0, 120],
    marca: [0, 80],
    falla: [5, 400],
  });

  const fmtCantidad = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
  const fmtDinero = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ---------- Utilidades de texto ---------- */

  function quitarAcentos(texto) {
    return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  /** Quita caracteres de control, colapsa espacios y corta sin partir emojis. */
  function limpiarTexto(valor, maximo) {
    const limpio = String(valor ?? '')
      .replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const simbolos = Array.from(limpio);
    return simbolos.length > maximo ? simbolos.slice(0, maximo).join('').trim() : limpio;
  }

  /** Pasa a minúsculas palabra por palabra, sin tocar códigos como «R-134a» o «BTU». */
  function enMinusculas(texto) {
    return String(texto).split(' ')
      .map((palabra) => (/\d|^[A-ZÁÉÍÓÚÑ]{2,}/.test(palabra) ? palabra : palabra.toLocaleLowerCase(LOCALE)))
      .join(' ');
  }

  /* ---------- Cantidades ---------- */

  function redondear(n) {
    return Math.round(n * 100) / 100;
  }

  /** Paso, mínimo y máximo de un producto según su unidad (el producto puede sobrescribirlos). */
  function reglasDe(producto, unidades) {
    const unidad = unidades[producto.unidad];
    if (!unidad) throw new Error(`Unidad desconocida "${producto.unidad}" en el producto "${producto.id}"`);
    return {
      paso: producto.paso ?? unidad.paso,
      minimo: producto.minimo ?? unidad.minimo,
      maximo: producto.maximo ?? MAXIMO_POR_LINEA,
    };
  }

  /** Lleva cualquier valor a una cantidad válida. Por debajo del mínimo devuelve 0 (sale del pedido). */
  function normalizarCantidad(valor, reglas) {
    const n = Number(valor);
    if (!Number.isFinite(n) || n <= 0) return 0;
    const ajustada = redondear(Math.round(n / reglas.paso) * reglas.paso);
    if (ajustada < reglas.minimo) return 0;
    return Math.min(ajustada, reglas.maximo);
  }

  function formatearCantidad(cantidad, unidad) {
    const numero = fmtCantidad.format(cantidad);
    if (unidad.singular === unidad.plural) return `${numero} ${unidad.singular}`;
    return `${numero} ${cantidad === 1 ? unidad.singular : unidad.plural}`;
  }

  function formatearPrecio(valor, moneda) {
    return `${moneda} ${fmtDinero.format(valor)}`;
  }

  function tienePrecio(producto) {
    return typeof producto.precio === 'number' && Number.isFinite(producto.precio) && producto.precio > 0;
  }

  /* ---------- Carrito (inmutable: cada operación devuelve un arreglo nuevo) ---------- */

  function claveLinea(id, opcion) {
    return `${id}|${opcion || ''}`;
  }

  function opcionValida(producto, opcion) {
    if (!producto.opciones || producto.opciones.length === 0) return !opcion;
    return producto.opciones.includes(opcion);
  }

  function cantidadEn(carrito, id, opcion) {
    const linea = carrito.find((l) => l.clave === claveLinea(id, opcion));
    return linea ? linea.cantidad : 0;
  }

  /** Fija la cantidad de una línea (0 la quita). Respeta el orden en que se agregó. */
  function fijarCantidad(carrito, producto, opcion, cantidad, unidades) {
    if (!opcionValida(producto, opcion)) {
      throw new Error(`Opción "${opcion}" no válida para "${producto.id}"`);
    }
    const nueva = normalizarCantidad(cantidad, reglasDe(producto, unidades));
    const clave = claveLinea(producto.id, opcion);
    const existe = carrito.some((l) => l.clave === clave);
    if (nueva === 0) return carrito.filter((l) => l.clave !== clave);
    if (existe) return carrito.map((l) => (l.clave === clave ? { ...l, cantidad: nueva } : l));
    return [...carrito, { clave, id: producto.id, opcion: opcion || '', cantidad: nueva }];
  }

  /** Sube (+1) o baja (-1) un paso. Desde 0 sube al mínimo; desde el mínimo baja a 0. */
  function ajustarCantidad(carrito, producto, opcion, direccion, unidades) {
    const reglas = reglasDe(producto, unidades);
    const actual = cantidadEn(carrito, producto.id, opcion);
    let nueva;
    if (direccion > 0) nueva = actual === 0 ? reglas.minimo : actual + reglas.paso;
    else nueva = actual <= reglas.minimo ? 0 : actual - reglas.paso;
    return fijarCantidad(carrito, producto, opcion, nueva, unidades);
  }

  function quitarLinea(carrito, clave) {
    return carrito.filter((l) => l.clave !== clave);
  }

  /** Une cada línea con su producto. Descarta líneas de productos que ya no están en el catálogo. */
  function detallarLineas(carrito, catalogoPorId) {
    return carrito
      .filter((l) => catalogoPorId.has(l.id))
      .map((l) => {
        const producto = catalogoPorId.get(l.id);
        const subtotal = tienePrecio(producto) ? redondear(producto.precio * l.cantidad) : null;
        return { ...l, producto, subtotal };
      });
  }

  function totalEstimado(lineas) {
    const conPrecio = lineas.filter((l) => l.subtotal !== null);
    return {
      total: redondear(conPrecio.reduce((suma, l) => suma + l.subtotal, 0)),
      completo: lineas.length > 0 && conPrecio.length === lineas.length,
      conPrecio: conPrecio.length,
    };
  }

  /** Lee el carrito guardado sin confiar en él: descarta lo que no cuadre con el catálogo actual. */
  function restaurarCarrito(texto, catalogoPorId, unidades) {
    let datos;
    try {
      datos = JSON.parse(texto);
    } catch {
      return [];
    }
    if (!Array.isArray(datos)) return [];
    return datos.reduce((carrito, l) => {
      if (!l || typeof l !== 'object') return carrito;
      const producto = catalogoPorId.get(l.id);
      const opcion = typeof l.opcion === 'string' ? l.opcion : '';
      if (!producto || !opcionValida(producto, opcion)) return carrito;
      if (carrito.some((x) => x.clave === claveLinea(producto.id, opcion))) return carrito;
      return fijarCantidad(carrito, producto, opcion, l.cantidad, unidades);
    }, []);
  }

  function serializarCarrito(carrito) {
    return JSON.stringify(carrito.map(({ id, opcion, cantidad }) => ({ id, opcion, cantidad })));
  }

  /* ---------- Datos del cliente ---------- */

  /**
   * Valida y limpia los datos del formulario.
   * @returns {{valido: boolean, errores: Object<string,string>, datos: Object}}
   */
  function validarTelefono(telefono) {
    if (!telefono) return '';
    const digitos = telefono.replace(/\D/g, '').length;
    const soloPermitidos = /^[+\d\s().-]+$/.test(telefono);
    if (!soloPermitidos || digitos < LIMITES.telefonoDigitos[0] || digitos > LIMITES.telefonoDigitos[1]) {
      return 'Revisa el teléfono: usa solo números, por ejemplo 0414-123-4567.';
    }
    return '';
  }

  function validarDatos(entrada, { formasDePago, deliveryActivo }) {
    const datos = {
      nombre: limpiarTexto(entrada.nombre, LIMITES.nombre[1]),
      telefono: limpiarTexto(entrada.telefono, 25),
      equipo: limpiarTexto(entrada.equipo, LIMITES.equipo[1]),
      instalacion: entrada.instalacion === true || entrada.instalacion === 'si',
      entrega: ENTREGAS.includes(entrada.entrega) ? entrada.entrega : '',
      direccion: limpiarTexto(entrada.direccion, LIMITES.direccion[1]),
      referencia: limpiarTexto(entrada.referencia, LIMITES.referencia[1]),
      pago: formasDePago.includes(entrada.pago) ? entrada.pago : '',
      notas: limpiarTexto(entrada.notas, LIMITES.notas[1]),
    };
    const errores = {};

    if (Array.from(datos.nombre).length < LIMITES.nombre[0]) {
      errores.nombre = 'Escribe tu nombre para saber a quién le apartamos los repuestos.';
    }
    const errorTelefono = validarTelefono(datos.telefono);
    if (errorTelefono) errores.telefono = errorTelefono;
    if (!datos.entrega || (datos.entrega === 'delivery' && !deliveryActivo)) {
      errores.entrega = 'Elige si lo retiras en el local o te lo llevamos.';
      datos.entrega = '';
    }
    if (datos.entrega === 'delivery' && datos.direccion.length < LIMITES.direccion[0]) {
      errores.direccion = 'Escribe la dirección de entrega (calle, casa o edificio).';
    }
    if (!datos.pago) errores.pago = 'Elige cómo vas a pagar.';

    if (datos.entrega !== 'delivery') {
      datos.direccion = '';
      datos.referencia = '';
    }
    return { valido: Object.keys(errores).length === 0, errores, datos };
  }

  /* ---------- Mensaje de WhatsApp ---------- */

  /**
   * Nombre de una línea en minúsculas: «gas refrigerante (R-134a)».
   * En las tarjetas «Repuestos de …» la opción es la pieza: «correa de lavadora».
   */
  function nombreLinea(producto, opcion) {
    if (producto.pieza && opcion) return `${enMinusculas(opcion)} de ${producto.pieza}`;
    return enMinusculas(`${producto.nombre}${opcion ? ` (${opcion})` : ''}`);
  }

  function lineaDeMensaje(linea, unidades, moneda) {
    const { producto, opcion, cantidad, subtotal } = linea;
    const cuanto = formatearCantidad(cantidad, unidades[producto.unidad]);
    const precio = subtotal !== null ? ` — ${formatearPrecio(subtotal, moneda)}` : '';
    return `• ${cuanto} de ${nombreLinea(producto, opcion)}${precio}`;
  }

  function construirMensaje({ tienda, lineas, datos, codigo, unidades }) {
    if (!lineas.length) throw new Error('La lista está vacía');
    const total = totalEstimado(lineas);
    let lineaTotal = '*Precio:* por confirmar según la marca y el modelo';
    if (total.completo) lineaTotal = `*Total estimado:* ${formatearPrecio(total.total, tienda.moneda)}`;
    else if (total.conPrecio > 0) lineaTotal = `*Precio:* por confirmar (parcial ${formatearPrecio(total.total, tienda.moneda)})`;

    const entrega = datos.entrega === 'delivery'
      ? `Envío a ${datos.direccion}${datos.referencia ? ` (referencia: ${datos.referencia})` : ''}`
      : 'Lo retiro en el local';

    const partes = [
      `Hola, ${tienda.nombre}. Quiero consultar estos repuestos:`,
      '',
      `*Pedido ${codigo}*`,
      ...lineas.map((l) => lineaDeMensaje(l, unidades, tienda.moneda)),
      '',
    ];
    if (datos.equipo) partes.push(`*Equipo:* ${datos.equipo}`);
    if (datos.instalacion) partes.push('*Instalación:* quiero que un técnico lo instale');
    partes.push(lineaTotal, `*Nombre:* ${datos.nombre}`);
    if (datos.telefono) partes.push(`*Teléfono:* ${datos.telefono}`);
    partes.push(`*Entrega:* ${entrega}`, `*Pago:* ${datos.pago}`);
    if (datos.notas) partes.push(`*Notas:* ${datos.notas}`);
    partes.push('', '¿Me confirman si los tienen y el precio, por favor? Gracias.');
    return partes.join('\n');
  }

  /* ---------- Orden de servicio (técnico a domicilio o en el local) ---------- */

  /**
   * Valida y limpia la orden de servicio.
   * @returns {{valido: boolean, errores: Object<string,string>, datos: Object}}
   */
  function validarServicio(entrada, { equipos, momentos, domicilioActivo }) {
    const datos = {
      nombre: limpiarTexto(entrada.nombre, LIMITES.nombre[1]),
      telefono: limpiarTexto(entrada.telefono, 25),
      equipo: equipos.includes(entrada.equipo) ? entrada.equipo : '',
      marca: limpiarTexto(entrada.marca, LIMITES.marca[1]),
      falla: limpiarTexto(entrada.falla, LIMITES.falla[1]),
      lugar: LUGARES.includes(entrada.lugar) ? entrada.lugar : '',
      direccion: limpiarTexto(entrada.direccion, LIMITES.direccion[1]),
      referencia: limpiarTexto(entrada.referencia, LIMITES.referencia[1]),
      momento: momentos.includes(entrada.momento) ? entrada.momento : '',
    };
    const errores = {};

    if (Array.from(datos.nombre).length < LIMITES.nombre[0]) errores.nombre = 'Escribe tu nombre.';
    const errorTelefono = validarTelefono(datos.telefono);
    if (errorTelefono) errores.telefono = errorTelefono;
    if (!datos.equipo) errores.equipo = 'Elige qué equipo hay que revisar.';
    if (Array.from(datos.falla).length < LIMITES.falla[0]) errores.falla = 'Cuéntanos qué le pasa al equipo.';
    if (!datos.lugar || (datos.lugar === 'domicilio' && !domicilioActivo)) {
      errores.lugar = 'Elige si vamos a tu casa o lo traes al local.';
      datos.lugar = '';
    }
    if (datos.lugar === 'domicilio' && datos.direccion.length < LIMITES.direccion[0]) {
      errores.direccion = 'Escribe la dirección para la visita (calle, casa o edificio).';
    }
    if (datos.lugar !== 'domicilio') {
      datos.direccion = '';
      datos.referencia = '';
    }
    return { valido: Object.keys(errores).length === 0, errores, datos };
  }

  function construirMensajeServicio({ tienda, datos, codigo }) {
    const lugar = datos.lugar === 'domicilio'
      ? `A domicilio: ${datos.direccion}${datos.referencia ? ` (referencia: ${datos.referencia})` : ''}`
      : 'Lo llevo al local';
    const partes = [
      `Hola, ${tienda.nombre}. Quiero solicitar un técnico:`,
      '',
      `*Orden de servicio ${codigo}*`,
      `*Equipo:* ${datos.equipo}`,
    ];
    if (datos.marca) partes.push(`*Marca y modelo:* ${datos.marca}`);
    partes.push(`*Falla:* ${datos.falla}`, `*Dónde:* ${lugar}`);
    if (datos.momento) partes.push(`*Cuándo:* ${enMinusculas(datos.momento)}`);
    partes.push(`*Nombre:* ${datos.nombre}`);
    if (datos.telefono) partes.push(`*Teléfono:* ${datos.telefono}`);
    partes.push('', datos.lugar === 'domicilio'
      ? '¿Me dicen cuándo pueden venir y cuánto cuesta la visita, por favor? Gracias.'
      : '¿Me dicen cuándo puedo llevarlo, por favor? Gracias.');
    return partes.join('\n');
  }

  function soloDigitos(numero) {
    return String(numero ?? '').replace(/\D/g, '');
  }

  function enlaceWhatsApp(numero, texto) {
    const digitos = soloDigitos(numero);
    if (digitos.length < 8 || digitos.length > 15) throw new Error('Número de WhatsApp no válido en la configuración');
    const base = `https://wa.me/${digitos}`;
    return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
  }

  /* ---------- Fechas y horario (siempre en la zona horaria de la tienda) ---------- */

  function partesEnZona(fecha, zona) {
    const partes = new Intl.DateTimeFormat('en-US', {
      timeZone: zona, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(fecha);
    const valor = (tipo) => partes.find((p) => p.type === tipo).value;
    return {
      dia: DIAS_EN.indexOf(valor('weekday')),
      dd: valor('day'),
      mm: valor('month'),
      minutos: Number(valor('hour')) * 60 + Number(valor('minute')),
    };
  }

  /** Código corto para ubicar el pedido en el chat: ST-1112-4821 (repuestos) u OS-1112-4821 (orden de servicio). */
  function generarCodigo(fecha, zona, azar = Math.random, prefijo = 'ST') {
    const { dd, mm } = partesEnZona(fecha, zona);
    const numero = String(Math.floor(azar() * 10000)).padStart(4, '0');
    return `${prefijo}-${dd}${mm}-${numero}`;
  }

  function aMinutos(hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm));
    if (!m) return NaN;
    const h = Number(m[1]);
    const min = Number(m[2]);
    return h < 24 && min < 60 ? h * 60 + min : NaN;
  }

  /** '20:00' → '8:00 p. m.' (uso venezolano). */
  function formatearHora(hhmm) {
    const total = aMinutos(hhmm);
    if (Number.isNaN(total)) return String(hhmm);
    const h = Math.floor(total / 60);
    const min = String(total % 60).padStart(2, '0');
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${min} ${h < 12 ? 'a. m.' : 'p. m.'}`;
  }

  function turnoValido(turno) {
    if (!turno) return false;
    const abre = aMinutos(turno.abre);
    const cierra = aMinutos(turno.cierra);
    return !Number.isNaN(abre) && !Number.isNaN(cierra) && cierra > abre;
  }

  /** ¿Está abierta la tienda en este momento? Con texto listo para mostrar. */
  function estadoHorario(horario, ahora, zona) {
    const { dia, minutos } = partesEnZona(ahora, zona);
    const hoy = horario[dia];
    if (turnoValido(hoy)) {
      const abre = aMinutos(hoy.abre);
      const cierra = aMinutos(hoy.cierra);
      if (minutos >= abre && minutos < cierra) {
        return { abierto: true, dia, texto: `Abierto ahora · cierra a las ${formatearHora(hoy.cierra)}` };
      }
      if (minutos < abre) {
        return { abierto: false, dia, texto: `Cerrado · abre hoy a las ${formatearHora(hoy.abre)}` };
      }
    }
    for (let salto = 1; salto <= 7; salto += 1) {
      const d = (dia + salto) % 7;
      if (turnoValido(horario[d])) {
        const cuando = salto === 1 ? 'mañana' : `el ${DIAS[d]}`;
        return { abierto: false, dia, texto: `Cerrado · abre ${cuando} a las ${formatearHora(horario[d].abre)}` };
      }
    }
    return { abierto: false, dia, texto: 'Horario por confirmar' };
  }

  function capitalizar(texto) {
    return texto.charAt(0).toLocaleUpperCase(LOCALE) + texto.slice(1);
  }

  /** Agrupa días seguidos con el mismo horario: «Lunes a sábado: 7:00 a. m. – 8:00 p. m.». Empieza el lunes. */
  function resumirHorario(horario) {
    const orden = [1, 2, 3, 4, 5, 6, 0];
    const texto = (t) => (turnoValido(t) ? `${formatearHora(t.abre)} – ${formatearHora(t.cierra)}` : 'Cerrado');
    const grupos = [];
    for (const d of orden) {
      const horas = texto(horario[d]);
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.horas === horas) ultimo.dias.push(d);
      else grupos.push({ dias: [d], horas });
    }
    return grupos.map(({ dias, horas }) => {
      const primero = DIAS[dias[0]];
      const final = DIAS[dias[dias.length - 1]];
      let nombre = primero;
      if (dias.length === 2) nombre = `${primero} y ${final}`;
      if (dias.length > 2) nombre = `${primero} a ${final}`;
      if (dias.length === 7) nombre = 'todos los días';
      return { dias, etiqueta: capitalizar(nombre), horas };
    });
  }

  /* ---------- Búsqueda ---------- */

  function coincide(producto, consulta) {
    const q = quitarAcentos(consulta).trim();
    if (!q) return true;
    const campos = [producto.nombre, ...(producto.alias || [])].map(quitarAcentos);
    return campos.some((c) => c.includes(q));
  }

  return Object.freeze({
    MAXIMO_POR_LINEA,
    LIMITES,
    quitarAcentos,
    limpiarTexto,
    enMinusculas,
    nombreLinea,
    reglasDe,
    normalizarCantidad,
    formatearCantidad,
    formatearPrecio,
    tienePrecio,
    claveLinea,
    cantidadEn,
    fijarCantidad,
    ajustarCantidad,
    quitarLinea,
    detallarLineas,
    totalEstimado,
    restaurarCarrito,
    serializarCarrito,
    validarDatos,
    construirMensaje,
    validarServicio,
    construirMensajeServicio,
    soloDigitos,
    enlaceWhatsApp,
    generarCodigo,
    formatearHora,
    estadoHorario,
    resumirHorario,
    coincide,
  });
});
