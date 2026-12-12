# Servitécnica J&A · Web de repuestos y servicio técnico

Web de una sola página para **Servitécnica J&A**, la otra mitad del local de **Mini Market J&A** en Paraparal, Los Guayos (Valencia, Carabobo). Tiene la misma estructura que la web de la frutería y usa la identidad del manual v3: azul profundo, naranja chispa, gris y concreto, Archivo ancho e IBM Plex Mono, la tuerca con el rayo y los colores de las cuatro líneas (refrigeración, lavado, cocina, climatización).

Servitécnica **vende repuestos y repara equipos en su local**: no hace visitas a domicilio ni envíos. En la web no se compra nada: el cliente **ve el catálogo** y **agenda una cita** para venir al local a una hora. Tiene:

- **Portada ilustrada**: un estante de repuestos al que caen las cajas con sus etiquetas de color por línea, el letrero de la tuerca con el rayo colgado de su brazo y una orden de servicio que entra y recibe el sello "Listo". Muestra el estado en vivo ("Abierto ahora · cierra a las 10:00 p. m.") y lleva a la cita.
- **Ven al local en tres pasos**: mira los repuestos, agenda tu cita, ven al local.
- **Catálogo para ver**: 17 repuestos que siempre se piden (compresor, gas refrigerante, tarjeta, goma de puerta, quemador, capacitor, tubería de cobre…), cada uno con **una foto real**, agrupados por línea. Algunos muestran sus variantes (tipos de gas, capacitor sencillo o doble) y las tarjetas *Repuestos de nevera / lavadora / cocina* nombran las piezas sueltas (termostato, relé, correa, bomba de desagüe…). No hay carrito, precios ni pagos: al final del catálogo, *¿Buscas otra pieza?* lleva a la cita.
- **Reparamos tu equipo en el local**: cuatro tarjetas con foto (neveras, lavadoras, cocinas, aires) con lo que se revisa en cada una. El botón *Agendar reparación* baja a la cita con el equipo ya elegido.
- **Agenda tu cita en el local**: un formulario con forma de hoja de taller. El cliente elige para qué viene (comprar un repuesto o reparar un equipo), el **día** (los próximos 7 días abiertos) y la **hora** (cada 30 minutos dentro del horario), el equipo, la marca y el modelo, qué repuesto busca o qué le pasa al equipo, y su nombre. Al lado, el **ticket "Tu cita"** se llena mientras escribe ("Mañana, viernes 11 de diciembre · a la 1:30 p. m.") y dice qué traer. Al enviar se abre WhatsApp con la cita escrita y el ticket recibe el sello "Lista".
- **La tuerca y el rayo**: franja con foto de un taller y cifras que cuentan al aparecer, y una cinta con los nombres de los repuestos en movimiento.
- **Ubicación**: el **mapa de Google** a la vista, con el punto del local, y una tarjeta con dirección, código plus, horario, teléfono, enlace a Mini Market J&A y botones de *Cómo llegar* y *Llamar*.
- **Contacto**: accesos a WhatsApp, teléfono, Google Maps y horario; un formulario que abre WhatsApp con la pregunta ya escrita, y preguntas frecuentes (qué repuesto necesito, si reparan a domicilio —no—, si se puede comprar desde la web —no—, por qué no hay precios, qué pasa al agendar y el horario).
- **Pie** con datos, enlaces y los créditos de las fotos.

## Cómo verla

- **En línea (GitHub Pages):** https://akthamghanam.github.io/clientes/servitecnica-ja/
- **En tu computadora:** desde esta carpeta ejecuta `python3 -m http.server 8000` y abre `http://localhost:8000`.

`docs/` contiene capturas: `recorrido-escritorio.jpg`, `recorrido-movil.jpg` y `cita-movil.jpg` (la cita en el teléfono: el formulario y el ticket con el sello).

## De dónde salen los datos

Servitécnica está **en el mismo local y con el mismo horario** que Mini Market J&A, así que usa los datos de la ficha de Google de la frutería (diciembre de 2026):

| Dato | Valor |
|---|---|
| Dirección | Sector Paraparal, Los Guayos, Valencia, Carabobo 2011 · código plus 53CR+RW |
| Teléfono / WhatsApp | 0414-045-9516 (el de Mini Market) |
| Horario | Todos los días, 7:00 a. m. a 10:00 p. m. |

