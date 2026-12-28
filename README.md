# UFO Toolkit — Worldwide Sightings (sitio público, solo consulta)

Mapa mundial de avistamientos OVNI/UAP: archivo histórico (134.770 casos · 181 países) + **reportes anónimos de la comunidad con fotos**. El sitio es **descriptivo / de solo consulta**: aquí se **miran** los reportes; **enviarlos se hace únicamente desde la app Android**.

- App Android: repositorio **privado** (no enlazado desde la web). Ficha publica: <https://cha0smagicklabs.com/apps/ufo-toolkit.html> - Privacidad de la app: <https://cha0smagicklabs.com/apps/ufo-toolkit-privacy.html>
- Web en vivo: <https://cha0smagick.github.io/ufo-toolkit-worldwide-sightings-website/>
- Privacidad: [privacy.html](privacy.html)

## Qué hace

- **Archivo histórico** en el mapa (clústeres, filtros por país, forma, fuente, década y búsqueda de texto) con atribución y enlace a la fuente original.
- **Capa Comunidad (lectura en vivo)**: lee `public_submissions` de Supabase; muestra pines violetas, tarjetas con foto y detalle. No hay formularios ni envío desde la web.
- **Idiomas**: ES · EN · PT (selector arriba a la derecha o `?lang=en|pt`).
- Sin cuentas, sin anuncios, sin analítica, sin cookies propias.

## Arquitectura

| Pieza | Dónde | Notas |
|---|---|---|
| Web estática | GitHub Pages (rama `main`, raíz) | HTML + CSS + JS sin build; Leaflet y markercluster **vendorizados** en `vendor/` (sin CDN en tiempo de ejecución) |
| Datos del archivo | `data/sightings.js` (`window.UFO_DATA`) | Generado por `	ools/export_website_data.py del repo de la app (privado)` desde `world_sightings.bin` |
| Backend comunidad | Supabase (proyecto `ufo-toolkit`, `sa-east-1`) | Solo el **GET** de la vista pública `public_submissions` y lectura del bucket `submission-photos`; las altas las hace la app Android con la clave publishable y las reglas RLS del repo de la app (`supabase/schema.sql`) |
| Mapa | Leaflet 1.9.4 + Leaflet.markercluster + teselas Esri World Dark Gray/Reference | Funciona sin API keys |

### Endpoints usados (solo lectura)

- `GET {SUPABASE_URL}/rest/v1/public_submissions?select=*&order=observed_at.desc&limit=500` (cabecera `apikey`)
- `GET {SUPABASE_URL}/storage/v1/object/public/submission-photos/<uuid>.jpg` (fotos de los reportes)

## Datos y atribución

El archivo contiene solo campos factuales (fecha, lugar, coordenadas, forma, resumen cuando la fuente lo publica) con atribución:

- **NUFORC** vía **The UAP Atlas** (<https://theuapatlas.com/data>) — todo lo no-EE. UU. + EE. UU. desde 2010.
- **GEIPAN / CNES** (Francia).
- **UFOSINT** (<https://github.com/UFOSINT/ufosint-explorer>, snapshot `ufo_public.db` v0.17.0) — América Latina, Asia, Oceanía, Oriente Medio y África con coordenadas.
- **God's Eye // UAP** (MIT) — <https://domw99.github.io/Gods-Eye-UAPs/>
- **uap.fun Open Data** (CC BY 4.0) — <https://uap.fun>
- **ufocn.org** (China, campos factuales), **UFO.JAPAN** (<https://ufojapan.xyz>), **Ufo-kom.net** (<https://www.ufo-com.net/observes/>).
- Teselas: © Esri — Esri, DeLorme, NAVTEQ.

Los reportes son **sin verificar**; su presencia no confirma ningún objeto. Las ubicaciones históricas son de ciudad/región; nunca señalamos domicilios. Detalle completo: `ufo-toolkit-app/DATA_SOURCES.md`.

## Actualizar el archivo

```bash
# en el repo de la app (privado)
python tools/build_world_dataset.py               # descarga fuentes (~760 MB en tools/.cache) y escribe app/src/main/assets/world_sightings.bin
python tools/export_website_data.py ../ufo-toolkit-website   # regenera data/manifest.json y data/tiles/*.json
```

Tras regenerar, sube el `?v=` de `js/app.js` en `index.html`; las teselas ya llevan `?v=<generated>` del manifiesto.

## Ejecutar en local

```bash
python -m http.server 8080
# abrir http://localhost:8080
```
