# Fase 8: concentraciones en el tiempo

Gráfico con tiempo en el eje X y concentración (mg/L) en el eje Y, dentro de "En cifras".

- Buscar mediciones repetidas en un mismo punto y por una misma fuente (SISS, Aguas Andinas, SMA, DGA,
  estudios de Lo Barnechea, universidades). Manganeso primero; otros metales si hay datos.
- Unir con línea solo mediciones comparables. No interpolar ni mezclar puntos, laboratorios o límites de normas
  distintas. Separación real entre fechas en el eje X y huecos visibles.
- Mostrar el umbral que corresponda (0,6 mg/L captación de agua potable; NCh 1333 riego).
- Si no hay al menos 4 fechas comparables, no forzarlo: publicar lo que sí se sostenga (p. ej. comparación de dos
  fechas en los mismos puntos) o nada, y explicar qué falta y quién tiene los datos.
- Datos en `site/data/graficos.json` con fuente por punto. Usar la skill `dataviz` y respetar `fase-2-diseno.md`.
  No tocar la línea de tiempo (otra sesión).