**Por confirmar con el dueño** (están en `js/config.js` con valores razonables, marcados con `POR CONFIRMAR`):
1. **Teléfono y WhatsApp**: hoy es el mismo de Mini Market, así que las citas llegan a ese WhatsApp. Si Servitécnica tiene un número propio, cámbialo (ver la sección 1).
2. **Formas de pago en el local**: hoy son las mismas de Mini Market.
3. **Instagram**, si lo tienen.
4. **Ficha propia en Google**: Servitécnica todavía no tiene una. El mapa, el botón *Ver en Google Maps* y el enlace `mapa` abren la de Mini Market, que está en el mismo local. Conviene crear una ficha de Google Business para Servitécnica (categoría "Servicio de reparación de electrodomésticos" o "Tienda de repuestos de electrodomésticos") con esta web como sitio, y después cambiar el enlace.
5. **Fotos propias**: las fotos de repuestos y servicios son de bancos libres. Fotos del local, del mostrador y de los técnicos trabajando darán más confianza (ver la sección 4).

## 1. Cambiar datos

Todo se edita en **`js/config.js`**:

| Qué | Dónde en `config.js` |
|---|---|
| Número que recibe las citas y los mensajes | `whatsapp: '584140459516'` → 58 + el número sin el 0, solo dígitos |
| Número que se ve en la web | `telefono: '0414-045-9516'` |
| Teléfono fijo para "Llamar" (opcional) | `llamadas: ''` |
| Dirección | `direccion: { calle, sector, ciudad, codigoPostal, referencia, plusCode }` |
| Punto en el mapa | `coordenadas: { lat, lng }` |
| Enlace de la ficha de Google Maps | `mapa: 'https://maps.google.com/?cid=…'` |
| Enlace a Mini Market J&A | `vecino: { nombre, descriptor, web }` |
| Horario (también decide los días y horas de las citas) | `horario: [...]` (domingo primero, formato 24 h, `null` = cerrado) |
| Formas de pago en el local | `formasDePago: [...]` |
| Días y horas de las citas | `CITAS: { dias, intervalo, anticipacion, antesDeCerrar }` (ver la sección 3) |
| Para qué viene el cliente | `MOTIVOS: [...]` |
| Equipos de la cita | `EQUIPOS: [...]` |
| Instagram | `instagram: ''` → usuario sin @ |

> **Si cambias el teléfono, la dirección o el horario**, cámbialos también en `index.html`. Están escritos en el HTML, y en la ficha para Google (`<script type="application/ld+json">`), para que Google los lea sin ejecutar JavaScript. `node --test tests/*.test.js` avisa si `index.html` y `config.js` no coinciden.

Los textos de las tarjetas de **Reparación** (qué se revisa en cada equipo), la lista **Qué traer** del ticket y las **preguntas frecuentes** están en `index.html`.

## 2. Catálogo de repuestos

Cada repuesto es una línea en `PRODUCTOS` dentro de `js/config.js`:

```js
{ id: 'capacitor', nombre: 'Capacitor', categoria: 'climatizacion', opciones: ['Sencillo', 'Doble'] },
```

- **Categorías**: `refrigeracion`, `lavado`, `cocina` y `climatizacion`; cada una pinta su etiqueta con el color de su línea.
- **Opciones** (`opciones: [...]`, opcional): las variantes o piezas que se muestran debajo del nombre, como los tipos de gas o las piezas de *Repuestos de lavadora*. Son solo para leer.
- **Sin precios**: el precio depende de la marca y el modelo del equipo y se da en el local o por WhatsApp.
- **Foto**: cada repuesto usa `assets/fotos/productos/<id>-240.webp` y `-480.webp` (recortes 4:3). Sale de `herramientas/fotos.json` (ver la sección 4); las pruebas fallan si a un repuesto le falta la foto.
- **Quitar un repuesto**: borra su línea (y, si quieres, su entrada en `fotos.json`). **Agregar uno**: copia una línea, cambia `id` y `nombre`, agrega su foto en `fotos.json` y corre el script de fotos. Si cambias la cantidad, actualiza la cifra de la franja (`data-contar="17"` en `index.html`).

## 3. Citas en el local

La cita no reserva nada en un sistema: el cliente elige el día y la hora, la web arma el mensaje y abre WhatsApp, y el local la **confirma por WhatsApp**.

- **Días**: los próximos `CITAS.dias` días (7) en que el local abre, empezando hoy. Un día con `null` en `horario` no aparece.
- **Horas**: cada `CITAS.intervalo` minutos (30), desde que abre hasta `CITAS.antesDeCerrar` minutos (30) antes de cerrar: con el horario de 7:00 a 22:00 van de 7:00 a. m. a 9:30 p. m.
- **Hoy**: la primera hora es al menos `CITAS.anticipacion` minutos (60) después de ahora. Si ya no quedan horas hoy, la lista empieza mañana. Las horas se cuentan en hora de Venezuela (`America/Caracas`), aunque el cliente esté en otro país, y la lista se actualiza sola cada minuto.
- **Motivos**: `MOTIVOS` tiene *Comprar un repuesto* y *Reparar un equipo*. Según el motivo, la pregunta cambia a "¿Qué repuesto buscas?" o "¿Qué le pasa al equipo?".
- **Atajos**: *Agendar reparación* en cada tarjeta de Reparación deja elegido el motivo y el equipo (`data-equipo` debe ser uno de `EQUIPOS`); *Agendar una cita* al final del catálogo deja elegido *Comprar un repuesto*.
- **El mensaje** que llega al WhatsApp del local:

