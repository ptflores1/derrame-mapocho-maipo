#!/usr/bin/env python3
"""Actualiza site/data/noticias.json desde RSS. Solo biblioteca estándar.

De cada noticia se guardan titular, medio, fecha y enlace; nada del texto.
"""
import hashlib
import html
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

DATOS = Path(__file__).resolve().parent.parent / "site" / "data"
DESDE = datetime(2026, 11, 25, 3, 0, tzinfo=timezone.utc)  # 00:00 en Chile
MAXIMO_BYTES = 5_000_000


def _google(consulta):
    parametros = urllib.parse.urlencode(
        {"q": consulta + " after:2026-11-24", "hl": "es-419", "gl": "CL", "ceid": "CL:es-419"})
    return "https://news.google.com/rss/search?" + parametros


def _google_exterior(consulta, idioma, pais, edicion):
    parametros = urllib.parse.urlencode(
        {"q": consulta + " after:2026-11-24", "hl": idioma, "gl": pais, "ceid": f"{pais}:{edicion}"})
    return "https://news.google.com/rss/search?" + parametros


# (nombre, url). En Google News el medio viene en cada entrada.
FUENTES = [
    (None, _google('"Los Bronces"')),
    (None, _google('Mapocho (derrame OR relaves OR contaminación OR minera)')),
    (None, _google('Maipo (derrame OR relaves OR contaminación OR minera)')),
    (None, _google('"Anglo American" (derrame OR Mapocho OR Maipo OR relaves)')),
    ("Cooperativa.cl", "https://www.cooperativa.cl/noticias/site/tax/port/all/rss____1.xml"),
    ("La Tercera", "https://www.latercera.com/arc/outboundfeeds/rss/?outputType=xml"),
    ("CIPER Chile", "https://www.ciperchile.cl/feed/"),
    ("The Clinic", "https://www.theclinic.cl/feed/"),
    ("Diario y Radio Universidad de Chile", "https://radio.uchile.cl/feed/"),
    # Cobertura de fuera de Chile, en español y en inglés.
    (None, _google_exterior('Mapocho (derrame OR contaminación OR minera)', "es-419", "AR", "es-419")),
    (None, _google_exterior('"Anglo American" Chile (derrame OR contaminación OR Mapocho)', "es", "ES", "es")),
    (None, _google_exterior('"Anglo American" Chile (spill OR river OR water OR "Los Bronces")', "en-US", "US", "en")),
    (None, _google_exterior('Mapocho (spill OR contamination OR pollution OR mine)', "en-GB", "GB", "en")),
    ("Mongabay", "https://es.mongabay.com/feed/"),
    ("Mongabay", "https://news.mongabay.com/feed/"),
    ("BBC", "https://feeds.bbci.co.uk/mundo/rss.xml"),
    ("The Guardian", "https://www.theguardian.com/world/chile/rss"),
]

# Redes sociales que Google News entrega como si fueran medios.
NO_SON_MEDIOS = {"instagram", "facebook", "tiktok", "x.com"}

# Patrones sobre texto en minúsculas y sin tildes.
LUGAR = re.compile(r"\b(mapocho|maipo)\b")
EMPRESA = re.compile(r"\b(los bronces|anglo american)\b")
CASO = re.compile(
    r"\b(derram\w*|relaves?\w*|contamina\w*|turbi\w*|verti\w*|filtracion\w*|fuga|rotura|"
    r"sulfatos?|metales|sernageomin|sma|superintendencia del medio ambiente|"
    r"agua potable|calidad del agua|querella|formulacion de cargos|concentrado de cobre|"
    r"spill\w*|pollut\w*|tailings|toxic\w*|leak\w*)\b")
# Con la empresa nombrada bastan términos más amplios.
CASO_EMPRESA = re.compile(
    r"\b(aguas?|rios?|incidente|emergencia|ducto|sancion\w*|denuncia\w*|medio ambient\w*)\b")
# En inglés esos términos solo cuentan si además se habla de Chile: la empresa opera en otros países.
CASO_INGLES = re.compile(r"\b(water|rivers?|environment\w*|lawsuit|sues?|sued|fined?|shut\w*|halt\w*|suspend\w*)\b")
CHILE = re.compile(r"\b(chile\w*|santiago|los bronces|mapocho|maipo)\b")


