"use strict";
/* Sección "En cifras". Usa las utilidades de app.js (el, enlace, urlSegura, leer, diaCalendario). */

(() => {
  const numero = (n, decimales = 3) => new Intl.NumberFormat("es-CL", { maximumFractionDigits: decimales }).format(n);
  const unDecimal = new Intl.NumberFormat("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fecha = (iso) => fechaLarga.format(diaCalendario(iso));

  function fuente(url, texto) {
    const segura = urlSegura(url);
    return segura ? enlace(segura, texto) : texto;
  }

  function barras(puntos) {
    const maximo = Math.max(...puntos.flatMap((p) => p.mediciones.map((m) => m.veces ?? 0)));
    const pct = (v) => `${(v / maximo) * 100}%`;
    return puntos.map((p) => {
      const filas = p.mediciones.map((m) => {
        const pista = el("span", { className: "pista" });
        pista.setAttribute("aria-hidden", "true");
        pista.style.setProperty("--limite", pct(1));
        if (m.veces != null) {
          const barra = el("span", { className: "barra" });
          barra.style.width = pct(m.veces);
          pista.append(barra);
        }
        return el("li", {
          title: typeof m.valor === "number"
            ? `${m.metal}: ${numero(m.valor)} ${m.unidad}; límite de riego: ${numero(m.limite)} ${m.unidad}`
            : `${m.metal}: bajo el límite de riego (${numero(m.limite)} ${m.unidad})`,
        },
        el("span", { textContent: m.metal }), pista,
        el("span", { className: "cifra", textContent: m.veces != null ? unDecimal.format(m.veces) : "bajo" }));
      });
      return el("div", { className: "fila" },
        el("div", {},
          el("h4", { textContent: `Punto ${p.id}: ${p.curso}` }),
          el("p", { className: "meta", textContent: `${p.lugar}, ${p.hora} h. pH ${numero(p.ph)}` })),
        el("ul", { className: "barras" }, ...filas));
    });
  }

  function tabla({ puntos, ph_minimo, ph_maximo }) {
    const th = (t, scope = "col") => el("th", { scope, textContent: t });
    const td = (t) => el("td", { textContent: t });
    const filas = puntos[0].mediciones.map((m, i) => el("tr", {}, th(m.metal, "row"), td(numero(m.limite)),
      ...puntos.map((p) => {
        const v = p.mediciones[i].valor;
        return td(typeof v === "number" ? numero(v) : v);
      })));
    filas.push(el("tr", {}, th("pH", "row"), td(`${numero(ph_minimo)} a ${numero(ph_maximo)}`), ...puntos.map((p) => td(numero(p.ph)))));
    return el("details", {},
      el("summary", { textContent: "Ver la tabla con las concentraciones (mg/L)" }),
      el("div", { className: "tabla", tabIndex: 0 },
        el("table", {},
          el("thead", {}, el("tr", {}, th("Parámetro"), th("Límite de riego"), ...puntos.map((p) => th(`Punto ${p.id}`)))),
          el("tbody", {}, ...filas))));
  }

  function posterior(v) {
    return el("li", { className: "fila" },
      el("p", { className: "fecha" },
        el("time", { dateTime: v.fecha, textContent: diaMes.format(diaCalendario(v.fecha)) }),
        el("span", { textContent: v.fecha_es })),
      el("div", {},
        el("h4", { textContent: v.titulo }),
        el("p", { className: "valor", textContent: `${typeof v.valor === "number" ? numero(v.valor) : v.valor} ${v.unidad}` }),
        el("p", { className: "descripcion", textContent: v.texto }),
        el("p", { className: "meta" }, `${v.punto}. Informó: ${v.quien}. Fuente: `, fuente(v.url, v.medio), ".")));
  }

  function trazo(tramo, i, total) {
    const NS = "http://www.w3.org/2000/svg";
    const nodo = (tag, atributos) => {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(atributos)) n.setAttribute(k, v);
      return n;
    };
    const svg = nodo("svg", { class: "trazo", "aria-hidden": "true" });
    const clase = tramo.afectado ? "cauce" : "cauce tenue";
    /* El tramo dibujado va desde este hito hacia el siguiente. */
    if (i < total - 1) svg.append(nodo("line", { x1: 12, y1: 11, x2: 12, y2: "100%", class: clase }));
    if (i > 0) svg.append(nodo("line", { x1: 12, y1: 0, x2: 12, y2: 11, class: clase }));
    svg.append(tramo.origen
      ? nodo("path", { d: "M12 2 22 20H2Z", class: "mina" })
      : nodo("circle", { cx: 12, cy: 11, r: 6, class: tramo.afectado ? "hito" : "hito tenue" }));
    return svg;
  }

  function rio(tramos) {
    return tramos.map((t, i) => {
      const fuentes = el("p", { className: "meta" }, t.fuentes.length > 1 ? "Fuentes: " : "Fuente: ");
      t.fuentes.forEach((f, j) => {
        const contenido = fuente(f.url, f.medio);
        if (contenido instanceof Node) {
          contenido.title = f.titulo;
          contenido.setAttribute("aria-label", `${f.medio}: ${f.titulo}`);
        }
        fuentes.append(j ? ", " : "", contenido);
      });
      return el("li", {}, trazo(t, i, tramos.length),
        el("div", {},
          el("h4", { textContent: t.nombre }),
          el("p", { className: "meta lugar", textContent: t.lugar }),
          el("p", { className: "descripcion", textContent: t.texto }),
          fuentes));
    });
  }

  function volumen(v) {
    const total = v.valor / v.piscina_litros;
    const cuadros = Array.from({ length: Math.ceil(total) }, (_, i) => {
      const lleno = el("i");
      lleno.style.width = `${Math.min(1, total - i) * 100}%`;
      return el("span", {}, lleno);
    });
    const dibujo = el("div", { className: "piscinas" }, ...cuadros);
    dibujo.setAttribute("role", "img");
    dibujo.setAttribute("aria-label", `${numero(total, 1)} piscinas olímpicas dibujadas como cuadros iguales.`);
    return [
      el("p", { className: "gran-cifra", textContent: `${numero(Math.floor(v.valor / 1e6), 0)} millones de litros` }),
      el("p", { className: "descripcion", textContent: `Equivalen a unas ${numero(total, 0)} piscinas olímpicas de ${numero(v.piscina_litros / 1e6, 1)} millones de litros. Cada cuadro es una piscina.` }),
      dibujo,
      el("p", { className: "meta" },
        `No es un balance oficial. ${v.quien}, para el período del ${diaMes.format(diaCalendario(v.desde))} al ${fecha(v.hasta)}. Excluye unos 17 millones de litros de días anteriores, que según la empresa no se pueden atribuir con certeza, y las descargas posteriores. Fuente: `,
        fuente(v.url, v.medio), "."),
    ];
  }

  leer("data/graficos.json").then((d) => {
    $("g-metales").replaceChildren(...barras(d.metales.puntos));
    $("g-tabla").replaceChildren(tabla(d.metales),
      el("p", { className: "meta" },
        `Muestras del ${fecha(d.metales.puntos[0].fecha)}. ${d.metales.puntos[0].quien}. Norma: ${d.metales.norma}. Son muestras puntuales: no describen el estado actual del río ni del agua potable. Fuente: `,
        fuente(d.metales.puntos[0].url, "Municipalidad de Lo Barnechea"), "."));
    $("g-posteriores").replaceChildren(...d.posteriores.map(posterior));
    $("g-oficial").replaceChildren("El Gobierno publica sus mediciones en el ",
      fuente(d.reporte_oficial.url, "reporte Mapocho de gob.cl"), ", que no pudimos abrir al preparar esta sección.");
    $("g-rio").replaceChildren(...rio(d.tramos));
    $("g-volumen").replaceChildren(...volumen(d.volumen));
    $("g-contenido").hidden = false;
    $("g-aviso").hidden = true;
    /* Si se llegó con #cifras, la sección creció después de la carga. */
    if (location.hash && location.hash !== "#resumen") document.querySelector(location.hash)?.scrollIntoView();
  }).catch(() => {
    $("g-aviso").textContent = "No fue posible cargar las cifras. Intenta recargar la página en unos minutos.";
  });
})();