```
Hola, Servitécnica J&A. Quiero agendar una cita en el local:

*Cita CT-1012-0421*
*Día:* viernes 11 de diciembre (mañana)
*Hora:* 1:30 p. m.
*Para:* reparar un equipo
*Equipo:* Aire acondicionado
*Marca y modelo:* LG 12000 BTU
*Qué le pasa:* Enciende pero no enfría
*Nombre:* Luis
*Teléfono:* 0414-123-4567

¿Me confirman la cita, por favor? Gracias.
```

## 4. Fotos

Las fotos de los repuestos, de los servicios y la del taller vienen de bancos de fotos libres:
- **Pexels** (21 fotos), con la [licencia de Pexels](https://www.pexels.com/license/): uso gratis, también comercial, sin atribución obligatoria.
- **Wikimedia Commons** (1 foto, el compresor), con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es): **exige nombrar al autor y enlazar la licencia**. La web lo hace en el pie; si cambias esa foto, el crédito se actualiza solo con el script.

La web acredita todas las fotos en el pie ("Créditos de las fotos"), con el enlace a cada una, y aclara que son de referencia. Los bancos libres casi no tienen fotos buenas de piezas sueltas (relés, termostatos, correas…). Por eso esas piezas van como opciones de las tarjetas *Repuestos de nevera / lavadora / cocina*, cada una con una foto real del equipo.

`herramientas/fotos.json` dice qué foto usa cada repuesto (`fuente`, `id` o `url`, y el recorte: `foco` = centro, `zoom` = acercamiento). `herramientas/preparar_fotos.py` las baja a una carpeta de caché fuera del repositorio, las recorta y escribe los WebP de los repuestos (240 y 480 px) y de los servicios (480 y 960 px), la foto del taller en AVIF y WebP (960, 1600 y 2400 px) y la lista de créditos del pie de `index.html`:

```bash
python3 -I herramientas/preparar_fotos.py /tmp/fotos-cache
```

**Fotos propias del local** (lo recomendado): toma la foto de día, con buena luz y fondo limpio, guárdala en la carpeta de caché con el nombre del repuesto (p. ej. `/tmp/fotos-cache/capacitor.jpg`) y pon en `fotos.json`:

```json
"capacitor": { "titulo": "Capacitor", "fuente": "propia", "foco": [0.5, 0.5], "zoom": 1.0 }
```

Al correr el script se recorta como las demás y no aparece en los créditos.

## 5. Publicarla y SEO

Ya se publica con GitHub Pages en la dirección de arriba. Lo que tiene para buscadores:

- Título y descripción con la zona ("Repuestos y reparación en Los Guayos"; la descripción nombra neveras, lavadoras, cocinas y aires en Paraparal, Valencia, y la cita en el local), un solo `h1`, dirección canónica y vista previa para WhatsApp y Facebook (`og:image` de 1200 × 630 con la portada).
- Ficha `Store` en JSON-LD con dirección, coordenadas, teléfono, horario, las reparaciones que ofrece y que está dentro de Mini Market J&A.
- `sitemap.xml` con la página y su imagen, y `manifest.webmanifest` para instalarla en el teléfono.

Pendiente fuera del código:
1. En **Google Search Console**, agregar la propiedad `https://akthamghanam.github.io/clientes/servitecnica-ja/` y enviar el `sitemap.xml`.
2. Crear la **ficha de Google** de Servitécnica (ver "Por confirmar") y poner esta página como sitio web.

Para un dominio propio sirve **Netlify Drop** (app.netlify.com/drop, arrastrando la carpeta `servitecnica-ja`) o Cloudflare Pages. Si cambias de dominio, actualiza en `index.html` las direcciones completas (`canonical`, `og:url`, `og:image`, `twitter:image` y el JSON-LD), `web` en `config.js` y `sitemap.xml`.

El archivo `_headers` aplica cabeceras de seguridad en Netlify y Cloudflare Pages. En GitHub Pages la misma política va en la etiqueta `Content-Security-Policy` de `index.html`: solo deja cargar archivos de la propia web y, para el mapa, un marco de `www.google.com`. El mapa se carga cuando el cliente llega a esa parte de la página (`loading="lazy"`), así no frena la portada.

