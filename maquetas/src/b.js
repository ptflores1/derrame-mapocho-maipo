/* Maqueta B: el río y el calendario son la navegación. */
(() => {
  const main = document.getElementById("contenido");
  const g = D.graficos, h = D.hitos;
  const tramo = (i) => g.tramos[i];
  const maxVeces = (ids) => Math.max(...g.metales.puntos.filter((p) => ids.includes(p.id)).flatMap((p) => p.mediciones.map((m) => m.veces || 0)));
  const intro = (i) => [el("p", { className: "desc" }, tramo(i).texto), fuentes(tramo(i).fuentes)];
  const sub = (t, f, abierto) => { const d = plegable(t, f); if (abierto) d.open = true; return d; };
  const deTipo = (desc) => D.cronologia.eventos.filter(desc).map((e) => e.id).reverse();
  const conTexto = (re) => deTipo((e) => re.test(`${e.titulo} ${e.descripcion}`));

  const tramos = [
    { id: "mina", nombre: "Mina Los Bronces", lugar: "Cordillera", cifra: `${num(Math.floor(g.volumen.valor / 1e6))} millones`, pie: "de litros, cálculo de BioBioChile", forma: "mina",
      ver: () => [intro(0), sub("Cuánto se habría vertido", volumen, true),
        sub("Vertidos, paralización y empresa", () => eventos(deTipo((e) => ["derrame", "empresa"].includes(e.tipo) || /paraliza(n)? Los Bronces|Sernageomin/i.test(e.titulo))))] },
    { id: "sanfrancisco", nombre: "Río San Francisco", lugar: "Lo Barnechea", cifra: `${num(maxVeces([1, 2]), 1)}×`, pie: "el límite de riego (manganeso, 26 nov)",
      ver: () => [intro(1), sub("Metales medidos en dos puntos", () => barrasMetales([1, 2]), true)] },
    { id: "oriente", nombre: "Mapocho oriente y centro", lugar: "Santiago", cifra: `${num(maxVeces([3]), 1)}×`, pie: "el límite de riego (cobre, 26 nov)",
      ver: () => [intro(2), sub("Cómo cambió la concentración (Los Almendros)", serie, true), sub("Lo más reciente: San Enrique", () => [posteriores([0]), reporte()]),
        sub("Metales el 26 de noviembre, Camino El Bajo", () => barrasMetales([3])),
        sub("Parques y animales", () => eventos(conTexto(/Parque Los Reyes|cisnes/i)))] },
    { id: "llave", rama: true, nombre: "Agua de la llave", lugar: "Plantas de agua potable", cifra: "Se puede tomar", pie: "según Salud, 24 dic",
      ver: () => [el("p", { className: "desc" }, producto("agua-potable").resumen), sub("Quién lo dijo", () => el("ol", { className: "fichas" }, producto("agua-potable").dichos.map(dicho)), true),
        sub("Plantas detenidas y racionamiento", () => eventos(deTipo((e) => e.tipo === "agua" && !/Maipo/.test(e.titulo))))] },
    { id: "abajo", nombre: "Mapocho aguas abajo", lugar: "Padre Hurtado, Peñaflor, Talagante", cifra: "19 bocatomas", pie: "de riego cerradas el 19 dic; reapertura gradual desde el 24",
      ver: () => [intro(3), sub("Mediciones recientes", () => posteriores([1, 2]), true), sub("Alerta sanitaria y emergencia agrícola", () => eventos(conTexto(/bocatomas de riego del Mapocho/i)))] },
    { id: "comida", rama: true, nombre: "Riego y comida", lugar: "Qué se puede comer", cifra: "Lechugas: ojo", pie: "no comprar las regadas por surcos con el Mapocho",
      ver: () => alimentos() },
    { id: "maipo", nombre: "Río Maipo", lugar: "Hacia Valparaíso", cifra: "En rango", pie: "manganeso al 21 dic, según Esval y autoridades", tenue: true,
      ver: () => [intro(4), sub("La preocupación en la zona", () => eventos(deTipo((e) => e.fecha === "2026-12-16" && e.tipo === "agua")))] },
    { id: "mar", nombre: "Humedal y mar", lugar: "San Antonio y Santo Domingo", cifra: "Sin daño confirmado", pie: "en observación", tenue: true,
      ver: () => [intro(5), eventos(deTipo((e) => /humedal/i.test(e.titulo)))] },
  ];

  /* ----- El río ----- */
  const ancho = matchMedia("(min-width: 52rem)");
  const panel = el("div", { className: "panel", id: "panel", role: "region", "aria-live": "off", tabIndex: -1 });
  const lado = el("div", { className: "lado" });
  let activo = null;
  const botones = tramos.map((t) => el("button", { type: "button", id: `t-${t.id}`, "aria-expanded": "false", "aria-controls": "panel" },
    el("span", { className: "nudo", "aria-hidden": "true" }),
    el("span", { className: "quien" }, el("b", {}, t.nombre), el("small", {}, t.lugar)),
    el("span", { className: "dato" }, el("b", {}, t.cifra), el("small", {}, t.pie))));
  const items = tramos.map((t, i) => el("li", { className: [t.rama && "rama", t.tenue && "tenue", t.forma].filter(Boolean).join(" ") }, botones[i]));

  function colocar() {
    if (activo === null) { panel.remove(); if (ancho.matches) lado.append(el("p", { className: "aviso" }, "Toca un punto del río.")); return; }
    lado.replaceChildren();
    (ancho.matches ? lado : items[activo]).append(panel);
  }
  function elegir(i, mover) {
    const cerrar = i === activo && !ancho.matches;
    activo = cerrar ? null : i;
    botones.forEach((b, j) => b.setAttribute("aria-expanded", String(j === activo)));
    if (activo !== null) {
      const t = tramos[i];
      panel.setAttribute("aria-labelledby", `t-${t.id}`);
      panel.replaceChildren(el("h3", {}, t.nombre), el("div", { className: "cuerpo" }, [t.ver()].flat(2)));
    }
    colocar();
    if (mover && activo !== null && !ancho.matches) botones[i].scrollIntoView();
  }
  botones.forEach((b, i) => b.addEventListener("click", () => elegir(i, true)));
  ancho.addEventListener("change", () => { if (ancho.matches && activo === null) elegir(0); else colocar(); });

  /* ----- El calendario ----- */
  const detalle = el("div", { className: "del-dia" });
  const inicio = h.inicio;
  const corrimiento = (dia(inicio).getUTCDay() + 6) % 7;
  const dias = Array.from({ length: entre(inicio, CORTE) + 1 }, (_, i) => masDias(inicio, i));
  const porDia = dias.map((f) => NOTICIAS.filter((n) => n.dia === f).length);
  const maxN = Math.max(...porDia);
  const periodo = (f) => h.periodos.find((p) => f >= p.desde && f <= p.hasta);
  let sel = dias.length - 1;
  const celdas = dias.map((f, i) => {
    const p = periodo(f), acciones = h.hitos.filter((x) => x.fecha === f && x.carril !== "vertido");
    const nombre = `${diaMes(f)}${p ? (p.intermitente ? ", descargas intermitentes" : ", con vertido") : ""}, ${plural(acciones.length, "actuación", "actuaciones")}, ${plural(porDia[i], "titular", "titulares")}`;
    const b = el("button", { type: "button", className: p ? (p.intermitente ? "raya" : "vertido") : "", "aria-label": nombre, "aria-pressed": "false", tabIndex: -1 },
      el("b", {}, String(Number(f.slice(8))) + (i === 0 || f.endsWith("-01") ? (f.slice(5, 7) === "11" ? " nov" : " dic") : "")),
      el("span", { className: "marcas" }, acciones.map(() => el("i"))),
      el("span", { className: "nnot", estilo: { width: porDia[i] ? `${Math.max(8, (porDia[i] / maxN) * 100)}%` : "0" } }));
    b.addEventListener("click", () => fecha(i));
    b.addEventListener("keydown", (e) => {
      const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!paso) return;
      e.preventDefault();
      const j = Math.max(0, Math.min(dias.length - 1, i + paso));
      fecha(j); celdas[j].focus();
    });
    return b;
  });
  function fecha(i) {
    celdas[sel].setAttribute("aria-pressed", "false"); celdas[sel].tabIndex = -1;
    sel = i; celdas[i].setAttribute("aria-pressed", "true"); celdas[i].tabIndex = 0;
    const f = dias[i], evs = D.cronologia.eventos.filter((e) => e.fecha === f);
    const actos = h.hitos.filter((x) => x.fecha === f);
    const dichos = [...h.criticas, ...h.respuestas].filter((x) => x.fecha === f);
    const del = NOTICIAS.filter((n) => n.dia === f);
    const muestra = g.serie.muestras.find((m) => m.fecha === f);
    const p = periodo(f);
    detalle.replaceChildren(...[
      el("h3", { "aria-live": "polite" }, `${diaMes(f)}, día ${entre(inicio, f)}`),
      p && el("p", { className: "meta" }, p.detalle),
      muestra && el("p", { className: "meta" }, `Los Almendros: manganeso ${num(muestra.Manganeso, 2)} mg/L, cobre ${num(muestra.Cobre, 2)} mg/L (límite de riego 0,2; laboratorio contratado por Anglo American, según `, enlace(g.serie.url, g.serie.medio), ")."),
      evs.length ? el("ol", { className: "fichas" }, evs.map((e) => fichaEvento(e, true))) : el("p", { className: "desc" }, "Sin hechos en la cronología este día."),
      el("div", { className: "cuerpo" },
        actos.length ? plegable(`Actuaciones y vertidos del día (${actos.length})`, () => el("ol", { className: "fichas" }, actos.map((a) => ficha(null, a.titulo, a.descripcion, CARRILES[a.carril], a.fuentes)))) : null,
        dichos.length ? plegable(`Qué se dijo (${dichos.length})`, () => el("ol", { className: "fichas" }, dichos.map((c) => ficha(null, c.titulo, c.descripcion, c.quien, c.fuentes)))) : null,
        del.length ? plegable(`Titulares del día (${del.length})`, () => [el("p", { className: "meta" }, "Recogidos automáticamente; no están verificados."), listaNoticias(del, 8).nodo]) : null)].filter(Boolean));
  }

  const paralisis = h.hitos.find((x) => x.id === "j-19");
  main.append(
    el("div", { className: "entrada" },
      el("h1", {}, "El derrame, río abajo desde Los\u00a0Bronces"),
      el("p", { className: "estado" }, `Al ${diaMes(CORTE)}: faena detenida; las autoridades reportan 24 horas sin nuevos vertimientos. La paralización se autorizó ${entre(inicio, paralisis.fecha)} días después del primer rebalse.`),
      el("p", { className: "meta" }, "Fuentes en la cronología del día. Toca un punto del río o un día del calendario."),
      el("nav", { "aria-label": "Secciones" }, [["rio", "El río"], ["tiempo", "El mes"], ["todo", "Todo el detalle"]].map(([i, t]) => el("a", { href: `#${i}` }, t)))),
    el("section", { id: "rio", "aria-labelledby": "h-rio" },
      el("h2", { id: "h-rio" }, "El río"),
      el("p", { className: "meta" }, "Esquema sin escala. Línea continua: mediciones sobre la norma o restricciones. Punteada: sin excesos informados."),
      el("div", { className: "dos" }, el("ol", { className: "rio" }, items), lado)),
    el("section", { id: "tiempo", "aria-labelledby": "h-tiempo" },
      el("h2", { id: "h-tiempo" }, "El mes"),
      el("ul", { className: "leyenda" },
        el("li", {}, el("i", { className: "vertido" }), "Vertido"), el("li", {}, el("i", { className: "raya" }), "Intermitente"),
        el("li", {}, el("i", { className: "punto" }), "Actuación del Estado o la justicia"), el("li", {}, el("i", { className: "nnot" }), "Titulares")),
      el("div", { className: "dos" },
        el("div", {},
          el("div", { className: "semana", "aria-hidden": "true" }, ["lu", "ma", "mi", "ju", "vi", "sá", "do"].map((d) => el("span", {}, d))),
          el("div", { className: "calendario", role: "group", "aria-label": "Elegir un día. Con las flechas se avanza." },
            Array.from({ length: corrimiento }, () => el("span")), celdas),
          el("div", { className: "cuerpo" }, plegable("Antes del 25 de noviembre", antecedentes))),
        detalle)),
    el("section", { id: "todo", "aria-labelledby": "h-todo" },
      el("h2", { id: "h-todo" }, "Todo el detalle"),
      el("div", { className: "cuerpo" },
        plegable("Cuánto tardó cada medida", () => [mes(), plazos()]),
        plegable("Críticas y respuestas", () => [el("h4", {}, "Críticas"), dichosDe("criticas"), el("h4", {}, "Respuestas de las autoridades"), dichosDe("respuestas")]),
        plegable("Cronología completa", cronologia),
        plegable("Actuaciones y vertidos, día por día", hitosCompletos),
        plegable("Qué se puede comer", () => alimentos()),
        plegable(`Todas las noticias (${NOTICIAS.length})`, noticias))));
  fecha(sel);
  if (ancho.matches) elegir(1); else colocar();
})();
