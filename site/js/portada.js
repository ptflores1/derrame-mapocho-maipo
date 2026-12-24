"use strict";
/* Portada: seis preguntas que se despliegan. Lee data/*.json en vivo y todo se inserta con textContent. */

const D = {};
const lista = (v) => (Array.isArray(v) ? v : []);

function el(tag, props, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("aria-") || k.startsWith("data-") || k === "role") n.setAttribute(k, v);
    else if (k === "estilo") for (const [p, x] of Object.entries(v)) n.style.setProperty(p, x);
    else n[k] = v;
  }
  n.append(...hijos.flat().filter((h) => h || h === 0));
  return n;
}
function svg(tag, attrs, ...hijos) {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
  n.append(...hijos);
  return n;
}

function urlSegura(v) {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch { return null; }
}
const enlace = (url, t) => (urlSegura(url) ? el("a", { href: urlSegura(url), textContent: t, rel: "noopener noreferrer" }) : t);

const fmt = (o) => new Intl.DateTimeFormat("es-CL", o);
const UTC = { timeZone: "UTC" };
const dia = (iso) => new Date(`${iso.slice(0, 10)}T12:00:00Z`);
const diaMes = (iso) => fmt({ day: "numeric", month: "long", ...UTC }).format(dia(iso));
const fechaLarga = (iso) => fmt({ day: "numeric", month: "long", year: "numeric", ...UTC }).format(dia(iso));
const isoSantiago = (d) => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/Santiago" }).format(d);
const horaSantiago = (d) => fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Santiago" }).format(d);
const DIA_MS = 864e5;
const entre = (a, b) => Math.round((dia(b) - dia(a)) / DIA_MS);
const masDias = (iso, n) => new Date(dia(iso).getTime() + n * DIA_MS).toISOString().slice(0, 10);
const num = (n, d = 3) => new Intl.NumberFormat("es-CL", { maximumFractionDigits: d }).format(n);
const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;
const TIPOS = { derrame: "Derrame", agua: "Agua potable y riego", autoridades: "Autoridades", empresa: "Empresa", justicia: "Justicia", ambiente: "Ambiente" };
const ESTADOS = { en_investigacion: "En investigación", en_disputa: "En disputa" };
const CARRILES = { vertido: "Vertidos", estado: "Estado y fiscalizadores", justicia: "Justicia y control" };
const CATEGORIAS = { legales: "Legales", cientificas: "Científicas", salud: "Salud", alimentacion: "Alimentación", internacionales: "Internacionales", otras: "Otras" };
const GRUPOS = { no: "No consumir o no comprar", si: "Se puede, según la autoridad", reparos: "Con reparos o sin acuerdo", sin: "Sin información" };

const evento = (id) => D.cronologia.eventos.find((e) => e.id === id);
const producto = (id) => D.alimentos.productos.find((p) => p.id === id);

/* Desplegable. El contenido se construye recién al abrirlo, para que los gráficos midan bien. */
function plegable(titulo, construir, props) {
  const caja = el("div", { className: "cuerpo" });
  const d = el("details", props, el("summary", {}, titulo), caja);
  d.addEventListener("toggle", () => { if (d.open && !caja.childNodes.length) caja.append(...[construir()].flat().filter(Boolean)); });
  return d;
}

function fuentes(lista) {
  const v = (lista || []).filter((f) => urlSegura(f.url));
  if (!v.length) return null;
  return el("p", { className: "meta" }, v.length > 1 ? "Fuentes: " : "Fuente: ", v.map((f, i) => {
    const a = enlace(f.url, f.medio);
    if (f.titulo) { a.title = f.titulo; a.setAttribute("aria-label", `${f.medio}: ${f.titulo}`); }
    return [i ? ", " : "", a];
  }).flat());
}

function ficha(cuando, titulo, texto, rotulo, lista) {
  return el("li", { className: "ficha" },
    cuando && el("p", { className: "cuando" }, cuando),
    el("div", {},
      titulo && el("h4", {}, titulo),
      texto && el("p", { className: "desc" }, texto),
      rotulo && el("p", { className: "meta" }, rotulo),
      fuentes(lista)));
}
const fichaEvento = (e, sinFecha) => ficha(
  !sinFecha && diaMes(e.fecha) + (e.fecha < "2026" ? ` de ${e.fecha.slice(0, 4)}` : ""),
  e.titulo, e.descripcion, [TIPOS[e.tipo], ESTADOS[e.estado]].filter(Boolean).join(". "), e.fuentes);