def normalizar(texto):
    sin_tildes = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"\s+", " ", sin_tildes.lower()).strip()


# "Maipo" y "Mapocho" también nombran comunas, calles, estaciones y viñas.
OTRO_LUGAR = re.compile(
    r"\b(cajon del maipo|valle del maipo|provincia (de |del )?maipo|estacion mapocho|"
    r"centro cultural (estacion )?mapocho|calle mapocho|avenida mapocho)\b")


def es_relevante(titulo, resumen=""):
    texto = normalizar(titulo + " " + resumen)
    empresa = EMPRESA.search(texto)
    if empresa:
        return bool(CASO.search(texto) or CASO_EMPRESA.search(texto)
                    or (CHILE.search(texto) and CASO_INGLES.search(texto)))
    texto = OTRO_LUGAR.sub(" ", texto)
    return bool(LUGAR.search(texto) and CASO.search(texto))



# Categorías según palabras del titular (sin tildes y en minúsculas).
TEMAS = {
    "legales": re.compile(
        r"\b(querell\w*|demandas?(?! de (verdura|hortaliza|lechuga|fruta|agua))|demando|tribunal\w*|justicia|judicial\w*|"
        r"juridic\w*|corte (admite|declar\w*|de apelaciones|suprema)|fiscal(ia)?|imputad\w*|delit\w*|penal(es)?|"
        r"penalmente|denuncia (ante|a (dos )?ejecutivos)|multa\w*|sancion\w*|clausur\w*|cautelar\w*|recurso de proteccion|denuncia (penal|contra)|"
        r"(tercera|nueva|presenta) denuncia|cde|abogad\w*|ley(es)?|formulacion de cargos|dolo|"
        r"lawsuit|sues?|sued|court|prosecut\w*|legal|charges|criminal|complaint|defendant|testif\w*|"
        r"orders?|ordered|fined?|sanctions?)\b"),
    "cientificas": re.compile(
        r"\b(cientific\w*|ciencia|academic\w*|investigador\w*|expert[oa]s?(?! de anglo)|estudios?|"
        r"muestr(a|as|eos?)|biolog\w*|geolog\w*|hidrogeolog\w*|ecosistema\w*|redes troficas|"
        r"scientists?|researchers?|study|experts?|samples?)\b"),
    "salud": re.compile(
        r"\b(salud|sanitari[oa]s?|minsal|seremi|colmed|colegio medico|medic[oa]s?|enfermedad\w*|"
        r"hepatic\w*|renal|neurologic\w*|ocular|agua potable|agua embotellada|health\w*|"
        r"drinking water|tap water)\b"),
    "alimentacion": re.compile(
        r"\b(lechugas?|verduras?|hortalizas?|frutas?|alimentos?|alimentari[oa]|ferias? libres?|feriantes|"
        r"ferias|agricol\w*|agricultur\w*|agro|cultivos?|riego|regad[oa]s?|cosechas?|pesca|mariscos?|"
        r"food|lettuce|vegetables?|crops?|farm\w*|irrigat\w*)\b"),
}
NOMBRES_CATEGORIAS = [*TEMAS, "internacionales", "otras"]

# Medios de ciencia o universidades: sus notas cuentan como científicas.
MEDIOS_CIENTIFICOS = re.compile(r"\b(ciencia|universidad de (o'higgins|valparaiso|concepcion)|catolica de chile)\b")

