"use strict";

const GRUPOS = {
  no: "No consumir o no comprar",
  si: "Se puede, según la autoridad",
  reparos: "Con reparos o sin acuerdo",
  sin: "Sin información",
};

const $ = (id) => document.getElementById(id);
const texto = (v) => (typeof v === "string" ? v.trim() : "");
const lista = (v) => (Array.isArray(v) ? v : []);

function el(tag, props = {}, ...hijos) {
  const nodo = document.createElement(tag);
  Object.assign(nodo, props);
  nodo.append(...hijos.filter(Boolean));
  return nodo;
}

function urlSegura(valor) {
  try {
    const u = new URL(texto(valor));
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

const formato = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", timeZone: "UTC" });

function fecha(valor) {
  const d = new Date(`${texto(valor).slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? "" : formato.format(d);
}

/* Un dicho sin quién, fecha o enlace válido no se muestra. */
function dicho(d) {
  const fuentes = lista(d?.fuentes).map((f) => ({ url: urlSegura(f?.url), medio: texto(f?.medio), titulo: texto(f?.titulo) })).filter((f) => f.url);
  if (!texto(d?.quien) || !texto(d?.texto) || !fecha(d?.fecha) || !fuentes.length) return null;
  const meta = el("p", { className: "meta" }, fuentes.length > 1 ? "Fuentes: " : "Fuente: ");
  fuentes.forEach((f, i) => {
    const a = el("a", { href: f.url, textContent: f.medio || new URL(f.url).hostname, title: f.titulo, rel: "noopener noreferrer" });
    meta.append(i ? ", " : "", a);
  });
  return el("li", { className: "fila" },
    el("p", { className: "fecha" }, el("time", { dateTime: d.fecha, textContent: fecha(d.fecha) })),
    el("div", {},
      el("h4", { textContent: texto(d.quien) }),
      el("p", { className: "descripcion", textContent: texto(d.texto) }),
      texto(d.zona) && el("p", { className: "meta", textContent: `Zona: ${texto(d.zona)}` }),
      meta));
}

function pintar(datos) {
  const productos = lista(datos?.productos).filter((p) => texto(p?.id) && texto(p?.nombre) && Object.hasOwn(GRUPOS, p?.grupo));
  if (!productos.length) throw new Error("sin productos");
  const grupos = Object.keys(GRUPOS).map((g) => [g, productos.filter((p) => p.grupo === g)]).filter(([, ps]) => ps.length);

  $("indice").replaceChildren(...grupos.map(([g, ps]) => el("div", { className: `indice ${g}` },
    el("h3", { textContent: GRUPOS[g] }),
    el("ul", {}, ...ps.map((p) => el("li", {},
      el("a", { href: `#${p.id}`, textContent: p.nombre }),
      el("p", { textContent: texto(p.resumen) })))))));

  $("detalle").replaceChildren(...grupos.flatMap(([, ps]) => ps).map((p) => {
    const dichos = lista(p.dichos).map(dicho).filter(Boolean);
    return el("article", { id: p.id, className: "producto" },
      el("h3", { textContent: p.nombre }),
      el("p", { textContent: texto(p.resumen) }),
      dichos.length ? el("ol", {}, ...dichos) : null);
  }));

  $("general").replaceChildren(el("ol", {}, ...lista(datos.general).map(dicho).filter(Boolean)));

  const revisado = fecha(datos.revisado);
  if (revisado) $("revisado").textContent = `Revisado el ${revisado} de ${texto(datos.revisado).slice(0, 4)}.`;
  /* El contenido llega después de cargar la página: hay que volver a saltar al ancla. */
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

fetch("data/alimentos.json", { cache: "no-cache" })
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
  .then(pintar)
  .catch(() => {
    $("indice").replaceChildren(el("p", { className: "aviso", textContent: "No fue posible cargar la información. Revisa las indicaciones del Ministerio de Salud o intenta recargar la página." }));
  });