const eventos = (ids) => el("ol", { className: "fichas" }, ids.map((i) => evento(i) && fichaEvento(evento(i))));
const dicho = (d) => ficha(diaMes(d.fecha), d.quien, d.texto, d.zona && `Zona: ${d.zona}`, d.fuentes);

/* ---------- Metales sobre el límite de riego ---------- */
function barrasMetales(ids) {
  const puntos = D.graficos.metales.puntos;
  const max = Math.max(...puntos.flatMap((p) => p.mediciones.map((m) => m.veces || 0)));
  const elegidos = puntos.filter((p) => !ids || ids.includes(p.id));
  return el("div", { className: "metales" },
    el("p", { className: "meta" }, `Veces sobre el límite de la norma chilena de riego (NCh 1333) el ${diaMes(elegidos[0].fecha)}. La marca vertical es 1, el límite. No es la norma de agua potable.`),
    elegidos.map((p) => el("div", {},
      el("h4", {}, `${p.curso}, ${p.lugar}`),
      el("p", { className: "meta" }, `Punto ${p.id}, ${p.hora} h, pH ${num(p.ph)}`),
      el("ul", { className: "barras" }, p.mediciones.map((m) => el("li", {
        title: `${m.metal}: ${typeof m.valor === "number" ? num(m.valor) : m.valor} mg/L; límite ${num(m.limite)} mg/L` },
        el("span", {}, m.metal),
        el("span", { className: "pista", "aria-hidden": "true", estilo: { "--limite": `${100 / max}%` } },
          m.veces && el("span", { className: "barra", estilo: { width: `${(m.veces / max) * 100}%` } })),
        el("span", { className: "cifra" }, m.veces ? `${num(m.veces, 1)}×` : "bajo")))))),
    el("p", { className: "meta" }, `${elegidos[0].quien}. Muestras puntuales: no describen el estado actual. Fuente: `,
      enlace(elegidos[0].url, "Municipalidad de Lo Barnechea"), "."),
    plegable("Tabla de concentraciones (mg/L)", () => el("div", { className: "tabla", tabIndex: 0 }, el("table", {},
      el("thead", {}, el("tr", {}, el("th", {}, "Parámetro"), el("th", {}, "Límite de riego"), elegidos.map((p) => el("th", {}, `Punto ${p.id}`)))),
      el("tbody", {}, elegidos[0].mediciones.map((m, i) => el("tr", {}, el("th", {}, m.metal), el("td", {}, num(m.limite)),
        elegidos.map((p) => { const v = p.mediciones[i].valor; return el("td", {}, typeof v === "number" ? num(v) : v); }))),
        el("tr", {}, el("th", {}, "pH"), el("td", {}, `${num(D.graficos.metales.ph_minimo)} a ${num(D.graficos.metales.ph_maximo)}`), elegidos.map((p) => el("td", {}, num(p.ph)))))))));
}

