# Servitécnica J&A · Web de repuestos y servicio técnico

Web de una sola página para **Servitécnica J&A**, la otra mitad del local de **Mini Market J&A** en Paraparal, Los Guayos (Valencia, Carabobo). Tiene la misma estructura que la web de la frutería y usa la identidad del manual v3: azul profundo, naranja chispa, gris y concreto, Archivo ancho e IBM Plex Mono, la tuerca con el rayo y los colores de las cuatro líneas (refrigeración, lavado, cocina, climatización). Tiene:

- **Portada ilustrada**: un estante de repuestos al que caen las cajas con sus etiquetas de color por línea, el letrero de la tuerca con el rayo colgado de su brazo y una orden de servicio que entra y recibe el sello "Listo". Muestra el estado en vivo ("Abierto ahora · cierra a las 10:00 p. m.").
- **Cómo pedir** en tres pasos.
- **Repuestos sin inventario**: 17 repuestos que siempre se piden (compresor, gas refrigerante, tarjeta, goma de puerta, quemador, capacitor, tubería de cobre…), cada uno con **una foto real**. Se agrupan por línea, se pueden buscar ("termostato", "correa", "freón") y algunos tienen opciones (tipo de gas, capacitor sencillo o doble). Las piezas pequeñas sin buena foto libre van como opciones de las tarjetas *Repuestos de nevera / lavadora / cocina*.
- **Lista por WhatsApp**: el cliente pone nombre, equipo (marca y modelo), si retira o pide envío y la forma de pago, y la web abre WhatsApp con la lista ya escrita. No hay precios ni pagos en línea: el precio se confirma por WhatsApp según el equipo.
- **Servicio técnico**: cuatro tarjetas con foto (neveras, lavadoras, cocinas, aires) y una **orden de servicio** con forma de hoja de taller: equipo, marca y modelo, falla, en casa o en el local y cuándo. También abre WhatsApp con la orden escrita.
- **La tuerca y el rayo**: franja con foto de un taller y cifras que cuentan al aparecer, y una cinta con los nombres de los repuestos en movimiento.
- **Ubicación**: el **mapa de Google** a la vista, con el punto del local, y una tarjeta con dirección, código plus, horario, teléfono, enlace a Mini Market J&A y botones de *Cómo llegar* y *Llamar*.
- **Contacto**: accesos a WhatsApp, teléfono, Google Maps y horario; un formulario que abre WhatsApp con la pregunta ya escrita, y preguntas frecuentes (qué repuesto necesito, visitas a domicilio, precios, pagos, envíos, horario).
- **Pie** con datos, enlaces y los créditos de las fotos.

## Cómo verla

- **En línea (GitHub Pages):** https://akthamghanam.github.io/clientes/servitecnica-ja/
- **En tu computadora:** desde esta carpeta ejecuta `python3 -m http.server 8000` y abre `http://localhost:8000`.

`docs/` contiene capturas: `recorrido-escritorio.jpg`, `recorrido-movil.jpg` y `pedido-movil.jpg`.

## De dónde salen los datos

Servitécnica está **en el mismo local y con el mismo horario** que Mini Market J&A, así que usa los datos de la ficha de Google de la frutería (diciembre de 2026):

| Dato | Valor |
|---|---|
| Dirección | Sector Paraparal, Los Guayos, Valencia, Carabobo 2011 · código plus 53CR+RW |
| Teléfono / WhatsApp | 0414-045-9516 (el de Mini Market) |
| Horario | Todos los días, 7:00 a. m. a 10:00 p. m. |

**Por confirmar con el dueño** (están en `js/config.js` con valores razonables, marcados con `POR CONFIRMAR`):
1. **Teléfono y WhatsApp**: hoy es el mismo de Mini Market. Si Servitécnica tiene un número propio, cámbialo (ver la sección 1).
2. **Envío de repuestos** a domicilio y a qué zonas.
3. **Visita del técnico** a domicilio: zonas y costo de la visita.
4. **Formas de pago**: hoy son las mismas de Mini Market.
5. **Instagram**, si lo tienen.
6. **Ficha propia en Google**: Servitécnica todavía no tiene una. El mapa, el botón *Ver en Google Maps* y el enlace `mapa` abren la de Mini Market, que está en el mismo local. Conviene crear una ficha de Google Business para Servitécnica (categoría "Servicio de reparación de electrodomésticos" o "Tienda de repuestos de electrodomésticos") con esta web como sitio, y después cambiar el enlace.
7. **Fotos propias**: las fotos de repuestos y servicios son de bancos libres. Fotos del local, del mostrador y de los técnicos trabajando darán más confianza (ver la sección 3).

## 1. Cambiar datos

Todo se edita en **`js/config.js`**:

| Qué | Dónde en `config.js` |
|---|---|
| Número que recibe listas y órdenes | `whatsapp: '584140459516'` → 58 + el número sin el 0, solo dígitos |
| Número que se ve en la web | `telefono: '0414-045-9516'` |
| Teléfono fijo para "Llamar" (opcional) | `llamadas: ''` |
| Dirección | `direccion: { calle, sector, ciudad, codigoPostal, referencia, plusCode }` |
| Punto en el mapa | `coordenadas: { lat, lng }` |
| Enlace de la ficha de Google Maps | `mapa: 'https://maps.google.com/?cid=…'` |
| Enlace a Mini Market J&A | `vecino: { nombre, descriptor, web }` |
| Horario | `horario: [...]` (domingo primero, formato 24 h, `null` = cerrado) |
| Envío de repuestos | `delivery: { activo: true, nota: '...' }` |
| Visita del técnico | `domicilio: { activo: true, nota: '...' }` |
| Formas de pago | `formasDePago: [...]` |
| Equipos de la orden de servicio | `EQUIPOS: [...]` |
| Cuándo prefiere la visita | `MOMENTOS: [...]` |
| Instagram | `instagram: ''` → usuario sin @ |

> **Si cambias el teléfono, la dirección o el horario**, cámbialos también en `index.html`. Están escritos en el HTML, y en la ficha para Google (`<script type="application/ld+json">`), para que Google los lea sin ejecutar JavaScript. `node --test tests/*.test.js` avisa si `index.html` y `config.js` no coinciden.

Los textos de las tarjetas de **Servicio técnico** (qué se revisa en cada equipo) y las **preguntas frecuentes** están en `index.html`.

## 2. Repuestos y precios

Cada repuesto es una línea en `PRODUCTOS` dentro de `js/config.js`:

```js
{ id: 'capacitor', nombre: 'Capacitor', categoria: 'climatizacion', unidad: 'unidad', opciones: ['Sencillo', 'Doble'], alias: ['condensador electrico'], precio: null },
```

- **Categorías**: `refrigeracion`, `lavado`, `cocina` y `climatizacion`; cada una pinta su etiqueta con el color de su línea.
- **Unidades**: `unidad`, `metro` (tubería) o `juego` (perillas, soportes).
- **Precio por confirmar** (`precio: null`): la tarjeta dice "por unidad / por metro" y el precio se confirma por WhatsApp según la marca y el modelo. Es lo recomendado para repuestos.
- **Precio fijo** (`precio: 25.5`): la tarjeta muestra `Bs. 25,50 la unidad` y la lista calcula un total estimado.
- **Opciones** (`opciones: [...]`): variantes que el cliente elige, como el tipo de gas.
- **Pieza** (`pieza: 'lavadora'`): en las tarjetas *Repuestos de …*, la opción elegida es la pieza, y el mensaje dice "1 unidad de correa de lavadora" en vez de "repuestos de lavadora (correa)".
- **Alias** (`alias: [...]`): otras palabras con las que el cliente lo puede buscar (sin acentos).
- **Foto**: cada repuesto usa `assets/fotos/productos/<id>-240.webp` y `-480.webp` (recortes 4:3). Sale de `herramientas/fotos.json` (ver la sección 3); las pruebas fallan si a un repuesto le falta la foto.
- **Quitar un repuesto**: borra su línea (y, si quieres, su entrada en `fotos.json`). **Agregar uno**: copia una línea, cambia `id` y `nombre`, agrega su foto en `fotos.json` y corre el script de fotos. Si cambias la cantidad, actualiza la cifra de la franja (`data-contar="17"` en `index.html`).
- No cambies el `id` de un repuesto ya publicado: las listas guardadas en el teléfono del cliente lo usan.

## 3. Fotos

