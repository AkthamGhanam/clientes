# Economía interactiva · AKTHAM

Tablas de valores, gráficas y dashboards para estudiar economía. Cada fórmula se puede modificar con sliders o escribiendo el número, y las gráficas, las tablas y los cálculos se actualizan en tiempo real.

Está organizado por la ruta de consultor en economía y tecnología: **etapa → paso → tema**.

**Web:** https://akthamghanam.github.io/economia/

## Contenido actual

### Etapa 1 · Paso 1 · Micro y Macro

| # | Tema | Herramientas |
|---|------|--------------|
| 01 | Seis ideas | Ganancia contable vs. económica, frontera de posibilidades, ventaja comparativa, costo hundido |
| 02 | Oferta y demanda | Equilibrio con desplazamientos y tabla de valores, determinantes, precios máximos y mínimos |
| 03 | Elasticidad | Punto medio, ingreso total sobre la demanda, volumen tolerable, elasticidad ingreso y cruzada |
| 04 | Costos | Curvas CMg, CTMe, CVMe con tabla completa, escala y software |
| 05 | Cuánto producir | P = CMg y regla de cierre, tabla editable de camisetas, pedido especial |
| 06 | Mercados | Monopolio vs. competencia, dilema del prisionero editable, discriminación de precios |
| 07 | Fallas de mercado | Excedentes e incidencia de impuestos, externalidades, mercado de limones |
| 08 | PIB y ciclo | C + I + G + (X − M), nominal vs. real, ciclo y sectores, ¿mercado o empresa? |
| 09 | Inflación | IPC con canasta editable, ventas reales, M × V = P × Y, cuentas por cobrar |
| 10 | Tasas de interés | Fisher, valor presente, tasas y valor de startups |
| 11 | Tipo de cambio | Importadora y costo de reposición, descalce de monedas, índice Big Mac |
| 12 | Tablero macro | Dashboard del cliente con los seis indicadores, desempleo, política fiscal |
| 13 | Método | Árbol de ventas y de beneficio, hoja de las 7 preguntas |
| 14 | Casos | Cafetería, importadora, segundo local, tienda |
| 16 | Fórmulas | Formulario calculable con buscador y glosario |

## Cómo añadir el siguiente paso (por ejemplo, Contabilidad)

1. En `assets/js/temario.js`, cambia el paso a `estado: "activo"`, ponle `dir: "etapa-1/paso-2/"` y su lista de `partes` y `temas`.
2. Crea la carpeta `etapa-1/paso-2/` y copia `etapa-1/paso-1/index.html` y cualquier tema como plantilla. En cada página cambia `data-paso` y `data-tema` del `<body>`.
3. La portada, el menú lateral y los botones anterior/siguiente se generan solos a partir del temario.

Cada herramienta se arma con `AK.tool()` (controles + función `update`) y las salidas `AK.kpis`, `AK.plot`, `AK.formulas` y `AK.tabla` de `assets/js/core.js`. No hay dependencias ni paso de compilación.

## Verlo en tu computadora

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

## Identidad visual

Kit oficial AKTHAM: Negro Ónix `#0B0B0C`, Platino `#E2E2E4`, Grafito `#2A2A2D`, Oro Desierto `#BD9B60` solo como acento. Playfair Display para títulos y Montserrat para texto (licencia SIL OFL). Los logos en `assets/img/` son los archivos oficiales sin modificar.

Basado en la guía de estudio «Etapa 1 · Paso 1 · Micro y Macro». Cifras ilustrativas salvo que se indique la fuente.