/* ---------- Serie en Los Almendros (escala logarítmica, sin unir días sin muestra) ---------- */
function dibujarSerie(caja, metal, mini) {
  const s = D.graficos.serie;
  const datos = s.muestras.map((m) => ({ f: m.fecha, v: m[metal] }));
  const ancho = Math.max(200, caja.clientWidth), alto = mini ? 90 : 220, izq = 34, der = 10, sup = 16, inf = 22;
  if (!datos.length) return;
  const t0 = dia(datos[0].f).getTime(), t1 = dia(datos.at(-1).f).getTime();
  const x = (f) => izq + 8 + ((dia(f) - t0) / (t1 - t0)) * (ancho - izq - der - 16);
  const y = (v) => sup + (1 - Math.log10(v / 0.1) / Math.log10(3000)) * (alto - sup - inf);
  const t = (px, py, s2, anchor = "middle", clase = "") => svg("text", { x: px, y: py, "text-anchor": anchor, class: clase }, s2);
  const g = svg("svg", { width: ancho, height: alto, class: "serie", role: "img",
    "aria-label": `${metal} total en Los Almendros: ${datos.length} muestras entre el ${diaMes(datos[0].f)} y el ${diaMes(datos.at(-1).f)}; máximo ${num(Math.max(...datos.map((d) => d.v)), 2)} mg/L.` });
  for (const v of [s.limite, 1, 10, 100]) {
    g.append(svg("line", { x1: izq, x2: ancho - der, y1: y(v), y2: y(v), class: v === s.limite ? "limite" : "rejilla" }), t(izq - 5, y(v) + 4, num(v), "end"));
  }
  g.append(t(ancho - der, y(s.limite) - 5, "límite de riego", "end"));
  g.append(svg("path", { class: "linea", d: datos.map((d, i) => `${i && entre(datos[i - 1].f, d.f) === 1 ? "L" : "M"}${x(d.f)} ${y(d.v)}`).join("") }));
  const lectura = el("p", { className: "meta", "aria-live": "polite" });
  const max = datos.reduce((a, b) => (b.v > a.v ? b : a));
  let actual = datos.length - 1;
  const puntos = datos.map((d) => svg("circle", { cx: x(d.f), cy: y(d.v), r: mini ? 2.5 : 4 }));
  const elegir = (i) => {
    puntos[actual].classList.remove("activo"); actual = i; puntos[i].classList.add("activo");
    lectura.textContent = `${diaMes(datos[i].f)}: ${num(datos[i].v, 2)} mg/L, ${num(datos[i].v / s.limite, 0)} veces el límite de riego.`;
  };
  g.append(...puntos, t(x(max.f) - 4, y(max.v) - 7, num(max.v, 2), "end", "rotulo"));
  const medio = [8, 15].map((n) => masDias(datos[0].f, n)).filter((f) => f < datos.at(-1).f);
  for (const f of [datos[0].f, ...medio, datos.at(-1).f]) {
    g.append(t(x(f), alto - 6, `${Number(f.slice(8))} ${f.slice(5, 7) === "11" ? "nov" : "dic"}`, f === datos[0].f ? "start" : f === datos.at(-1).f ? "end" : "middle"));
  }
  if (mini) { caja.replaceChildren(g); return; }
  g.setAttribute("tabindex", "0");
  const cerca = (e) => {
    const px = e.clientX - g.getBoundingClientRect().left;
    elegir(datos.reduce((m, d, i) => (Math.abs(x(d.f) - px) < Math.abs(x(datos[m].f) - px) ? i : m), 0));
  };
  g.addEventListener("pointermove", cerca);
  g.addEventListener("pointerdown", cerca);
  g.addEventListener("keydown", (e) => {
    const p = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (p) { e.preventDefault(); elegir(Math.max(0, Math.min(datos.length - 1, actual + p))); }
  });
  elegir(actual);
  caja.replaceChildren(g, lectura);
}
function alMedir(caja, pintar) {
  let ancho = 0;
  new ResizeObserver(() => { if (caja.clientWidth && caja.clientWidth !== ancho) { ancho = caja.clientWidth; pintar(); } }).observe(caja);
  return caja;
}
function serie() {
  const s = D.graficos.serie;
  return el("div", {},
    el("p", { className: "meta" }, `${s.punto}: metal total en mg/L. Cada punto es una muestra; la línea une solo días seguidos. Escala logarítmica.`),
    s.metales.map((m) => { const c = el("div", {}); return [el("h4", {}, m), alMedir(c, () => dibujarSerie(c, m))]; }).flat(),
    el("p", { className: "meta" }, `${s.quien}, según los publicó `, enlace(s.url, s.medio), "; no abrimos el expediente original. Cotejo parcial: ",
      enlace(s.url_cotejo, "BioBioChile"), ". No hay muestras del 25 de noviembre al 2 de diciembre ni del 7 y 8, y la serie termina el 20 de diciembre: no describe el estado actual. Es agua del río, no de la llave. El límite de 0,6 mg/L para captar agua potable se refiere a otra medida y otro punto, por eso no se dibuja."),
    plegable("Tabla de muestras (mg/L)", () => el("div", { className: "tabla", tabIndex: 0 }, el("table", {},
      el("thead", {}, el("tr", {}, el("th", {}, "Fecha"), s.metales.map((m) => el("th", {}, m)))),
      el("tbody", {}, s.muestras.map((d) => el("tr", {}, el("th", {}, diaMes(d.fecha)), s.metales.map((m) => el("td", {}, num(d[m], 2))))))))));
}
function posteriores(indices) {
  return el("ol", { className: "fichas" }, D.graficos.posteriores.filter((_, i) => !indices || indices.includes(i)).map((v) =>
    ficha(`${diaMes(v.fecha)} (${v.fecha_es})`, `${v.titulo}: ${typeof v.valor === "number" ? num(v.valor) : v.valor} ${v.unidad}`,
      v.texto, `${v.punto}. Informó: ${v.quien}.`, [{ url: v.url, medio: v.medio }])));
}
const reporte = () => el("p", { className: "meta" }, "Mediciones oficiales: ", enlace(D.graficos.reporte_oficial.url, "reporte Mapocho de gob.cl"), " (no pudimos abrirlo al preparar este sitio).");

