"use strict";

const CARRILES = { vertido: "Vertidos", estado: "Estado y fiscalizadores", justicia: "Justicia y control" };
const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...hijos) {
  const nodo = document.createElement(tag);
  Object.assign(nodo, props);
  nodo.append(...hijos.filter(Boolean));
  return nodo;
}

const texto = (v) => (typeof v === "string" ? v.trim() : "");
const lista = (v) => (Array.isArray(v) ? v : []);

function urlSegura(valor) {
  try {
    const u = new URL(texto(valor));
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

function dia(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto(fecha))) return null;
  const d = new Date(`${fecha}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

const corta = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", timeZone: "UTC" });
const larga = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const DIA_MS = 86400000;
const dias = (n) => (n === 1 ? "1 día" : `${n} días`);

function fuentes(item) {
  const validas = lista(item.fuentes).map((f) => ({ ...f, url: urlSegura(f?.url) })).filter((f) => f.url);
  if (!validas.length) return null;
  const p = el("p", { className: "meta" }, validas.length > 1 ? "Fuentes: " : "Fuente: ");
  validas.forEach((f, i) => {
    const a = el("a", { href: f.url, textContent: texto(f.medio) || new URL(f.url).hostname, rel: "noopener noreferrer" });
    if (texto(f.titulo)) {
      a.title = f.titulo;
      a.setAttribute("aria-label", `${a.textContent}: ${f.titulo}`);
    }
    p.append(i ? ", " : "", a);
  });
  return p;
}

const fechaEl = (fecha, formato = larga) => el("time", { dateTime: fecha, textContent: formato.format(dia(fecha)) });

function fila(item, numero, extra) {
  const cabeza = el("p", { className: "fecha" },
    texto(item.fecha_texto) ? el("span", { className: "dia-texto", textContent: item.fecha_texto }) : fechaEl(item.fecha),
    numero !== null && el("span", { textContent: `día ${numero}` }));
  return el("li", { className: `fila ${item.carril ?? ""}`, id: item.id ?? "" },
    cabeza,
    el("div", {},
      extra && el("p", { className: "rotulo", textContent: extra }),
      el("h3", { textContent: texto(item.titulo) }),
      el("p", { className: "descripcion", textContent: texto(item.descripcion) }),
      fuentes(item)));
}

/* ---------- Mapa del mes: una columna por día, un carril por tipo ---------- */

function pintarMapa(datos, inicio, total, numero) {
  const hitos = lista(datos.hitos);
  const lectura = el("p", { className: "lectura", textContent: "Barras: días con vertidos informados. Cuadros: actuaciones. Las rayas son días con filtraciones intermitentes." });
  lectura.setAttribute("aria-live", "polite");

  const marca = (col, ancho, clase, detalle, destino) => {
    const a = el("a", { className: `marca ${clase}`, href: `#${destino}`, title: detalle });
    a.setAttribute("aria-label", detalle);
    a.style.gridColumn = `${col + 1} / span ${ancho}`;
    const mostrar = () => { lectura.textContent = detalle; };
    a.addEventListener("pointerenter", mostrar);
    a.addEventListener("focus", mostrar);
    a.addEventListener("click", mostrar);
    return a;
  };

  const carriles = Object.entries(CARRILES).map(([clave, nombre]) => {
    let marcas;
    if (clave === "vertido") {
      marcas = lista(datos.periodos).map((p) => marca(numero(p.desde), numero(p.hasta) - numero(p.desde) + 1,
        p.intermitente ? "intermitente" : "vertido", p.detalle, p.hito));
    } else {
      const porDia = new Map();
      for (const h of hitos.filter((h) => h.carril === clave)) {
        if (!porDia.has(h.fecha)) porDia.set(h.fecha, []);
        porDia.get(h.fecha).push(h);
      }
      marcas = [...porDia].map(([fecha, hs]) => marca(numero(fecha), 1, clave,
        `${corta.format(dia(fecha))} (día ${numero(fecha)}): ${hs.map((h) => h.titulo).join("; ")}`, hs[0].id));
    }
    return el("div", { className: "carril" },
      el("p", { className: "carril-nombre", textContent: nombre }),
      el("div", { className: "pista" }, ...marcas));
  });

  const ejes = el("div", { className: "pista eje", ariaHidden: "true" },
    ...[0, 7, 14, 21, total - 1].map((n) => {
      const s = el("span", { textContent: corta.format(new Date(inicio.getTime() + n * DIA_MS)) });
      if (n === total - 1) { s.style.gridColumn = `${total - 4} / ${total + 1}`; s.className = "fin"; }
      else s.style.gridColumn = `${n + 1} / span 5`;
      s.style.gridRow = "1";
      return s;
    }));

  const caja = el("div", { className: "mapa" }, ...carriles, ejes);
  caja.style.setProperty("--dias", total);
  $("mapa").replaceChildren(caja, lectura);
}

