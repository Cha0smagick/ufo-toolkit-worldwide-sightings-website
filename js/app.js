/* UFO Toolkit — worldwide sightings map + anonymous community submissions (read-only site).
   Static site: Leaflet + progressive archive tiles (data/manifest.json + data/tiles/*.json) + Supabase REST. */
(function () {
  'use strict';

  // ---------------------------------------------------------------- config
  var SUPABASE_URL = 'https://fzhcwdtabszcmhfdrwlh.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_mpDI2Y5bvY_za5NYjtGACw_4vJ5HV4C';
  var BUCKET = 'submission-photos';
  var TILE_MIN_ZOOM = 5;          // below this: 10° count bubbles; at or above: points
  var MAX_MARKERS = 5000;         // cap per render; filters/zoom narrow the view
  var MAX_RESULTS = 30;           // list shown under the filters when a filter is active
  var REDUCE_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var SOURCE_LABELS = {
    nuforc: 'NUFORC · UAP Atlas', geipan: 'GEIPAN / CNES', ufosint: 'UFOSINT', gods_eye: "God's Eye // UAP",
    uapfun: 'uap.fun', ufocn: 'ufocn.org', ufojapan: 'UFO.JAPAN', ufokom: 'Ufo-kom.net'
  };
  var SOURCE_URLS = {
    nuforc: 'https://theuapatlas.com/data', geipan: 'https://www.cnes-geipan.fr/', ufosint: 'https://github.com/UFOSINT/ufosint-explorer',
    gods_eye: 'https://domw99.github.io/Gods-Eye-UAPs/', uapfun: 'https://uap.fun/', ufocn: 'http://www.ufocn.org/',
    ufojapan: 'https://ufojapan.xyz/', ufokom: 'https://www.ufo-com.net/observes/'
  };

  var SHAPE_LABELS = {
    es: { light: 'Luz', orb: 'Orbe', disc: 'Disco', disk: 'Disco', triangle: 'Triángulo', cylinder: 'Cilindro', formation: 'Formación', fireball: 'Bólido', sphere: 'Esfera', other: 'Otra', unknown: 'No sé', circle: 'Círculo', oval: 'Óvalo', cigar: 'Cigarro', diamond: 'Diamante', chevron: 'Chevrón', egg: 'Huevo', changing: 'Cambiante', cone: 'Cono', cross: 'Cruz', teardrop: 'Lágrima', flash: 'Destello', round: 'Redondo', rectangle: 'Rectángulo', dome: 'Cúpula', crescent: 'Media luna', cloud: 'Nube', star: 'Estrella', saucer: 'Platillo', cube: 'Cubo', boomerang: 'Bumerán' },
    en: { light: 'Light', orb: 'Orb', disc: 'Disc', disk: 'Disc', triangle: 'Triangle', cylinder: 'Cylinder', formation: 'Formation', fireball: 'Fireball', sphere: 'Sphere', other: 'Other', unknown: 'Not sure', circle: 'Circle', oval: 'Oval', cigar: 'Cigar', diamond: 'Diamond', chevron: 'Chevron', egg: 'Egg', changing: 'Changing', cone: 'Cone', cross: 'Cross', teardrop: 'Teardrop', flash: 'Flash', round: 'Round', rectangle: 'Rectangle', dome: 'Dome', crescent: 'Crescent', cloud: 'Cloud', star: 'Star', saucer: 'Saucer', cube: 'Cube', boomerang: 'Boomerang' },
    pt: { light: 'Luz', orb: 'Orbe', disc: 'Disco', disk: 'Disco', triangle: 'Triângulo', cylinder: 'Cilindro', formation: 'Formação', fireball: 'Bólido', sphere: 'Esfera', other: 'Outra', unknown: 'Não sei', circle: 'Círculo', oval: 'Oval', cigar: 'Charuto', diamond: 'Diamante', chevron: 'Chevron', egg: 'Ovo', changing: 'Mutante', cone: 'Cone', cross: 'Cruz', teardrop: 'Lágrima', flash: 'Clarão', round: 'Redondo', rectangle: 'Retângulo', dome: 'Cúpula', crescent: 'Crescente', cloud: 'Nuvem', star: 'Estrela', saucer: 'Disco voador', cube: 'Cubo', boomerang: 'Bumerangue' }
  };

  var I18N = {
    es: {
      skip_link: 'Saltar al mapa', brand_label: 'UFO Toolkit. Inicio', nav_label: 'Principal',
      nav_map: 'Mapa', nav_archive: 'Archivo', nav_community: 'Comunidad', nav_app: 'App Android',
      lang_label: 'Idioma', cta_get_app: 'App Android',
      hero_eyebrow: 'ARCHIVO ABIERTO · COMUNIDAD ANÓNIMA',
      hero_title: 'Mapa mundial de avistamientos OVNI/UAP',
      hero_lead: 'Explora el archivo histórico y los reportes enviados por la comunidad. Filtra por país, forma, fuente o década y activa el mapa de calor para ver dónde se concentran los casos. Sin cuentas y sin anuncios.',
      meta_template: 'Datos actualizados el {date} · {total} reportes · {countries} países y territorios · {sources} fuentes públicas',
      stat_archive: 'reportes en el archivo', stat_countries: 'países y territorios', stat_sources: 'fuentes públicas', stat_community: 'reportes de la comunidad',
      workspace_label: 'Mapa y filtros', panel_label: 'Explorar el mapa',
      layers_title: 'Capas del mapa', layers_label: 'Capas del mapa',
      layer_archive: 'Archivo histórico', layer_community: 'Comunidad', layer_heat: 'Densidad · mapa de calor',
      legend_title: 'Leyenda del mapa',
      legend_archive_t: 'Archivo histórico', legend_archive_desc: 'Cada punto es un reporte, coloreado por familia de forma. Los círculos con un número agrupan casos cercanos: pulsa para acercar.',
      legend_community_t: 'Comunidad', legend_community_desc: 'Pin violeta: reporte enviado desde la app Android. La ubicación puede estar redondeada a ~1 km.',
      legend_heat_t: 'Densidad', legend_heat_desc: 'Azul (menos) → amarillo → rojo (más). Usa una escala logarítmica basada en el número de reportes por zona, no en actividad física.',
      legend_families_t: 'Color por familia de forma', legend_note: 'Los colores describen la forma declarada en el reporte, no la naturaleza del objeto.',
      fam_lights: 'Luces y bólidos', fam_orbs: 'Orbes y esferas', fam_discs: 'Discos y óvalos', fam_triangles: 'Triángulos y chevrones',
      fam_cylinders: 'Cilindros y rectángulos', fam_formations: 'Formaciones y cambiantes', fam_other: 'Otras formas', fam_unspecified: 'Sin forma declarada',
      panel_switch_label: 'Panel de datos', panel_archive: 'Archivo', panel_community: 'Comunidad',
      f_search: 'Buscar por país, región, forma o resumen', f_search_ph: 'Brasil, triángulo, 1997…',
      f_country: 'País o territorio', f_family: 'Familia de forma', f_source: 'Fuente', f_decade: 'Década', f_all: 'Todos', f_clear: 'Limpiar filtros',
      archive_note_zoom: 'Vista mundial: {total} reportes agrupados en celdas de 10°. Acerca o pulsa una celda para ver sus puntos.',
      archive_note_partial: 'Mostrando {shown} reportes visibles de {total}. Mueve o acerca el mapa para cargar más.',
      archive_note_filtered_partial: 'Mostrando {shown} coincidencias; el resto se está cargando.',
      archive_note_filtered: 'Mostrando {shown} coincidencias.',
      archive_note_filtered_capped: 'Mostrando {shown} de {total} coincidencias (las más recientes). Acota los filtros para ver el resto.',
      archive_note_visible_capped: 'Mostrando {shown} de {total} reportes visibles; acerca o filtra para ver más.',
      archive_results_title: 'Casos encontrados', archive_results_empty: 'Sin coincidencias con estos filtros.',
      community_intro: 'Reportes enviados desde la app UFO Toolkit. Se publican al instante y sin verificar.',
      community_app_note: 'Este sitio es de solo consulta. Para enviar un avistamiento, usa la app Android.',
      community_retry: 'Reintentar', loading_community: 'Cargando reportes de la comunidad…', empty_community: 'Aún no hay reportes de la comunidad. Sé el primero desde la app.', error_community: 'No se pudieron cargar los reportes de la comunidad.', community_photo_alt: 'Foto del reporte',
      map_aria: 'Mapa mundial de avistamientos', map_help: 'Mapa interactivo. Usa las teclas de flecha para desplazarte y más o menos para acercar o alejar. También puedes explorar los casos con los filtros y la lista de resultados.',
      zoom_in: 'Acercar', zoom_out: 'Alejar',
      legend_archive_short: 'Archivo', legend_community_short: 'Comunidad', legend_heat_short: 'Densidad: menos → más', legend_none: 'Ninguna capa visible',
      map_load_error: 'No se pudo cargar el mapa (Leaflet).', archive_load_error: 'No se pudo cargar el archivo de avistamientos.',
      archive_kicker: 'ARCHIVO HISTÓRICO', community_kicker: 'COMUNIDAD · SIN VERIFICAR',
      detail_close: 'Cerrar', detail_date: 'Fecha', detail_country: 'País o territorio', detail_place: 'Lugar', detail_shape: 'Forma declarada', detail_family: 'Familia', detail_source: 'Fuente', detail_coords: 'Coordenadas', detail_precision: 'Precisión', detail_precision_hist: 'Aproximada (ciudad o región)', detail_view_source: 'Ver reporte original',
      detail_share: 'Compartir', detail_copy_link: 'Copiar enlace', detail_link_copied: 'Enlace copiado', detail_share_text: 'Avistamiento en UFO Toolkit',
      anonymous: 'Anónimo', approx: 'Ubicación aproximada (~1 km)', exact: 'Ubicación exacta compartida por el testigo',
      ago_now: 'hace un momento', ago_min: 'hace {n} min', ago_h: 'hace {n} h', ago_d: 'hace {n} d', no_country: 'Sin país',
      guide_eyebrow: 'CÓMO SE LEE', guide_title: 'Cuatro capas, una misma base de datos',
      guide_lead: 'El mapa combina el archivo histórico con los reportes de la comunidad. Estas son las reglas para interpretarlo sin confundir un dibujo con una prueba.',
      guide_1_title: 'Puntos y racimos', guide_1_text: 'Cada reporte del archivo es un punto de color según su familia de forma. Al alejar, los casos cercanos se agrupan en círculos con un número; al acercar o pulsar un racimo, se separan. En la vista mundial se muestra la densidad o burbujas de conteo por celda de 10°; los puntos aparecen al acercar.',
      guide_2_title: 'Colores por forma', guide_2_text: 'El color indica la familia de la forma declarada, no la naturaleza del objeto: luces y bólidos (naranja), orbes y esferas (rosa), discos y óvalos (cian), triángulos y chevrones (ámbar), cilindros y rectángulos (azul) y formaciones y cambiantes (fucsia). El gris es otras formas o sin forma declarada.',
      guide_3_title: 'Mapa de calor', guide_3_text: 'La capa Densidad pinta los casos del archivo con una escala azul, amarillo y rojo, calculada con el número de reportes por zona (escala logarítmica hasta 5.000). No mide tráfico ni actividad física: solo concentración de reportes. En la vista mundial sustituye a las burbujas de conteo.',
      guide_4_title: 'Comunidad y límites', guide_4_text: 'Los pines violetas son reportes anónimos enviados desde la app. Todos los casos son relatos públicos sin verificar: su presencia no confirma ningún objeto. Las coordenadas históricas son de ciudad o región; en la comunidad, la ubicación puede estar redondeada a ~1 km.',
      stats_eyebrow: 'EL ARCHIVO EN CIFRAS', stats_title: 'Qué hay dentro del archivo',
      stats_lead: 'Los datos se agrupan por década, país, familia de forma y fuente. Los últimos años están incompletos porque las fuentes se actualizan con retraso.',
      chart_decades_title: 'Reportes por década', chart_countries_title: 'Países y territorios con más reportes', chart_families_title: 'Familias de forma', chart_sources_title: 'Fuentes del archivo',
      sr_reports: '{label}: {n} reportes',
      archive_notes_title: 'Cómo leer las cifras',
      archive_notes_lag: 'Los años 2024 a 2026 están subrepresentados: las fuentes tardan en publicar los casos recientes.',
      archive_notes_us: 'La concentración en Estados Unidos refleja la cobertura de NUFORC, la principal fuente del archivo, no una mayor actividad OVNI.',
      archive_notes_unverified: 'Un reporte es un relato público sin verificar. El mapa muestra dónde se reportan casos, no objetos confirmados.',
      archive_notes_shape: 'La familia de forma agrupa la forma declarada; cuando la fuente solo deja una descripción larga, se asigna a la familia más cercana.',
      info_archive_title: 'Un archivo mundial abierto',
      info_archive_text: 'El archivo reúne reportes públicos de NUFORC (vía The UAP Atlas), GEIPAN/CNES, UFOSINT, God\'s Eye // UAP, uap.fun, ufojapan.xyz, ufo-com.net y ufocn.org, de 179 países y territorios. Son reportes sin verificar: su presencia no confirma ningún objeto. Las ubicaciones históricas son de ciudad o región; nunca señalamos domicilios.',
      info_community_title: 'Comunidad anónima, sin cuentas',
      info_community_text: 'Desde la app Android, cualquiera puede enviar lo que vio, con foto o sin ella. Este sitio es solo de consulta: aquí no se envían reportes. Por defecto la ubicación se redondea a ~1 km; el autor puede elegir publicar el punto exacto. Las fotos se recodifican para borrar sus metadatos EXIF/GPS. Hay límites anti-spam por dispositivo y por red.',
      rule_1: 'Sin datos personales: no incluyas caras, direcciones ni placas.', rule_2: 'Cuenta lo que viste con tus palabras; la duda también vale.', rule_3: 'El mapa publica reportes sin verificar; no prueba nada por sí solo.',
      app_title: 'Llévatelo al campo: UFO Toolkit para Android',
      app_text: 'Base mundial offline, identificación de aviones, satélites, planetas y pases, cámara con rumbo y GPS, diario de evidencia y avistamientos de la comunidad. Pago único de US$3,99. Sin anuncios ni cuentas. Muy pronto en Google Play.',
      app_cta: 'Ficha de la app', repo_cta: 'Código de esta web', app_privacy_link: 'Privacidad de la app', privacy_link: 'Privacidad',
      footer_note: 'Proyecto independiente. Sin relación con NOAA, CNES/GEIPAN, AARO ni ninguna agencia. Datos con atribución a sus fuentes.',
      page_title: 'UFO Toolkit — Mapa mundial de avistamientos OVNI/UAP'
    },
    en: {
      skip_link: 'Skip to map', brand_label: 'UFO Toolkit home', nav_label: 'Main',
      nav_map: 'Map', nav_archive: 'Archive', nav_community: 'Community', nav_app: 'Android app',
      lang_label: 'Language', cta_get_app: 'Android app',
      hero_eyebrow: 'OPEN ARCHIVE · ANONYMOUS COMMUNITY',
      hero_title: 'Worldwide UFO/UAP sightings map',
      hero_lead: 'Explore the historical archive and the reports sent by the community. Filter by country, shape, source or decade, and turn on the heatmap to see where cases cluster. No accounts, no ads.',
      meta_template: 'Data updated {date} · {total} reports · {countries} countries and territories · {sources} public sources',
      stat_archive: 'reports in the archive', stat_countries: 'countries and territories', stat_sources: 'public sources', stat_community: 'community reports',
      workspace_label: 'Map and filters', panel_label: 'Explore the map',
      layers_title: 'Map layers', layers_label: 'Map layers',
      layer_archive: 'Historical archive', layer_community: 'Community', layer_heat: 'Density · heatmap',
      legend_title: 'Map legend',
      legend_archive_t: 'Historical archive', legend_archive_desc: 'Each dot is a report, coloured by shape family. Circles with a number group nearby cases: click to zoom in.',
      legend_community_t: 'Community', legend_community_desc: 'Violet pin: report submitted from the Android app. The location may be rounded to ~1 km.',
      legend_heat_t: 'Density', legend_heat_desc: 'Blue (fewer) → yellow → red (more). Uses a logarithmic scale based on the number of reports per area, not on physical activity.',
      legend_families_t: 'Colour by shape family', legend_note: 'Colours describe the shape stated in the report, not the nature of the object.',
      fam_lights: 'Lights and fireballs', fam_orbs: 'Orbs and spheres', fam_discs: 'Discs and ovals', fam_triangles: 'Triangles and chevrons',
      fam_cylinders: 'Cylinders and rectangles', fam_formations: 'Formations and changing', fam_other: 'Other shapes', fam_unspecified: 'No shape stated',
      panel_switch_label: 'Data panel', panel_archive: 'Archive', panel_community: 'Community',
      f_search: 'Search by country, region, shape or summary', f_search_ph: 'Brazil, triangle, 1997…',
      f_country: 'Country or territory', f_family: 'Shape family', f_source: 'Source', f_decade: 'Decade', f_all: 'All', f_clear: 'Clear filters',
      archive_note_zoom: 'World view: {total} reports grouped in 10° cells. Zoom in or click a cell to see its points.',
      archive_note_partial: 'Showing {shown} visible reports of {total}. Move or zoom in to load more.',
      archive_note_filtered_partial: 'Showing {shown} matches; the rest is loading.',
      archive_note_filtered: 'Showing {shown} matches.',
      archive_note_filtered_capped: 'Showing {shown} of {total} matches (most recent). Narrow the filters to see the rest.',
      archive_note_visible_capped: 'Showing {shown} of {total} visible reports; zoom in or filter to see more.',
      archive_results_title: 'Matching cases', archive_results_empty: 'No matches for these filters.',
      community_intro: 'Reports sent from the UFO Toolkit app. Published instantly and unverified.',
      community_app_note: 'This site is read-only. To submit a sighting, use the Android app.',
      community_retry: 'Retry', loading_community: 'Loading community reports…', empty_community: 'No community reports yet. Be the first from the app.', error_community: 'Could not load community reports.', community_photo_alt: 'Report photo',
      map_aria: 'Worldwide sightings map', map_help: 'Interactive map. Use the arrow keys to move and plus or minus to zoom. You can also explore cases with the filters and the results list.',
      zoom_in: 'Zoom in', zoom_out: 'Zoom out',
      legend_archive_short: 'Archive', legend_community_short: 'Community', legend_heat_short: 'Density: fewer → more', legend_none: 'No layers visible',
      map_load_error: 'Could not load the map (Leaflet).', archive_load_error: 'Could not load the sightings archive.',
      archive_kicker: 'HISTORICAL ARCHIVE', community_kicker: 'COMMUNITY · UNVERIFIED',
      detail_close: 'Close', detail_date: 'Date', detail_country: 'Country or territory', detail_place: 'Place', detail_shape: 'Stated shape', detail_family: 'Family', detail_source: 'Source', detail_coords: 'Coordinates', detail_precision: 'Precision', detail_precision_hist: 'Approximate (city or region)', detail_view_source: 'View original report',
      detail_share: 'Share', detail_copy_link: 'Copy link', detail_link_copied: 'Link copied', detail_share_text: 'Sighting on UFO Toolkit',
      anonymous: 'Anonymous', approx: 'Approximate location (~1 km)', exact: 'Exact location shared by the witness',
      ago_now: 'just now', ago_min: '{n} min ago', ago_h: '{n} h ago', ago_d: '{n} d ago', no_country: 'No country',
      guide_eyebrow: 'HOW TO READ IT', guide_title: 'Four layers, one database',
      guide_lead: 'The map combines the historical archive with community reports. These are the rules for reading it without mistaking a drawing for proof.',
      guide_1_title: 'Dots and clusters', guide_1_text: 'Each archive report is a dot coloured by shape family. When you zoom out, nearby cases group into circles with a number; zoom in or click a cluster to split them. In the world view the density layer or count bubbles per 10° cell is shown; dots appear as you zoom in.',
      guide_2_title: 'Colours by shape', guide_2_text: 'Colour shows the family of the stated shape, not the nature of the object: lights and fireballs (orange), orbs and spheres (pink), discs and ovals (cyan), triangles and chevrons (amber), cylinders and rectangles (blue), formations and changing (fuchsia). Grey means other shapes or no shape stated.',
      guide_3_title: 'Heatmap', guide_3_text: 'The Density layer paints archive cases with a blue, yellow and red scale, calculated from the number of reports per area (logarithmic scale up to 5,000). It does not measure traffic or physical activity, only report concentration. In the world view it replaces the count bubbles.',
      guide_4_title: 'Community and limits', guide_4_text: 'Violet pins are anonymous reports submitted from the app. All cases are unverified public accounts: their presence confirms no object. Historical coordinates are city or region level; community locations may be rounded to ~1 km.',
      stats_eyebrow: 'THE ARCHIVE IN NUMBERS', stats_title: 'What the archive contains',
      stats_lead: 'Data is grouped by decade, country, shape family and source. Recent years are incomplete because sources update with a delay.',
      chart_decades_title: 'Reports by decade', chart_countries_title: 'Countries and territories with most reports', chart_families_title: 'Shape families', chart_sources_title: 'Archive sources',
      sr_reports: '{label}: {n} reports',
      archive_notes_title: 'How to read the figures',
      archive_notes_lag: 'The years 2024 to 2026 are under-represented: sources take time to publish recent cases.',
      archive_notes_us: 'The concentration in the United States reflects the coverage of NUFORC, the archive\'s main source, not higher UFO activity.',
      archive_notes_unverified: 'A report is an unverified public account. The map shows where cases are reported, not confirmed objects.',
      archive_notes_shape: 'Shape families group the stated shape; when a source only leaves a long description, it is assigned to the nearest family.',
      info_archive_title: 'An open worldwide archive',
      info_archive_text: 'The archive gathers public reports from NUFORC (via The UAP Atlas), GEIPAN/CNES, UFOSINT, God\'s Eye // UAP, uap.fun, ufojapan.xyz, ufo-com.net and ufocn.org, from 179 countries and territories. These are unverified reports: their presence confirms no object. Historical locations are city or region level; we never point at homes.',
      info_community_title: 'Anonymous community, no accounts',
      info_community_text: 'From the Android app, anyone can submit what they saw, with or without a photo. This site is read-only: no reports are submitted here. By default the location is rounded to ~1 km; the author may choose to publish the exact point. Photos are re-encoded to strip EXIF/GPS metadata. Anti-spam limits apply per device and per network.',
      rule_1: 'No personal data: never include faces, addresses or license plates.', rule_2: 'Tell what you saw in your own words; doubt is welcome too.', rule_3: 'The map publishes unverified reports; it proves nothing by itself.',
      app_title: 'Take it to the field: UFO Toolkit for Android',
      app_text: 'Offline world database, aircraft, satellite, planet and pass identification, camera with bearing and GPS, evidence diary and community sightings. One-time US$3.99 purchase. No ads or accounts. Coming soon to Google Play.',
      app_cta: 'App page', repo_cta: 'Website source', app_privacy_link: 'App privacy policy', privacy_link: 'Privacy',
      footer_note: 'Independent project. Not affiliated with NOAA, CNES/GEIPAN, AARO or any agency. Data attributed to its sources.',
      page_title: 'UFO Toolkit — Worldwide UFO/UAP sightings map'
    },
    pt: {
      skip_link: 'Pular para o mapa', brand_label: 'UFO Toolkit. Início', nav_label: 'Principal',
      nav_map: 'Mapa', nav_archive: 'Arquivo', nav_community: 'Comunidade', nav_app: 'App Android',
      lang_label: 'Idioma', cta_get_app: 'App Android',
      hero_eyebrow: 'ARQUIVO ABERTO · COMUNIDADE ANÔNIMA',
      hero_title: 'Mapa mundial de avistamentos OVNI/UAP',
      hero_lead: 'Explore o arquivo histórico e os relatos enviados pela comunidade. Filtre por país, forma, fonte ou década e ative o mapa de calor para ver onde os casos se concentram. Sem contas e sem anúncios.',
      meta_template: 'Dados atualizados em {date} · {total} relatos · {countries} países e territórios · {sources} fontes públicas',
      stat_archive: 'relatos no arquivo', stat_countries: 'países e territórios', stat_sources: 'fontes públicas', stat_community: 'relatos da comunidade',
      workspace_label: 'Mapa e filtros', panel_label: 'Explorar o mapa',
      layers_title: 'Camadas do mapa', layers_label: 'Camadas do mapa',
      layer_archive: 'Arquivo histórico', layer_community: 'Comunidade', layer_heat: 'Densidade · mapa de calor',
      legend_title: 'Legenda do mapa',
      legend_archive_t: 'Arquivo histórico', legend_archive_desc: 'Cada ponto é um relato, colorido por família de forma. Os círculos com um número agrupam casos próximos: clique para aproximar.',
      legend_community_t: 'Comunidade', legend_community_desc: 'Pino violeta: relato enviado pelo app Android. A localização pode estar arredondada para ~1 km.',
      legend_heat_t: 'Densidade', legend_heat_desc: 'Azul (menos) → amarelo → vermelho (mais). Usa uma escala logarítmica baseada no número de relatos por zona, não em atividade física.',
      legend_families_t: 'Cor por família de forma', legend_note: 'As cores descrevem a forma declarada no relato, não a natureza do objeto.',
      fam_lights: 'Luzes e bólidos', fam_orbs: 'Orbes e esferas', fam_discs: 'Discos e ovais', fam_triangles: 'Triângulos e chevrons',
      fam_cylinders: 'Cilindros e retângulos', fam_formations: 'Formações e cambiantes', fam_other: 'Outras formas', fam_unspecified: 'Sem forma declarada',
      panel_switch_label: 'Painel de dados', panel_archive: 'Arquivo', panel_community: 'Comunidade',
      f_search: 'Buscar por país, região, forma ou resumo', f_search_ph: 'Brasil, triângulo, 1997…',
      f_country: 'País ou território', f_family: 'Família de forma', f_source: 'Fonte', f_decade: 'Década', f_all: 'Todos', f_clear: 'Limpar filtros',
      archive_note_zoom: 'Visão mundial: {total} relatos agrupados em células de 10°. Aproxime ou clique numa célula para ver seus pontos.',
      archive_note_partial: 'Mostrando {shown} relatos visíveis de {total}. Mova ou aproxime o mapa para carregar mais.',
      archive_note_filtered_partial: 'Mostrando {shown} correspondências; o restante está carregando.',
      archive_note_filtered: 'Mostrando {shown} correspondências.',
      archive_note_filtered_capped: 'Mostrando {shown} de {total} correspondências (as mais recentes). Restrinja os filtros para ver o restante.',
      archive_note_visible_capped: 'Mostrando {shown} de {total} relatos visíveis; aproxime ou filtre para ver mais.',
      archive_results_title: 'Casos encontrados', archive_results_empty: 'Sem correspondências com estes filtros.',
      community_intro: 'Relatos enviados pelo app UFO Toolkit. Publicados na hora e sem verificação.',
      community_app_note: 'Este site é somente de consulta. Para enviar um avistamento, use o app Android.',
      community_retry: 'Tentar novamente', loading_community: 'Carregando relatos da comunidade…', empty_community: 'Ainda não há relatos da comunidade. Seja o primeiro pelo app.', error_community: 'Não foi possível carregar os relatos da comunidade.', community_photo_alt: 'Foto do relato',
      map_aria: 'Mapa mundial de avistamentos', map_help: 'Mapa interativo. Use as setas para mover e mais ou menos para aproximar ou afastar. Você também pode explorar os casos com os filtros e a lista de resultados.',
      zoom_in: 'Aproximar', zoom_out: 'Afastar',
      legend_archive_short: 'Arquivo', legend_community_short: 'Comunidade', legend_heat_short: 'Densidade: menos → mais', legend_none: 'Nenhuma camada visível',
      map_load_error: 'Não foi possível carregar o mapa (Leaflet).', archive_load_error: 'Não foi possível carregar o arquivo de avistamentos.',
      archive_kicker: 'ARQUIVO HISTÓRICO', community_kicker: 'COMUNIDADE · SEM VERIFICAÇÃO',
      detail_close: 'Fechar', detail_date: 'Data', detail_country: 'País ou território', detail_place: 'Lugar', detail_shape: 'Forma declarada', detail_family: 'Família', detail_source: 'Fonte', detail_coords: 'Coordenadas', detail_precision: 'Precisão', detail_precision_hist: 'Aproximada (cidade ou região)', detail_view_source: 'Ver relato original',
      detail_share: 'Compartilhar', detail_copy_link: 'Copiar link', detail_link_copied: 'Link copiado', detail_share_text: 'Avistamento no UFO Toolkit',
      anonymous: 'Anônimo', approx: 'Localização aproximada (~1 km)', exact: 'Localização exata compartilhada pela testemunha',
      ago_now: 'agora mesmo', ago_min: 'há {n} min', ago_h: 'há {n} h', ago_d: 'há {n} d', no_country: 'Sem país',
      guide_eyebrow: 'COMO SE LÊ', guide_title: 'Quatro camadas, uma mesma base de dados',
      guide_lead: 'O mapa combina o arquivo histórico com os relatos da comunidade. Estas são as regras para interpretá-lo sem confundir um desenho com uma prova.',
      guide_1_title: 'Pontos e agrupamentos', guide_1_text: 'Cada relato do arquivo é um ponto colorido pela família de forma. Ao afastar, os casos próximos se agrupam em círculos com um número; ao aproximar ou clicar num agrupamento, eles se separam. Na visão mundial são mostradas a densidade ou bolhas de contagem por célula de 10°; os pontos aparecem ao aproximar.',
      guide_2_title: 'Cores por forma', guide_2_text: 'A cor indica a família da forma declarada, não a natureza do objeto: luzes e bólidos (laranja), orbes e esferas (rosa), discos e ovais (ciano), triângulos e chevrons (âmbar), cilindros e retângulos (azul) e formações e cambiantes (fúcsia). O cinza é outras formas ou sem forma declarada.',
      guide_3_title: 'Mapa de calor', guide_3_text: 'A camada Densidade pinta os casos do arquivo com uma escala azul, amarelo e vermelho, calculada pelo número de relatos por zona (escala logarítmica até 5.000). Não mede tráfego nem atividade física: apenas concentração de relatos. Na visão mundial substitui as bolhas de contagem.',
      guide_4_title: 'Comunidade e limites', guide_4_text: 'Os pinos violetas são relatos anônimos enviados pelo app. Todos os casos são relatos públicos sem verificação: sua presença não confirma nenhum objeto. As coordenadas históricas são de cidade ou região; na comunidade, a localização pode estar arredondada para ~1 km.',
      stats_eyebrow: 'O ARQUIVO EM NÚMEROS', stats_title: 'O que há dentro do arquivo',
      stats_lead: 'Os dados são agrupados por década, país, família de forma e fonte. Os últimos anos estão incompletos porque as fontes são atualizadas com atraso.',
      chart_decades_title: 'Relatos por década', chart_countries_title: 'Países e territórios com mais relatos', chart_families_title: 'Famílias de forma', chart_sources_title: 'Fontes do arquivo',
      sr_reports: '{label}: {n} relatos',
      archive_notes_title: 'Como ler os números',
      archive_notes_lag: 'Os anos de 2024 a 2026 estão sub-representados: as fontes demoram a publicar os casos recentes.',
      archive_notes_us: 'A concentração nos Estados Unidos reflete a cobertura da NUFORC, a principal fonte do arquivo, não uma maior atividade OVNI.',
      archive_notes_unverified: 'Um relato é um depoimento público sem verificação. O mapa mostra onde os casos são relatados, não objetos confirmados.',
      archive_notes_shape: 'A família de forma agrupa a forma declarada; quando a fonte deixa apenas uma descrição longa, ela é atribuída à família mais próxima.',
      info_archive_title: 'Um arquivo mundial aberto',
      info_archive_text: 'O arquivo reúne relatos públicos da NUFORC (via The UAP Atlas), GEIPAN/CNES, UFOSINT, God\'s Eye // UAP, uap.fun, ufojapan.xyz, ufo-com.net e ufocn.org, de 179 países e territórios. São relatos sem verificação: sua presença não confirma nenhum objeto. As localizações históricas são de cidade ou região; nunca apontamos residências.',
      info_community_title: 'Comunidade anônima, sem contas',
      info_community_text: 'Pelo app Android, qualquer pessoa pode enviar o que viu, com ou sem foto. Este site é somente de consulta: aqui não se enviam relatos. Por padrão a localização é arredondada para ~1 km; o autor pode escolher publicar o ponto exato. As fotos são recodificadas para apagar metadados EXIF/GPS. Há limites anti-spam por dispositivo e por rede.',
      rule_1: 'Sem dados pessoais: não inclua rostos, endereços ou placas.', rule_2: 'Conte o que viu com suas palavras; a dúvida também vale.', rule_3: 'O mapa publica relatos sem verificação; não prova nada por si só.',
      app_title: 'Leve para o campo: UFO Toolkit para Android',
      app_text: 'Base mundial offline, identificação de aviões, satélites, planetas e passagens, câmera com rumo e GPS, diário de evidências e avistamentos da comunidade. Pagamento único de US$3,99. Sem anúncios nem contas. Em breve no Google Play.',
      app_cta: 'Página do app', repo_cta: 'Código deste site', app_privacy_link: 'Privacidade do app', privacy_link: 'Privacidade',
      footer_note: 'Projeto independente. Sem vínculo com NOAA, CNES/GEIPAN, AARO ou qualquer agência. Dados atribuídos às suas fontes.',
      page_title: 'UFO Toolkit — Mapa mundial de avistamentos OVNI/UAP'
    }
  };

  // ---------------------------------------------------------------- state
  var lang = 'es';
  var DATA = null;
  var MANIFEST_TILES = [];
  var tiles = {};
  var ALL_ROWS = [];
  var allTilesRequested = false;
  var lastFitKey = '';
  var map = null;
  var zoomControl = null;
  var archiveLayer = null;
  var communityLayer = null;
  var aggLayer = null;
  var heatLayer = null;
  var heatSupported = true;
  var layerState = { archive: true, community: true, heat: true };
  var panel = 'archive';
  var lastHeatPoints = [];
  var lastStats = null;
  var communityItems = [];
  var communityState = 'idle';
  var detailDialog = null;
  var displayNames = null;
  var renderTimer = null;

  // ---------------------------------------------------------------- helpers
  function t(key, vars) {
    var dict = I18N[lang] || I18N.es;
    var s = dict[key] != null ? dict[key] : (I18N.es[key] != null ? I18N.es[key] : key);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.replace('{' + k + '}', vars[k]); });
    return s;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }
  function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); }
  function locale() { return lang === 'pt' ? 'pt-BR' : lang === 'en' ? 'en-US' : 'es-ES'; }
  function fmt(n) {
    try { return new Intl.NumberFormat(locale(), { maximumFractionDigits: 0 }).format(n); } catch (e) { return String(n); }
  }
  function fmtCompact(n) {
    try { return new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(n); } catch (e) { return fmt(n); }
  }
  function fold(s) {
    s = String(s == null ? '' : s).toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { /* ignore */ }
    return s.replace(/\s+/g, ' ').trim();
  }
  function cssVar(name, fallback) {
    try { var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fallback; } catch (e) { return fallback; }
  }
  var FAMILY_COLORS = {
    lights: cssVar('--fam-lights', '#FB923C'), orbs: cssVar('--fam-orbs', '#F472B6'),
    discs: cssVar('--fam-discs', '#22D3EE'), triangles: cssVar('--fam-triangles', '#FBBF24'),
    cylinders: cssVar('--fam-cylinders', '#60A5FA'), formations: cssVar('--fam-formations', '#E879F9'),
    other: cssVar('--fam-other', '#94A3B8'), unspecified: cssVar('--fam-unspecified', '#64748B')
  };
  function familyColor(code) { return FAMILY_COLORS[code] || FAMILY_COLORS.other; }
  function familyLabel(code) { return t('fam_' + code); }
  function shapeLabel(s) {
    var k = String(s || '').toLowerCase();
    if (!k) return '';
    var d = SHAPE_LABELS[lang] || SHAPE_LABELS.es;
    return d[k] || (k.charAt(0).toUpperCase() + k.slice(1));
  }
  function sourceLabel(s) { return SOURCE_LABELS[s] || String(s || '').toUpperCase(); }
  function safeHttp(url) { return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : ''; }
  function photoUrl(path) { return path ? SUPABASE_URL + '/storage/v1/object/public/' + BUCKET + '/' + encodeURIComponent(path) : ''; }

  function countryName(code) {
    if (!code) return '';
    if (code === 'XX') return t('no_country');
    try {
      var iso2 = DATA && DATA.countryIso2 ? DATA.countryIso2[code] : '';
      if (!iso2 && String(code).length === 2) iso2 = code;
      if (iso2) {
        if (!displayNames) displayNames = new Intl.DisplayNames([locale()], { type: 'region' });
        var name = displayNames.of(iso2);
        if (name && name !== iso2) return name;
      }
    } catch (e) { /* ignore */ }
    return code;
  }

  function parseYmd(v) {
    var s = String(v || '');
    while (s.length < 8) s = '0' + s;
    var y = parseInt(s.slice(0, 4), 10), m = parseInt(s.slice(4, 6), 10), d = parseInt(s.slice(6, 8), 10);
    return { y: y || 0, m: m || 0, d: d || 0 };
  }
  function fmtDate(v) {
    if (!v) return '—';
    var p = parseYmd(v);
    if (!p.y) return '—';
    try {
      var opts = p.m ? (p.d ? { year: 'numeric', month: 'short', day: 'numeric' } : { year: 'numeric', month: 'short' }) : { year: 'numeric' };
      opts.timeZone = 'UTC';
      return new Intl.DateTimeFormat(locale(), opts).format(new Date(Date.UTC(p.y, (p.m || 1) - 1, p.d || 1)));
    } catch (e) {
      return p.y + (p.m ? '-' + (p.m < 10 ? '0' : '') + p.m : '') + (p.d ? '-' + (p.d < 10 ? '0' : '') + p.d : '');
    }
  }
  function fmtObserved(v) {
    if (!v) return '—';
    var m = String(v).match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/);
    if (!m) return String(v).slice(0, 16);
    var d = fmtDate(m[1].replace(/-/g, ''));
    return m[2] ? d + ' ' + m[2] : d;
  }
  function fmtGenerated(v) {
    if (!v) return '';
    try { return new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(v + 'T00:00:00Z')); } catch (e) { return String(v); }
  }
  function ago(iso) {
    var ms = Date.parse(iso);
    if (!isFinite(ms)) return '';
    var diff = Math.max(0, Date.now() - ms) / 1000;
    if (diff < 90) return t('ago_now');
    if (diff < 3600) return t('ago_min', { n: Math.round(diff / 60) });
    if (diff < 86400) return t('ago_h', { n: Math.round(diff / 3600) });
    return t('ago_d', { n: Math.round(diff / 86400) });
  }

  function debounce(fn, ms) {
    var id = null;
    return function () { if (id) clearTimeout(id); id = setTimeout(fn, ms); };
  }

  // ---------------------------------------------------------------- map + layers
  function initMap() {
    if (!window.L) { showMapMsg(t('map_load_error'), true); return; }
    map = L.map('map', { center: [20, -10], zoom: 3, minZoom: 2, maxZoom: 16, worldCopyJump: true, preferCanvas: true, zoomControl: false });
    zoomControl = L.control.zoom({ position: 'topright', zoomInTitle: t('zoom_in'), zoomOutTitle: t('zoom_out') }).addTo(map);
    var esriAttr = 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ';
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, attribution: esriAttr }).addTo(map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, attribution: '' }).addTo(map);
    L.control.scale({ position: 'bottomright', imperial: false, maxWidth: 120 }).addTo(map);

    archiveLayer = (L.markerClusterGroup && L.markerClusterGroup({
      chunkedLoading: true, chunkDelay: 80, maxClusterRadius: 46, disableClusteringAtZoom: 9,
      spiderfyOnMaxZoom: true, showCoverageOnHover: false,
      iconCreateFunction: function (cluster) {
        var n = cluster.getChildCount();
        var size = n < 10 ? 30 : n < 100 ? 36 : n < 1000 ? 43 : 50;
        return L.divIcon({ html: '<div class="cluster" style="width:' + size + 'px;height:' + size + 'px">' + fmt(n) + '</div>', className: '', iconSize: [size, size] });
      }
    })) || L.layerGroup();
    communityLayer = (L.markerClusterGroup && L.markerClusterGroup({
      chunkedLoading: true, maxClusterRadius: 42, disableClusteringAtZoom: 11, showCoverageOnHover: false,
      iconCreateFunction: function (cluster) {
        var n = cluster.getChildCount();
        var size = n < 10 ? 32 : 40;
        return L.divIcon({ html: '<div class="cluster violet" style="width:' + size + 'px;height:' + size + 'px">' + fmt(n) + '</div>', className: '', iconSize: [size, size] });
      }
    })) || L.layerGroup();
    aggLayer = L.layerGroup();

    if (L.heatLayer) {
      heatLayer = L.heatLayer([], {
        radius: 28, blur: 22, maxZoom: TILE_MIN_ZOOM,
        gradient: { 0.16: 'rgba(47,128,237,0)', 0.3: '#2F80ED', 0.55: '#FACC15', 0.82: '#F97316', 1: '#EF4444' }
      });
      map.addLayer(heatLayer);
    } else {
      heatSupported = false;
      layerState.heat = false;
      var hb = $('[data-toggle-layer="heat"]');
      if (hb) { hb.disabled = true; hb.setAttribute('aria-pressed', 'false'); hb.title = 'leaflet.heat not loaded'; }
    }

    map.addLayer(archiveLayer);
    map.addLayer(aggLayer);
    if (layerState.community) map.addLayer(communityLayer);
    map.on('moveend zoomend', function () { scheduleTiles(); });
    window.addEventListener('resize', function () { if (map) map.invalidateSize(); });
  }

  function addMarkersToLayer(layer, markers) {
    if (!layer) return;
    layer.clearLayers();
    if (!markers || !markers.length) return;
    if (layer.addLayers) layer.addLayers(markers);
    else markers.forEach(function (m) { layer.addLayer(m); });
  }

  var mapMsgTimer = null;
  function showMapMsg(text, warn) {
    var node = $('#map-msg');
    if (!node) return;
    if (!text) { node.hidden = true; return; }
    node.textContent = text;
    node.className = 'map-msg' + (warn ? ' warn' : '');
    node.hidden = false;
    if (mapMsgTimer) clearTimeout(mapMsgTimer);
    if (!warn) mapMsgTimer = setTimeout(function () { node.hidden = true; }, 5000);
  }

  function densityWeight(n) {
    return Math.max(0, Math.min(1, Math.log(1 + (n || 0)) / Math.log(5000)));
  }
  function densityRGB(w) {
    w = Math.max(0, Math.min(1, w));
    var blue = [47, 128, 237], yellow = [250, 204, 21], red = [239, 68, 68];
    var a, b, f;
    if (w < 0.5) { a = blue; b = yellow; f = w / 0.5; }
    else { a = yellow; b = red; f = (w - 0.5) / 0.5; }
    return [Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f), Math.round(a[2] + (b[2] - a[2]) * f)];
  }

  function setLayerVisibility(name, on) {
    if (name === 'heat' && !heatSupported) on = false;
    layerState[name] = !!on;
    var btn = $('[data-toggle-layer="' + name + '"]');
    if (btn) btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (map) {
      if (name === 'archive') {
        if (on) { map.addLayer(archiveLayer); map.addLayer(aggLayer); }
        else { map.removeLayer(archiveLayer); map.removeLayer(aggLayer); }
      } else if (name === 'community') {
        if (on) map.addLayer(communityLayer); else map.removeLayer(communityLayer);
      } else if (name === 'heat' && heatLayer) {
        if (on) { map.addLayer(heatLayer); refreshHeat(); }
        else map.removeLayer(heatLayer);
      }
    }
    if (map && DATA && map.getZoom() < TILE_MIN_ZOOM && !isFiltered(currentFilters()) && (name === 'archive' || name === 'heat')) {
      renderAggregates();
    }
    renderLegend();
  }

  function renderLegend() {
    var node = $('#legend');
    if (!node) return;
    var items = [];
    if (layerState.archive) items.push('<span class="legend-item"><i class="dot archive" aria-hidden="true"></i>' + esc(t('legend_archive_short')) + '</span>');
    if (layerState.community) items.push('<span class="legend-item"><i class="dot community" aria-hidden="true"></i>' + esc(t('legend_community_short')) + '</span>');
    if (layerState.heat && heatSupported) items.push('<span class="legend-item heat-legend"><span class="heat-scale" aria-hidden="true"></span><span>' + esc(t('legend_heat_short')) + '</span></span>');
    if (!items.length) items.push('<span class="legend-item">' + esc(t('legend_none')) + '</span>');
    node.innerHTML = items.join('');
  }

  // ---------------------------------------------------------------- data (progressive tiles)
  function isFiltered(f) { return !!(f.q || f.country || f.family || f.source || f.decade); }

  function tileIntersects(t, latMin, latMax, lngMin, lngMax) {
    var b = t.bbox;
    if (b[2] < latMin || b[0] > latMax) return false;
    for (var k = -2; k <= 2; k++) {
      if (b[3] <= lngMax + k * 360 && b[1] >= lngMin + k * 360) return true;
    }
    return false;
  }
  function inBoundsWrapped(lat, lng, b) {
    if (lat < b.latMin || lat > b.latMax) return false;
    if (lng >= b.lngMin && lng <= b.lngMax) return true;
    for (var k = -1; k <= 1; k++) {
      var x = lng + k * 360;
      if (x >= b.lngMin && x <= b.lngMax) return true;
    }
    return false;
  }

  function tileData(id) {
    var cur = tiles[id];
    return cur && cur.status === 'ok' ? cur.data : null;
  }

  function ensureTile(t) {
    var cur = tiles[t.id];
    if (cur && cur.status === 'ok') return Promise.resolve(cur.data);
    if (cur && cur.status === 'loading' && cur.promise) return cur.promise;
    var entry = tiles[t.id] = { status: 'loading' };
    var url = t.f + (DATA && DATA.generated ? '?v=' + encodeURIComponent(DATA.generated) : '');
    entry.promise = fetch(url)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        tiles[t.id] = { status: 'ok', data: d };
        for (var i = 0; i < d.r.length; i++) ALL_ROWS.push({ t: t.id, i: i });
        scheduleRenderArchive();
        return d;
      })
      .catch(function () {
        tiles[t.id] = { status: 'error' };
        scheduleRenderArchive();
        return null;
      });
    return entry.promise;
  }

  function ensureAllTiles() {
    if (allTilesRequested || !MANIFEST_TILES.length) return;
    allTilesRequested = true;
    var pending = MANIFEST_TILES.slice();
    (function pump() {
      var started = 0;
      while (started < 4 && pending.length) {
        var tile = pending.shift();
        var cur = tiles[tile.id];
        if (cur && (cur.status === 'loading' || cur.status === 'ok')) continue;
        ensureTile(tile);
        started++;
      }
      if (pending.length) setTimeout(pump, 55);
    })();
  }

  function scheduleRenderArchive() {
    if (renderTimer) return;
    renderTimer = setTimeout(function () { renderTimer = null; renderArchive(); }, 45);
  }

  function scheduleTiles() {
    if (!DATA || !map) return;
    var f = currentFilters();
    if (map.getZoom() < TILE_MIN_ZOOM && !isFiltered(f)) { scheduleRenderArchive(); return; }
    if (isFiltered(f)) ensureAllTiles();
    var b = map.getBounds();
    var pad = 2;
    var latMin = b.getSouth() - pad, latMax = b.getNorth() + pad, lngMin = b.getWest() - pad, lngMax = b.getEast() + pad;
    for (var i = 0; i < MANIFEST_TILES.length; i++) {
      if (tileIntersects(MANIFEST_TILES[i], latMin, latMax, lngMin, lngMax)) ensureTile(MANIFEST_TILES[i]);
    }
    scheduleRenderArchive();
  }

  // Low zoom: count bubbles per 10° cell from the manifest; no tile downloads.
  function renderAggregates() {
    if (!DATA || !aggLayer) return;
    if (archiveLayer) archiveLayer.clearLayers();
    aggLayer.clearLayers();
    lastHeatPoints = [];
    // The world view shows one density encoding at a time: heat when enabled, count bubbles otherwise.
    if (layerState.archive && !layerState.heat) {
      for (var i = 0; i < MANIFEST_TILES.length; i++) {
        var cell = MANIFEST_TILES[i];
        if (!cell.n) continue;
        var w = densityWeight(cell.n);
        var rgb = densityRGB(w);
        var size = Math.round(22 + w * 14);
        var m = L.marker([cell.c[0], cell.c[1]], {
          icon: L.divIcon({
            className: '',
            html: '<div class="count-bubble" style="width:' + size + 'px;height:' + size + 'px;background:rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.18);border:1px solid rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.78)">' + fmt(cell.n) + '</div>',
            iconSize: [size, size]
          }),
          keyboard: false,
          title: fmt(cell.n) + ' · ' + t('stat_archive')
        });
        m.on('click', (function (tileRef) {
          return function () { map.fitBounds([[tileRef.bbox[0], tileRef.bbox[1]], [tileRef.bbox[2], tileRef.bbox[3]]], { maxZoom: 6, animate: !REDUCE_MOTION }); };
        })(cell));
        aggLayer.addLayer(m);
      }
    }
    lastStats = { type: 'zoom', total: DATA.total };
    updateArchiveNote();
    renderResults([], false, true);
    refreshHeat();
  }

  function updateArchiveNote() {
    var note = $('#archive-note');
    if (!note || !DATA || !lastStats) return;
    var s = lastStats, text = '';
    if (s.type === 'zoom') text = t('archive_note_zoom', { total: fmt(s.total) });
    else if (s.type === 'partial') text = t('archive_note_partial', { shown: fmt(s.shown), total: fmt(s.total) });
    else if (s.type === 'visible_capped') text = t('archive_note_visible_capped', { shown: fmt(s.shown), total: fmt(s.total) });
    else if (s.type === 'filtered_partial') text = t('archive_note_filtered_partial', { shown: fmt(s.shown) });
    else if (s.type === 'filtered') text = t('archive_note_filtered', { shown: fmt(s.shown) });
    else if (s.type === 'filtered_capped') text = t('archive_note_filtered_capped', { shown: fmt(s.shown), total: fmt(s.total) });
    note.textContent = text;
  }

  function rowToObj(ref) {
    var td = tileData(ref.t);
    if (!td) return null;
    var r = td.r[ref.i];
    if (!r) return null;
    var ex = r[6] >= 0 ? td.e[r[6]] : null;
    var url = r[7] >= 0 && td.u ? td.u[r[7]] : '';
    return {
      idx: ref, lat: r[0] / 1e5, lng: r[1] / 1e5, date: r[2],
      shape: DATA.shapes[r[3]] || '', family: DATA.shapeFamilies[r[8]] || 'other',
      country: DATA.countries[r[4]] || '', source: DATA.sources[r[5]] || '',
      region: ex ? ex[0] : '', summary: ex ? ex[1] : '', url: safeHttp(url)
    };
  }

  function matchesQuery(o, code, source, family, q) {
    if (!q) return true;
    var hay = fold([code, countryName(code), o.region, o.summary, shapeLabel(o.shape), familyLabel(family), o.url].join(' '));
    return hay.indexOf(q) >= 0;
  }

  function renderArchive() {
    if (!DATA || !archiveLayer || !map) return;
    var f = currentFilters();
    var filtered = isFiltered(f);
    var z = map.getZoom();
    if (!filtered && z < TILE_MIN_ZOOM) { renderAggregates(); return; }
    if (aggLayer) aggLayer.clearLayers();
    if (filtered) ensureAllTiles();

    var shapes = DATA.shapes, families = DATA.shapeFamilies, countries = DATA.countries, sources = DATA.sources;
    var q = fold(f.q);
    var loadedAll = ALL_ROWS.length >= DATA.total;
    var bounds = null, visTiles = null;
    if (!filtered) {
      var b = map.getBounds();
      var dLat = Math.max(1.5, (b.getNorth() - b.getSouth()) * 0.2);
      var dLng = Math.max(1.5, (b.getEast() - b.getWest()) * 0.2);
      bounds = { latMin: b.getSouth() - dLat, latMax: b.getNorth() + dLat, lngMin: b.getWest() - dLng, lngMax: b.getEast() + dLng };
      visTiles = {};
      for (var vi = 0; vi < MANIFEST_TILES.length; vi++) {
        var mt = MANIFEST_TILES[vi];
        if (tileIntersects(mt, bounds.latMin, bounds.latMax, bounds.lngMin, bounds.lngMax)) visTiles[mt.id] = true;
      }
    }

    var matchRefs = [];
    var visibleCount = 0;
    var minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    var filterCountry = f.country, filterFamily = f.family, filterSource = f.source, filterDecade = f.decade;
    var familyIdx = -1;
    if (filterFamily) familyIdx = families.indexOf(filterFamily);

    for (var k = 0; k < ALL_ROWS.length; k++) {
      var ref = ALL_ROWS[k];
      var td = tileData(ref.t);
      if (!td) continue;
      if (!filtered && visTiles && !visTiles[ref.t]) continue;
      var r = td.r[ref.i];
      var lat = r[0] / 1e5, lng = r[1] / 1e5;
      if (!filtered) {
        if (bounds && !inBoundsWrapped(lat, lng, bounds)) continue;
      } else {
        if (filterCountry && countries[r[4]] !== filterCountry) continue;
        if (familyIdx >= 0 && r[8] !== familyIdx) continue;
        if (filterSource && sources[r[5]] !== filterSource) continue;
        if (filterDecade) { var y = Math.floor(r[2] / 10000); if (y < +filterDecade || y > +filterDecade + 9) continue; }
        if (q) {
          var ex = r[6] >= 0 ? td.e[r[6]] : null;
          var url = r[7] >= 0 && td.u ? td.u[r[7]] : '';
          var o = {
            region: ex ? ex[0] : '', summary: ex ? ex[1] : '', shape: shapes[r[3]] || '',
            url: safeHttp(url)
          };
          if (!matchesQuery(o, countries[r[4]] || '', sources[r[5]] || '', families[r[8]] || 'other', q)) continue;
        }
      }
      if (filtered) {
        matchRefs.push(ref);
      } else {
        visibleCount++;
        if (matchRefs.length < MAX_MARKERS) matchRefs.push(ref);
      }
      if (lat < minLat) minLat = lat; if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng; if (lng > maxLng) maxLng = lng;
    }

    var capped = false, totalCount = 0;
    if (filtered) {
      totalCount = matchRefs.length;
      if (loadedAll) {
        matchRefs.sort(function (a, b) { return (tileData(b.t).r[b.i][2] || 0) - (tileData(a.t).r[a.i][2] || 0); });
        capped = totalCount > MAX_MARKERS;
        if (capped) matchRefs = matchRefs.slice(0, MAX_MARKERS);
      } else {
        // While the remaining tiles arrive, keep only a light sample of markers.
        if (matchRefs.length > 1200) matchRefs = matchRefs.slice(0, 1200);
      }
    } else {
      totalCount = visibleCount;
      capped = visibleCount > MAX_MARKERS;
    }

    var markers = [];
    var heatPts = [];
    for (var m = 0; m < matchRefs.length; m++) {
      var ref2 = matchRefs[m];
      var td2 = tileData(ref2.t);
      if (!td2) continue;
      var r2 = td2.r[ref2.i];
      var lat2 = r2[0] / 1e5, lng2 = r2[1] / 1e5;
      var fam = families[r2[8]] || 'other';
      var color = familyColor(fam);
      var marker = L.marker([lat2, lng2], {
        icon: L.divIcon({ className: '', html: '<div class="pin" style="background:' + color + '"></div>', iconSize: [10, 10] }),
        keyboard: false
      });
      marker.__ref = ref2;
      marker.on('click', function () { openArchiveDetail(this.__ref); });
      markers.push(marker);
      heatPts.push([lat2, lng2]);
    }

    addMarkersToLayer(archiveLayer, markers);
    lastHeatPoints = heatPts;

    if (filtered) {
      if (!loadedAll) lastStats = { type: 'filtered_partial', shown: totalCount };
      else if (capped) lastStats = { type: 'filtered_capped', shown: markers.length, total: totalCount };
      else lastStats = { type: 'filtered', shown: totalCount };
    } else {
      if (capped) lastStats = { type: 'visible_capped', shown: markers.length, total: totalCount };
      else lastStats = { type: 'partial', shown: markers.length, total: DATA.total };
    }
    updateArchiveNote();
    refreshHeat();

    var resultItems = (filtered && loadedAll) ? matchRefs.slice(0, MAX_RESULTS) : [];
    renderResults(resultItems, filtered, loadedAll);

    if (filtered && loadedAll && totalCount > 0) {
      var key = [f.q, f.country, f.family, f.source, f.decade].join('|');
      if (key !== lastFitKey && isFinite(minLat)) {
        lastFitKey = key;
        try {
          if (markers.length || minLat <= maxLat) map.fitBounds([[minLat, minLng], [maxLat, maxLng]], { padding: [28, 28], maxZoom: 7, animate: !REDUCE_MOTION });
        } catch (e) { /* ignore */ }
      }
    } else if (!filtered) {
      lastFitKey = '';
    }
  }

  function refreshHeat() {
    if (!heatLayer || !map || !layerState.heat) return;
    var z = map.getZoom();
    var f = currentFilters();
    var pts;
    if (z < TILE_MIN_ZOOM && !isFiltered(f)) {
      var denom = Math.log(5000);
      pts = [];
      for (var i = 0; i < MANIFEST_TILES.length; i++) {
        var c = MANIFEST_TILES[i];
        if (!c.n) continue;
        pts.push([c.c[0], c.c[1], Math.max(0.08, Math.min(1, Math.log(1 + c.n) / denom))]);
      }
      heatLayer.setOptions({ radius: 32, blur: 24, maxZoom: z });
    } else {
      pts = lastHeatPoints.map(function (p) { return [p[0], p[1], 0.4]; });
      heatLayer.setOptions({ radius: 20, blur: 16, maxZoom: z });
    }
    heatLayer.setLatLngs(pts);
  }

  // ---------------------------------------------------------------- filters + charts
  function rebuildFilters() {
    if (!DATA) return;
    var cSel = $('#country'), fSel = $('#family'), sSel = $('#source'), dSel = $('#decade');
    if (!cSel || !fSel || !sSel || !dSel) return;
    function fill(sel, items, labelFn) {
      var cur = sel.value;
      clear(sel);
      var o0 = el('option', '', t('f_all')); o0.value = ''; sel.appendChild(o0);
      items.forEach(function (it) {
        var o = el('option', '', labelFn ? labelFn(it) : it);
        o.value = it;
        sel.appendChild(o);
      });
      sel.value = items.indexOf(cur) >= 0 ? cur : '';
    }
    var countries = DATA.countryCounts.map(function (x) { return x[0]; }).filter(function (c) { return c && c !== 'XX'; });
    countries.sort(function (a, b) { return countryName(a).localeCompare(countryName(b), lang); });
    fill(cSel, countries, function (c) { return countryName(c); });
    fill(fSel, DATA.shapeFamilies, function (fcode) { return familyLabel(fcode); });
    fill(sSel, DATA.sources, function (src) { return sourceLabel(src); });
    fill(dSel, DATA.decades.map(String), function (d) { return d + 's'; });
  }

  function currentFilters() {
    return {
      q: ($('#q') && $('#q').value || '').trim(),
      country: ($('#country') && $('#country').value) || '',
      family: ($('#family') && $('#family').value) || '',
      source: ($('#source') && $('#source').value) || '',
      decade: ($('#decade') && $('#decade').value) || ''
    };
  }

  function renderResults(items, filtered, loadedAll) {
    var box = $('#archive-results');
    var list = $('#archive-results-items');
    if (!box || !list) return;
    if (!filtered || !loadedAll) { box.hidden = true; clear(list); return; }
    box.hidden = false;
    clear(list);
    if (!items.length) {
      list.appendChild(el('p', 'note', t('archive_results_empty')));
      return;
    }
    items.forEach(function (ref) {
      var o = rowToObj(ref);
      if (!o) return;
      var btn = el('button', 'result-item');
      btn.type = 'button';
      var strong = el('strong');
      var dot = el('span', 'result-dot');
      dot.style.background = familyColor(o.family);
      strong.appendChild(dot);
      strong.appendChild(document.createTextNode((countryName(o.country) || t('no_country')) + ' · ' + (shapeLabel(o.shape) || familyLabel(o.family))));
      var sub = el('span', '', fmtDate(o.date) + (o.region ? ' · ' + o.region : '') + ' · ' + sourceLabel(o.source));
      btn.appendChild(strong); btn.appendChild(sub);
      btn.addEventListener('click', function () { openArchiveDetail(ref); });
      list.appendChild(btn);
    });
  }

  function renderMeta() {
    var meta = $('#archive-meta');
    if (!meta || !DATA) return;
    meta.textContent = t('meta_template', {
      date: fmtGenerated(DATA.generated), total: fmt(DATA.total),
      countries: fmt(DATA.countries.filter(function (c) { return !!c && c !== 'XX'; }).length),
      sources: fmt(DATA.sources.length)
    });
  }

  function renderSourceChips() {
    var box = $('#source-chips');
    if (!box || !DATA) return;
    clear(box);
    DATA.sources.forEach(function (src) {
      var a = el('a');
      a.href = SOURCE_URLS[src] || '#';
      a.target = '_blank'; a.rel = 'noopener';
      a.appendChild(document.createTextNode(sourceLabel(src)));
      var n = DATA.sourceCounts && DATA.sourceCounts[src] != null ? DATA.sourceCounts[src] : 0;
      a.appendChild(el('strong', '', fmt(n)));
      box.appendChild(a);
    });
  }

  function barRow(label, valueText, ratio, color, dotClass) {
    var row = el('div', 'bar-row');
    var lab = el('span', 'bar-label');
    if (dotClass) lab.appendChild(el('i', 'dot ' + dotClass));
    lab.appendChild(document.createTextNode(label));
    lab.title = label;
    var track = el('span', 'bar-track');
    var fill = el('span', 'bar-fill');
    fill.style.setProperty('--v', String(Math.max(0, Math.min(1, ratio))));
    if (color) fill.style.setProperty('--bar-color', color);
    track.appendChild(fill);
    var val = el('span', 'bar-value', valueText);
    row.appendChild(lab); row.appendChild(track); row.appendChild(val);
    return row;
  }

  function renderCharts() {
    if (!DATA) return;
    renderDecadeChart();
    renderCountryChart();
    renderFamilyChart();
    renderSourceChart();
  }

  function renderDecadeChart() {
    var box = $('#chart-decades');
    if (!box || !DATA) return;
    clear(box);
    var keys = Object.keys(DATA.decadeCounts || {}).sort(function (a, b) { return +a - +b; });
    if (!keys.length) { box.appendChild(el('p', 'chart-empty', '—')); return; }
    var max = 0; keys.forEach(function (k) { if (DATA.decadeCounts[k] > max) max = DATA.decadeCounts[k]; });
    var visual = el('div', 'decade-bars');
    visual.setAttribute('aria-hidden', 'true');
    var sr = el('ul', 'sr-only');
    keys.forEach(function (k) {
      var n = DATA.decadeCounts[k] || 0;
      var ratio = max ? n / max : 0;
      var col = el('div', 'decade-col');
      col.title = k + '–' + (parseInt(k, 10) + 9) + ': ' + fmt(n);
      col.appendChild(el('span', 'decade-val', fmtCompact(n)));
      var track = el('span', 'decade-track');
      var bar = el('span', 'decade-bar');
      bar.style.setProperty('--v', ratio.toFixed(4));
      track.appendChild(bar);
      col.appendChild(track);
      col.appendChild(el('span', 'decade-year', k));
      visual.appendChild(col);
      var li = el('li', '', t('sr_reports', { label: k + '–' + (parseInt(k, 10) + 9), n: fmt(n) }));
      sr.appendChild(li);
    });
    box.appendChild(visual); box.appendChild(sr);
  }

  function renderCountryChart() {
    var box = $('#chart-countries');
    if (!box || !DATA) return;
    clear(box);
    var rows = DATA.countryCounts.slice(0, 10).filter(function (x) { return x[0] && x[0] !== 'XX'; });
    if (!rows.length) { box.appendChild(el('p', 'chart-empty', '—')); return; }
    var max = rows[0][1] || 1;
    rows.forEach(function (x) {
      box.appendChild(barRow(countryName(x[0]), fmt(x[1]), x[1] / max, '#38BDF8'));
    });
  }

  function renderFamilyChart() {
    var box = $('#chart-families');
    if (!box || !DATA) return;
    clear(box);
    var total = DATA.total || 1;
    var rows = DATA.shapeFamilies.map(function (code) { return { code: code, n: (DATA.shapeFamilyCounts && DATA.shapeFamilyCounts[code]) || 0 }; });
    rows.sort(function (a, b) { return b.n - a.n; });
    rows.forEach(function (x) {
      var text = fmt(x.n) + ' · ' + (Math.round(x.n / total * 1000) / 10).toLocaleString(locale(), { maximumFractionDigits: 1 }) + '%';
      box.appendChild(barRow(familyLabel(x.code), text, x.n / total, familyColor(x.code), 'fam-' + x.code));
    });
  }

  function renderSourceChart() {
    var box = $('#chart-sources');
    if (!box || !DATA) return;
    clear(box);
    var total = DATA.total || 1;
    var rows = DATA.sources.map(function (s) { return { s: s, n: (DATA.sourceCounts && DATA.sourceCounts[s]) || 0 }; });
    rows.sort(function (a, b) { return b.n - a.n; });
    rows.forEach(function (x) {
      var pct = Math.round(x.n / total * 1000) / 10;
      var text = fmt(x.n) + ' · ' + pct.toLocaleString(locale(), { maximumFractionDigits: 1 }) + '%';
      box.appendChild(barRow(sourceLabel(x.s), text, x.n / total, '#4ADE80'));
    });
  }

  // ---------------------------------------------------------------- community
  function communityHeaders(extra) {
    var h = { apikey: SUPABASE_KEY };
    if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    return h;
  }

  function loadCommunity() {
    communityState = 'loading';
    renderCommunity();
    return fetch(SUPABASE_URL + '/rest/v1/public_submissions?select=*&order=observed_at.desc&limit=500', { headers: communityHeaders() })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (items) { communityItems = Array.isArray(items) ? items : []; communityState = 'ok'; renderCommunity(); return communityItems; })
      .catch(function () { communityState = 'error'; renderCommunity(); return []; });
  }

  function communityMarker(item) {
    var lat = Number(item.latitude), lng = Number(item.longitude);
    if (!isFinite(lat) || !isFinite(lng) || !item) return null;
    var icon = L.divIcon({ className: '', html: '<div class="pin community' + (item.photo_path ? ' has-photo' : '') + '"></div>', iconSize: [14, 14] });
    var m = L.marker([lat, lng], { icon: icon, keyboard: false });
    m.on('click', function () { openCommunityDetail(item); });
    return m;
  }

  function renderCommunity() {
    var stat = $('#stat-community');
    if (stat) stat.textContent = communityState === 'ok' ? fmt(communityItems.length) : '—';
    var list = $('#community-list');
    if (!list) return;
    clear(list);
    if (communityState === 'loading' && !communityItems.length) {
      list.appendChild(el('p', 'muted', t('loading_community')));
    } else if (communityState === 'error' && !communityItems.length) {
      list.appendChild(el('p', 'muted', t('error_community')));
      var retry = el('button', 'btn ghost small', t('community_retry'));
      retry.type = 'button';
      retry.addEventListener('click', loadCommunity);
      list.appendChild(retry);
    } else if (!communityItems.length) {
      list.appendChild(el('p', 'muted', t('empty_community')));
    } else {
      var frag = document.createDocumentFragment();
      communityItems.forEach(function (item) {
        var card = el('button', 'card');
        card.type = 'button';
        var photo = photoUrl(item.photo_path);
        if (photo) {
          var img = document.createElement('img');
          img.loading = 'lazy'; img.alt = item.title || t('community_photo_alt'); img.src = photo;
          img.onerror = function () { img.remove(); };
          card.appendChild(img);
        }
        var body = el('div', 'card-body');
        body.appendChild(el('h3', '', item.title || ''));
        body.appendChild(el('p', '', item.description || ''));
        var meta = el('div', 'meta-row');
        var date = fmtObserved(item.observed_at);
        var place = [item.place, item.country ? countryName(String(item.country).toUpperCase()) : ''].filter(Boolean).join(' · ');
        [date, place || t('anonymous'), shapeLabel(item.shape), ago(item.created_at)].forEach(function (txt, k) {
          meta.appendChild(el('span', 'pill' + (k === 2 ? ' violet' : ''), txt || '—'));
        });
        body.appendChild(meta);
        card.appendChild(body);
        card.addEventListener('click', function () { openCommunityDetail(item); });
        frag.appendChild(card);
      });
      list.appendChild(frag);
    }
    if (communityLayer) {
      var valid = communityItems.map(communityMarker).filter(Boolean);
      addMarkersToLayer(communityLayer, valid);
    }
  }

  // ---------------------------------------------------------------- panels
  function setPanel(next) {
    panel = next === 'community' ? 'community' : 'archive';
    $all('[data-panel]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-panel') === panel ? 'true' : 'false'); });
    var ap = $('#archive-panel'), cp = $('#community-panel');
    if (ap) ap.hidden = panel !== 'archive';
    if (cp) cp.hidden = panel !== 'community';
    if (panel === 'community' && !layerState.community) setLayerVisibility('community', true);
    if (panel === 'archive' && !layerState.archive) setLayerVisibility('archive', true);
  }

  // ---------------------------------------------------------------- detail dialog
  function setDetailHash(hash) {
    if (!hash) return;
    try { history.replaceState(null, '', location.pathname + location.search + '#' + hash); } catch (e) { /* ignore */ }
  }
  function clearDetailHash() {
    if (/^#(case|community)=/.test(location.hash)) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    }
  }

  function openDetailShell(kicker, title) {
    var dlg = detailDialog || (detailDialog = $('#detail-dialog'));
    if (!dlg) return null;
    var k = $('#detail-kicker'), ti = $('#detail-title'), body = $('#detail-body');
    if (!k || !ti || !body) return null;
    k.textContent = kicker || '';
    ti.textContent = title || '';
    clear(body);
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
      else dlg.setAttribute('open', '');
    } else {
      dlg.setAttribute('open', '');
    }
    document.documentElement.classList.add('modal-open');
    return body;
  }
  function closeDetail() {
    var dlg = detailDialog || $('#detail-dialog');
    if (dlg && dlg.open) dlg.close();
    document.documentElement.classList.remove('modal-open');
  }
  function kv(label, value) {
    var d = el('div', 'kv');
    d.appendChild(el('span', '', label));
    d.appendChild(el('strong', '', value == null || value === '' ? '—' : String(value)));
    return d;
  }
  function detailActionButton(label, handler) {
    var btn = el('button', 'btn ghost small', label);
    btn.type = 'button';
    btn.addEventListener('click', function () { handler(btn); });
    return btn;
  }
  function copyText(text, btn) {
    function done() {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = t('detail_link_copied');
      setTimeout(function () { btn.textContent = old; }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove();
    } catch (e) { /* ignore */ }
  }
  function shareOrCopy(title, text, url, btn) {
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).catch(function () { /* cancelled */ });
      return;
    }
    copyText(text + ' ' + url, btn);
  }

  function openArchiveDetail(ref) {
    var o = rowToObj(ref);
    if (!o) return;
    var title = (o.shape ? shapeLabel(o.shape) + ' · ' : '') + (countryName(o.country) || t('no_country'));
    var body = openDetailShell(t('archive_kicker') + ' · ' + sourceLabel(o.source), title);
    if (!body) return;
    var grid = el('div', 'detail-grid');
    grid.appendChild(kv(t('detail_date'), fmtDate(o.date)));
    grid.appendChild(kv(t('detail_country'), countryName(o.country) || t('no_country')));
    if (o.region) grid.appendChild(kv(t('detail_place'), o.region));
    grid.appendChild(kv(t('detail_shape'), o.shape ? shapeLabel(o.shape) : '—'));
    grid.appendChild(kv(t('detail_family'), familyLabel(o.family)));
    grid.appendChild(kv(t('detail_source'), sourceLabel(o.source)));
    grid.appendChild(kv(t('detail_coords'), o.lat.toFixed(2) + ', ' + o.lng.toFixed(2)));
    grid.appendChild(kv(t('detail_precision'), t('detail_precision_hist')));
    body.appendChild(grid);
    if (o.summary) body.appendChild(el('p', 'detail-text', o.summary));
    var actions = el('div', 'detail-actions');
    if (o.url) {
      var a = el('a', 'btn ghost small detail-link', t('detail_view_source') + ' ↗');
      a.href = o.url; a.target = '_blank'; a.rel = 'noopener';
      actions.appendChild(a);
    }
    var url = location.origin + location.pathname + location.search + '#case=' + ref.t + '.' + ref.i;
    var share = detailActionButton(t('detail_share'), function (btn) { shareOrCopy(t('detail_share_text'), title, url, btn); });
    var copy = detailActionButton(t('detail_copy_link'), function (btn) { copyText(url, btn); });
    actions.appendChild(share); actions.appendChild(copy);
    body.appendChild(actions);
    setDetailHash('case=' + ref.t + '.' + ref.i);
  }

  function openCommunityDetail(item) {
    if (!item) return;
    var body = openDetailShell(t('community_kicker'), item.title || '—');
    if (!body) return;
    var photo = photoUrl(item.photo_path);
    if (photo) {
      var img = document.createElement('img');
      img.src = photo; img.alt = item.title || t('community_photo_alt'); img.loading = 'lazy';
      img.onerror = function () { img.remove(); };
      body.appendChild(img);
    }
    var grid = el('div', 'detail-grid');
    grid.appendChild(kv(t('detail_date'), fmtObserved(item.observed_at)));
    grid.appendChild(kv(t('detail_shape'), shapeLabel(item.shape) || '—'));
    grid.appendChild(kv(t('detail_country'), item.country ? countryName(String(item.country).toUpperCase()) : '—'));
    grid.appendChild(kv(t('detail_place'), item.place || '—'));
    grid.appendChild(kv(t('detail_precision'), item.location_precision === 'exact' ? t('exact') : t('approx')));
    grid.appendChild(kv(t('detail_coords'), Number(item.latitude).toFixed(2) + ', ' + Number(item.longitude).toFixed(2)));
    body.appendChild(grid);
    if (item.description) body.appendChild(el('p', 'detail-text', item.description));
    body.appendChild(el('p', 'muted', (item.display_name || t('anonymous')) + ' · ' + ago(item.created_at)));
    var actions = el('div', 'detail-actions');
    var url = location.origin + location.pathname + location.search + '#community=' + encodeURIComponent(item.id || '');
    var title = item.title || t('detail_share_text');
    var share = detailActionButton(t('detail_share'), function (btn) { shareOrCopy(title, (item.title || '') + ' · ' + (item.place || ''), url, btn); });
    var copy = detailActionButton(t('detail_copy_link'), function (btn) { copyText(url, btn); });
    var appLink = el('a', 'btn primary small', t('cta_get_app'));
    appLink.href = '#download';
    appLink.addEventListener('click', function () { closeDetail(); });
    actions.appendChild(share); actions.appendChild(copy); actions.appendChild(appLink);
    body.appendChild(actions);
    if (item.id) setDetailHash('community=' + encodeURIComponent(item.id));
  }

  // ---------------------------------------------------------------- hash links
  function parseHash() {
    var h = location.hash || '';
    if (h.indexOf('#case=') === 0) {
      var m = h.slice(6).match(/^(\d+)\.(\d+)$/);
      if (m) return { type: 'case', tile: parseInt(m[1], 10), row: parseInt(m[2], 10) };
    }
    if (h.indexOf('#community=') === 0) return { type: 'community', id: decodeURIComponent(h.slice(11)) };
    return null;
  }
  function openCaseFromHash(p) {
    if (!p || p.type !== 'case' || !DATA) return;
    var tile = null;
    for (var i = 0; i < MANIFEST_TILES.length; i++) if (MANIFEST_TILES[i].id === p.tile) { tile = MANIFEST_TILES[i]; break; }
    if (!tile) return;
    ensureTile(tile).then(function (d) {
      if (d && p.row >= 0 && p.row < d.r.length) {
        if (!layerState.archive) setLayerVisibility('archive', true);
        setPanel('archive');
        openArchiveDetail({ t: p.tile, i: p.row });
      }
    });
  }
  function openCommunityFromHash(p) {
    if (!p || p.type !== 'community' || communityState !== 'ok') return;
    var found = communityItems.filter(function (x) { return String(x.id) === String(p.id); })[0];
    if (!found) return;
    if (!layerState.community) setLayerVisibility('community', true);
    setPanel('community');
    openCommunityDetail(found);
  }
  function handleHash() {
    var p = parseHash();
    if (!p) return;
    if (p.type === 'case') openCaseFromHash(p);
    else openCommunityFromHash(p);
  }

  // ---------------------------------------------------------------- language
  function updateZoomLabels() {
    if (!zoomControl) return;
    try {
      if (zoomControl._zoomInButton) { zoomControl._zoomInButton.title = t('zoom_in'); zoomControl._zoomInButton.setAttribute('aria-label', t('zoom_in')); }
      if (zoomControl._zoomOutButton) { zoomControl._zoomOutButton.title = t('zoom_out'); zoomControl._zoomOutButton.setAttribute('aria-label', t('zoom_out')); }
    } catch (e) { /* ignore */ }
  }

  function applyLang(next, updateUrl) {
    lang = I18N[next] ? next : 'es';
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.title = t('page_title');
    $all('[data-i18n]').forEach(function (node) { node.textContent = t(node.getAttribute('data-i18n')); });
    $all('[data-i18n-ph]').forEach(function (node) { node.setAttribute('placeholder', t(node.getAttribute('data-i18n-ph'))); });
    $all('[data-i18n-aria]').forEach(function (node) { node.setAttribute('aria-label', t(node.getAttribute('data-i18n-aria'))); });
    $all('[data-setlang]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-setlang') === lang ? 'true' : 'false'); });
    try { localStorage.setItem('ufo_lang', lang); } catch (e) { /* ignore */ }
    if (updateUrl && window.history && history.replaceState) {
      try {
        var u = new URL(location.href);
        if (lang === 'es') u.searchParams.delete('lang'); else u.searchParams.set('lang', lang);
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      } catch (e) { /* ignore */ }
    }
    displayNames = null;
    updateZoomLabels();
    if (DATA) {
      rebuildFilters(); renderMeta(); renderSourceChips(); renderCharts(); renderLegend(); renderArchive();
    } else {
      renderLegend();
    }
    renderCommunity();
    if (detailDialog && detailDialog.open) closeDetail();
  }

  function resolveInitialLang() {
    var params = new URLSearchParams(location.search);
    var q = params.get('lang');
    if (q && I18N[q]) return q;
    try { var saved = localStorage.getItem('ufo_lang'); if (saved && I18N[saved]) return saved; } catch (e) { /* ignore */ }
    var nav = (navigator.language || 'es').slice(0, 2).toLowerCase();
    if (nav === 'pt') return 'pt';
    if (nav === 'en') return 'en';
    return 'es';
  }

  // ---------------------------------------------------------------- boot
  function bind() {
    $all('[data-setlang]').forEach(function (b) {
      b.addEventListener('click', function () { applyLang(b.getAttribute('data-setlang'), true); });
    });
    $all('[data-toggle-layer]').forEach(function (b) {
      b.addEventListener('click', function () { setLayerVisibility(b.getAttribute('data-toggle-layer'), !layerState[b.getAttribute('data-toggle-layer')]); });
    });
    $all('[data-panel]').forEach(function (b) {
      b.addEventListener('click', function () { setPanel(b.getAttribute('data-panel')); });
    });
    var debounced = debounce(function () { lastFitKey = ''; renderArchive(); }, 240);
    var q = $('#q'); if (q) q.addEventListener('input', debounced);
    ['country', 'family', 'source', 'decade'].forEach(function (id) {
      var node = $('#' + id);
      if (node) node.addEventListener('change', function () { lastFitKey = ''; renderArchive(); });
    });
    var clr = $('#clear-filters');
    if (clr) clr.addEventListener('click', function () {
      var qe = $('#q'); if (qe) qe.value = '';
      ['country', 'family', 'source', 'decade'].forEach(function (id) { var n = $('#' + id); if (n) n.value = ''; });
      lastFitKey = '';
      renderArchive();
    });
    detailDialog = detailDialog || $('#detail-dialog');
    var dclose = $('#detail-close'); if (dclose) dclose.addEventListener('click', closeDetail);
    if (detailDialog) {
      detailDialog.addEventListener('close', function () {
        document.documentElement.classList.remove('modal-open');
        clearDetailHash();
      });
      detailDialog.addEventListener('click', function (ev) { if (ev.target === detailDialog) closeDetail(); });
    }
    window.addEventListener('online', function () { if (communityState === 'error') loadCommunity().then(handleHash); });
    window.addEventListener('hashchange', handleHash);
  }

  function updateStats() {
    if (!DATA) return;
    var a = $('#stat-archive'), c = $('#stat-countries'), s = $('#stat-sources');
    if (a) a.textContent = fmt(DATA.total);
    if (c) c.textContent = fmt(DATA.countries.filter(function (x) { return !!x && x !== 'XX'; }).length);
    if (s) s.textContent = fmt(DATA.sources.length);
  }

  function loadArchiveData() {
    return fetch('data/manifest.json?v=20261231')
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (m) {
        DATA = m;
        MANIFEST_TILES = m.tiles || [];
        tiles = {}; ALL_ROWS = []; allTilesRequested = false; lastFitKey = '';
        updateStats();
        rebuildFilters();
        renderMeta(); renderSourceChips(); renderCharts();
        scheduleTiles();
        return m;
      })
      .catch(function () { showMapMsg(t('archive_load_error'), true); return null; });
  }

  function init() {
    lang = resolveInitialLang();
    detailDialog = $('#detail-dialog');
    initMap();
    bind();
    applyLang(lang, false);
    var pending = parseHash();
    loadArchiveData().then(function (m) {
      if (m && pending && pending.type === 'case') openCaseFromHash(pending);
      else if (m && parseHash() && parseHash().type === 'case') openCaseFromHash(parseHash());
    });
    loadCommunity().then(function () {
      if (pending && pending.type === 'community') openCommunityFromHash(pending);
      else if (parseHash() && parseHash().type === 'community') openCommunityFromHash(parseHash());
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