/* ---------- Volumen ---------- */
function piscinas(chicas) {
  const v = D.graficos.volumen, total = v.valor / v.piscina_litros;
  return el("div", { className: chicas ? "piscinas chicas" : "piscinas", role: "img", "aria-label": `${num(total, 0)} piscinas olímpicas` },
    Array.from({ length: Math.ceil(total) }, (_, i) => el("span", {}, el("i", { estilo: { width: `${Math.min(1, total - i) * 100}%` } }))));
}
function volumen() {
  const v = D.graficos.volumen;
  return el("div", {},
    el("p", { className: "gran" }, `${num(Math.floor(v.valor / 1e6), 0)} millones de litros`),
    el("p", { className: "desc" }, `Unas ${num(v.valor / v.piscina_litros, 0)} piscinas olímpicas de ${num(v.piscina_litros / 1e6, 1)} millones de litros. Cada cuadro es una.`),
    piscinas(),
    el("p", { className: "meta" }, `No es un balance oficial. ${v.quien}, del ${diaMes(v.desde)} al ${fechaLarga(v.hasta)}. Excluye unos 17 millones de litros que según la empresa no se pueden atribuir con certeza, y las descargas posteriores. Fuente: `, enlace(v.url, v.medio), "."));
}

/* ---------- Alimentos ---------- */
function alimentos(abrirGrupo) {
  return el("div", { className: "alimentos" },
    el("p", { className: "meta" }, `Revisado el ${fechaLarga(D.alimentos.revisado)}. No se actualiza solo: ante dudas, manda lo que diga el Ministerio de Salud.`),
    Object.entries(GRUPOS).map(([g, nombre]) => {
      const ps = D.alimentos.productos.filter((p) => p.grupo === g);
      return el("section", { className: `grupo g-${g}` },
        el("h4", {}, el("span", { className: "sello", "aria-hidden": "true" }), nombre),
        ps.map((p) => plegable([el("span", { className: "nombre-p" }, p.nombre), el("span", { className: "res" }, p.resumen)],
          () => (p.dichos.length ? el("ol", { className: "fichas" }, p.dichos.map(dicho)) : el("p", { className: "meta" }, "No hay declaraciones recogidas.")), { id: `al-${p.id}` })));
    }),
    plegable("Indicaciones generales y lavado", () => el("ol", { className: "fichas" }, D.alimentos.general.map(dicho))));
}

