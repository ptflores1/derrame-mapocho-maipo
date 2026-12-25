# Plan de implementación

## Objetivo
Página pública que muestra la cronología del caso y las noticias nuevas, actualizada cada hora.

## Arquitectura
- `site/`: lo único que se publica en GitHub Pages. Rutas siempre relativas (el sitio vive en `/derrame-mapocho-maipo/`).
- Noticias: automáticas. GitHub Actions ejecuta cada hora `scripts/actualizar_noticias.py`, que lee RSS y publica. Sin IA ni claves.
- Cronología: curada en `site/data/cronologia.json`, con fuentes. No se genera automáticamente para no publicar hechos sin revisar.

## Contrato de datos

`site/data/cronologia.json`
```json
{
  "actualizado": "2026-12-24T12:00:00-03:00",
  "eventos": [{
    "id": "2026-11-25-primera-descarga",
    "fecha": "2026-11-25",
    "hora": null,
    "titulo": "Frase corta",
    "descripcion": "Una a tres frases.",
    "tipo": "derrame | agua | autoridades | empresa | justicia | ambiente",
    "estado": "confirmado | en_investigacion | en_disputa",
    "fuentes": [{"medio": "Emol", "titulo": "Titular", "url": "https://..."}]
  }]
}
```

`site/data/noticias.json` (ordenadas de la más nueva a la más antigua)
```json
{"noticias": [{"id": "hash", "titulo": "", "medio": "", "url": "https://...", "publicado": "2026-12-24T12:00:00Z"}]}
```

`site/data/estado.json` (se genera en cada ejecución, no se versiona)
```json
{"revisado": "2026-12-24T12:00:00Z"}
```

## Fases (una sesión de Claude por fase)

| Fase | Documento | Archivos que toca | Estado |
|---|---|---|---|
| 1. Investigación y cronología | `docs/fase-1-cronologia.md` | `site/data/cronologia.json`, `docs/fuentes.md` | hecha (24-12-2026) |
| 2. Diseño e interfaz | `docs/fase-2-diseno.md` | `site/*.html`, `site/css/`, `site/js/`, `site/fonts/` | hecha |
| 3. Actualización horaria y despliegue | `docs/fase-3-automatizacion.md` | `scripts/`, `tests/`, `.github/`, `site/data/noticias.json`, `.gitignore` | hecha (falta habilitar Pages) |
| 4. Integración y revisión | `docs/fase-4-revision.md` | cualquiera, más `README.md` | hecha (24-12-2026), sin leer las notas completas |
| 5. Visualizaciones | `docs/fase-5-graficos.md` | `site/` (sección "En cifras"), `site/data/graficos.json` | hecha (24-12-2026) |
| 6. Línea de tiempo | `docs/fase-6-linea-de-tiempo.md` | `site/`, `site/data/hitos.json` | hecha (24-12-2026); publicada en la fase 7 |
| 7. Publicar la línea de tiempo y verificar hechos | `docs/fase-7-publicar-linea.md` | `site/`, `docs/` | hecha (24-12-2026) |
| 8. Concentraciones en el tiempo | `docs/fase-8-serie-temporal.md` | `site/` (sección "En cifras"), `site/data/graficos.json` | hecha (24-12-2026) |
| 9. Noticias clasificadas | `docs/fase-9-categorias.md` | `scripts/`, `tests/`, `site/data/noticias.json`, noticias en `site/` | hecha (24-12-2026) |
| 10. Alimentos | `docs/fase-10-alimentos.md` | `site/alimentos.html`, `site/data/alimentos.json`, `site/js/alimentos.js`, `site/css/alimentos.css` y enlaces en `site/*.html` | hecha (24-12-2026) |
| 11. Maquetas | `docs/fase-11-maquetas.md` | rama `maquetas` | hecha; elegida la A |
| 12. Aplicar la maqueta A | `docs/fase-12-aplicar-maqueta-a.md` | `site/`, `README.md` | hecha (24-12-2026) |

Las fases 1 a 3 pueden ir en paralelo porque comparten solo el contrato de datos.

Pendiente de la fase 2 (para la fase 4):
- Revisar la página con la cronología real (se probó con datos de ejemplo): "Qué pasó" muestra el primer hecho de tipo `derrame`.
- En `noticias.json` hay titulares que son slugs (p. ej. `querella-anglo-american-desastre-mapocho`); filtrarlos en el script.

Pendiente fase 1: las páginas no se pudieron abrir (red del entorno); la fase 4 debe revisar los enlaces y cifras (ver `docs/fuentes.md`). Actualizar la cronología con hechos posteriores al 24-12.

## Pendientes de la fase 3
- Habilitar Pages (dueño del repo): Settings > Pages > Source: GitHub Actions, y luego ejecutar el workflow "Publicar".
  Hasta entonces el job `desplegar` falla con 404; las noticias sí se actualizan y se guardan.
