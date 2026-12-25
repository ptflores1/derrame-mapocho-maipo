#!/usr/bin/env python3
"""estado: cortes y titulares nuevos. validar: consistencia de site/data."""
import argparse
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

DATOS = Path(__file__).resolve().parents[4] / "site" / "data"
CHILE = timezone(timedelta(hours=-3))
CURADOS = ("cronologia", "hitos", "alimentos", "graficos", "portada")
LISTAS = {"cronologia": ["eventos"], "hitos": ["hitos", "criticas", "respuestas", "antecedentes"]}


def leer(nombre):
    return json.loads((DATOS / f"{nombre}.json").read_text(encoding="utf-8"))


def momento(texto):
    d = datetime.fromisoformat(texto.replace("Z", "+00:00"))
    return d if d.tzinfo else d.replace(tzinfo=CHILE)


def estado(desde):
    for n in CURADOS:
        d = leer(n)
        print(f"{n:11} {d.get('actualizado') or d.get('revisado')}")
    corte = momento(desde) if desde else momento(leer("cronologia")["actualizado"]) - timedelta(hours=12)
    nuevas = [x for x in leer("noticias")["noticias"] if momento(x["publicado"]) >= corte]
    print(f"\n{len(nuevas)} titulares desde {corte.isoformat()}\n")
    for x in reversed(nuevas):
        url = "" if "news.google.com" in x["url"] else f" | {x['url']}"  # los de Google News no sirven para abrir
        print(f"{momento(x['publicado']).astimezone(CHILE):%d-%m %H:%M} | {x['medio']} | {x['titulo']}{url}")


def fuentes_de(objeto):
    """Recorre el JSON y entrega cada lista 'fuentes'."""
    if isinstance(objeto, dict):
        if "fuentes" in objeto:
            yield objeto.get("id") or objeto.get("nombre") or objeto.get("quien"), objeto["fuentes"]
        objeto = list(objeto.values())
    if isinstance(objeto, list):
        for valor in objeto:
            yield from fuentes_de(valor)


def validar():
    errores = []
    for n in CURADOS:
        try:
            d = leer(n)
        except ValueError as e:
            errores.append(f"{n}: JSON inválido ({e})")
            continue
        for quien, fuentes in fuentes_de(d):
            if not fuentes or any(not f.get("url", "").startswith("http") or not f.get("medio") for f in fuentes):
                errores.append(f"{n}: fuentes incompletas en {quien}")
        for clave in LISTAS.get(n, []):
            ids = [x["id"] for x in d[clave]]
            errores += [f"{n}: id repetido {i}" for i in sorted(set(ids)) if ids.count(i) > 1]
            fechas = [x["fecha"] for x in d[clave]]
            if n == "cronologia" and fechas != sorted(fechas):
                errores.append(f"{n}: {clave} fuera de orden")
    print("\n".join(errores) or "sin errores")
    return 1 if errores else 0


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("accion", choices=["estado", "validar"])
    p.add_argument("--desde", help="fecha y hora ISO")
    a = p.parse_args()
    sys.exit(validar() if a.accion == "validar" else estado(a.desde))