/* ---------- Línea de tiempo ---------- */
function mes() {
  /* Franja de 30 días: vertidos arriba, actuaciones del Estado y la justicia abajo. */
  const h = D.hitos, fin = h.actualizado.slice(0, 10), total = entre(h.inicio, fin) + 1;
  const fila = (nombre, marca) => el("div", { className: "carril" }, el("span", {}, nombre),
    el("span", { className: "pista", estilo: { "--dias": total } }, Array.from({ length: total }, (_, i) => el("i", { className: marca(masDias(h.inicio, i)) }))));
  const periodo = (f) => h.periodos.find((p) => f >= p.desde && f <= p.hasta);
  const hay = (c) => (f) => (h.hitos.some((x) => x.carril === c && x.fecha === f) ? c : "");
  return el("div", { className: "mes", role: "img", "aria-label": `Del ${diaMes(h.inicio)} al ${diaMes(fin)}: días con vertidos informados y días con actuaciones del Estado y de la justicia.` },
    fila("Vertidos", (f) => (periodo(f) ? (periodo(f).intermitente ? "raya" : "vertido") : "")),
    fila("Estado", hay("estado")), fila("Justicia", hay("justicia")),
    el("div", { className: "carril eje" }, el("span", {}), el("span", {}, el("b", {}, diaMes(h.inicio)), el("b", {}, diaMes(fin)))));
}
function plazos() {
  const h = D.hitos, medidas = h.hitos.filter((x) => x.medida);
  const max = Math.max(...medidas.map((x) => entre(h.inicio, x.fecha)));
  return el("div", {},
    el("p", { className: "meta" }, "Días corridos desde el primer rebalse, 25 de noviembre."),
    el("ol", { className: "plazos" }, medidas.map((x) => {
      const n = entre(h.inicio, x.fecha), d19 = x.responde ? entre(x.responde, x.fecha) : null;
      return el("li", {},
        el("p", {}, el("span", {}, x.medida), el("strong", {}, `día ${n}`)),
        d19 != null && el("p", { className: "meta" }, d19 ? `${plural(d19, "día", "días")} desde el derrame del 19 de diciembre` : "El mismo día del derrame del 19 de diciembre"),
        el("span", { className: "riel", "aria-hidden": "true" }, el("span", { estilo: { width: `${(n / max) * 100}%` } })),
        fuentes(x.fuentes));
    })));
}
const dichosDe = (clave) => el("ol", { className: "fichas" }, D.hitos[clave].map((c) => ficha(diaMes(c.fecha), c.titulo, c.descripcion, c.quien, c.fuentes)));
const antecedentes = () => el("ol", { className: "fichas" }, D.hitos.antecedentes.map((a) => ficha(a.fecha_texto || fechaLarga(a.fecha), a.titulo, a.descripcion, a.administracion, a.fuentes)));
const hitosCompletos = () => el("ol", { className: "fichas" }, D.hitos.hitos.map((a) => ficha(`${diaMes(a.fecha)}, día ${entre(D.hitos.inicio, a.fecha)}`, a.titulo, a.descripcion, CARRILES[a.carril], a.fuentes)));

function filtros(nombre, opciones, alElegir) {
  const botones = opciones.map(([clave, texto], i) => el("button", { type: "button", "aria-pressed": String(!i) }, texto));
  botones.forEach((b, i) => b.addEventListener("click", () => {
    botones.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    alElegir(opciones[i][0]);
  }));
  return el("div", { className: "filtros", role: "group", "aria-label": nombre }, botones);
}
function cronologia() {
  const lista = el("ol", { className: "fichas" });
  const pintar = (t) => lista.replaceChildren(...[...D.cronologia.eventos].reverse().filter((e) => !t || e.tipo === t).map((e) => fichaEvento(e)));
  pintar("");
  return el("div", {}, el("p", { className: "meta" }, "De lo más reciente a lo más antiguo."),
    filtros("Filtrar por tema", [["", "Todo"], ...Object.entries(TIPOS)], pintar), lista);
}

/* ---------- Noticias ---------- */
let NOTICIAS = [];
const prepararNoticias = (datos) => lista(datos?.noticias).map((n) => ({ ...n, cuando: new Date(n.publicado) }))
  .filter((n) => n.titulo && urlSegura(n.url) && !isNaN(n.cuando)).sort((a, b) => b.cuando - a.cuando)
  .map((n) => ({ ...n, dia: isoSantiago(n.cuando), categorias: n.categorias || ["otras"] }));
const titular = (n, conDia) => el("li", {}, el("p", { className: "titular" }, enlace(n.url, n.titulo)),
  el("p", { className: "meta" }, `${n.medio}, ${conDia ? diaMes(n.dia) + ", " : ""}${horaSantiago(n.cuando)}`));