- Comprobar el primer despliegue y la primera ejecución programada (GitHub puede atrasarla).
- En repos públicos, GitHub desactiva el `schedule` tras 60 días sin actividad.
- BioBioChile, El Mostrador y El Desconcierto daban 404 en su RSS directo; sus noticias llegan por Google News.
- Los enlaces de Google News apuntan a news.google.com, que redirige al medio.
- Actions avisa que Node 20 está obsoleto: subir las versiones de las acciones.

## Pendientes de la fase 4
- Abrir los enlaces de la cronología (el entorno bloquea los medios; ver `docs/fuentes.md`).
- Habilitar Pages (ver arriba) y revisar el sitio publicado.
- Actualizar la cronología con hechos posteriores al 24-12.
- El filtro aún puede aceptar notas de la comuna o provincia de Maipo sobre agua potable o contaminación.

## Pendientes de la fase 5
- Cifras leídas en la fuente: estudio de Lo Barnechea (tabla completa en lobarnechea.cl), 241 millones de litros (BioBio),
  0,83 mg/L y Mallarauco (BioBio, 24-12), muestra de Peñaflor (T13), Maipo (BioBio, 21-12).
- No abiertos: gob.cl/reportemapocho (403), minsal.cl (bloqueado por la red). El sitio enlaza el reporte oficial y lo dice.
- El valor de 0,83 mg/L y los de Mallarauco son dichos del Gobierno recogidos por la prensa; actualizar con datos oficiales.
- El mapa y los "valores más bajos" son un corte al 24-12; se editan en `site/data/graficos.json`.

## Pendientes de la fase 8
- Serie publicada: Mn y Cu totales en Los Almendros, 17 fechas (24-11 y 3 al 20-12), tomada de un gráfico de Diario Financiero
  sobre informes del expediente SMA. El expediente (snifa.sma.gob.cl, bloqueado por la red) no se abrió: cotejar ahí.
- Faltan 25-11 a 2-12, 7 y 8-12, y todo lo posterior al 20-12 (SMA; resúmenes de búsqueda citan 4,80 y 3,30 mg/L el 21 y 22).
- Serie del manganeso disuelto en la bocatoma San Enrique (umbral 0,6 mg/L): solo hay valores sueltos (0,95 el 23-12;
  0,83 y 0,795 el 24-12). La tienen SISS, Aguas Andinas y gob.cl/reportemapocho.

## Pendientes de la fase 7
- No abrieron (red del entorno): Cooperativa, El Mostrador, El Desconcierto, El Dínamo, CNN Chile, SMA, SNIFA, Tribunal Ambiental,
  Google News, entre otros. Los hechos que dependen solo de ellos siguen sin cotejar (ver `docs/fuentes.md`).
- Sitio publicado comprobado en 360 px y escritorio (Pages ya está habilitado).
- `site/data/hitos.json` y `cronologia.json` llegan hasta el 24-12; agregar hechos posteriores.

## Pendientes de la fase 9
- Las categorías salen de palabras del titular; "Otras" agrupa lo que no calza (cerca de un 30 %). Reglas en `scripts/actualizar_noticias.py`.
- "Internacionales" depende de la lista `MEDIOS_EXTRANJEROS` y del dominio de país: un medio extranjero nuevo con dominio
  `.com` no se marca hasta agregarlo a la lista.
- MINING.COM responde 403 a su RSS directo; sus notas llegan por Google News.

## Pendientes de la fase 10
- `site/data/alimentos.json` es un corte al 24-12 y no se actualiza solo: revisarlo ante cada anuncio (lechugas, bocatomas,
  resultados de suelo y hortalizas, medidas de Agricultura o del SAG).
- Sin indicación encontrada: peces, leche, carne, huevos, vino y elaborados; nada específico sobre alimentos regados con el Maipo.
- No se publicó la orden de eliminar plantaciones de lechuga (solo vista en resúmenes de búsqueda), ni declaraciones del SAG
  (no se encontraron).
- Página de otra persona con una idea parecida: mapochoverde.cl (la red la bloquea; solo se vio en resultados de búsqueda).
  De ella no se copió texto, datos ni diseño.

## Pendientes de la fase 12
- Los textos de portada (`site/data/portada.json`) son un corte al 24-12 y no se actualizan solos (ver `README.md`).
- El máximo de la serie es cobre, 900 veces el límite de riego (180 mg/L el 19-12), no manganeso (476, el 20-12): la portada
  muestra ambos. Los dos vienen del gráfico de Diario Financiero, sin cotejo con el expediente de la SMA (ver fase 8).
- `app.js`, `graficos.js` y `graficos.css` se reemplazaron por `portada.js` y `portada.css`.

## Actualización de contenidos (25-12)
- Cronología y alimentos revisados hasta la noche del 24-12; línea de tiempo y gráficos sin cambios (ver `docs/fuentes.md`).
