---
name: actualizar-contenidos
description: Actualiza el contenido curado del sitio del derrame Mapocho–Maipo con todo lo ocurrido desde la última actualización (estado del río y del agua, justicia, gobierno, fiscalizadores, críticas, empresa, advertencias a la población, alimentos, medio ambiente). Úsala siempre que pidan actualizar la página, el sitio, la cronología o los datos, "poner al día", buscar novedades o noticias nuevas, o "look for updates / add the latest news", aunque no nombren la skill.
---

# Actualizar contenidos

Objetivo: que todo lo curado en `site/data/` refleje lo ocurrido desde el último corte, sin inventar nada.
Valen las reglas de `CLAUDE.md` (fuentes con URL, lenguaje neutral, atribuir lo no confirmado, no copiar texto).

## 1. Fijar el punto de partida

```
git pull --rebase origin main
python3 .claude/skills/actualizar-contenidos/scripts/revisar.py estado
```

Muestra el corte de cada archivo y los titulares recogidos desde entonces (con 12 horas de solape, porque lo publicado
cerca del corte suele quedar fuera). Si el usuario da una fecha, usa `estado --desde AAAA-MM-DDTHH:MM-03:00`.
Lee `docs/fuentes.md` para saber qué quedó sin verificar.

## 2. Buscar

`noticias.json` es la primera pista: la llena cada hora GitHub Actions, que alcanza canales que la sesión quizá no.
No la edites a mano ni la regeneres aquí: la maneja el flujo horario y produciría conflictos.
Es una pista y no basta: busca además en la web **cada tema** de esta lista, porque los titulares se concentran en lo
más ruidoso y dejan atrás mediciones, fallos y avisos sanitarios.

| Tema | Qué buscar |
|---|---|
| Estado del río y el agua | concentraciones (manganeso, cobre, pH), bocatomas de agua potable y riego, nuevos vertimientos, racionamiento, estado en el Maipo y la costa |
| Advertencias a la población | Minsal, Seremi, Achipia, SAG: qué no consumir o no hacer, alertas sanitarias, parques cerrados, levantamiento de restricciones |
| Judicial | querellas, demandas, fiscalía, imputados, tribunales, cautelares, recursos |
| Fiscalizadores | SMA, Sernageomin, SISS, DGA, Contraloría, Sernapesca: cargos, sanciones, clausuras, informes |
| Gobierno y autoridades | Presidencia, ministerios, gobernación, municipios, Congreso |
| Críticas y respuestas | quién critica qué, y qué responde el aludido |
| Empresa | comunicados, obras, paralización, compensaciones, cambios internos, revelaciones sobre su actuar |
| Efectos | fauna, flora, humedal, suelos, agricultores, comercio, protestas, economía |

Usa WebSearch (modo `extended` para noticias recientes) y abre las notas. Si `curl` o WebFetch fallan, busca el mismo
hecho en otro medio; no insistas con un sitio que rechaza la consulta. Al final, di qué no se pudo abrir.

Un resumen de búsqueda no basta para una cifra o una cita: ábrelas en la fuente. Los buscadores mezclan fechas, así que
confirma cuándo ocurrió cada cosa (fecha del hecho, no de la nota) y distingue lo anunciado de lo ya hecho.
Preferir la fuente primaria (Minsal, SMA, tribunal, comunicado de la empresa) cuando abra.

## 3. Escribir

Revisa primero qué ya está, para no duplicar. Si algo cambió (una cifra, una restricción levantada, un plazo), corrige
o complementa lo antiguo: un sitio con una advertencia vencida es peor que uno incompleto.
No registres cada declaración; entra lo que cambia lo que un lector sabe o debe hacer.

| Archivo | Qué recibe | Al tocarlo |
|---|---|---|
| `cronologia.json` | hechos (formato en `docs/PLAN.md`) | orden por fecha; la portada muestra los 3 últimos, deja al final los más importantes |
| `alimentos.json` | indicaciones y dichos sobre consumo y riego | `grupo` y `resumen` del producto deben seguir siendo ciertos; `revisado` |
| `hitos.json` | `hitos` (carril `vertido`, `estado` o `justicia`), `periodos` de vertido, `criticas`, `respuestas`, `antecedentes` | campo `medida` y `responde` solo en actuaciones del Estado o la justicia; `actualizado` |
| `graficos.json` | mediciones en `posteriores` y `serie`, `tramos`, `volumen` | agrega al final de `posteriores` (la portada los elige por posición); `actualizado`; no mezcles puntos, medidas ni normas distintas |
| `portada.json` | respuestas grandes de la portada | revisa las seis, no solo la que cambió (ver `README.md`); `revisado` |

Pon la fecha de corte solo en los archivos que efectivamente revisaste.

Hay texto fijo fuera de los JSON que envejece. Revísalo cuando corresponda: el alcance de la serie en `site/js/portada.js`
("termina el 20 de diciembre"), las etiquetas del agua en el mismo archivo, `SEGUNDO` en `site/js/linea.js` y las
notas de los `site/*.html`.

## 4. Comprobar

```
python3 .claude/skills/actualizar-contenidos/scripts/revisar.py validar
python3 -m unittest discover -s tests
python3 -m http.server -d site 8000
```

Con el servidor arriba, abre la portada, `alimentos.html` y `linea-de-tiempo.html` con Playwright: sin errores de
consola y con las entradas nuevas presentes (usa `textContent`, porque hay secciones plegadas). Después detén el servidor.

## 5. Cerrar

- Anota en `docs/fuentes.md`, con fecha, lo agregado, las contradicciones y lo que no se pudo abrir.
- Commit pequeño. Publicar es hacer push a `main` (dispara el despliegue). Si la sesión exige otra rama, súbelo ahí y
  pregunta antes de pasarlo a `main`.
- Informa en el idioma del usuario: qué se agregó por tema, qué temas no tuvieron novedades, qué conviene que una
  persona revise (p. ej. información filtrada o de una sola fuente) y si ya está publicado.