function listaNoticias(base, tanda = 10) {
  const lista = el("ul", { className: "noticias" }), mas = el("button", { type: "button", className: "mas" }, "Ver más noticias");
  let visibles = base, n = 0;
  const mostrar = () => {
    const sig = visibles.slice(n, n + tanda);
    lista.append(...sig.map((x) => titular(x, true)));
    n += sig.length;
    mas.hidden = n >= visibles.length;
  };
  mas.addEventListener("click", mostrar);
  mostrar();
  return { nodo: el("div", {}, lista, mas), filtrar: (v) => { visibles = v; n = 0; lista.replaceChildren(); mostrar(); } };
}
function noticias() {
  const l = listaNoticias(NOTICIAS);
  const de = (c) => (c ? NOTICIAS.filter((n) => n.categorias.includes(c)) : NOTICIAS);
  return el("div", {},
    el("p", { className: "meta" }, "Titulares de otros medios, recogidos automáticamente. Solo titular, medio, fecha y enlace; no están verificados."),
    filtros("Filtrar por categoría", [["", `Todas ${NOTICIAS.length}`], ...Object.entries(CATEGORIAS).filter(([c]) => de(c).length).map(([c, t]) => [c, `${t} ${de(c).length}`])], (c) => l.filtrar(de(c))),
    l.nodo);
}
function barrasNoticias() {
  const dias = Array.from({ length: 10 }, (_, i) => masDias(NOTICIAS[0].dia, i - 9));
  const n = dias.map((d) => NOTICIAS.filter((x) => x.dia === d).length), max = Math.max(1, ...n);
  return el("div", { className: "columnas", role: "img", "aria-label": `Titulares recogidos por día, del ${diaMes(dias[0])} al ${diaMes(dias.at(-1))}; el último día, ${n.at(-1)}.` },
    n.map((v, i) => el("span", {}, el("i", { estilo: { height: `${(v / max) * 100}%` } }), el("b", {}, dias[i].slice(8)))));
}

/* ---------- Esquema del río ---------- */
function trazo(tramo, i, total) {
  const g = svg("svg", { class: "trazo", "aria-hidden": "true" });
  const clase = tramo.afectado ? "cauce" : "cauce tenue";
  /* El tramo dibujado va desde este hito hacia el siguiente. */
  if (i < total - 1) g.append(svg("line", { x1: 12, y1: 11, x2: 12, y2: "100%", class: clase }));
  if (i > 0) g.append(svg("line", { x1: 12, y1: 0, x2: 12, y2: 11, class: clase }));
  g.append(tramo.origen
    ? svg("path", { d: "M12 2 22 20H2Z", class: "mina" })
    : svg("circle", { cx: 12, cy: 11, r: 6, class: tramo.afectado ? "hito" : "hito tenue" }));
  return g;
}
function rio() {
  const t = D.graficos.tramos;
  return el("div", {},
    el("p", { className: "meta" }, "Esquema sin escala, de la mina al mar. Línea gruesa: tramos con mediciones sobre la norma o restricciones. Línea punteada: sin excesos informados."),
    el("ol", { className: "rio" }, t.map((x, i) => el("li", {}, trazo(x, i, t.length),
      el("div", {}, el("h4", {}, x.nombre), el("p", { className: "meta" }, x.lugar), el("p", { className: "desc" }, x.texto), fuentes(x.fuentes))))));
}

/* ---------- Gravedad: las dos cifras, cada una con fecha, punto y quién midió ---------- */
function cifras() {
  const g = D.graficos;
  const primera = g.metales.puntos.flatMap((p) => p.mediciones.map((m) => ({ ...m, p }))).reduce((a, b) => ((b.veces || 0) > (a.veces || 0) ? b : a));
  const s = g.serie;
  const maximas = s.metales.map((metal) => s.muestras.map((m) => ({ metal, v: m[metal], fecha: m.fecha })).reduce((a, b) => (b.v > a.v ? b : a)));
  const cifra = (veces, metal, fecha) => [
    el("p", {}, el("strong", {}, `${metal}: ${num(veces, veces < 100 ? 1 : 0)} veces`), `, ${diaMes(fecha)}`),
    el("div", { className: "cuadros", "aria-hidden": "true" }, Array.from({ length: Math.round(veces) }, (_, i) => el("i", { className: i ? "" : "lim" })))];
  const origen = (punto, quien) => el("p", { className: "leyenda" }, `${punto}. Midió: ${quien}.`);
  return el("div", { className: "veces" },
    el("div", {}, cifra(primera.veces, primera.metal, primera.p.fecha),
      origen(`${primera.p.curso}, ${primera.p.lugar}`, primera.p.quien.replace(/^Laboratorio/, "laboratorio"))),
    el("div", {}, maximas.flatMap((m) => cifra(m.v / s.limite, m.metal, m.fecha)),
      origen(s.punto, `laboratorio contratado por Anglo American, vía ${s.medio}`)),
    el("p", { className: "leyenda" }, "Cada cuadro es una vez el límite de riego; el oscuro es el límite."));
}

