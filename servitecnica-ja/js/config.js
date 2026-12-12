/* =====================================================================
   SERVITÉCNICA J&A — DATOS DEL LOCAL, REPUESTOS Y CITAS
   ---------------------------------------------------------------------
   Este es el único archivo que hace falta editar para cambiar el
   teléfono, la dirección, el horario, las citas y el catálogo de
   repuestos. Guarda el archivo y recarga la página. (Los textos de la
   sección "Reparación" y las preguntas frecuentes están en index.html.)
   ===================================================================== */
(function (raiz) {
  'use strict';

  const TIENDA = {
    // Mientras sea true, la web muestra un aviso de "datos de ejemplo".
    modoDemo: false,

    nombre: 'Servitécnica J&A',
    descriptor: 'Repuestos y servicio técnico',
    // Dirección pública de la web (para Google y para compartir el enlace).
    web: 'https://akthamghanam.github.io/clientes/servitecnica-ja/',

    // WhatsApp que recibe las citas y los mensajes:
    // 58 + el número sin el 0 inicial, solo dígitos. Ejemplo: 0414-123-4567 → '584141234567'.
    // POR CONFIRMAR: por ahora es el mismo número de Mini Market J&A (el mismo local).
    whatsapp: '584140459516',
    // Cómo se ve el número en la web.
    telefono: '0414-045-9516',
    // Número para el botón "Llamar", solo si es distinto al de WhatsApp (ej. un fijo).
    // Mismo formato: '582410000000'. Vacío = se llama al número de WhatsApp.
    llamadas: '',

    // Mismo local que Mini Market J&A (datos de su ficha de Google, diciembre 2026).
    direccion: {
      calle: 'Sector Paraparal',
      sector: 'Los Guayos',
      ciudad: 'Valencia, Carabobo',
      codigoPostal: '2011',
      referencia: 'En el mismo local de Mini Market J&A',
      // Código plus de Google: sirve para encontrar el local aunque la calle no tenga nombre.
      plusCode: '53CR+RW Los Guayos',
    },
    coordenadas: { lat: 10.1720634, lng: -67.9076892 },
    // Enlace del local en Google Maps. Servitécnica todavía no tiene ficha propia en Google:
    // este enlace abre la de Mini Market J&A, que está en el mismo local.
    mapa: 'https://maps.google.com/?cid=13026085601124231150',

    // La otra mitad del negocio, en el mismo local.
    vecino: {
      nombre: 'Mini Market J&A',
      descriptor: 'Frutería y víveres',
      web: 'https://akthamghanam.github.io/clientes/mini-market-ja/',
    },

    zonaHoraria: 'America/Caracas',
    // Formato 24 horas. null = cerrado ese día (ese día no se puede agendar).
    horario: [
      { abre: '07:00', cierra: '22:00' }, // domingo
      { abre: '07:00', cierra: '22:00' }, // lunes
      { abre: '07:00', cierra: '22:00' }, // martes
      { abre: '07:00', cierra: '22:00' }, // miércoles
      { abre: '07:00', cierra: '22:00' }, // jueves
      { abre: '07:00', cierra: '22:00' }, // viernes
      { abre: '07:00', cierra: '22:00' }, // sábado
    ],

    // Formas de pago en el local (se nombran en las preguntas frecuentes).
    // POR CONFIRMAR: las mismas de Mini Market J&A.
    formasDePago: ['Pago móvil', 'Efectivo en bolívares', 'Efectivo en divisas', 'Punto de venta', 'Transferencia'],

    // Usuario de Instagram sin @. Vacío = no se muestra.
    instagram: '',
  };

  // Citas en el local: el cliente elige el día y la hora en que viene, y la cita
  // llega por WhatsApp para confirmarla. Las horas salen del horario de arriba.
  const CITAS = {
    dias: 7, //           cuántos días abiertos se pueden elegir, empezando hoy
    intervalo: 30, //     minutos entre una hora y la siguiente (7:00, 7:30, 8:00…)
    anticipacion: 60, //  para hoy: la primera hora es al menos dentro de estos minutos
    antesDeCerrar: 30, // la última cita es esta cantidad de minutos antes de cerrar
  };

  // Para qué viene el cliente. El id no se cambia (la web lo usa); el nombre sí.
  const MOTIVOS = [
    { id: 'repuesto', nombre: 'Comprar un repuesto' },
    { id: 'reparacion', nombre: 'Reparar un equipo' },
  ];

  // Equipos que se pueden elegir en la cita.
  const EQUIPOS = ['Nevera o congelador', 'Lavadora', 'Cocina u horno', 'Aire acondicionado', 'Otro equipo'];

  // Las cuatro líneas de la marca, con el color de sus etiquetas de caja.
  const CATEGORIAS = [
    { id: 'refrigeracion', nombre: 'Refrigeración', equipo: 'Neveras y congeladores' },
    { id: 'lavado', nombre: 'Lavado', equipo: 'Lavadoras' },
    { id: 'cocina', nombre: 'Cocina', equipo: 'Cocinas y hornos' },
    { id: 'climatizacion', nombre: 'Climatización', equipo: 'Aires acondicionados' },
  ];

  /*
   * CATÁLOGO DE REPUESTOS (solo para ver: en la web no se compra nada)
   * - id: sin espacios ni acentos. Es el nombre de su foto:
   *   assets/fotos/productos/<id>-240.webp y <id>-480.webp.
   *   Para agregar uno nuevo, suma su foto en herramientas/fotos.json y corre
   *   herramientas/preparar_fotos.py (ver el README).
   * - opciones: tipos o piezas que se muestran debajo del nombre (tipo de gas, capacitor
   *   sencillo o doble…). Las piezas pequeñas que no tienen buena foto libre van como
   *   opciones de la tarjeta «Repuestos de …» de su equipo.
   */
  const PRODUCTOS = [
    // Refrigeración
    { id: 'compresor', nombre: 'Compresor', categoria: 'refrigeracion' },
    { id: 'gas-refrigerante', nombre: 'Gas refrigerante', categoria: 'refrigeracion', opciones: ['R-134a', 'R-600a', 'R-22', 'R-410A'] },
    { id: 'repuestos-nevera', nombre: 'Repuestos de nevera', categoria: 'refrigeracion', opciones: ['Termostato', 'Relé', 'Empacadura', 'Ventilador', 'Filtro secador'] },

    // Lavado
    { id: 'tarjeta', nombre: 'Tarjeta electrónica', categoria: 'lavado' },
    { id: 'goma-puerta', nombre: 'Goma de puerta', categoria: 'lavado' },
    { id: 'repuestos-lavadora', nombre: 'Repuestos de lavadora', categoria: 'lavado', opciones: ['Bomba de desagüe', 'Correa', 'Válvula de llenado', 'Manguera', 'Amortiguador'] },

    // Cocina
    { id: 'quemador', nombre: 'Quemador', categoria: 'cocina' },
    { id: 'perilla', nombre: 'Perillas', categoria: 'cocina' },
    { id: 'parrilla', nombre: 'Parrilla', categoria: 'cocina' },
    { id: 'resistencia-horno', nombre: 'Resistencia de horno', categoria: 'cocina' },
    { id: 'repuestos-cocina', nombre: 'Repuestos de cocina', categoria: 'cocina', opciones: ['Regulador de gas', 'Manguera de gas', 'Termocupla', 'Válvula de hornilla'] },

    // Climatización
    { id: 'capacitor', nombre: 'Capacitor', categoria: 'climatizacion', opciones: ['Sencillo', 'Doble'] },
    { id: 'contactor', nombre: 'Contactor', categoria: 'climatizacion' },
    { id: 'motor-ventilador', nombre: 'Motor ventilador', categoria: 'climatizacion' },
    { id: 'control-remoto', nombre: 'Control remoto', categoria: 'climatizacion' },
    { id: 'tuberia-cobre', nombre: 'Tubería de cobre', categoria: 'climatizacion' },
    { id: 'soporte', nombre: 'Soporte de condensadora', categoria: 'climatizacion' },
  ];

  const datos = Object.freeze({ TIENDA, CITAS, MOTIVOS, EQUIPOS, CATEGORIAS, PRODUCTOS });
  if (typeof module === 'object' && module.exports) module.exports = datos;
  else raiz.Servitecnica = datos;
})(typeof self !== 'undefined' ? self : this);
