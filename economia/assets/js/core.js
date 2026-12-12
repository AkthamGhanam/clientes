/* AKTHAM · núcleo de las herramientas interactivas.
   Sin dependencias: controles, gráficos SVG, fórmulas, tablas y la plantilla de página. */
(function () {
  "use strict";
  const ROOT = new URL("../../", document.currentScript.src).href;
  const AK = (window.AK = { ROOT });

  /* ---------- Formato numérico (estilo latino: 1.234,56) ---------- */
  const nf = {};
  function n(x, dec = 0) {
    if (x === null || x === undefined || !isFinite(x)) return "—";
    const k = dec;
    nf[k] = nf[k] || new Intl.NumberFormat("es-VE", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const s = nf[k].format(Math.abs(x) < Math.pow(10, -dec) / 2 ? 0 : x);
    return s.replace("-", "−");
  }
  AK.n = n;
  AK.pct = (x, dec = 1) => (isFinite(x) ? n(x * 100, dec) + " %" : "—");
  AK.money = (x, dec = 0, sym = "$") => (isFinite(x) ? (x < 0 ? "−" + sym + n(-x, dec) : sym + n(x, dec)) : "—");
  AK.signo = (x, dec = 1) => (isFinite(x) ? (x > 0 ? "+" : "") + n(x * 100, dec) + " %" : "—");
  AK.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  AK.esc = esc;
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  AK.el = el;
  function decimales(step) { const s = String(step); return s.includes(".") ? s.split(".")[1].length : 0; }

  /* ---------- Herramienta: controles + salidas que se recalculan ---------- */
  AK.tool = function (sel, cfg) {
    const root = typeof sel === "string" ? document.querySelector(sel) : sel;
    if (!root) return;
    const panel = el("div", "panel" + (cfg.ancho ? " ancho" : ""));
    const ctl = el("div", "controles");
    const out = el("div", "salidas");
    const v = {};
    const setters = {};

    (cfg.controls || []).forEach((c) => {
      if (c.type === "group") { ctl.appendChild(el("div", "grupo", esc(c.label))); return; }
      if (c.type === "buttons") {
        const b = el("div", "btns");
        c.items.forEach((it) => { const x = el("button", "btn", esc(it.label)); x.type = "button"; x.onclick = () => api.set(it.set); b.appendChild(x); });
        if (c.label) ctl.appendChild(el("div", "ctl small muted", esc(c.label)));
        ctl.appendChild(b); return;
      }
      const w = el("div", "ctl" + (c.type === "check" ? " check" : ""));
      if (c.type === "check") {
        const id = "c" + Math.random().toString(36).slice(2);
        w.innerHTML = `<label for="${id}"><input type="checkbox" id="${id}"> ${esc(c.label)}</label>` + (c.help ? `<div class="ayuda">${c.help}</div>` : "");
        const inp = w.querySelector("input");
        inp.checked = !!c.value; v[c.k] = !!c.value;
        inp.onchange = () => { v[c.k] = inp.checked; run(); };
        setters[c.k] = (x) => { inp.checked = !!x; v[c.k] = !!x; };
      } else if (c.type === "select") {
        w.innerHTML = `<label>${esc(c.label)}</label><select></select>` + (c.help ? `<div class="ayuda">${c.help}</div>` : "");
        const s = w.querySelector("select");
        c.options.forEach(([val, lab]) => { const o = el("option", null, esc(lab)); o.value = val; s.appendChild(o); });
        s.value = c.value; v[c.k] = c.value;
        s.onchange = () => { v[c.k] = s.value; run(); };
        setters[c.k] = (x) => { s.value = x; v[c.k] = x; };
      } else {
        const dec = decimales(c.step || 1);
        w.innerHTML = `<label><span>${c.label}</span><span><input class="num" type="number" step="${c.step || 1}"><span class="u">${c.unit || ""}</span></span></label>
          <input type="range" min="${c.min}" max="${c.max}" step="${c.step || 1}" aria-label="${esc(c.label.replace(/<[^>]+>/g, ""))}">` + (c.help ? `<div class="ayuda">${c.help}</div>` : "");
        const r = w.querySelector("input[type=range]");
        const num = w.querySelector("input.num");
        const put = (x, fromNum) => {
          x = Number(x); if (!isFinite(x)) return;
          v[c.k] = x;
          r.value = AK.clamp(x, c.min, c.max);
          r.style.setProperty("--p", ((AK.clamp(x, c.min, c.max) - c.min) / (c.max - c.min)) * 100 + "%");
          if (!fromNum) num.value = Number(x.toFixed(dec));
        };
        put(c.value);
        r.oninput = () => { put(r.value); run(); };
        num.oninput = () => { if (num.value !== "" && isFinite(Number(num.value))) { put(num.value, true); run(); } };
        num.onblur = () => put(v[c.k]);
        setters[c.k] = (x) => put(x);
      }
      ctl.appendChild(w);
    });

    const o = {};
    (cfg.out || ["kpis", "grafico", "formulas"]).forEach((name) => {
      const [k, cls] = name.split(":");
      const cl = { kpis: "kpis", grafico: "grafico", formulas: "formulas", tabla: "tabla-wrap", nota: "nota" }[cls || k] || (cls || k);
      o[k] = el("div", cl);
      if (cl === "formulas" || cl === "tabla-wrap") {
        const d = el("details", "plegable");
        const tabla = cl === "tabla-wrap";
        d.open = !tabla;
        d.innerHTML = `<summary>${tabla ? "Tabla de valores" : "Cómo se calcula"}<span class="cnt"></span></summary>`;
        d.appendChild(o[k]);
        out.appendChild(d);
      } else out.appendChild(o[k]);
    });

    if (cfg.controls && cfg.controls.length) panel.appendChild(ctl); else panel.classList.add("ancho");
    panel.appendChild(out);
    root.appendChild(panel);

    const api = {
      v, o, ctl, out,
      set(vals) { Object.entries(vals).forEach(([k, x]) => setters[k] && setters[k](x)); run(); },
      run
    };
    function run() { try { cfg.update(v, o, api); } catch (e) { console.error(e); } }
    if (cfg.init) cfg.init(v, o, api);
    run();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { lastW = out.clientWidth; run(); });
    let lastW = out.clientWidth, tmr;
    window.addEventListener("resize", () => { clearTimeout(tmr); tmr = setTimeout(() => { if (Math.abs(out.clientWidth - lastW) > 20) { lastW = out.clientWidth; run(); } }, 150); });
    return api;
  };

  /* ---------- Salidas ---------- */
  AK.kpis = function (box, items) {
    box.innerHTML = items.map((k) => `<div class="kpi${k.oro ? " oro" : ""}"><div class="l">${k.l}</div><div class="v">${k.v}</div>${k.s ? `<div class="s">${k.s}</div>` : ""}</div>`).join("");
  };
  /* f: [{t: título, e: expresión (html), x: explicación}] — usa <span class="r"> para el resultado */
  AK.formulas = function (box, items) {
    box.innerHTML = items.filter(Boolean).map((f) => `<div class="f">${f.t ? `<div class="t">${f.t}</div>` : ""}<div class="e">${f.e}</div>${f.x ? `<div class="x">${f.x}</div>` : ""}</div>`).join("");
  };
  /* rows: arrays de celdas; celda = texto o {v, cls}. opts.hl = índice de fila resaltada (o función) */
  AK.tabla = function (box, head, rows, opts = {}) {
    const hl = typeof opts.hl === "function" ? opts.hl : (i) => i === opts.hl;
    box.innerHTML = `<table class="t${opts.cls ? " " + opts.cls : ""}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>` +
      rows.map((r, i) => `<tr${hl(i, r) ? ' class="hl"' : ""}>${r.map((c) => (c && typeof c === "object" ? `<td class="${c.cls || ""}">${c.v}</td>` : `<td>${c}</td>`)).join("")}</tr>`).join("") +
      `</tbody></table>`;
    if (opts.maxH) box.style.maxHeight = opts.maxH + "px";
    const d = box.closest("details");
    if (d && d.querySelector(".cnt")) d.querySelector(".cnt").textContent = rows.length + " filas";
  };
  AK.leyenda = function (items) {
    return `<div class="leyenda">${items.map((i) => i.area
      ? `<span><i class="area" style="background:${i.c}"></i>${i.l}</span>`
      : `<span><i style="border-color:${i.c};${i.dash ? "border-top-style:dashed" : ""}"></i>${i.l}</span>`).join("")}</div>`;
  };

  /* ---------- Gráficos SVG ---------- */
  const COL = AK.COL = {
    blanco: "#FFFFFF", platino: "#E2E2E4", gris: "#8E8E93", plata: "#A6A6AC", grafito: "#55555B", oro: "#BD9B60",
    areaA: "rgba(255,255,255,0.13)", areaB: "rgba(142,142,147,0.30)", areaOro: "rgba(189,155,96,0.38)", areaOroSuave: "rgba(189,155,96,0.16)"
  };
  AK.COL = COL;

  function niceStep(range, target) {
    const raw = range / target, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
  }

  AK.plot = function (box, opt) {
    const cw = box.clientWidth || 640;
    const W = opt.w || Math.round(AK.clamp(cw, 300, 900));
    const H = Math.round((opt.h || 380) * AK.clamp(W / 680, 0.78, 1.12));
    const M = Object.assign({ l: 64, r: 30, t: 18, b: 46 }, opt.m || {});
    let [x0, x1] = opt.x, [y0, y1] = opt.y;
    const pw = W - M.l - M.r, ph = H - M.t - M.b;
    const X = (x) => M.l + ((x - x0) / (x1 - x0)) * pw;
    const Y = (y) => M.t + ph - ((y - y0) / (y1 - y0)) * ph;
    const id = "clip" + Math.random().toString(36).slice(2, 8);
    const layers = { area: [], line: [], top: [] };
    const fx = opt.fx || ((v) => n(v, Math.abs(x1 - x0) < 10 ? 1 : 0));
    const fy = opt.fy || ((v) => n(v, Math.abs(y1 - y0) < 10 ? 1 : 0));
    const P = {
      X, Y, W, H,
      fn(f, s = {}) {
        const a = s.from ?? x0, b = s.to ?? x1, N = s.n || 120, pts = [];
        for (let i = 0; i <= N; i++) { const x = a + ((b - a) * i) / N, y = f(x); if (isFinite(y)) pts.push([x, y]); }
        return P.path(pts, s);
      },
      path(pts, s = {}) {
        if (!pts.length) return P;
        const d = pts.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join("");
        layers.line.push(`<path d="${d}" fill="none" stroke="${s.c || COL.blanco}" stroke-width="${s.w || 2}" ${s.dash ? `stroke-dasharray="${s.dash === true ? "5 4" : s.dash}"` : ""} stroke-linejoin="round" stroke-linecap="round" clip-path="url(#${id})"/>`);
        if (s.label) {
          const last = s.labelAt ? s.labelAt : pts[pts.length - 1];
          let lx = X(last[0]) + (s.dx ?? 6), ly = Y(last[1]) + (s.dy ?? 4);
          lx = Math.min(lx, W - 4); ly = AK.clamp(ly, M.t + 10, M.t + ph);
          layers.top.push(`<text x="${lx}" y="${ly}" fill="${s.lc || s.c || COL.blanco}" font-size="12.5" font-family="Montserrat" font-weight="600" ${s.anchor ? `text-anchor="${s.anchor}"` : ""}>${esc(s.label)}</text>`);
        }
        return P;
      },
      poly(pts, fill, s = {}) {
        if (pts.length < 3) return P;
        layers.area.push(`<polygon points="${pts.map((p) => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" ")}" fill="${fill}" ${s.stroke ? `stroke="${s.stroke}"` : ""} clip-path="url(#${id})"/>`);
        return P;
      },
      rect(xa, ya, xb, yb, fill) { return P.poly([[xa, ya], [xb, ya], [xb, yb], [xa, yb]], fill); },
      pt(x, y, s = {}) {
        if (!isFinite(x) || !isFinite(y)) return P;
        const fc = s.fill || COL.oro;
        layers.top.push(`<circle cx="${X(x)}" cy="${Y(y)}" r="${(s.r || 5) + 6}" fill="${fc}" opacity=".16"/><circle cx="${X(x)}" cy="${Y(y)}" r="${s.r || 5}" fill="${fc}" stroke="#0B0B0C" stroke-width="2"/>`);
        if (s.label) layers.top.push(`<text x="${X(x) + (s.dx ?? 9)}" y="${Y(y) + (s.dy ?? -8)}" fill="${s.lc || COL.oro}" font-size="12.5" font-weight="600" font-family="Montserrat" ${s.anchor ? `text-anchor="${s.anchor}"` : ""}>${esc(s.label)}</text>`);
        return P;
      },
      guide(x, y, s = {}) {
        if (!isFinite(x) || !isFinite(y)) return P;
        const c = s.c || COL.oro;
        layers.line.push(`<path d="M${X(x)},${Y(y0)}V${Y(y)}H${X(x0)}" fill="none" stroke="${c}" stroke-width="1" stroke-dasharray="3 3" opacity=".8"/>`);
        if (s.lx !== false) layers.top.push(`<text x="${X(x)}" y="${Y(y0) + 30}" fill="${c}" font-size="11.5" text-anchor="middle" font-family="Montserrat" font-weight="600">${esc(s.lx ?? fx(x))}</text>`);
        if (s.ly !== false) layers.top.push(`<text x="${X(x0) - 8}" y="${Y(y) - 6}" fill="${c}" font-size="11.5" text-anchor="end" font-family="Montserrat" font-weight="600">${esc(s.ly ?? fy(y))}</text>`);
        return P;
      },
      hline(y, s = {}) {
        if (!isFinite(y)) return P;
        layers.line.push(`<line x1="${X(s.from ?? x0)}" x2="${X(s.to ?? x1)}" y1="${Y(y)}" y2="${Y(y)}" stroke="${s.c || COL.gris}" stroke-width="${s.w || 1.5}" ${s.dash ? 'stroke-dasharray="5 4"' : ""}/>`);
        if (s.label) layers.top.push(`<text x="${X(s.to ?? x1) - 4}" y="${Y(y) - 6}" text-anchor="end" fill="${s.lc || s.c || COL.gris}" font-size="12" font-weight="600" font-family="Montserrat">${esc(s.label)}</text>`);
        return P;
      },
      vline(x, s = {}) {
        if (!isFinite(x)) return P;
        layers.line.push(`<line x1="${X(x)}" x2="${X(x)}" y1="${Y(s.from ?? y0)}" y2="${Y(s.to ?? y1)}" stroke="${s.c || COL.gris}" stroke-width="${s.w || 1.5}" ${s.dash ? 'stroke-dasharray="5 4"' : ""}/>`);
        if (s.label) layers.top.push(`<text x="${X(x) + 5}" y="${Y(s.to ?? y1) + 12}" fill="${s.lc || s.c || COL.gris}" font-size="12" font-weight="600" font-family="Montserrat">${esc(s.label)}</text>`);
        return P;
      },
      text(x, y, t, s = {}) {
        layers.top.push(`<text x="${X(x) + (s.dx || 0)}" y="${Y(y) + (s.dy || 0)}" fill="${s.c || COL.platino}" font-size="${s.size || 12}" font-family="Montserrat" font-weight="${s.weight || 500}" text-anchor="${s.anchor || "middle"}">${esc(t)}</text>`);
        return P;
      },
      bar(x, w, y, fill, s = {}) {
        const yb = s.base ?? 0;
        layers.area.push(`<rect x="${X(x - w / 2)}" y="${Math.min(Y(y), Y(yb))}" width="${Math.max(0, X(x + w / 2) - X(x - w / 2))}" height="${Math.abs(Y(yb) - Y(y))}" fill="${fill}"/>`);
        if (s.label) layers.top.push(`<text x="${X(x)}" y="${(y >= yb ? Y(y) - 6 : Y(y) + 14)}" fill="${s.lc || COL.platino}" font-size="11.5" text-anchor="middle" font-family="Montserrat" font-weight="600">${esc(s.label)}</text>`);
        return P;
      },
      render() {
        const xs = opt.xticks || niceStep(x1 - x0, opt.xt || 6), ys = opt.yticks || niceStep(y1 - y0, opt.yt || 5);
        let ax = `<g class="ax">`;
        for (let v = Math.ceil(y0 / ys) * ys; v <= y1 + 1e-9; v += ys) {
          ax += `<line class="grid" x1="${M.l}" x2="${M.l + pw}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${M.l - 8}" y="${Y(v) + 4}" text-anchor="end">${fy(v)}</text>`;
        }
        if (!opt.noxticks) for (let v = Math.ceil(x0 / xs) * xs; v <= x1 + 1e-9; v += xs) {
          ax += `<text x="${X(v)}" y="${M.t + ph + 16}" text-anchor="middle">${opt.xlab ? opt.xlab(v) : fx(v)}</text>`;
        }
        ax += `<line class="base" x1="${M.l}" x2="${M.l + pw}" y1="${Y(Math.max(y0, Math.min(0, y1)))}" y2="${Y(Math.max(y0, Math.min(0, y1)))}"/>`;
        if (opt.xl) ax += `<text class="tit" x="${M.l + pw}" y="${H - 6}" text-anchor="end">${esc(opt.xl)}</text>`;
        if (opt.yl) ax += `<text class="tit" x="10" y="${M.t + 2}" transform="rotate(-90 10 ${M.t + 2})" text-anchor="end">${esc(opt.yl)}</text>`;
        ax += `</g>`;
        box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria || opt.yl || "gráfico")}"><defs><clipPath id="${id}"><rect x="${M.l}" y="${M.t - 2}" width="${pw + 2}" height="${ph + 4}"/></clipPath></defs>${ax}${layers.area.join("")}${layers.line.join("")}${layers.top.join("")}</svg>` + (opt.leyenda ? AK.leyenda(opt.leyenda) : "");
        return P;
      }
    };
    return P;
  };

  /* Barras horizontales sencillas (composición, cascadas) */
  AK.barras = function (box, items, opt = {}) {
    const max = opt.max || Math.max(...items.map((i) => Math.abs(i.v)), 1e-9);
    const hasNeg = items.some((i) => i.v < 0);
    box.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px">` + items.map((i) => {
      const w = (Math.abs(i.v) / max) * (hasNeg ? 50 : 100);
      const left = hasNeg ? (i.v < 0 ? 50 - w : 50) : 0;
      return `<div style="display:grid;grid-template-columns:${opt.lw || 150}px 1fr ${opt.vw || 90}px;gap:10px;align-items:center;font-size:13px">
        <span style="color:var(--platino)">${i.l}</span>
        <span style="position:relative;height:16px;background:var(--onix)">${hasNeg ? '<i style="position:absolute;left:50%;top:-3px;bottom:-3px;border-left:1px solid var(--grafito-2)"></i>' : ""}<i style="position:absolute;top:0;bottom:0;left:${left}%;width:${w}%;background:${i.c || (i.v < 0 ? COL.gris : COL.platino)}"></i></span>
        <span style="text-align:right;color:var(--blanco);font-variant-numeric:tabular-nums">${i.t ?? n(i.v)}</span></div>`;
    }).join("") + `</div>`;
  };

  /* ---------- Plantilla de página (cabecera, índice lateral, pie) ---------- */
  function todosLosTemas(paso) { return paso.partes.flatMap((p) => p.temas.map((t) => Object.assign({ parte: p.nombre }, t))); }
  function buscarPaso(id) { for (const e of TEMARIO.etapas) for (const p of e.pasos) if (p.id === id) return { etapa: e, paso: p }; return null; }

  AK.pagina = function () {
    const body = document.body;
    const pasoId = body.dataset.paso, temaSlug = body.dataset.tema;
    const found = pasoId && window.TEMARIO ? buscarPaso(pasoId) : null;
    const temas = found ? todosLosTemas(found.paso) : [];
    const ti = temas.findIndex((t) => t.slug === temaSlug);
    const top = el("header", "top");
    let migas = "";
    if (found) {
      migas = `<span class="sep">/</span><a href="${ROOT}${found.paso.dir}index.html">Etapa ${found.etapa.n} · Paso ${found.paso.n} · ${esc(found.paso.titulo)}</a>`;
      if (ti >= 0) migas += `<span class="sep">/</span><b>${esc(temas[ti].titulo)}</b>`;
    }
    top.innerHTML = `<div class="top-in">
      <a class="marca" href="${ROOT}index.html" aria-label="Inicio"><img src="${ROOT}assets/img/AKTHAM_Isotipo_Oro_SinFondo.svg" alt="AKTHAM"><span class="sitio">Economía</span></a>
      <nav class="migas" aria-label="Ruta">${migas}</nav>
      <span class="esp"></span>
      <nav class="nav-r"><a href="${ROOT}index.html#ruta">Ruta</a><a href="${ROOT}etapa-1/paso-1/16-formulas.html">Fórmulas</a></nav>
      ${found ? '<button class="btn-menu" type="button" aria-expanded="false">Temas</button>' : ""}</div><div class="progreso"></div>`;
    body.prepend(top);
    const barra = top.querySelector(".progreso");
    const prog = () => { const h = document.documentElement; const m = h.scrollHeight - h.clientHeight; barra.style.width = (m > 0 ? (h.scrollTop / m) * 100 : 0) + "%"; };
    window.addEventListener("scroll", prog, { passive: true }); prog();

    if (found) {
      const main = document.querySelector("main");
      const lay = el("div", "layout");
      const side = el("nav", "side");
      side.setAttribute("aria-label", "Temas del paso");
      let h = `<p class="paso">Etapa ${found.etapa.n} · Paso ${found.paso.n}</p><h3 style="font-size:20px;margin:0"><a href="${ROOT}${found.paso.dir}index.html">${esc(found.paso.titulo)}</a></h3>`;
      found.paso.partes.forEach((p) => {
        h += `<div class="parte">${esc(p.nombre)}</div><ol>` + p.temas.map((t) => `<li><a class="item${t.slug === temaSlug ? " activo" : ""}" href="${ROOT}${found.paso.dir}${t.slug}.html"${t.slug === temaSlug ? ' aria-current="page"' : ""}><span class="n">${t.n}</span><span>${esc(t.titulo)}</span></a></li>`).join("") + `</ol>`;
      });
      const sig = found.etapa.pasos.filter((p) => p.n > found.paso.n)[0];
      if (sig) h += `<div class="parte">Siguiente paso</div><div class="prox">Paso ${sig.n} · ${esc(sig.titulo)} · ${sig.estado === "activo" ? "disponible" : "próximamente"}</div>`;
      side.innerHTML = h;
      main.parentNode.insertBefore(lay, main);
      lay.appendChild(side); lay.appendChild(main);
      const bm = top.querySelector(".btn-menu");
      bm.onclick = () => { const ab = body.classList.toggle("menu-abierto"); bm.setAttribute("aria-expanded", ab); bm.textContent = ab ? "Cerrar" : "Temas"; };

      if (ti >= 0) {
        const prev = temas[ti - 1], next = temas[ti + 1];
        const nav = el("nav", "navtema");
        nav.innerHTML = (prev ? `<a href="${prev.slug}.html">← Anterior<b>${prev.n} · ${esc(prev.titulo)}</b></a>` : "<span></span>") +
          (next ? `<a class="sig" href="${next.slug}.html">Siguiente →<b>${next.n} · ${esc(next.titulo)}</b></a>` : "<span></span>");
        main.appendChild(nav);
        document.title = `${temas[ti].n} · ${temas[ti].titulo} — Economía AKTHAM`;
      }
      // índice local fijo con scrollspy
      const idx = main.querySelector(".indice-local");
      const secs = [...main.querySelectorAll("section.herr")];
      if (idx) {
        const cab = main.querySelector(".cabecera");
        if (cab && cab.contains(idx)) cab.after(idx);
        idx.innerHTML = secs.map((s) => `<a href="#${s.id}">${esc(s.dataset.nombre || s.querySelector("h2").textContent)}</a>`).join("");
        const links = [...idx.querySelectorAll("a")];
        const spy = () => {
          let act = 0;
          secs.forEach((s, k) => { if (s.getBoundingClientRect().top < 180) act = k; });
          links.forEach((a, k) => a.classList.toggle("activo", k === act));
          const a = links[act]; if (a && idx.scrollWidth > idx.clientWidth) idx.scrollTo({ left: a.offsetLeft - 20, behavior: "smooth" });
        };
        let raf; window.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(spy); }, { passive: true }); spy();
      }
    }
    // aparición suave
    const revs = document.querySelectorAll("section.herr, .temas a, .destacado, .ruta .et, .bloque");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("vis"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
      revs.forEach((r) => { r.classList.add("rev"); io.observe(r); });
    }
    const pie = el("footer", "pie");
    pie.innerHTML = `<div class="in"><img src="${ROOT}assets/img/AKTHAM_Isotipo_Blanco_SinFondo.svg" alt=""><span>AKTHAM · Economía × Tecnología · Herramientas de estudio. Cifras ilustrativas salvo que se indique la fuente.</span></div>`;
    body.appendChild(pie);
  };

  document.addEventListener("DOMContentLoaded", () => {
    AK.pagina();
    if (typeof window.temaInit === "function") window.temaInit();
  });
})();
