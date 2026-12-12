/**
 * Servitécnica J&A — lógica de las citas en el local.
 *
 * Funciones puras (sin DOM ni almacenamiento): días y horas que se pueden elegir
 * según el horario del local, validación de la cita, mensaje de WhatsApp y estado
 * del horario. Se usan en el navegador (window.Cita) y en las pruebas de Node (require).
 */
(function (raiz, fabrica) {
  'use strict';
  const api = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else raiz.Cita = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LOCALE = 'es-VE';
  const DIA_MS = 24 * 60 * 60 * 1000;
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const DIAS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];

  const LIMITES = Object.freeze({
    nombre: [2, 60],
    telefonoDigitos: [7, 15],
    marca: [0, 80],
    detalle: [3, 400],
  });

  /* ---------- Utilidades de texto ---------- */

  /** Quita caracteres de control, colapsa espacios y corta sin partir emojis. */
  function limpiarTexto(valor, maximo) {
    const limpio = String(valor ?? '')
      .replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const simbolos = Array.from(limpio);
    return simbolos.length > maximo ? simbolos.slice(0, maximo).join('').trim() : limpio;
  }

  function capitalizar(texto) {
    return texto.charAt(0).toLocaleUpperCase(LOCALE) + texto.slice(1);
  }

  function minusculaInicial(texto) {
    return texto.charAt(0).toLocaleLowerCase(LOCALE) + texto.slice(1);
  }

  function validarTelefono(telefono) {
    if (!telefono) return '';
    const digitos = telefono.replace(/\D/g, '').length;
    const soloPermitidos = /^[+\d\s().-]+$/.test(telefono);
    if (!soloPermitidos || digitos < LIMITES.telefonoDigitos[0] || digitos > LIMITES.telefonoDigitos[1]) {
      return 'Revisa el teléfono: usa solo números, por ejemplo 0414-123-4567.';
    }
    return '';
  }

  /* ---------- WhatsApp ---------- */

  function soloDigitos(numero) {
    return String(numero ?? '').replace(/\D/g, '');
  }

  function enlaceWhatsApp(numero, texto) {
    const digitos = soloDigitos(numero);
    if (digitos.length < 8 || digitos.length > 15) throw new Error('Número de WhatsApp no válido en la configuración');
    const base = `https://wa.me/${digitos}`;
    return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
  }

  /* ---------- Fechas y horario (siempre en la zona horaria del local) ---------- */

  function partesEnZona(fecha, zona) {
    const partes = new Intl.DateTimeFormat('en-US', {
      timeZone: zona, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(fecha);
    const valor = (tipo) => partes.find((p) => p.type === tipo).value;
    return {
      dia: DIAS_EN.indexOf(valor('weekday')),
      anio: Number(valor('year')),
      mes: Number(valor('month')),
      diaMes: Number(valor('day')),
      dd: valor('day'),
      mm: valor('month'),
      minutos: Number(valor('hour')) * 60 + Number(valor('minute')),
    };
  }

  /** Código corto para ubicar la cita en el chat: CT-1212-4821 (día y mes + número). */
  function generarCodigo(fecha, zona, azar = Math.random, prefijo = 'CT') {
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

  function aHHMM(minutos) {
    return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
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

  /** ¿Está abierto el local en este momento? Con texto listo para mostrar. */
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

  /* ---------- Días y horas de la cita ---------- */

  /**
   * Días que se pueden elegir para la cita, cada uno con sus horas.
   * Solo días en que el local abre; hoy, solo si todavía quedan horas.
   * @param {Array} horario  7 turnos, domingo primero ({abre, cierra} o null)
   * @param {Date} ahora
   * @param {string} zona    zona horaria del local (America/Caracas)
   * @param {{dias?: number, intervalo?: number, anticipacion?: number, antesDeCerrar?: number}} reglas
   * @returns {Array<{fecha: string, dia: number, numero: number, mes: string, corta: string, larga: string, relativa: string, horas: string[]}>}
   */
  function diasDeCita(horario, ahora, zona, reglas = {}) {
    const cuantos = Number.isInteger(reglas.dias) && reglas.dias > 0 ? reglas.dias : 7;
    const intervalo = Number.isInteger(reglas.intervalo) && reglas.intervalo >= 5 ? reglas.intervalo : 30;
    const anticipacion = Number.isFinite(reglas.anticipacion) && reglas.anticipacion >= 0 ? reglas.anticipacion : 60;
    const antesDeCerrar = Number.isFinite(reglas.antesDeCerrar) && reglas.antesDeCerrar >= 0 ? reglas.antesDeCerrar : 30;

    const hoy = partesEnZona(ahora, zona);
    // Mediodía en UTC: sumar días nunca cruza de fecha (Venezuela no cambia de hora).
    const base = Date.UTC(hoy.anio, hoy.mes - 1, hoy.diaMes, 12);
    const lista = [];
    for (let salto = 0; salto < 31 && lista.length < cuantos; salto += 1) {
      const fecha = new Date(base + salto * DIA_MS);
      const dia = fecha.getUTCDay();
      const turno = horario[dia];
      if (!turnoValido(turno)) continue;
      const abre = aMinutos(turno.abre);
      const hasta = aMinutos(turno.cierra) - antesDeCerrar;
      const desde = salto === 0 ? Math.max(abre, hoy.minutos + anticipacion) : abre;
      // Las horas van de intervalo en intervalo contando desde la apertura (7:00, 7:30, 8:00…).
      const horas = [];
      for (let m = abre + Math.ceil((desde - abre) / intervalo) * intervalo; m <= hasta; m += intervalo) {
        horas.push(aHHMM(m));
      }
      if (horas.length === 0) continue;
      const numero = fecha.getUTCDate();
      const mes = fecha.getUTCMonth();
      const relativa = ['hoy', 'mañana'][salto] || '';
      lista.push({
        fecha: `${fecha.getUTCFullYear()}-${String(mes + 1).padStart(2, '0')}-${String(numero).padStart(2, '0')}`,
        dia,
        numero,
        mes: MESES_CORTOS[mes],
        corta: relativa ? capitalizar(relativa) : capitalizar(DIAS_CORTOS[dia]),
        larga: `${DIAS[dia]} ${numero} de ${MESES[mes]}`,
        relativa,
        horas,
      });
    }
    return lista;
  }

  /** Parte del día de una hora, para agrupar la lista: mañana, tarde o noche. */
  function franjaDe(hhmm) {
    const m = aMinutos(hhmm);
    if (m < 12 * 60) return 'mañana';
    if (m < 18 * 60) return 'tarde';
    return 'noche';
  }

  /* ---------- La cita ---------- */

  /**
   * Valida y limpia la cita. `dias` es la lista de diasDeCita() calculada en este momento:
   * si el cliente dejó la página abierta y la hora ya pasó, se le pide otra.
   * @returns {{valido: boolean, errores: Object<string,string>, datos: Object, dia: Object|null}}
   */
  function validarCita(entrada, { equipos, motivos, dias }) {
    const motivo = motivos.find((m) => m.id === entrada.motivo) || null;
    const dia = dias.find((d) => d.fecha === entrada.fecha) || null;
    const datos = {
      motivo: motivo ? motivo.id : '',
      fecha: dia ? dia.fecha : '',
      hora: dia && dia.horas.includes(entrada.hora) ? entrada.hora : '',
      equipo: equipos.includes(entrada.equipo) ? entrada.equipo : '',
      marca: limpiarTexto(entrada.marca, LIMITES.marca[1]),
      detalle: limpiarTexto(entrada.detalle, LIMITES.detalle[1]),
      nombre: limpiarTexto(entrada.nombre, LIMITES.nombre[1]),
      telefono: limpiarTexto(entrada.telefono, 25),
    };
    const errores = {};

    if (!datos.motivo) errores.motivo = 'Elige si vienes a comprar un repuesto o a reparar un equipo.';
    if (!datos.fecha) {
      errores.fecha = entrada.fecha ? 'Ese día ya no está disponible. Elige otro.' : 'Elige el día en que vienes al local.';
    } else if (!datos.hora) {
      errores.hora = entrada.hora ? 'Esa hora ya pasó. Elige otra.' : 'Elige la hora en que vienes.';
    }
    if (!datos.equipo) errores.equipo = 'Elige el equipo.';
    if (Array.from(datos.detalle).length < LIMITES.detalle[0]) {
      errores.detalle = datos.motivo === 'repuesto' ? 'Escribe qué repuesto buscas.' : 'Cuéntanos qué le pasa al equipo.';
    }
    if (Array.from(datos.nombre).length < LIMITES.nombre[0]) errores.nombre = 'Escribe tu nombre.';
    const errorTelefono = validarTelefono(datos.telefono);
    if (errorTelefono) errores.telefono = errorTelefono;

    return { valido: Object.keys(errores).length === 0, errores, datos, dia };
  }

  /** Mensaje de WhatsApp con la cita ya escrita. */
  function construirMensajeCita({ tienda, datos, dia, codigo, motivos }) {
    const motivo = motivos.find((m) => m.id === datos.motivo);
    const cuando = `${dia.larga}${dia.relativa ? ` (${dia.relativa})` : ''}`;
    const partes = [
      `Hola, ${tienda.nombre}. Quiero agendar una cita en el local:`,
      '',
      `*Cita ${codigo}*`,
      `*Día:* ${cuando}`,
      `*Hora:* ${formatearHora(datos.hora)}`,
      `*Para:* ${minusculaInicial(motivo ? motivo.nombre : datos.motivo)}`,
      `*Equipo:* ${datos.equipo}`,
    ];
    if (datos.marca) partes.push(`*Marca y modelo:* ${datos.marca}`);
    partes.push(`*${datos.motivo === 'repuesto' ? 'Repuesto' : 'Qué le pasa'}:* ${datos.detalle}`);
    partes.push(`*Nombre:* ${datos.nombre}`);
    if (datos.telefono) partes.push(`*Teléfono:* ${datos.telefono}`);
    partes.push('', '¿Me confirman la cita, por favor? Gracias.');
    return partes.join('\n');
  }

  return Object.freeze({
    LIMITES,
    limpiarTexto,
    validarTelefono,
    soloDigitos,
    enlaceWhatsApp,
    generarCodigo,
    formatearHora,
    estadoHorario,
    resumirHorario,
    diasDeCita,
    franjaDe,
    validarCita,
    construirMensajeCita,
  });
});
