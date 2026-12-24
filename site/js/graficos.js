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

  const diaCorto = (iso) => diaMes.format(diaCalendario(iso));
  const DIA = 864e5;
  const marcaEje = (iso) => `${Number(iso.slice(8))} ${iso.slice(5, 7) === "11" ? "nov" : "dic"}`;

  /* Serie temporal: un solo punto de muestreo, fechas a escala y huecos sin unir. */
  function dibujarSerie(caja, serie, metal) {
    const NS = "http://www.w3.org/2000/svg";
    const nodo = (tag, atributos, texto) => {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(atributos)) n.setAttribute(k, v);
      if (texto != null) n.textContent = texto;
      return n;
    };
    const datos = serie.muestras.map((m) => ({ fecha: m.fecha, t: Date.parse(m.fecha), v: m[metal] }));
    const ancho = caja.clientWidth, alto = 240;
    if (!ancho) return;
    const izq = 34, der = 12, arriba = 16, abajo = 26;
    const t0 = datos[0].t, t1 = datos[datos.length - 1].t;
    const MIN = 0.1, MAX = 300;
    const x = (t) => izq + 6 + ((t - t0) / (t1 - t0)) * (ancho - izq - der - 12);
    const y = (v) => arriba + (1 - Math.log10(v / MIN) / Math.log10(MAX / MIN)) * (alto - arriba - abajo);

    const svg = nodo("svg", { width: ancho, height: alto, class: "serie", role: "img",
      "aria-label": `${metal} total en Los Almendros, ${datos.length} muestras entre el ${diaCorto(datos[0].fecha)} y el ${diaCorto(datos[datos.length - 1].fecha)}. Los valores están en la tabla.` });
    for (const v of [1, 10, 100]) {
      svg.append(nodo("line", { x1: izq, x2: ancho - der, y1: y(v), y2: y(v), class: "rejilla" }),
        nodo("text", { x: izq - 6, y: y(v) + 4, "text-anchor": "end" }, numero(v)));
    }
    svg.append(nodo("line", { x1: izq, x2: ancho - der, y1: y(serie.limite), y2: y(serie.limite), class: "limite" }),
      nodo("text", { x: izq - 6, y: y(serie.limite) + 4, "text-anchor": "end" }, numero(serie.limite)),
      nodo("text", { x: ancho - der, y: y(serie.limite) - 6, "text-anchor": "end" }, "límite de riego"),
      nodo("line", { x1: izq, x2: ancho - der, y1: alto - abajo, y2: alto - abajo, class: "eje" }));

    const marcas = ["2026-11-24", "2026-12-01", "2026-12-08", ...(ancho > 480 ? ["2026-12-14"] : []), "2026-12-20"];
    marcas.forEach((f, i) => {
      const px = x(Date.parse(f));
      svg.append(nodo("line", { x1: px, x2: px, y1: alto - abajo, y2: alto - abajo + 4, class: "eje" }),
        nodo("text", { x: i === 0 ? px - 6 : i === marcas.length - 1 ? px + 6 : px, y: alto - 8,
          "text-anchor": i === 0 ? "start" : i === marcas.length - 1 ? "end" : "middle" }, marcaEje(f)));
    });
    svg.append(nodo("text", { x: (x(datos[0].t) + x(datos[1].t)) / 2, y: y(3), "text-anchor": "middle" }, "sin datos"));

    let trazo = "";
    datos.forEach((d, i) => {
      trazo += `${i && d.t - datos[i - 1].t === DIA ? "L" : "M"}${x(d.t)} ${y(d.v)}`;
    });
    svg.append(nodo("path", { d: trazo, class: "linea" }));
    const puntos = datos.map((d) => nodo("circle", { cx: x(d.t), cy: y(d.v), r: 4, class: "punto" }));
    svg.append(...puntos);

    /* Rótulos directos: antes del derrame, el máximo y la última muestra. */
    const maximo = datos.reduce((a, b) => (b.v > a.v ? b : a));
    const ultimo = datos[datos.length - 1];
    for (const d of new Set([datos[0], maximo, ultimo])) {
      const izquierda = d === datos[0];
      const esMaximo = d === maximo;
      svg.append(nodo("text", { x: izquierda ? x(d.t) - 4 : esMaximo && d !== ultimo ? x(d.t) - 7 : x(d.t) + 4,
        y: y(d.v) + (esMaximo && d !== ultimo ? 2 : -9),
        "text-anchor": izquierda ? "start" : "end", class: "rotulo" }, numero(d.v, 2)));
    }

    const lectura = el("p", { className: "meta lectura" });
    const guia = nodo("line", { y1: arriba, y2: alto - abajo, class: "guia", visibility: "hidden" });
    svg.prepend(guia);
    let actual = datos.length - 1;
    const elegir = (i) => {
      puntos[actual].classList.remove("activo");
      actual = i;
      const d = datos[i];
      puntos[i].classList.add("activo");
      lectura.textContent = `${diaCorto(d.fecha)}: ${numero(d.v, 2)} mg/L, ${numero(d.v / serie.limite, d.v / serie.limite < 10 ? 1 : 0)} veces el límite de riego.`;
    };
    const mostrar = (i) => {
      elegir(i);
      guia.setAttribute("x1", x(datos[i].t));
      guia.setAttribute("x2", x(datos[i].t));
      guia.setAttribute("visibility", "visible");
    };
    const cercano = (e) => {
      const px = e.clientX - svg.getBoundingClientRect().left;
      mostrar(datos.reduce((mejor, d, i) => (Math.abs(x(d.t) - px) < Math.abs(x(datos[mejor].t) - px) ? i : mejor), 0));
    };
    svg.addEventListener("pointermove", cercano);
    svg.addEventListener("pointerdown", cercano);
    svg.tabIndex = 0;
    svg.setAttribute("focusable", "true");
    svg.addEventListener("keydown", (e) => {
      const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!paso) return;
      e.preventDefault();
      mostrar(Math.min(datos.length - 1, Math.max(0, actual + paso)));
    });
    elegir(actual);
    caja.replaceChildren(svg, lectura);
  }

  function serieTemporal(serie) {
    const contenedor = $("g-serie");
    const cajas = serie.metales.map((metal) => {
      const caja = el("div", {});
      contenedor.append(el("h4", { textContent: metal }), caja);
      let anterior = 0;
      new ResizeObserver(() => {
        if (caja.clientWidth === anterior) return;
        anterior = caja.clientWidth;
        dibujarSerie(caja, serie, metal);
      }).observe(caja);
      return caja;
    });
    const th = (t, scope = "col") => el("th", { scope, textContent: t });
    contenedor.append(
      el("details", {},
        el("summary", { textContent: "Ver la tabla con las muestras (mg/L)" }),
        el("div", { className: "tabla", tabIndex: 0 },
          el("table", {},
            el("thead", {}, el("tr", {}, th("Fecha"), ...serie.metales.map((m) => th(m)))),
            el("tbody", {}, ...serie.muestras.map((m) => el("tr", {}, th(diaCorto(m.fecha), "row"),
              ...serie.metales.map((n) => el("td", { textContent: numero(m[n], 2) })))))))),
      el("p", { className: "meta" },
        `${serie.quien}, según los publicó `, fuente(serie.url, serie.medio),
        "; no abrimos el expediente original. Las cifras de cobre del 3 al 6 de diciembre y la de manganeso del 3 coinciden con las que informó por separado ",
        fuente(serie.url_cotejo, "BioBioChile"),
        ". No hay muestras entre el 25 de noviembre y el 2 de diciembre ni del 7 y 8, y la serie termina el 20 de diciembre: no describe el estado actual. Es agua del río, no de la llave. El límite de 0,6 mg/L para captar agua potable se refiere a otra medida y otro punto, por eso no se dibuja."));
    return cajas;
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
    serieTemporal(d.serie);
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