## 6. Animaciones

Usan sobre todo `transform`, `translate` y `opacity` (y algunos cambios de color y de sombra), así que no cambian el tamaño de nada ni mueven el resto de la página:
- **Portada:** sube el estante, las cajas caen una por una y rebotan, el brazo del letrero sale y la tuerca con el rayo queda colgando y meciéndose (con una chispa), la orden de servicio entra y se estampa el sello "Listo", y la franja de abajo enciende su línea naranja. Después, en computadora, las cajas siguen al ratón con un poco de profundidad y saltan al pasarles por encima.
- **Al bajar por la página:** el menú subraya la sección en la que estás, los pasos se unen con una línea, las tarjetas del catálogo aparecen en cascada (y sus fotos, suave al cargar) y la foto del taller se mueve más lento que la página (paralaje). No hay barra de progreso arriba.
- **Cifras y mapa:** los números cuentan hasta su valor, la tuerca se atornilla, el mapa se destapa y el pin rebota.
- **Cinta de repuestos:** corre sola y se detiene al pasar el ratón.
- **Reparación:** el botón *Agendar reparación* de cada tarjeta baja a la cita, elige el motivo y el equipo, y la hoja da un pequeño salto.
- **Cita:** el día elegido se levanta, cada dato nuevo entra en el ticket con un deslizamiento, las líneas del ticket se ponen naranjas cuando ya hay día y hora, y al enviar se estampa el sello "Lista".
- **Contacto:** las tarjetas suben al pasarles por encima y las preguntas frecuentes se abren deslizándose (una a la vez).
- **Avisos:** entran y salen con su propia animación.

Si el teléfono o la computadora tienen activado **reducir movimiento**, todo esto se apaga y la página se muestra quieta.

## 7. Pruebas

```bash
node --test tests/*.test.js
```

- `tests/cita.test.js`: lógica de la cita (días y horas según el horario y la hora de Venezuela, el caso de "hoy", días cerrados, cambio de año, validación, el mensaje exacto, códigos), el horario y que el catálogo no tenga precios y tenga todas sus fotos.
- `tests/sitio.test.js`: que la ficha para Google y el HTML coincidan con `config.js`, que existan todas las imágenes y archivos que pide la página, que el mapa apunte al local, que la portada sea ilustrada, que la cita y sus atajos estén completos, que no quede nada de carrito, compras, domicilio ni barra de progreso, que el contacto y los créditos de las fotos estén completos (con autor y licencia en las CC BY), y que el manifiesto y el sitemap sean válidos.

Medido con Lighthouse 12, con compresión como en GitHub Pages:
- **Móvil:** rendimiento 98, accesibilidad 100, buenas prácticas 100, SEO 100.
- **Escritorio:** 100 en las cuatro.

axe (WCAG 2.2 AA) no encuentra errores, tampoco con la cita mostrando errores ni con reducir movimiento.

## Estructura

```
index.html              Página (con dirección, horario, reparaciones y ficha para Google escritos)
css/estilos.css         Estilos y animaciones
js/config.js            ← DATOS DEL LOCAL, CITAS Y CATÁLOGO DE REPUESTOS
js/cita.js              Lógica de la cita (días y horas, validación, mensaje, código, horario)
js/app.js               Interacción de la página
assets/fotos/           Foto del taller (AVIF y WebP), repuestos (productos/) y servicios (servicios/)
assets/logos/           Logos del manual (SVG)
assets/fuentes/         Archivo e IBM Plex Mono, alojadas en la propia web
manifest.webmanifest    Datos para instalarla en el teléfono
sitemap.xml             Mapa del sitio para Google
herramientas/           Fotos (fotos.json + preparar_fotos.py)
tests/                  Pruebas automáticas
docs/                   Capturas de escritorio, móvil y de la cita
```

## Cómo funciona por dentro

- **Sin servidor ni base de datos**: no se compra ni se paga nada en la web. Solo el nombre y el teléfono del cliente se guardan en su navegador, para no escribirlos otra vez.
- **Formularios** (cita y contacto): no envían nada a un servidor; arman el mensaje y abren WhatsApp para que el cliente lo envíe.
- **Validación de la cita**: motivo, día, hora (que no haya pasado), equipo, qué necesita y nombre obligatorios; marca y modelo y teléfono opcionales (el teléfono, con formato válido). El primer dato que falta recibe el foco y su error queda unido al campo para los lectores de pantalla.
- **Cada cita lleva un código** para ubicarla en el chat: `CT-1212-4821` (día y mes + número).
- **Horario en hora de Venezuela** (`America/Caracas`), aunque el cliente esté en otro país.
- **Accesible**: navegable con teclado, textos para lectores de pantalla y contraste revisado.