/* ---------- Plazos ---------- */

const SEGUNDO = "2026-12-19";

function pintarPlazos(datos, numero) {
  const medidas = lista(datos.hitos).filter((h) => texto(h.medida));
  const max = Math.max(1, ...medidas.map((h) => numero(h.fecha)));
  $("plazos").replaceChildren(el("ol", { className: "plazos" }, ...medidas.map((h) => {
    const n = numero(h.fecha);
    const desde19 = h.responde === SEGUNDO ? n - numero(SEGUNDO) : null;
    const barra = el("span", { className: "barra", ariaHidden: "true" });
    barra.style.width = `${(n / max) * 100}%`;
    return el("li", {},
      el("p", { className: "plazo-texto" },
        el("a", { href: `#${h.id}`, textContent: h.medida }),
        el("span", { className: "plazo-dias" }, el("strong", { textContent: dias(n) }), ", ", fechaEl(h.fecha, corta))),
      desde19 !== null && el("p", { className: "meta", textContent: desde19 ? `${dias(desde19)} desde el derrame del 19 de diciembre` : "El mismo día del derrame del 19 de diciembre" }),
      el("div", { className: "riel" }, barra));
  })));
}

/* ---------- Carga ---------- */

function avisar(mensaje) {
  for (const id of ["mapa", "plazos", "antes", "hitos", "criticas", "respuestas"]) {
    $(id).replaceChildren(el("p", { className: "aviso", textContent: mensaje }));
  }
}

async function cargar() {
  let datos;
  try {
    const r = await fetch("data/hitos.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    datos = await r.json();
  } catch {
    avisar("No fue posible cargar la línea de tiempo. Intenta recargar la página en unos minutos.");
    return;
  }
  const inicio = dia(datos?.inicio);
  const hitos = lista(datos?.hitos).filter((h) => dia(h?.fecha) && texto(h?.titulo));
  if (!inicio || !hitos.length) {
    avisar("La línea de tiempo aún no tiene hitos publicados.");
    return;
  }
  datos.hitos = hitos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  const numero = (fecha) => Math.round((dia(fecha) - inicio) / DIA_MS);
  const total = numero(hitos[hitos.length - 1].fecha) + 1;

  const corte = dia(texto(datos.actualizado).slice(0, 10));
  if (corte) $("actualizado").textContent = `Datos al ${larga.format(corte)}.`;

  pintarMapa(datos, inicio, total, numero);
  pintarPlazos(datos, numero);
  $("antes").replaceChildren(el("ol", {}, ...lista(datos.antecedentes).map((a) => fila(a, null, a.administracion))));
  $("hitos").replaceChildren(el("ol", {}, ...datos.hitos.map((h) => fila(h, numero(h.fecha), CARRILES[h.carril]))));
  for (const clave of ["criticas", "respuestas"]) {
    $(clave).replaceChildren(el("ol", {}, ...lista(datos[clave]).map((c) => fila(c, null, c.quien))));
  }
}

cargar();
