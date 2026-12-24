# Derrame Mapocho–Maipo

Sitio **no oficial** con la cronología y las noticias del derrame desde la mina Los Bronces (Anglo American)
al río Mapocho, que desemboca en el Maipo.

## Cómo se actualiza
- **Noticias:** GitHub Actions (`.github/workflows/publicar.yml`) lee canales RSS cada hora con
  `scripts/actualizar_noticias.py`, guarda `site/data/noticias.json` y publica `site/`.
- **Cronología:** `site/data/cronologia.json`, editada a mano (formato en `docs/PLAN.md`).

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
