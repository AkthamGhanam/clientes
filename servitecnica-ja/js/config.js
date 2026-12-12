/* =====================================================================
   SERVITÉCNICA J&A — DATOS DEL LOCAL Y REPUESTOS
   ---------------------------------------------------------------------
   Este es el único archivo que hace falta editar para cambiar el
   teléfono, la dirección, el horario, las formas de pago y la lista de
   repuestos. Guarda el archivo y recarga la página. (Los textos de la
   sección "Servicio técnico" están en index.html.)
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

    // WhatsApp que recibe los pedidos y las órdenes de servicio:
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
    // Formato 24 horas. null = cerrado ese día.
    horario: [
      { abre: '07:00', cierra: '22:00' }, // domingo
      { abre: '07:00', cierra: '22:00' }, // lunes
      { abre: '07:00', cierra: '22:00' }, // martes
      { abre: '07:00', cierra: '22:00' }, // miércoles
      { abre: '07:00', cierra: '22:00' }, // jueves
      { abre: '07:00', cierra: '22:00' }, // viernes
      { abre: '07:00', cierra: '22:00' }, // sábado
    ],

    // Envío de repuestos a la casa del cliente. POR CONFIRMAR.
    delivery: {
      activo: true,
      nota: 'Si estás cerca, te llevamos el repuesto. El costo depende de la zona y te lo decimos por WhatsApp.',
    },
    // Visita del técnico a la casa del cliente. POR CONFIRMAR: zonas y costo de la visita.
    domicilio: {
      activo: true,
      nota: 'Vamos a tu casa en Los Guayos y zonas cercanas. Te decimos el costo de la visita por WhatsApp antes de ir.',
    },

    // POR CONFIRMAR: las mismas de Mini Market J&A.
    formasDePago: ['Pago móvil', 'Efectivo en bolívares', 'Efectivo en divisas', 'Punto de venta', 'Transferencia'],

    // Moneda de los precios (solo se usa si pones precios a los repuestos).
    moneda: 'Bs.',

    // Usuario de Instagram sin @. Vacío = no se muestra.
    instagram: '',
  };

  // Cómo se vende cada repuesto. "paso" es cuánto sube o baja cada toque de + / −.
  const UNIDADES = {
    unidad: { singular: 'unidad', plural: 'unidades', por: 'por unidad', etiqueta: 'la unidad', paso: 1, minimo: 1 },
    metro: { singular: 'metro', plural: 'metros', por: 'por metro', etiqueta: 'el metro', paso: 1, minimo: 1 },
    juego: { singular: 'juego', plural: 'juegos', por: 'por juego', etiqueta: 'el juego', paso: 1, minimo: 1 },
  };

  // Las cuatro líneas de la marca, con el color de sus etiquetas de caja.
  const CATEGORIAS = [
    { id: 'refrigeracion', nombre: 'Refrigeración', equipo: 'Neveras y congeladores' },
    { id: 'lavado', nombre: 'Lavado', equipo: 'Lavadoras' },
    { id: 'cocina', nombre: 'Cocina', equipo: 'Cocinas y hornos' },
    { id: 'climatizacion', nombre: 'Climatización', equipo: 'Aires acondicionados' },
  ];

  /*
   * REPUESTOS
   * - id: sin espacios ni acentos. No lo cambies después de publicar
   *   (las listas guardadas en el teléfono del cliente lo usan).
   * - precio: déjalo en null para confirmar el precio por WhatsApp (depende de la marca y el modelo).
   *   Si pones un número (ej. 25.5), se muestra el precio y se calcula un total estimado.
   * - opciones: variantes que el cliente puede elegir (tipo de gas, capacitor sencillo o doble…).
   * - pieza: en las tarjetas «Repuestos de …», el equipo. La opción elegida es la pieza
   *   y el mensaje dice «correa de lavadora» en vez de «repuestos de lavadora (correa)».
   * - alias: otras palabras con las que alguien podría buscarlo.
   * - Cada repuesto lleva su foto en assets/fotos/productos/<id>-240.webp y <id>-480.webp.
   *   Para agregar uno nuevo, suma su foto en herramientas/fotos.json y corre
   *   herramientas/preparar_fotos.py (ver el README).
   */
  // Cada tarjeta lleva una foto real de bancos libres (ver herramientas/fotos.json).
  // Las piezas pequeñas que no tienen buena foto libre van como opciones de la tarjeta
  // «Repuestos de …» de su equipo: el cliente elige cuál y lo confirma por WhatsApp.
  const PRODUCTOS = [
    // Refrigeración
    { id: 'compresor', nombre: 'Compresor', categoria: 'refrigeracion', unidad: 'unidad', alias: ['motor de nevera', 'motocompresor'], precio: null },
    { id: 'gas-refrigerante', nombre: 'Gas refrigerante', categoria: 'refrigeracion', unidad: 'unidad', opciones: ['R-134a', 'R-600a', 'R-22', 'R-410A'], alias: ['freon', 'carga de gas'], precio: null },
    { id: 'repuestos-nevera', nombre: 'Repuestos de nevera', pieza: 'nevera', categoria: 'refrigeracion', unidad: 'unidad', opciones: ['Termostato', 'Relé', 'Empacadura', 'Ventilador', 'Filtro secador'], alias: ['termostato', 'rele', 'empacadura', 'goma de nevera', 'burlete', 'ventilador', 'forzador', 'filtro secador', 'klixon', 'protector termico'], precio: null },

    // Lavado
    { id: 'tarjeta', nombre: 'Tarjeta electrónica', categoria: 'lavado', unidad: 'unidad', alias: ['placa', 'modulo', 'tarjeta de lavadora'], precio: null },
    { id: 'goma-puerta', nombre: 'Goma de puerta', categoria: 'lavado', unidad: 'unidad', alias: ['empacadura de lavadora', 'fuelle', 'sello de puerta'], precio: null },
    { id: 'repuestos-lavadora', nombre: 'Repuestos de lavadora', pieza: 'lavadora', categoria: 'lavado', unidad: 'unidad', opciones: ['Bomba de desagüe', 'Correa', 'Válvula de llenado', 'Manguera', 'Amortiguador'], alias: ['bomba', 'bomba de agua', 'correa', 'banda', 'valvula', 'electrovalvula', 'manguera', 'amortiguador', 'suspension'], precio: null },

    // Cocina
    { id: 'quemador', nombre: 'Quemador', categoria: 'cocina', unidad: 'unidad', alias: ['hornilla', 'corona'], precio: null },
    { id: 'perilla', nombre: 'Perillas', categoria: 'cocina', unidad: 'juego', alias: ['perilla', 'manilla'], precio: null },
    { id: 'parrilla', nombre: 'Parrilla', categoria: 'cocina', unidad: 'unidad', alias: ['rejilla'], precio: null },
    { id: 'resistencia-horno', nombre: 'Resistencia de horno', categoria: 'cocina', unidad: 'unidad', alias: ['resistencia', 'horno electrico'], precio: null },
    { id: 'repuestos-cocina', nombre: 'Repuestos de cocina', pieza: 'cocina', categoria: 'cocina', unidad: 'unidad', opciones: ['Regulador de gas', 'Manguera de gas', 'Termocupla', 'Válvula de hornilla'], alias: ['regulador', 'bombona', 'manguera de gas', 'termocupla', 'valvula'], precio: null },

    // Climatización
    { id: 'capacitor', nombre: 'Capacitor', categoria: 'climatizacion', unidad: 'unidad', opciones: ['Sencillo', 'Doble'], alias: ['condensador electrico'], precio: null },
    { id: 'contactor', nombre: 'Contactor', categoria: 'climatizacion', unidad: 'unidad', alias: ['relevo'], precio: null },
    { id: 'motor-ventilador', nombre: 'Motor ventilador', categoria: 'climatizacion', unidad: 'unidad', alias: ['ventilador de condensadora', 'forzador', 'aspas'], precio: null },
    { id: 'control-remoto', nombre: 'Control remoto', categoria: 'climatizacion', unidad: 'unidad', alias: ['control universal'], precio: null },
    { id: 'tuberia-cobre', nombre: 'Tubería de cobre', categoria: 'climatizacion', unidad: 'metro', alias: ['tubo de cobre', 'cobre'], precio: null },
    { id: 'soporte', nombre: 'Soporte de condensadora', categoria: 'climatizacion', unidad: 'juego', alias: ['base', 'escuadra'], precio: null },
  ];

  // Equipos que se pueden elegir en la orden de servicio.
  const EQUIPOS = ['Nevera o congelador', 'Lavadora', 'Cocina u horno', 'Aire acondicionado', 'Otro equipo'];
  // Cuándo prefiere el cliente la visita (opcional).
  const MOMENTOS = ['Lo antes posible', 'En la mañana', 'En la tarde'];

  const datos = Object.freeze({ TIENDA, UNIDADES, CATEGORIAS, PRODUCTOS, EQUIPOS, MOMENTOS });
  if (typeof module === 'object' && module.exports) module.exports = datos;
  else raiz.Servitecnica = datos;
})(typeof self !== 'undefined' ? self : this);
