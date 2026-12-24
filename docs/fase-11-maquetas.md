# Fase 11: maquetas para hacer el sitio más fácil de digerir (rama `maquetas`, NO publicar)

El dueño siente que hay mucho texto y todo se muestra de una vez. Quiere más elementos gráficos y que el detalle se
revele de a poco (desplegables u otra interacción). Quiere ver un par de maquetas antes de decidir.

Dos maquetas realmente distintas en estructura, no solo en estilo:
- **A. Resumen por preguntas:** primera pantalla con el estado en pocas cifras y dibujos (¿puedo tomar el agua?,
  ¿qué puedo comer?, ¿qué tan grave fue?, ¿qué está haciendo el Estado?); cada una se despliega.
- **B. El río como guía:** un esquema gráfico del río y/o del tiempo como navegación; al tocar un tramo o una fecha
  aparece su detalle.

Cada una debe mostrar la portada completa: estado, cifras y gráficos, alimentos, línea de tiempo y noticias.
- Datos reales de `site/data/`. No inventar cifras ni simplificar quitando advertencias esenciales (fecha, fuente,
  quién midió, riego vs. agua potable, "no oficial").
- Un solo archivo HTML autocontenido por maqueta (`maquetas/a.html`, `maquetas/b.html`), con CSS, JS, datos y fuentes
  incrustados. Funciona sin servidor, con teclado y en 360 px.
- Capturas por maqueta: móvil y escritorio, cerrada y con un detalle abierto (`maquetas/capturas/`).
- Respetar las prohibiciones de `fase-2-diseno.md` (nada que parezca hecho por IA).
