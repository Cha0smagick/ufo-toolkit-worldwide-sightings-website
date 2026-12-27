# UFO Toolkit — Worldwide Sightings (sitio público)

Mapa mundial de avistamientos OVNI/UAP: archivo histórico offline (más de 180 países) + **reportes anónimos de la comunidad con fotos**, enviados desde la app Android y desde esta web.

- App Android: <https://github.com/Cha0smagick/ufo-toolkit-app>
- Web en vivo: <https://cha0smagick.github.io/ufo-toolkit-worldwide-sightings-website/>
- Privacidad: [privacy.html](privacy.html)

## Qué hace

- **Archivo histórico** en el mapa (clústeres, filtros por país, forma, fuente, década y búsqueda de texto) con atribución y enlace a la fuente original.
- **Capa Comunidad**: lee en vivo `public_submissions` de Supabase; muestra pines violetas, tarjetas con foto y detalle.
- **Enviar avistamiento**: formulario anónimo (sin cuentas) con foto opcional (redimensionada y sin EXIF en el navegador), ubicación por GPS o clic en el mapa, *ubicación aproximada (~1 km) por defecto* u exacta opcional.
- **Idiomas**: ES · EN · PT (selector arriba a la derecha o `?lang=en|pt`).
- Sin cuentas, sin anuncios, sin analítica.

## Arquitectura

| Pieza | Dónde | Notas |
|---|---|---|
| Web estática | GitHub Pages (rama `main`, raíz) | HTML + CSS + JS sin build |
| Datos del archivo | `data/sightings.js` (`window.UFO_DATA`) | Generado por `ufo-toolkit-app/tools/export_website_data.py` desde `world_sightings.bin` |
| Backend comunidad | Supabase (project `ufo-toolkit`, `sa-east-1`) | Tabla `submissions`, vista pública `public_submissions`, bucket `submission-photos`; esquema en `ufo-toolkit-app/supabase/schema.sql` |
| Clave en cliente | `sb_publishable_…` | Pública por diseño; la seguridad la ponen RLS + grants + triggers (rate limit por dispositivo/IP, redondeo de coordenadas, límites de tamaño/MIME, guardia de subida) |
| Mapa | Leaflet 1.9.4 + Leaflet.markercluster (unpkg) + teselas oscuras de Esri (World Dark Gray + Reference) | |

### Endpoints usados

- `GET {SUPABASE_URL}/rest/v1/public_submissions?select=*&order=observed_at.desc&limit=500` (cabecera `apikey`)
- `POST {SUPABASE_URL}/storage/v1/object/submission-photos/<uuid>.jpg` (`Content-Type: image/jpeg`)
- `POST {SUPABASE_URL}/rest/v1/submissions` (`Prefer: return=minimal`)

Errores devueltos por el backend (`RATE_LIMIT_*`, `INVALID*`, `PHOTO_*`) se traducen a mensajes para el usuario.

## Datos y atribución

El archivo contiene solo campos factuales (fecha, lugar, coordenadas, forma, resumen cuando la fuente lo publica) con atribución:

- **NUFORC** vía **The UAP Atlas** (<https://theuapatlas.com/data>) — todos los reportes fuera de EE. UU. + EE. UU. desde 2010.
- **GEIPAN / CNES** (Francia) vía geojson abierto de The UAP Atlas.
- **UFOSINT** (<https://github.com/UFOSINT/ufosint-explorer>, snapshot `ufo_public.db` v0.17.0) — filas con coordenadas de América Latina, Asia, Oceanía, Medio Oriente y África (catalogos UFOCAT, UPDB, UFO-search, Capella).
- **God's Eye // UAP** (MIT) — <https://domw99.github.io/Gods-Eye-UAPs/>
- **uap.fun Open Data** (CC BY 4.0) — <https://uap.fun>
- **ufocn.org** — archivo de casos de China (campos factuales: provincia/ciudad/fecha/forma).
- **UFO.JAPAN** (<https://ufojapan.xyz>) — reportes por prefectura (fecha/lugar/texto).
- **Ufo-kom.net** (<https://www.ufo-com.net/observes/>) — observaciones de Bielorrusia/CIS.
- Teselas: © Esri — Esri, DeLorme, NAVTEQ.

Los reportes son **sin verificar**; su presencia no confirma ningún objeto. Las ubicaciones históricas son de ciudad/región.

## Añadir/actualizar el archivo

```bash
# en ufo-toolkit-app
python tools/build_world_dataset.py               # descarga fuentes (~760 MB en tools/.cache) y escribe app/src/main/assets/world_sightings.bin
python tools/export_website_data.py <ruta-a-este-repo>   # regenera data/sightings.js
```

## Privacidad (resumen)

- Ubicación **redondeada a 2 decimales (~1 km)** en el servidor antes de guardar, salvo que el autor marque «ubicación exacta».
- Fotos: se re-codifican en el navegador (máx. 1600 px, JPEG) → sin EXIF/GPS; el bucket es público solo lectura.
- Anti-spam: máx. 3 envíos/hora y 8/día por dispositivo; 12/h y 40/día por red; 60 subidas de foto/hora; nombre de foto UUID; MIME `jpeg/png/webp`; ≤ 3 MB.
- Moderación: el propietario puede ocultar un envío (`status='hidden'`, desaparece de la vista pública) o borrarlo desde Supabase.
- Solicitudes de supresión: `magiacaoticapractica@gmail.com`.

## Ejecutar en local

```bash
python -m http.server 8080
# abrir http://localhost:8080
```