Las fotos de los repuestos, de los servicios y la del taller vienen de bancos de fotos libres:
- **Pexels** (22 fotos), con la [licencia de Pexels](https://www.pexels.com/license/): uso gratis, también comercial, sin atribución obligatoria.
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

## 4. Publicarla y SEO

Ya se publica con GitHub Pages en la dirección de arriba. Lo que tiene para buscadores:

- Título y descripción con la zona ("Repuestos y técnico en Los Guayos"; la descripción nombra neveras, lavadoras, cocinas y aires en Paraparal, Valencia), un solo `h1`, dirección canónica y vista previa para WhatsApp y Facebook (`og:image` de 1200 × 630 con la portada).
- Ficha `Store` en JSON-LD con dirección, coordenadas, teléfono, horario, los servicios que ofrece y que está dentro de Mini Market J&A.
- `sitemap.xml` con la página y su imagen, y `manifest.webmanifest` para instalarla en el teléfono.

Pendiente fuera del código:
1. En **Google Search Console**, agregar la propiedad `https://akthamghanam.github.io/clientes/servitecnica-ja/` y enviar el `sitemap.xml`.
2. Crear la **ficha de Google** de Servitécnica (ver "Por confirmar") y poner esta página como sitio web.

Para un dominio propio sirve **Netlify Drop** (app.netlify.com/drop, arrastrando la carpeta `servitecnica-ja`) o Cloudflare Pages. Si cambias de dominio, actualiza en `index.html` las direcciones completas (`canonical`, `og:url`, `og:image`, `twitter:image` y el JSON-LD), `web` en `config.js` y `sitemap.xml`.

El archivo `_headers` aplica cabeceras de seguridad en Netlify y Cloudflare Pages. En GitHub Pages la misma política va en la etiqueta `Content-Security-Policy` de `index.html`: solo deja cargar archivos de la propia web y, para el mapa, un marco de `www.google.com`. El mapa se carga cuando el cliente llega a esa parte de la página (`loading="lazy"`), así no frena la portada.

## 5. Animaciones

Usan `transform`, `translate` y `opacity` (y un cambio de color en la línea naranja de la franja de la portada), así que no cambian el tamaño de nada ni mueven el resto de la página:
- **Portada:** sube el estante, las cajas caen una por una y rebotan, el brazo del letrero sale y la tuerca con el rayo queda colgando y meciéndose (con una chispa), la orden de servicio entra y se estampa el sello "Listo", y la franja de abajo enciende su línea naranja. Después, en computadora, las cajas siguen al ratón con un poco de profundidad y saltan al pasarles por encima.
- **Al bajar por la página:** una barra naranja arriba marca cuánto falta, el menú subraya la sección en la que estás, los pasos se unen con una línea, las tarjetas aparecen en cascada y la foto del taller se mueve más lento que la página (paralaje).
- **Cifras y mapa:** los números cuentan hasta su valor, la tuerca se atornilla, el mapa se destapa y el pin rebota.
- **Cinta de repuestos:** corre sola y se detiene al pasar el ratón.
- **Servicio técnico:** el botón *Pedir técnico* de cada tarjeta baja a la orden, elige el equipo y la hoja da un pequeño salto.
- **Contacto:** las tarjetas suben al pasarles por encima y las preguntas frecuentes se abren deslizándose (una a la vez).
- **Al agregar un repuesto:** su foto vuela hasta la lista, el contador salta y la tarjeta recibe la tuerca atornillada.
- **Lista, avisos y barra inferior:** la lista entra y sale deslizándose (también con Escape); los avisos y la barra entran y salen con su propia animación.

Si el teléfono o la computadora tienen activado **reducir movimiento**, todo esto se apaga y la página se muestra quieta.

## 6. Pruebas

```bash
node --test tests/*.test.js
```

- `tests/pedido.test.js`: lógica de la lista y de la orden de servicio (cantidades, opciones, validación, mensajes, códigos, horario, búsqueda) y datos de la tienda.
- `tests/sitio.test.js`: que la ficha para Google y el HTML coincidan con `config.js`, que existan todas las imágenes y archivos que pide la página, que el mapa apunte al local, que la portada sea ilustrada, que el contacto y los créditos de las fotos estén completos (con autor y licencia en las CC BY), y que el manifiesto y el sitemap sean válidos.

Medido con Lighthouse 12, con compresión como en GitHub Pages:
- **Móvil:** rendimiento 98, accesibilidad 100, buenas prácticas 100, SEO 100.
- **Escritorio:** 100 en las cuatro.

axe (WCAG 2.2 AA) no encuentra errores.

## Estructura

```
index.html              Página (con dirección, horario, servicios y ficha para Google escritos)
css/estilos.css         Estilos y animaciones
js/config.js            ← DATOS DEL LOCAL, REPUESTOS Y EQUIPOS
js/pedido.js            Lógica de la lista y de la orden (cantidades, validación, mensajes, horario)
js/app.js               Interacción de la página
assets/fotos/           Foto del taller (AVIF y WebP), repuestos (productos/) y servicios (servicios/)
assets/logos/           Logos del manual (SVG)
assets/fuentes/         Archivo e IBM Plex Mono, alojadas en la propia web
manifest.webmanifest    Datos para instalarla en el teléfono
sitemap.xml             Mapa del sitio para Google
herramientas/           Fotos (fotos.json + preparar_fotos.py)
tests/                  Pruebas automáticas
docs/                   Capturas de escritorio, móvil y de la lista
```

## Cómo funciona por dentro

- **Sin servidor ni base de datos**: la lista se guarda solo en el navegador del cliente (por si cierra la pestaña) y viaja por WhatsApp.
- **Formularios** (lista, orden de servicio y contacto): no envían nada a un servidor; arman el mensaje y abren WhatsApp para que el cliente lo envíe.
- **Validación**: nombre obligatorio, dirección obligatoria si pide envío o visita a domicilio, forma de pago de la lista, teléfono opcional con formato válido; en la orden, equipo y falla obligatorios.
- **Cada mensaje lleva un código** para ubicarlo en el chat: `ST-1212-4821` para las listas de repuestos y `OS-1212-0375` para las órdenes de servicio (día y mes + número).
- **Horario en hora de Venezuela** (`America/Caracas`), aunque el cliente esté en otro país.
- **Accesible**: navegable con teclado, textos para lectores de pantalla y contraste revisado.
