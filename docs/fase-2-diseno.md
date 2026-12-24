# Fase 2: diseño e interfaz

Página moderna, limpia y clara que **no parezca hecha por una IA**. Referencia: un especial de un diario serio.

## Obligatorio
- Solo modo claro. Fondo blanco o gris muy neutro, texto casi negro y **un** color de acento apagado, usado con moderación.
- Jerarquía por tipografía, espacio y líneas finas. Una familia serif para titulares y una sans con carácter para el resto,
  alojadas en `site/fonts/` (licencia abierta).
- Alineación a la izquierda; la fecha en una columna propia en la cronología.
- Primero lo esencial: qué pasó, estado actual y hora de la última revisión.

## Prohibido
Neón, modo oscuro, degradados, morados e índigos, vidrio esmerilado, brillos, sombras grandes, grillas de tarjetas redondeadas,
píldoras de colores, emojis, iconos decorativos, héroe centrado, Inter/Roboto/Space Grotesk, fondo crema con terracota,
numeración "01 / 02 / 03", etiquetas en mayúsculas sobre cada sección, animaciones al hacer scroll, textos de relleno o de marketing.

## Funcional
- Secciones: resumen, cronología (filtro por tipo), noticias (agrupadas por día), "sobre este sitio" (no oficial, cómo se actualiza).
- Lee los JSON de `data/`. Si faltan o están vacíos, muestra un mensaje claro y no se rompe.
- Insertar datos con `textContent` / `createElement`, nunca `innerHTML`. Aceptar solo enlaces `http(s)`.
- Fechas en hora de Santiago. Funciona en 360 px y en escritorio. Contraste AA y navegable con teclado.
- Revisar con capturas de Playwright (móvil y escritorio) y corregir lo que se vea genérico. Para probar, usar datos de ejemplo
  fuera del repo; no publicar datos ficticios.