# Medios de fuera de Chile (nombre normalizado, completo).
MEDIOS_EXTRANJEROS = {
    "afp", "agencia efe", "al jazeera", "ambito", "ambito financiero", "ap news", "associated press",
    "bbc", "bbc news", "bbc news mundo", "bloomberg", "bloomberg linea", "bloomberg.com", "clarin",
    "cnn", "cnn en espanol", "deutsche welle", "diario el sol mendoza", "diario las americas", "dw",
    "dw.com", "efe", "efe - agencia de noticias", "efeverde", "el comercio", "el confidencial",
    "el economista", "el mundo", "el nacional", "el pais", "el tiempo", "el universal", "euronews",
    "europa press", "financial times", "forbes", "france 24", "gestion", "independent en espanol",
    "infobae", "la jornada", "la nacion argentina", "la republica", "la vanguardia", "los andes",
    "mdz online", "mining technology", "mining weekly", "mining.com", "mongabay",
    "noticias ambientales", "perfil", "reuters", "rfi", "rt", "rt en espanol", "s&p global", "swissinfo",
    "swissinfo.ch", "telemundo", "telesur", "the guardian", "the independent", "the new york times",
    "the wall street journal", "the washington post", "univision", "voz de america", "yahoo finance",
    "afp.com", "agencia noticias argentinas", "ansa latina", "antigua news", "asktraders.com",
    "bae negocios", "bnamericas", "business and human rights centre", "cambio colombia", "clarin.com",
    "demerara waves", "diario 13 san juan", "diario epoca corrientes", "diario huarpe", "diario panorama",
    "dukagjini.com", "el nuevo diario", "el patagonico", "free malaysia today", "goa chronicle",
    "gurufocus", "intellinews", "la izquierda diario", "la prensa panama", "latin times", "magzter",
    "marketscreener.com", "mercopress", "miningmx", "minutouno", "moncloa.com", "mundiario", "naiz:",
    "nasdaq", "news24", "newsbreak: local news & alerts", "newsghana",
    "nodal - noticias de america latina y el caribe", "ntd news", "politica argentina",
    "proactive financial news", "resumen latinoamericano -", "salta mining", "seeking alpha",
    "shanghai metals market", "startup fortune", "taylorville daily news", "tech times", "telesur english",
    "the edge singapore", "the northern miner", "tradingview", "upi", "wsj", "yahoo",
}
# Dominios nacionales de otros países.
PAISES = {"ar", "au", "bo", "br", "ca", "co", "cr", "cu", "de", "ec", "es", "fr", "gt", "it", "mx",
          "pe", "py", "uk", "us", "uy", "ve"}


def es_de_otro_pais(sitio):
    return sitio.rsplit(".", 1)[-1] in PAISES


def es_internacional(noticia):
    if normalizar(noticia["medio"]) in MEDIOS_EXTRANJEROS:
        return True
    sitios = (noticia.get("sitio"), urllib.parse.urlsplit(noticia["url"]).hostname)
    return any(sitio and es_de_otro_pais(sitio) for sitio in sitios)


def clasificar(noticia):
    titulo = normalizar(noticia["titulo"])
    categorias = [nombre for nombre, patron in TEMAS.items()
                  if patron.search(titulo)
                  or (nombre == "cientificas" and MEDIOS_CIENTIFICOS.search(normalizar(noticia["medio"])))]
    if es_internacional(noticia):
        categorias.append("internacionales")
    return categorias or ["otras"]


def limpiar(texto):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", texto or ""))).strip()


def limpiar_url(url):
    partes = urllib.parse.urlsplit(url.strip())
    if partes.scheme not in ("http", "https") or not partes.netloc:
        return None
    consulta = [(k, v) for k, v in urllib.parse.parse_qsl(partes.query, keep_blank_values=True)
                if not k.startswith("utm_") and k not in ("fbclid", "gclid", "oc")]
    return urllib.parse.urlunsplit(
        (partes.scheme, partes.netloc, partes.path, urllib.parse.urlencode(consulta), ""))


def leer_fecha(texto):
    try:
        fecha = parsedate_to_datetime(texto.strip())
    except (AttributeError, TypeError, ValueError, IndexError):
        return None
    if fecha.tzinfo is None:
        fecha = fecha.replace(tzinfo=timezone.utc)
    return fecha.astimezone(timezone.utc)


def leer_rss(contenido, medio_fijo=None):
    """Devuelve las noticias relevantes de un RSS. Lanza ValueError si no es RSS."""
    raiz = ET.fromstring(contenido)
    if raiz.tag != "rss":
        raise ValueError("la respuesta no es RSS")
    noticias = []
    for item in raiz.iter("item"):
        titulo = limpiar(item.findtext("title"))
        medio = medio_fijo or limpiar(item.findtext("source"))
        url = limpiar_url(item.findtext("link") or "")
        fecha = leer_fecha(item.findtext("pubDate"))
        if not (titulo and medio and url and fecha) or fecha < DESDE:
            continue
        resumen = ""
        if medio_fijo:
            resumen = limpiar(item.findtext("description"))
        else:
            # Google News agrega " - Medio" al titular; su resumen repite otros titulares.
            titulo = titulo.removesuffix(" - " + medio)
        if not (es_publicable({"titulo": titulo, "medio": medio}) and es_relevante(titulo, resumen)):
            continue
        noticia = {
            "id": hashlib.sha1(url.encode()).hexdigest()[:16],
            "titulo": titulo,
            "medio": medio,
            "url": url,
            "publicado": fecha.strftime("%Y-%m-%dT%H:%M:%SZ"),
        }
        # Google News indica la portada del medio; su dominio ayuda a saber de qué país es.
        origen = item.find("source")
        if not medio_fijo and origen is not None:
            sitio = urllib.parse.urlsplit(origen.get("url", "")).hostname
            if sitio and es_de_otro_pais(sitio):
                noticia["sitio"] = sitio
        noticias.append(noticia)
    return noticias


