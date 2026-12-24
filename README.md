# Derrame Mapocho–Maipo

Sitio **no oficial** con la cronología y las noticias del derrame desde la mina Los Bronces (Anglo American)
al río Mapocho, que desemboca en el Maipo.

## Cómo se actualiza
- **Noticias:** GitHub Actions (`.github/workflows/publicar.yml`) lee canales RSS cada hora con
  `scripts/actualizar_noticias.py`, guarda `site/data/noticias.json` y publica `site/`.
- **Cronología:** `site/data/cronologia.json`, editada a mano (formato en `docs/PLAN.md`).
- **Portada:** seis preguntas que se despliegan (`site/js/portada.js`). Lee los JSON de `site/data/` al abrir la página.

## Cómo actualizar los textos de la portada
Lo escrito a mano está en `site/data/portada.json`: el título y, por pregunta, `respuesta` (la frase grande) y `matiz`.

1. Revisa **todas** las respuestas contra las fuentes vigentes (cronología, `alimentos.json`, `graficos.json`, `hitos.json`),
   no solo la que cambia.
2. Edita el texto y pon en `revisado` la fecha de la revisión (`AAAA-MM-DD`). La portada la muestra.
3. Valida con `python3 -m json.tool site/data/portada.json` y publica en `main`.

Las cifras de los dibujos salen solas de los otros JSON, pero las escritas dentro de `respuesta` y `matiz` (días,
veces sobre el límite, fechas) no: corrígelas a mano. Las etiquetas "se puede tomar" y "no usar" del dibujo del agua
están en `portada.js`; si cambia la indicación sanitaria, edítalas también.

## Cómo corregir un hecho
1. Edita el evento en `site/data/cronologia.json`. Todo hecho necesita al menos una fuente con URL.
2. Atribuye lo no confirmado y usa `estado`: `confirmado`, `en_investigacion` o `en_disputa`.
3. Actualiza `actualizado`, valida con `python3 -m json.tool site/data/cronologia.json` y publica en `main`.

Para quitar una noticia ajena al caso no basta borrarla de `noticias.json` (puede volver en la siguiente lectura):
ajusta el filtro del script y agrega una prueba.

## Probar en local
```
python3 -m unittest discover -s tests
python3 -m http.server -d site 8000
```

## Publicación
Requiere activar Pages: Settings > Pages > Source: GitHub Actions.
