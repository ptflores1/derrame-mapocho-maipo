# Fase 9: noticias clasificadas

Categorías: legales, científicas, salud, alimentación, internacionales. Lo que no calce queda en "otras".

- Clasificar en `scripts/actualizar_noticias.py` con reglas de palabras y de medio (sin IA), al actualizar y también
  para las noticias ya guardadas. Una noticia puede tener varias: campo `categorias` en `noticias.json`.
- "Internacionales": publicada por un medio de fuera de Chile. Agregar fuentes RSS internacionales (es y en).
- En el sitio, filtro por categoría en la sección de noticias, con conteo. Diseño según `fase-2-diseno.md`.
- Pruebas unitarias y revisión manual de una muestra por categoría.
- Archivos: `scripts/`, `tests/`, `site/data/noticias.json`, la parte de noticias de `site/`.