/* ---------- Portada ---------- */
const aviso = (que) => el("p", { className: "meta" }, `No fue posible cargar ${que}. Intenta recargar la página en unos minutos.`);
/* Si falta un archivo o viene mal formado, solo se pierde esa parte. */
function seguro(f, que) {
  try { return f(); } catch (e) { console.error(e); return que ? aviso(que) : null; }
}
const sub = (titulo, construir, que, abierto) => {
  const d = plegable(titulo, () => seguro(construir, que));
  if (abierto) d.open = true;
  return d;
};
const pagina = (url, t) => el("p", { className: "paginas" }, el("a", { href: url }, t));

const P = () => D.portada?.preguntas ?? {};

function pregunta(id, q, dibujo, construir, extra) {
  const t = { ...P()[id], ...extra };
  return plegable([
    el("div", { className: "texto" }, el("h2", {}, q),
      el("p", { className: "resp" }, t.respuesta || "Abre para ver el detalle."),
      t.matiz && el("p", { className: "matiz" }, t.matiz)),
    el("div", { className: "dibujo" }, dibujo ? seguro(dibujo) : null),
    el("span", { className: "ver", "aria-hidden": "true" }),
  ], construir, { className: "pregunta", id });
}

const dibujoAgua = () => el("ul", { className: "vias" },
  el("li", { className: "si" }, el("b", {}, "Llave"), el("span", {}), el("em", {}, "se puede tomar")),
  el("li", { className: "no" }, el("b", {}, "Río y canales"), el("span", {}), el("em", {}, "no usar")));
const dibujoComida = () => el("ul", { className: "recuento" }, Object.entries({ no: "No", si: "Sí", reparos: "Reparos", sin: "Sin dato" }).map(([k, nombre]) => {
  const n = D.alimentos.productos.filter((p) => p.grupo === k).length;
  return el("li", { className: `g-${k}` }, el("span", { className: "sellos", "aria-hidden": "true" }, Array.from({ length: n }, () => el("span", { className: "sello" }))),
    el("span", {}, `${nombre}: ${n}`));
}));
const dibujoUltimos = () => el("ol", { className: "ultimos" }, D.cronologia.eventos.slice(-3).reverse().map((e) => el("li", {}, el("b", {}, diaMes(e.fecha)), e.titulo)));

