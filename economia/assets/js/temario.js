/* Temario de la ruta AKTHAM.
   Para añadir un paso nuevo: cambia su estado a "activo", ponle "dir" y su lista de "partes"/"temas",
   y crea las páginas en esa carpeta (copia cualquier página de etapa-1/paso-1 como plantilla). */
window.TEMARIO = {
  etapas: [
    {
      n: 1, titulo: "Fundamentos de economía y contabilidad", meses: "Meses 0–4",
      pasos: [
        {
          id: "e1p1", n: 1, titulo: "Micro y Macro", estado: "activo", dir: "etapa-1/paso-1/",
          desc: "Oferta, demanda, elasticidad, costos, mercados, fallas, PIB, inflación, tasas y tipo de cambio.",
          partes: [
            { nombre: "Microeconomía", temas: [
              { n: "01", slug: "01-seis-ideas", titulo: "Seis ideas que ordenan todo", d: "Costo de oportunidad, frontera de posibilidades, costo hundido" },
              { n: "02", slug: "02-oferta-demanda", titulo: "Oferta y demanda", d: "Equilibrio, desplazamientos, precios máximos y mínimos" },
              { n: "03", slug: "03-elasticidad", titulo: "Elasticidad", d: "Punto medio, ingreso total, volumen tolerable" },
              { n: "04", slug: "04-costos", titulo: "Costos", d: "Fijos, variables, medios y marginales" },
              { n: "05", slug: "05-cuanto-producir", titulo: "Cuánto producir y cuándo cerrar", d: "P = CMg, regla de cierre, pedido especial" },
              { n: "06", slug: "06-mercados", titulo: "Mercados, competencia y precios", d: "Monopolio, dilema del prisionero, discriminación" },
              { n: "07", slug: "07-fallas-mercado", titulo: "Cuando el mercado falla", d: "Excedentes, impuestos, externalidades" }
            ]},
            { nombre: "Macroeconomía", temas: [
              { n: "08", slug: "08-pib-ciclo", titulo: "PIB y ciclo económico", d: "C + I + G + (X − M), nominal y real" },
              { n: "09", slug: "09-inflacion", titulo: "Inflación", d: "IPC, crecimiento real, M × V = P × Y" },
              { n: "10", slug: "10-tasas-interes", titulo: "Tasas de interés", d: "Fisher, valor presente" },
              { n: "11", slug: "11-tipo-cambio", titulo: "Tipo de cambio", d: "Depreciación, costo de reposición, Big Mac" },
              { n: "12", slug: "12-tablero-macro", titulo: "Tu tablero macro", d: "Seis indicadores en un dashboard, desempleo" }
            ]},
            { nombre: "Análisis y resolución", temas: [
              { n: "13", slug: "13-metodo", titulo: "Árbol de ventas y beneficio", d: "Descomponer una caída de ventas" },
              { n: "14", slug: "14-casos", titulo: "Casos resueltos", d: "Cafetería, importadora, segundo local" },
              { n: "16", slug: "16-formulas", titulo: "Fórmulas", d: "Todas las fórmulas del paso, calculables" }
            ]}
          ]
        },
        { id: "e1p2", n: 2, titulo: "Contabilidad", estado: "proximo", desc: "Financial Intelligence (Berman y Knight): estado de resultados, balance y flujo de caja." },
        { id: "e1p3", n: 3, titulo: "Hoja de cálculo avanzada", estado: "proximo", desc: "Modelos, escenarios y la calculadora de las 8 métricas." }
      ]
    },
    { n: 2, titulo: "El lenguaje del dinero", meses: "Meses 4–8", pasos: [
      { id: "e2p1", n: 1, titulo: "Finanzas y valoración", estado: "proximo", desc: "Wharton Business Foundations, Damodaran, VAN y DCF." },
      { id: "e2p2", n: 2, titulo: "Modelado y unit economics", estado: "proximo", desc: "Modelo financiero de 3 años, CAC, LTV, payback." }
    ]},
    { n: 3, titulo: "Estrategia, startups y marca", meses: "Meses 8–12", pasos: [
      { id: "e3p1", n: 1, titulo: "Estrategia y startups", estado: "proximo", desc: "7 Powers, Y Combinator, cap table y dilución." }
    ]},
    { n: 4, titulo: "Datos, automatización e IA", meses: "Meses 12–16", pasos: [
      { id: "e4p1", n: 1, titulo: "Datos y pruebas A/B", estado: "proximo", desc: "Estadística, cohortes, churn y tableros." }
    ]},
    { n: 5, titulo: "Consultor activo", meses: "Meses 16–24", pasos: [
      { id: "e5p1", n: 1, titulo: "Servicios y precios", estado: "proximo", desc: "Paquetes de precio fijo y captación." }
    ]}
  ]
};