def es_publicable(noticia):
    # Un titular sin espacios es la dirección de la página (slug), no un titular.
    return noticia["medio"].lower() not in NO_SON_MEDIOS and " " in noticia["titulo"]


def clave_titulo(noticia):
    titulo = re.sub(r"[^a-z0-9]", "", normalizar(noticia["titulo"]))
    if len(titulo) >= 40:
        return titulo
    # Un titular corto puede repetirse entre medios sin ser la misma noticia.
    return normalizar(noticia["medio"]) + "|" + titulo


def es_de_google(noticia):
    return urllib.parse.urlsplit(noticia["url"]).netloc == "news.google.com"


def combinar(historial, nuevas):
    """Une sin duplicados. Lo ya publicado se conserva; un enlace directo reemplaza al de Google."""
    por_titulo = {}
    ids = set()
    for noticia in historial + nuevas:
        if not es_publicable(noticia):
            continue
        clave = clave_titulo(noticia)
        anterior = por_titulo.get(clave)
        if anterior and "sitio" not in anterior and "sitio" in noticia and anterior["medio"] == noticia["medio"]:
            por_titulo[clave] = anterior = {**anterior, "sitio": noticia["sitio"]}
        if anterior is None:
            if noticia["id"] in ids:
                continue
        elif not (es_de_google(anterior) and not es_de_google(noticia)):
            continue
        por_titulo[clave] = noticia
        ids.add(noticia["id"])
    return sorted(por_titulo.values(), key=lambda n: (n["publicado"], n["id"]), reverse=True)


def descargar(url):
    pedido = urllib.request.Request(
        url, headers={"User-Agent": "Mozilla/5.0 (compatible; lector-rss)"})
    with urllib.request.urlopen(pedido, timeout=30) as respuesta:
        contenido = respuesta.read(MAXIMO_BYTES + 1)
    if len(contenido) > MAXIMO_BYTES:
        raise ValueError("respuesta demasiado grande")
    return contenido


def escribir_json(ruta, datos):
    temporal = ruta.with_suffix(".tmp")
    temporal.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    temporal.replace(ruta)


def actualizar(fuentes=FUENTES, datos=DATOS, obtener=descargar, ahora=None):
    ruta = datos / "noticias.json"
    # Si el historial está dañado se aborta: es preferible a perderlo.
    historial = json.loads(ruta.read_text(encoding="utf-8"))["noticias"] if ruta.exists() else []
    nuevas, leidas = [], 0
    for nombre, url in fuentes:
        try:
            encontradas = leer_rss(obtener(url), nombre)
        except Exception as error:  # una fuente caída no detiene el resto
            print(f"FALLA {nombre or 'Google News'} <{url}>: {error}", file=sys.stderr)
            continue
        leidas += 1
        nuevas += encontradas
        print(f"ok {nombre or 'Google News'}: {len(encontradas)} relevantes <{url}>")
    if not leidas:
        print("Fallaron todas las fuentes; se conservan los datos.", file=sys.stderr)
        return 1

    datos.mkdir(parents=True, exist_ok=True)
    # Se clasifica todo, también lo ya guardado, por si cambiaron las reglas.
    noticias = [{**n, "categorias": clasificar(n)} for n in combinar(historial, nuevas)]
    if noticias != historial or not ruta.exists():
        escribir_json(ruta, {"noticias": noticias})
    ahora = ahora or datetime.now(timezone.utc)
    escribir_json(datos / "estado.json", {"revisado": ahora.strftime("%Y-%m-%dT%H:%M:%SZ")})
    print(f"{len(noticias)} noticias en total ({leidas}/{len(fuentes)} fuentes leídas)")
    return 0


if __name__ == "__main__":
    sys.exit(actualizar())
