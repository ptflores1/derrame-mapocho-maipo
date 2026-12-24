"use strict";

const ZONA = "America/Santiago";
const TIPOS = {
  derrame: "Derrame", agua: "Agua potable y riego", autoridades: "Autoridades",
  empresa: "Empresa", justicia: "Justicia", ambiente: "Ambiente",
};
const ESTADOS = { en_investigacion: "En investigación", en_disputa: "En disputa" };
const NOTICIAS_POR_TANDA = 20;
const CATEGORIAS = {
  legales: "Legales", cientificas: "Científicas", salud: "Salud", alimentacion: "Alimentación",
  internacionales: "Internacionales", otras: "Otras",
};

const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...hijos) {
  const nodo = document.createElement(tag);
  Object.assign(nodo, props);
  nodo.append(...hijos.filter(Boolean));
  return nodo;
}

const texto = (v) => (typeof v === "string" ? v.trim() : "");

function urlSegura(valor) {
  try {
    const u = new URL(texto(valor));
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

function enlace(url, contenido) {
  return el("a", { href: url, textContent: contenido, rel: "noopener noreferrer" });
}

async function leer(ruta) {
  const r = await fetch(ruta, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.json();
}

/* Una fecha sin hora ("2026-11-25") es un día calendario: se formatea en UTC para que no se corra. */
function diaCalendario(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null;
  const d = new Date(`${fecha}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

const formato = (opciones) => new Intl.DateTimeFormat("es-CL", opciones);
const diaMes = formato({ day: "numeric", month: "long", timeZone: "UTC" });
const fechaLarga = formato({ day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const diaSemana = formato({ weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const horaSantiago = formato({ hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA });
const momentoSantiago = formato({ day: "numeric", month: "long", year: "numeric", timeZone: ZONA });
const isoSantiago = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: ZONA });

const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- Cronología ---------- */

function prepararEventos(datos) {
  const lista = Array.isArray(datos?.eventos) ? datos.eventos : [];
  return lista
    .map((e) => ({ ...e, dia: diaCalendario(texto(e?.fecha)), titulo: texto(e?.titulo) }))
    .filter((e) => e.dia && e.titulo)
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || (texto(a.hora) || "99").localeCompare(texto(b.hora) || "99"));
}

function fuentesDe(evento) {
  const validas = (Array.isArray(evento.fuentes) ? evento.fuentes : [])
    .map((f) => ({ url: urlSegura(f?.url), medio: texto(f?.medio), titulo: texto(f?.titulo) }))
    .filter((f) => f.url);
  if (!validas.length) return null;
  const p = el("p", { className: "meta" }, validas.length > 1 ? "Fuentes: " : "Fuente: ");
  validas.forEach((f, i) => {
    const a = enlace(f.url, f.medio || new URL(f.url).hostname);
    if (f.titulo) {
      a.title = f.titulo;
      a.setAttribute("aria-label", `${a.textContent}: ${f.titulo}`);
    }
    p.append(i ? ", " : "", a);
  });
  return p;
}

function cuerpoEvento(e, etiqueta, claseTitulo) {
  const descripcion = texto(e.descripcion);
  /* Solo se rotula lo que no está confirmado. */
  const clasificacion = [TIPOS[e.tipo], e.estado !== "confirmado" && ESTADOS[e.estado]].filter(Boolean).join(". ");
  return el("div", {},
    el(etiqueta, { textContent: e.titulo, className: claseTitulo }),
    descripcion && el("p", { className: "descripcion", textContent: descripcion }),
    clasificacion && el("p", { className: "meta", textContent: clasificacion }),
    fuentesDe(e));
}

function pintarDestacado(destino, evento) {
  const hora = texto(evento.hora);
  const cuando = fechaLarga.format(evento.dia) + (hora ? `, ${hora}` : "");
  destino.replaceChildren(
    el("p", { className: "destacado-fecha" }, el("time", { dateTime: evento.fecha, textContent: cuando })),
    cuerpoEvento(evento, "p", "destacado-titulo"));
}

function pintarEventos(eventos) {
  let anterior = "";
  const filas = eventos.map((e) => {
    const hora = texto(e.hora);
    const fecha = el("p", { className: e.fecha === anterior && !hora ? "fecha repetida" : "fecha" },
      el("time", { dateTime: e.fecha, textContent: diaMes.format(e.dia) }),
      el("span", { textContent: hora ? `${e.fecha.slice(0, 4)}, ${hora}` : e.fecha.slice(0, 4) }));
    anterior = e.fecha;
    return el("li", { className: "fila" }, fecha, cuerpoEvento(e, "h3", ""));
  });
  $("eventos").replaceChildren(el("ol", {}, ...filas));
}

function pintarFiltros(eventos) {
  const presentes = Object.keys(TIPOS).filter((t) => eventos.some((e) => e.tipo === t));
  if (presentes.length < 2) return;
  const caja = $("filtros");
  const botones = ["", ...presentes].map((tipo) => {
    const b = el("button", { type: "button", textContent: tipo ? TIPOS[tipo] : "Todo" });
    b.setAttribute("aria-pressed", String(!tipo));
    b.addEventListener("click", () => {
      botones.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      const visibles = tipo ? eventos.filter((e) => e.tipo === tipo) : eventos;
      pintarEventos(visibles);
      $("cuenta").textContent = `${visibles.length} ${visibles.length === 1 ? "hecho" : "hechos"}`;
    });
    return b;
  });
  caja.replaceChildren(...botones);
  caja.hidden = false;
}

async function cargarCronologia() {
  let datos;
  try {
    datos = await leer("data/cronologia.json");
  } catch {
    for (const id of ["que-paso", "ultimo", "eventos"]) {
      $(id).replaceChildren(el("p", { className: "aviso", textContent: "No fue posible cargar la cronología. Intenta recargar la página en unos minutos." }));
    }
    return null;
  }
  const eventos = prepararEventos(datos);
  if (!eventos.length) {
    for (const id of ["que-paso", "ultimo", "eventos"]) {
      $(id).replaceChildren(el("p", { className: "aviso", textContent: "La cronología aún no tiene hechos publicados." }));
    }
    return datos;
  }
  pintarDestacado($("que-paso"), eventos.find((e) => e.tipo === "derrame") ?? eventos[0]);
  pintarDestacado($("ultimo"), eventos[eventos.length - 1]);
  pintarFiltros(eventos);
  pintarEventos(eventos);
  return datos;
}

/* ---------- Noticias ---------- */

function prepararNoticias(datos) {
  const lista = Array.isArray(datos?.noticias) ? datos.noticias : [];
  return lista
    .map((n) => ({
      titulo: texto(n?.titulo), medio: texto(n?.medio), url: urlSegura(n?.url), cuando: new Date(texto(n?.publicado)),
      categorias: Array.isArray(n?.categorias) ? n.categorias : ["otras"],
    }))
    .filter((n) => n.titulo && n.url && !Number.isNaN(n.cuando.getTime()))
    .sort((a, b) => b.cuando - a.cuando);
}

function bloqueDia([iso, noticias]) {
  const items = noticias.map((n) => el("li", {},
    el("p", { className: "titular" }, enlace(n.url, n.titulo)),
    el("p", { className: "meta" },
      n.medio && `${n.medio}, `,
      el("time", { dateTime: n.cuando.toISOString(), textContent: horaSantiago.format(n.cuando) }))));
  return el("div", { className: "dia" },
    el("h3", { textContent: mayuscula(diaSemana.format(diaCalendario(iso)).replace(",", "")) }),
    el("ul", {}, ...items));
}

/* Una noticia puede estar en varias categorías, así que los conteos no suman el total. */
function pintarCategorias(noticias, alElegir) {
  const de = (c) => (c ? noticias.filter((n) => n.categorias.includes(c)) : noticias);
  const presentes = Object.keys(CATEGORIAS).filter((c) => de(c).length);
  if (!presentes.length) return;
  const caja = $("filtros-noticias");
  const botones = ["", ...presentes].map((categoria) => {
    const nombre = categoria ? CATEGORIAS[categoria] : "Todas";
    const b = el("button", { type: "button" }, `${nombre} `, el("span", { textContent: String(de(categoria).length) }));
    b.setAttribute("aria-pressed", String(!categoria));
    b.addEventListener("click", () => {
      botones.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      const filtradas = de(categoria);
      alElegir(filtradas);
      $("cuenta-noticias").textContent = `${filtradas.length} ${filtradas.length === 1 ? "noticia" : "noticias"}`;
    });
    return b;
  });
  caja.replaceChildren(...botones);
  caja.hidden = false;
}

async function cargarNoticias() {
  const destino = $("lista-noticias");
  const avisar = (mensaje) => destino.replaceChildren(el("p", { className: "aviso", textContent: mensaje }));
  let noticias;
  try {
    noticias = prepararNoticias(await leer("data/noticias.json"));
  } catch {
    avisar("No fue posible cargar las noticias. Intenta recargar la página en unos minutos.");
    return;
  }
  if (!noticias.length) {
    avisar("Todavía no hay noticias recopiladas.");
    return;
  }
  const boton = $("mas-noticias");
  let visibles = noticias;
  let cuantas = 0;
  const mostrar = () => {
    cuantas += NOTICIAS_POR_TANDA;
    const porDia = new Map();
    for (const n of visibles.slice(0, cuantas)) {
      const iso = isoSantiago.format(n.cuando);
      if (!porDia.has(iso)) porDia.set(iso, []);
      porDia.get(iso).push(n);
    }
    destino.replaceChildren(...[...porDia].map(bloqueDia));
    boton.hidden = cuantas >= visibles.length;
  };
  boton.addEventListener("click", mostrar);
  pintarCategorias(noticias, (filtradas) => {
    visibles = filtradas;
    cuantas = 0;
    mostrar();
  });
  mostrar();
}

/* ---------- Última revisión ---------- */

function momento(valor) {
  const d = new Date(texto(valor));
  return Number.isNaN(d.getTime()) ? null : d;
}

function escribirMomento(prefijo, d) {
  $("revision").replaceChildren(
    `${prefijo}: `,
    el("time", { dateTime: d.toISOString(), textContent: `${momentoSantiago.format(d)}, ${horaSantiago.format(d)}` }),
    " (hora de Santiago).");
}

async function cargarRevision(cronologia) {
  const estado = await leer("data/estado.json").catch(() => null);
  const revisado = momento(estado?.revisado);
  if (revisado) return escribirMomento("Noticias revisadas por última vez", revisado);
  const curada = momento((await cronologia)?.actualizado);
  if (curada) return escribirMomento("Cronología actualizada", curada);
  $("revision").textContent = "No hay registro de la última revisión.";
}

const cronologia = cargarCronologia();
cargarNoticias();
cargarRevision(cronologia);
