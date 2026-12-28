# UFO Toolkit — Worldwide Sightings (sitio público, solo consulta)

Mapa mundial interactivo de avistamientos OVNI/UAP: archivo histórico (134.951 casos, 179 países y territorios) y **reportes anónimos de la comunidad con fotos**. El sitio es **descriptivo y de solo consulta**: aquí se **miran** los reportes; **enviarlos se hace únicamente desde la app Android**.

- App Android (repo privado, no enlazado desde la web). Ficha pública: <https://cha0smagicklabs.com/apps/ufo-toolkit.html> · Privacidad de la app: <https://cha0smagicklabs.com/apps/ufo-toolkit-privacy.html>
- Web en vivo: <https://cha0smagick.github.io/ufo-toolkit-worldwide-sightings-website/>
- Privacidad del sitio: [privacy.html](privacy.html)

## Capas y lectura del mapa

- **Archivo histórico**: puntos coloreados por familia de forma (luces y bólidos, orbes y esferas, discos y óvalos, triángulos y chevrones, cilindros y rectángulos, formaciones y cambiantes, otras formas, sin forma declarada). En zoom bajo se muestran burbujas de conteo por celda de 10°; al acercar se cargan los puntos de las teselas visibles y se agrupan con Leaflet.markercluster.
- **Densidad · mapa de calor**: capa `leaflet.heat` con la misma escala que la app (azul → amarillo → rojo, peso logarítmico hasta 5.000). En la vista mundial usa los totales por celda del manifiesto; al acercar usa los puntos cargados. Sustituye a las burbujas de conteo mientras está activa.
- **Comunidad**: pines violetas con los reportes de `public_submissions` y tarjetas con foto; el detalle se abre en un diálogo accesible.
- **Filtros**: país/territorio, familia de forma, fuente, década y búsqueda de texto (país, región, forma o resumen). Con un filtro activo se descarga el archivo completo (269 teselas) y se muestran hasta 5.000 puntos (los más recientes) más una lista de 30 resultados; el resto se indica en el contador.
- **Idiomas**: ES · EN · PT (botones, `?lang=en|pt` o preferencia guardada en `localStorage`).
- Sin cuentas, sin anuncios, sin analítica, sin cookies propias.

## Arquitectura

| Pieza | Dónde | Notas |
|---|---|---|
| Web estática | GitHub Pages (rama `main`, raíz) | HTML + CSS + JS sin build. Leaflet, Leaflet.markercluster y Leaflet.heat vendorizados en `vendor/` (sin CDN en tiempo de ejecución) |
| Datos del archivo | `data/manifest.json` + `data/tiles/<id>.json` | Generados por `tools/export_website_data.py` del repo privado de la app desde `world_sightings.bin` |
| Backend comunidad | Supabase (proyecto `ufo-toolkit-world`, `us-east-1`) | Solo el GET de la vista pública `public_submissions` y lectura del bucket `submission-photos`; los envíos los hace la app Android con RLS |
| Mapa | Leaflet 1.9.4 + markercluster + heat | Teselas Esri World Dark Gray Base/Reference; sin API keys |

### Esquema de `data/manifest.json`

- Totales: `total`, `dated`, `undated`, `yearMin`, `yearMax`, `generated`.
- Tablas: `sources`, `sourceCounts`, `countries`, `countryIso2` (ISO3 → ISO2 para traducir el nombre con `Intl.DisplayNames`), `countryCounts`, `shapes`, `shapeFamilies`, `shapeFamilyCounts`, `decades`, `decadeCounts`.
- `tiles`: `[{ id, f, n, bbox, c }]` (celdas de 10°; `c` es el centroide para el mapa de calor).

Cada fila de `data/tiles/<id>.json` (`r`) es un array compacto:
`[latE5, lngE5, yyyymmdd, shapeIdx, countryIdx, sourceIdx, exIdx, urlIdx, familyIdx]`.
Las fechas parciales (año o año-mes) se guardan como `yyyymm00` / `yyyy0000`. Las 320 descripciones de forma largas del dataset original (320 filas) se normalizan a la forma canónica más cercana antes de indexar; por eso el selector de familia y la leyenda son cortos.

### Endpoints usados (solo lectura)

- `GET {SUPABASE_URL}/rest/v1/public_submissions?select=*&order=observed_at.desc&limit=500` (cabecera `apikey`)
- `GET {SUPABASE_URL}/storage/v1/object/public/submission-photos/<uuid>.jpg` (fotos de los reportes)

## Datos y atribución

El archivo contiene solo campos factuales (fecha, lugar, coordenadas, forma, resumen cuando la fuente lo publica) con atribución:

- **NUFORC** vía **The UAP Atlas** (<https://theuapatlas.com/data>): todo lo no-EE. UU. + EE. UU. desde 2010.
- **GEIPAN / CNES** (Francia).
- **UFOSINT** (<https://github.com/UFOSINT/ufosint-explorer>, snapshot `ufo_public.db` v0.17.0): América Latina, Asia, Oceanía, Oriente Medio y África con coordenadas.
- **God's Eye // UAP** (MIT): <https://domw99.github.io/Gods-Eye-UAPs/>
- **uap.fun Open Data** (CC BY 4.0): <https://uap.fun>
- **ufocn.org** (China, campos factuales), **UFO.JAPAN** (<https://ufojapan.xyz>), **Ufo-kom.net** (<https://www.ufo-com.net/observes/>).
- Teselas: © Esri — Esri, DeLorme, NAVTEQ.

Los reportes son **sin verificar**; su presencia no confirma ningún objeto. Las ubicaciones históricas son de ciudad o región; nunca señalamos domicilios. En la web, la normalización de país fusiona `RU` con `RUS` y deja fuera de los totales el código `XX` (6 casos de God's Eye con país no especificado), por eso el contador público es de 179 países y territorios.

## Actualizar el archivo

```bash
# en el repo de la app (privado)
python tools/build_world_dataset.py               # descarga fuentes (~760 MB en tools/.cache) y escribe app/src/main/assets/world_sightings.bin
python tools/export_website_data.py ../ufo-toolkit-website   # regenera manifest.json y data/tiles/*.json
```

Tras regenerar, sube el `?v=` de `js/app.js`, `css/style.css` y el `?v=` de `data/manifest.json` en `js/app.js` e `index.html`. Las teselas llevan `?v=<generated>` del manifiesto.

## Ejecutar en local

```bash
python -m http.server 8090
# abrir http://localhost:8090
```
