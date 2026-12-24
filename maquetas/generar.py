#!/usr/bin/env python3
"""Arma maquetas/a.html y b.html autocontenidas con los datos de site/data/."""
import base64
import json
from pathlib import Path

AQUI = Path(__file__).resolve().parent
SITIO = AQUI.parent / "site"
SRC = AQUI / "src"


def leer(ruta):
    return ruta.read_text(encoding="utf-8")


def fuente(nombre, archivo):
    datos = base64.b64encode((SITIO / "fonts" / archivo).read_bytes()).decode()
    return (f'@font-face{{font-family:"{nombre}";font-weight:100 900;font-display:swap;'
            f'src:url(data:font/woff2;base64,{datos}) format("woff2")}}\n')


def main():
    datos = {n: json.loads(leer(SITIO / "data" / f"{n}.json"))
             for n in ("cronologia", "hitos", "graficos", "alimentos", "noticias")}
    # "<" escapado para que ningún titular pueda cerrar la etiqueta <script>.
    incrustado = json.dumps(datos, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    fuentes = ("/* Source Serif 4 y Libre Franklin, licencia SIL OFL 1.1 (ver site/fonts/). */\n"
               + fuente("Source Serif", "source-serif-4.woff2")
               + fuente("Libre Franklin", "libre-franklin.woff2"))
    for m in ("a", "b"):
        html = leer(SRC / f"{m}.html")
        piezas = {
            "/*CSS*/": fuentes + leer(SRC / "comun.css") + leer(SRC / f"{m}.css"),
            "/*JS*/": leer(SRC / "comun.js") + leer(SRC / f"{m}.js"),
            "/*DATOS*/": incrustado,
        }
        for marca, contenido in piezas.items():
            html = html.replace(marca, contenido, 1)
        (AQUI / f"{m}.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    main()
