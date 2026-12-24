# Fase 3: actualización horaria y despliegue

- `scripts/actualizar_noticias.py` (solo biblioteca estándar): leer RSS (Google News en es-CL y feeds directos de medios chilenos
  que funcionen), filtrar por relevancia (Mapocho, Maipo, Los Bronces, Anglo American junto a términos del caso; desde 2026-11-25),
  quitar duplicados, conservar el historial, escribir `noticias.json` solo si cambia y siempre `estado.json`.
  Una fuente caída no debe detener el resto; si fallan todas, terminar con error y conservar los datos.
- Pruebas en `tests/` con RSS de ejemplo (`python3 -m unittest`).
- `.github/workflows/publicar.yml`: `push` a main, `schedule` "17 * * * *" y `workflow_dispatch`. Ejecuta el script, hace commit de
  `noticias.json` si cambió y despliega `site/` en Pages (mismo workflow: los commits de GITHUB_TOKEN no disparan otros).
  Permisos mínimos y `concurrency`.
- Ejecutar el workflow y revisar sus registros (la red de la sesión puede bloquear los medios; Actions no).
- Si Pages no está habilitado y no se puede habilitar, pedirlo: Settings > Pages > Source: GitHub Actions.
