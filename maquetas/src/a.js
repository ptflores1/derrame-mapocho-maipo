/* Maqueta A: seis preguntas; cada respuesta se despliega. */
(() => {
  const main = document.getElementById("contenido");
  const h = D.hitos, g = D.graficos;
  const paralisis = h.hitos.find((x) => x.id === "j-19");
  const peor = g.metales.puntos.flatMap((p) => p.mediciones.map((m) => ({ ...m, p }))).reduce((a, b) => ((b.veces || 0) > (a.veces || 0) ? b : a));

  const pregunta = (id, q, respuesta, matiz, dibujo, construir) => {
    const d = plegable([
      el("div", { className: "texto" }, el("h2", {}, q), el("p", { className: "resp" }, respuesta), el("p", { className: "matiz" }, matiz)),
      el("div", { className: "dibujo" }, dibujo),
      el("span", { className: "ver", "aria-hidden": "true" }),
    ], construir, { className: "pregunta", id });
    return d;
  };
  const sub = (t, f, abierto) => { const d = plegable(t, f); if (abierto) d.open = true; return d; };

  const agua = el("ul", { className: "vias" },
    el("li", { className: "si" }, el("b", {}, "Llave"), el("span", {}), el("em", {}, "se puede tomar")),
    el("li", { className: "no" }, el("b", {}, "Río y canales"), el("span", {}), el("em", {}, "no usar")));
  const comida = el("ul", { className: "recuento" }, Object.entries({ no: "No", si: "Sí", reparos: "Reparos", sin: "Sin dato" }).map(([k, nombre]) => {
    const n = D.alimentos.productos.filter((p) => p.grupo === k).length;
    return el("li", { className: `g-${k}` }, el("span", { className: "sellos", "aria-hidden": "true" }, Array.from({ length: n }, () => el("span", { className: "sello" }))),
      el("span", {}, `${nombre}: ${n}`));
  }));
  const veces = el("div", { className: "veces" },
    el("div", { role: "img", "aria-label": `${num(peor.veces, 1)} cuadros; uno representa el límite de riego` },
      Array.from({ length: Math.round(peor.veces) }, (_, i) => el("i", { className: i ? "" : "lim" }))),
    el("p", { className: "meta" }, "Cada cuadro es una vez el límite; el vacío es el límite."));

  main.append(
    el("div", { className: "entrada" },
      el("h1", {}, "El derrame desde Los\u00a0Bronces al río\u00a0Mapocho"),
      el("p", { className: "meta" }, `Lo esencial al ${fechaLarga(CORTE)}. Toca una pregunta para ver el detalle y las fuentes.`)),
    pregunta("agua", "¿Puedo tomar el agua?", "La de la llave sí, según el Ministerio de Salud (24 dic).", "La del río y sus canales no: ni beber, cocinar, hacer hielo o lavar alimentos.", agua, () => [
      el("ol", { className: "fichas" }, producto("agua-potable").dichos.map(dicho), producto("agua-canales").dichos.map(dicho)),
      sub("Plantas de agua potable y riesgo de racionamiento", () => eventos(D.cronologia.eventos.filter((e) => e.tipo === "agua" && !/Maipo/.test(e.titulo)).map((e) => e.id).reverse())),
      reporte(),
    ]),
    pregunta("comer", "¿Qué puedo comer?", "No compres lechugas regadas por surcos con el Mapocho.", "Frutas sin restricciones, según Salud. Sobre otras verduras de hoja hay reparos.", comida, () => alimentos()),
    pregunta("grave", "¿Qué tan grave fue?", `${peor.metal}: ${num(peor.veces, 1)} veces el límite de riego.`,
      `Río San Francisco, ${diaMes(peor.p.fecha)}; midió un laboratorio para la Municipalidad de Lo Barnechea. No es agua potable.`, veces, () => [
        sub("Qué metales y en qué puntos", () => barrasMetales(), true),
        sub("Cómo cambió en un mismo punto, y lo más reciente", () => [serie(), el("h4", {}, "Valores más bajos, de otros puntos"), posteriores(), reporte()]),
        sub(`Cuánto se habría vertido: ${num(Math.floor(g.volumen.valor / 1e6))} millones de litros (cálculo de BioBioChile)`, volumen),
        sub("Por dónde pasa el agua afectada", () => el("ol", { className: "cauce" }, g.tramos.map((t) => el("li", { className: t.afectado ? "" : "tenue" },
          el("h4", {}, t.nombre), el("p", { className: "meta" }, t.lugar), el("p", { className: "desc" }, t.texto), fuentes(t.fuentes))))),
      ]),
    pregunta("estado", "¿Qué está haciendo el Estado?", "Faena paralizada, cargos, querellas y alerta sanitaria.",
      `La paralización se autorizó ${entre(h.inicio, paralisis.fecha)} días después del primer rebalse; la SMA fiscalizó al día siguiente.`, mes(), () => [
        sub("Cuánto tardó cada medida", plazos, true),
        sub("Críticas", () => dichosDe("criticas")),
        sub("Respuestas de las autoridades", () => dichosDe("respuestas")),
        sub("Lo que pasó antes del 25 de noviembre", antecedentes),
      ]),
    pregunta("cuando", "¿Cómo pasó?", "Empezó el 25 de noviembre con un rebalse; hubo otro derrame el 19 de diciembre.",
      `${D.cronologia.eventos.length} hechos con sus fuentes.`,
      el("ol", { className: "ultimos" }, D.cronologia.eventos.slice(-3).reverse().map((e) => el("li", {}, el("b", {}, diaMes(e.fecha)), e.titulo))),
      () => [sub("Cronología completa", cronologia, true), sub("Actuaciones y vertidos, día por día", hitosCompletos)]),
    pregunta("noticias", "¿Qué se está publicando?", `${num(NOTICIAS.length)} titulares de otros medios, recogidos hasta el ${diaMes(CORTE)}.`, "Se recogen solos y no están verificados. Por día, en los últimos diez:", barrasNoticias(), noticias),
  );
  const abrir = document.getElementById(location.hash.slice(1));
  if (abrir?.tagName === "DETAILS") abrir.open = true;
})();