function preguntas(noticiasCargadas) {
  const hayNoticias = NOTICIAS.length > 0;
  const volumenTitulo = D.graficos ? `Cuánto se habría vertido: ${num(Math.floor(D.graficos.volumen.valor / 1e6))} millones de litros (cálculo de ${D.graficos.volumen.medio})` : "Cuánto se habría vertido";
  return [
    pregunta("agua", "¿Puedo tomar el agua?", P().agua && dibujoAgua, () => [
      seguro(() => el("ol", { className: "fichas" }, producto("agua-potable").dichos.map(dicho), producto("agua-canales").dichos.map(dicho)), "las declaraciones"),
      sub("Hechos sobre agua potable y riego", () => eventos(D.cronologia.eventos.filter((e) => e.tipo === "agua").map((e) => e.id).reverse()), "la cronología"),
      seguro(reporte),
    ]),
    pregunta("comer", "¿Qué puedo comer?", dibujoComida, () => [
      pagina("alimentos.html", "Ver la página de alimentos, con quién dijo cada cosa"),
      seguro(alimentos, "la información de alimentos"),
    ]),
    pregunta("grave", "¿Qué tan grave fue?", cifras, () => [
      sub("Qué metales y en qué puntos", () => barrasMetales(), "las mediciones", true),
      sub("Cómo cambió en un mismo punto, y lo más reciente", () => el("div", {}, serie(), el("h4", {}, "Valores más bajos, de otros puntos"), posteriores(), reporte()), "las mediciones"),
      sub("Por dónde pasa el agua afectada", rio, "el esquema del río", true),
      sub(volumenTitulo, volumen, "el cálculo"),
    ]),
    pregunta("estado", "¿Qué está haciendo el Estado?", mes, () => [
      sub("Cuánto tardó cada medida", plazos, "los plazos", true),
      sub("Críticas", () => dichosDe("criticas"), "las críticas"),
      sub("Respuestas de las autoridades", () => dichosDe("respuestas"), "las respuestas"),
      sub("Lo que pasó antes del 25 de noviembre", antecedentes, "los antecedentes"),
      pagina("linea-de-tiempo.html", "Ver la línea de tiempo completa"),
    ]),
    pregunta("cuando", "¿Cómo pasó?", dibujoUltimos, () => [
      sub("Cronología completa", cronologia, "la cronología", true),
      sub("Actuaciones y vertidos, día por día", hitosCompletos, "la línea de tiempo"),
      pagina("linea-de-tiempo.html", "Ver la línea de tiempo completa"),
    ], D.cronologia && { matiz: `${D.cronologia.eventos.length} hechos con sus fuentes.` }),
    pregunta("noticias", "¿Qué se está publicando?", hayNoticias && barrasNoticias,
      () => (hayNoticias ? noticias() : noticiasCargadas ? el("p", { className: "meta" }, "Todavía no hay noticias recopiladas.") : aviso("las noticias")),
      {
        respuesta: hayNoticias ? `${num(NOTICIAS.length)} titulares de otros medios, recogidos hasta el ${diaMes(NOTICIAS[0].dia)}.` : "Titulares de otros medios.",
        matiz: [P().noticias?.matiz, hayNoticias && "Por día, en los últimos diez:"].filter(Boolean).join(" "),
      }),
  ];
}

/* Enlaces de las otras páginas (./#cifras, ./#cronologia…) y de versiones anteriores de la portada. */
const ALIAS = { cifras: "grave", cronologia: "cuando" };
function irA(hash) {
  const id = hash.slice(1);
  const d = document.getElementById(ALIAS[id] ?? id);
  if (d?.tagName !== "DETAILS") return;
  d.open = true;
  d.scrollIntoView();
}
addEventListener("hashchange", () => irA(location.hash));
document.querySelectorAll('nav a[href^="#"]').forEach((a) => a.addEventListener("click", () => irA(a.hash)));

async function leer(nombre) {
  try {
    const r = await fetch(`data/${nombre}.json`, { cache: "no-cache" });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

async function revision() {
  const estado = await leer("estado");
  const d = new Date(estado?.revisado ?? NaN);
  if (!isNaN(d)) document.getElementById("revision-noticias").textContent =
    `Noticias revisadas por última vez: ${diaMes(isoSantiago(d))}, ${horaSantiago(d)} (hora de Santiago).`;
}

async function cargar() {
  revision();
  const nombres = ["portada", "cronologia", "hitos", "graficos", "alimentos", "noticias"];
  const datos = await Promise.all(nombres.map(leer));
  nombres.forEach((n, i) => { D[n] = datos[i]; });
  NOTICIAS = seguro(() => prepararNoticias(D.noticias)) ?? [];
  if (D.portada?.titulo) document.getElementById("titulo").textContent = D.portada.titulo.replace("Los Bronces", "Los\u00a0Bronces").replace("río Mapocho", "río\u00a0Mapocho");
  if (/^\d{4}-\d{2}-\d{2}/.test(D.portada?.revisado)) document.getElementById("revision-textos").textContent = `Respuestas revisadas el ${fechaLarga(D.portada.revisado)}.`;
  document.getElementById("preguntas").replaceChildren(...preguntas(D.noticias !== null));
  if (location.hash) irA(location.hash);
}
cargar();
