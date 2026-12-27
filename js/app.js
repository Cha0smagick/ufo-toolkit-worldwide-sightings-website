/* UFO Toolkit — worldwide sightings map + anonymous community submissions.
   Static site: Leaflet + compact archive data (window.UFO_DATA) + Supabase REST (publishable key, RLS-protected). */
(function () {
  'use strict';

  // ---------------------------------------------------------------- config
  var SUPABASE_URL = 'https://fdsgyeqarnvxttivprhj.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_92JnDDLEAfKkR57raJ5zAg_z8J9DeQA';
  var BUCKET = 'submission-photos';
  var APP_REPO = 'https://github.com/Cha0smagick/ufo-toolkit-app';
  var PHOTO_MAX_BYTES = 3 * 1024 * 1024;
  var DEFAULT_ARCHIVE_LIMIT = 20000;
  var FILTERED_ARCHIVE_LIMIT = 45000;

  var SHAPES = ['light', 'orb', 'disc', 'triangle', 'cylinder', 'formation', 'fireball', 'sphere', 'other', 'unknown'];
  var SHAPE_COLORS = {
    light: '#FB923C', fireball: '#FB923C', flash: '#FB923C',
    orb: '#A78BFA', sphere: '#A78BFA', round: '#A78BFA', circle: '#22D3EE',
    disc: '#22D3EE', disk: '#22D3EE', oval: '#22D3EE', saucer: '#22D3EE', egg: '#22D3EE',
    triangle: '#FBBF24', chevron: '#FBBF24', cone: '#FBBF24', boomerang: '#FBBF24',
    cylinder: '#60A5FA', cigar: '#60A5FA', rectangle: '#60A5FA', diamond: '#60A5FA', cube: '#60A5FA',
    formation: '#F472B6', changing: '#F472B6', cross: '#F472B6'
  };
  var DEFAULT_COLOR = '#38BDF8';

  var I18N = {
    es: {
      nav_map: 'Mapa', nav_community: 'Comunidad', nav_archive: 'Archivo', nav_app: 'App Android',
      cta_report: 'Reportar avistamiento',
      hero_eyebrow: 'MAPA MUNDIAL · COMUNIDAD ABIERTA',
      hero_title: 'Cada avistamiento cuenta. El tuyo también.',
      hero_lead: 'Explora reportes históricos de todos los continentes y los enviados por la comunidad, con foto y ubicación aproximada. Sin cuentas, sin anuncios.',
      stat_archive: 'reportes en el archivo', stat_countries: 'países', stat_community: 'reportes de la comunidad',
      layer_archive: 'Archivo histórico', layer_community: 'Comunidad',
      f_search: 'Buscar por país, región o forma', f_search_ph: 'Brasil, Argentina, Rusia…', f_country: 'País', f_shape: 'Forma',
      f_source: 'Fuente', f_decade: 'Década', f_all: 'Todos', f_clear: 'Limpiar filtros',
      community_intro: 'Reportes enviados desde la app y esta web. Se publican al instante y sin verificar.',
      legend_community: 'Comunidad (en vivo)', legend_archive: 'Archivo histórico',
      info_archive_title: 'Un archivo mundial abierto',
      info_archive_text: 'El archivo reúne reportes públicos de NUFORC (vía The UAP Atlas), GEIPAN/CNES, UFOSINT, God\'s Eye // UAP, uap.fun, ufojapan.xyz, ufo-com.net y ufocn.org, de más de 180 países. Son reportes sin verificar: su presencia no confirma ningún objeto. Las ubicaciones históricas son de ciudad o región; nunca señalamos domicilios.',
      info_community_title: 'Comunidad anónima, sin cuentas',
      info_community_text: 'Cualquiera puede enviar lo que vio, con foto o sin ella. Por defecto la ubicación se redondea a ~1 km; el autor puede elegir publicar el punto exacto. Las fotos se re-codifican para borrar sus metadatos EXIF/GPS. Hay límites anti-spam por dispositivo y por red.',
      rule_1: 'Sin datos personales: no incluyas caras, direcciones ni placas.',
      rule_2: 'Cuenta lo que viste con tus palabras; la duda también vale.',
      rule_3: 'El mapa publica reportes sin verificar; no prueba nada por sí solo.',
      app_title: 'Llévatelo al campo: UFO Toolkit para Android',
      app_text: 'Base mundial offline, identificación de aviones, satélites, planetas y pases, cámara con rumbo y GPS, diario de evidencia y avistamientos de la comunidad. Pago único de US$3,99. Sin anuncios ni cuentas.',
      app_cta: 'Ver la app en GitHub', repo_cta: 'Código de esta web', privacy_link: 'Privacidad',
      footer_note: 'Proyecto independiente. Sin relación con NOAA, CNES/GEIPAN, AARO ni ninguna agencia. Datos con atribución a sus fuentes.',
      form_title: 'Reportar al mapa público', form_intro: 'Aparece en el mapa y en la lista comunitaria. No necesitas cuenta.',
      form_what: '¿Qué viste? *', form_what_ph: 'Luz blanca fija, sin sonido…',
      form_desc: 'Descripción *', form_desc_ph: 'Hora, duración, movimiento, brillo, dirección…',
      form_shape: 'Forma', form_date: 'Fecha', form_time: 'Hora', form_where: 'Ubicación *',
      form_use_loc: 'Usar mi ubicación', form_pick_map: 'Elegir en el mapa',
      form_exact: 'Publicar ubicación exacta (por defecto se redondea a ~1 km)',
      form_photo: 'Foto (opcional)', form_photo_note: 'Se redimensiona y se borran los metadatos EXIF/GPS.',
      form_nick: 'Apodo (opcional)', form_nick_ph: 'Anónimo', form_place: 'Lugar o ciudad (opcional)',
      form_rules: 'Sin datos personales: nunca caras, direcciones ni placas. Los reportes son públicos y sin verificar.',
      form_cancel: 'Cancelar', form_send: 'Publicar reporte', form_sending: 'Publicando…',
      loc_none: 'Sin ubicación todavía. Usa tu ubicación o elige el punto en el mapa.',
      loc_picking: 'Haz clic en el mapa para fijar la ubicación.',
      loc_set: 'Ubicación: {lat}, {lng}',
      loc_approx_note: 'Se publicará redondeada (~1 km).',
      loc_exact_note: 'Se publicará el punto exacto.',
      err_title: 'Escribe un título de 3 a 90 caracteres.',
      err_desc: 'Describe lo que viste (10 a 800 caracteres).',
      err_loc: 'Falta la ubicación: usa tu ubicación o elige el punto en el mapa.',
      err_photo: 'La foto es demasiado grande. Prueba con otra.',
      err_offline: 'Sin conexión. El reporte no se envió.',
      err_rate: 'Demasiados reportes desde este dispositivo o red. Inténtalo más tarde.',
      err_invalid: 'Algún campo no es válido. Revisa el texto e inténtalo de nuevo.',
      err_server: 'El servidor no aceptó el reporte. Inténtalo más tarde.',
      ok_sent: 'Publicado. Tu reporte ya aparece en el mapa comunitario.',
      archive_note: 'Mostrando {shown} de {total} reportes (los más recientes). Acota con filtros o búsqueda.',
      archive_note_filtered: 'Mostrando {shown} de {total} coincidencias.',
      loading_community: 'Cargando reportes de la comunidad…',
      empty_community: 'Aún no hay reportes de la comunidad. Sé el primero.',
      error_community: 'No se pudieron cargar los reportes de la comunidad.',
      anonymous: 'Anónimo', approx: 'Ubicación aproximada (~1 km)', exact: 'Ubicación exacta compartida por el testigo',
      share: 'Compartir', copy_link: 'Copiar enlace', link_copied: 'Enlace copiado',
      detail_date: 'Fecha', detail_country: 'País', detail_place: 'Lugar', detail_shape: 'Forma', detail_source: 'Fuente',
      detail_coords: 'Coordenadas', detail_precision: 'Precisión', detail_view_source: 'Ver reporte original',
      report_this: 'Reportar algo parecido', close: 'Cerrar',
      ago_now: 'hace un momento', ago_min: 'hace {n} min', ago_h: 'hace {n} h', ago_d: 'hace {n} d',
      archive_kicker: 'ARCHIVO HISTÓRICO', community_kicker: 'COMUNIDAD · SIN VERIFICAR',
      page_title: 'UFO Toolkit — Mapa mundial de avistamientos OVNI/UAP'
    },
    en: {
      nav_map: 'Map', nav_community: 'Community', nav_archive: 'Archive', nav_app: 'Android app',
      cta_report: 'Report sighting',
      hero_eyebrow: 'WORLDWIDE MAP · OPEN COMMUNITY',
      hero_title: 'Every sighting counts. Yours too.',
      hero_lead: 'Explore historical reports from every continent plus community submissions, with photos and approximate locations. No accounts, no ads.',
      stat_archive: 'reports in the archive', stat_countries: 'countries', stat_community: 'community reports',
      layer_archive: 'Historical archive', layer_community: 'Community',
      f_search: 'Search by country, region or shape', f_search_ph: 'Brazil, Argentina, Russia…', f_country: 'Country', f_shape: 'Shape',
      f_source: 'Source', f_decade: 'Decade', f_all: 'All', f_clear: 'Clear filters',
      community_intro: 'Reports sent from the app and this site. Published instantly and unverified.',
      legend_community: 'Community (live)', legend_archive: 'Historical archive',
      info_archive_title: 'An open worldwide archive',
      info_archive_text: 'The archive gathers public reports from NUFORC (via The UAP Atlas), GEIPAN/CNES, UFOSINT, God\'s Eye // UAP, uap.fun, ufojapan.xyz, ufo-com.net and ufocn.org, from more than 180 countries. These are unverified reports: their presence confirms no object. Historical locations are city or region level; we never point at homes.',
      info_community_title: 'Anonymous community, no accounts',
      info_community_text: 'Anyone can submit what they saw, with or without a photo. By default the location is rounded to ~1 km; the author may choose to publish the exact point. Photos are re-encoded to strip EXIF/GPS metadata. Anti-spam limits apply per device and per network.',
      rule_1: 'No personal data: never include faces, addresses or license plates.',
      rule_2: 'Tell what you saw in your own words; doubt is welcome too.',
      rule_3: 'The map publishes unverified reports; it proves nothing by itself.',
      app_title: 'Take it to the field: UFO Toolkit for Android',
      app_text: 'Offline world database, aircraft, satellite, planet and pass identification, camera with bearing and GPS, evidence diary and community sightings. One-time US$3.99 purchase. No ads or accounts.',
      app_cta: 'View the app on GitHub', repo_cta: 'Website source', privacy_link: 'Privacy',
      footer_note: 'Independent project. Not affiliated with NOAA, CNES/GEIPAN, AARO or any agency. Data attributed to its sources.',
      form_title: 'Report to the public map', form_intro: 'It appears on the map and the community list. No account needed.',
      form_what: 'What did you see? *', form_what_ph: 'Steady white light, no sound…',
      form_desc: 'Description *', form_desc_ph: 'Time, duration, movement, brightness, direction…',
      form_shape: 'Shape', form_date: 'Date', form_time: 'Time', form_where: 'Location *',
      form_use_loc: 'Use my location', form_pick_map: 'Pick on the map',
      form_exact: 'Publish exact location (rounded to ~1 km by default)',
      form_photo: 'Photo (optional)', form_photo_note: 'Resized and EXIF/GPS metadata stripped.',
      form_nick: 'Nickname (optional)', form_nick_ph: 'Anonymous', form_place: 'Place or city (optional)',
      form_rules: 'No personal data: never faces, addresses or plates. Reports are public and unverified.',
      form_cancel: 'Cancel', form_send: 'Publish report', form_sending: 'Publishing…',
      loc_none: 'No location yet. Use your location or pick the point on the map.',
      loc_picking: 'Click on the map to set the location.',
      loc_set: 'Location: {lat}, {lng}',
      loc_approx_note: 'It will be published rounded (~1 km).',
      loc_exact_note: 'The exact point will be published.',
      err_title: 'Write a title of 3 to 90 characters.',
      err_desc: 'Describe what you saw (10 to 800 characters).',
      err_loc: 'Location missing: use your location or pick the point on the map.',
      err_photo: 'The photo is too large. Try another one.',
      err_offline: 'No connection. The report was not sent.',
      err_rate: 'Too many reports from this device or network. Try again later.',
      err_invalid: 'Some field is not valid. Check the text and try again.',
      err_server: 'The server did not accept the report. Try again later.',
      ok_sent: 'Published. Your report is already on the community map.',
      archive_note: 'Showing {shown} of {total} reports (most recent). Narrow down with filters or search.',
      archive_note_filtered: 'Showing {shown} of {total} matches.',
      loading_community: 'Loading community reports…',
      empty_community: 'No community reports yet. Be the first.',
      error_community: 'Could not load community reports.',
      anonymous: 'Anonymous', approx: 'Approximate location (~1 km)', exact: 'Exact location shared by the witness',
      share: 'Share', copy_link: 'Copy link', link_copied: 'Link copied',
      detail_date: 'Date', detail_country: 'Country', detail_place: 'Place', detail_shape: 'Shape', detail_source: 'Source',
      detail_coords: 'Coordinates', detail_precision: 'Precision', detail_view_source: 'View original report',
      report_this: 'Report something similar', close: 'Close',
      ago_now: 'just now', ago_min: '{n} min ago', ago_h: '{n} h ago', ago_d: '{n} d ago',
      archive_kicker: 'HISTORICAL ARCHIVE', community_kicker: 'COMMUNITY · UNVERIFIED',
      page_title: 'UFO Toolkit — Worldwide UFO/UAP sightings map'
    },
    pt: {
      nav_map: 'Mapa', nav_community: 'Comunidade', nav_archive: 'Arquivo', nav_app: 'App Android',
      cta_report: 'Relatar avistamento',
      hero_eyebrow: 'MAPA MUNDIAL · COMUNIDADE ABERTA',
      hero_title: 'Cada avistamento conta. O seu também.',
      hero_lead: 'Explore relatos históricos de todos os continentes e os enviados pela comunidade, com foto e localização aproximada. Sem contas, sem anúncios.',
      stat_archive: 'relatos no arquivo', stat_countries: 'países', stat_community: 'relatos da comunidade',
      layer_archive: 'Arquivo histórico', layer_community: 'Comunidade',
      f_search: 'Buscar por país, região ou forma', f_search_ph: 'Brasil, Argentina, Rússia…', f_country: 'País', f_shape: 'Forma',
      f_source: 'Fonte', f_decade: 'Década', f_all: 'Todos', f_clear: 'Limpar filtros',
      community_intro: 'Relatos enviados pelo app e por este site. Publicados na hora e sem verificação.',
      legend_community: 'Comunidade (ao vivo)', legend_archive: 'Arquivo histórico',
      info_archive_title: 'Um arquivo mundial aberto',
      info_archive_text: 'O arquivo reúne relatos públicos do NUFORC (via The UAP Atlas), GEIPAN/CNES, UFOSINT, God\'s Eye // UAP, uap.fun, ufojapan.xyz, ufo-com.net e ufocn.org, de mais de 180 países. São relatos sem verificação: sua presença não confirma nenhum objeto. As localizações históricas são de cidade ou região; nunca apontamos residências.',
      info_community_title: 'Comunidade anônima, sem contas',
      info_community_text: 'Qualquer pessoa pode enviar o que viu, com ou sem foto. Por padrão a localização é arredondada para ~1 km; o autor pode escolher publicar o ponto exato. As fotos são recodificadas para apagar metadados EXIF/GPS. Há limites anti-spam por dispositivo e por rede.',
      rule_1: 'Sem dados pessoais: não inclua rostos, endereços ou placas.',
      rule_2: 'Conte o que viu com suas palavras; a dúvida também vale.',
      rule_3: 'O mapa publica relatos sem verificação; não prova nada por si só.',
      app_title: 'Leve para o campo: UFO Toolkit para Android',
      app_text: 'Base mundial offline, identificação de aviões, satélites, planetas e passagens, câmera com rumo e GPS, diário de evidências e avistamentos da comunidade. Pagamento único de US$3,99. Sem anúncios nem contas.',
      app_cta: 'Ver o app no GitHub', repo_cta: 'Código deste site', privacy_link: 'Privacidade',
      footer_note: 'Projeto independente. Sem vínculo com NOAA, CNES/GEIPAN, AARO ou qualquer agência. Dados atribuídos às suas fontes.',
      form_title: 'Relatar ao mapa público', form_intro: 'Aparece no mapa e na lista da comunidade. Não precisa de conta.',
      form_what: 'O que você viu? *', form_what_ph: 'Luz branca fixa, sem som…',
      form_desc: 'Descrição *', form_desc_ph: 'Hora, duração, movimento, brilho, direção…',
      form_shape: 'Forma', form_date: 'Data', form_time: 'Hora', form_where: 'Localização *',
      form_use_loc: 'Usar minha localização', form_pick_map: 'Escolher no mapa',
      form_exact: 'Publicar localização exata (por padrão é arredondada para ~1 km)',
      form_photo: 'Foto (opcional)', form_photo_note: 'Redimensionada e com metadados EXIF/GPS removidos.',
      form_nick: 'Apelido (opcional)', form_nick_ph: 'Anônimo', form_place: 'Lugar ou cidade (opcional)',
      form_rules: 'Sem dados pessoais: nunca rostos, endereços ou placas. Os relatos são públicos e sem verificação.',
      form_cancel: 'Cancelar', form_send: 'Publicar relato', form_sending: 'Publicando…',
      loc_none: 'Sem localização ainda. Use sua localização ou escolha o ponto no mapa.',
      loc_picking: 'Clique no mapa para definir a localização.',
      loc_set: 'Localização: {lat}, {lng}',
      loc_approx_note: 'Será publicado arredondado (~1 km).',
      loc_exact_note: 'O ponto exato será publicado.',
      err_title: 'Escreva um título de 3 a 90 caracteres.',
      err_desc: 'Descreva o que viu (10 a 800 caracteres).',
      err_loc: 'Falta a localização: use sua localização ou escolha o ponto no mapa.',
      err_photo: 'A foto é muito grande. Tente outra.',
      err_offline: 'Sem conexão. O relato não foi enviado.',
      err_rate: 'Muitos relatos deste dispositivo ou rede. Tente mais tarde.',
      err_invalid: 'Algum campo não é válido. Revise o texto e tente de novo.',
      err_server: 'O servidor não aceitou o relato. Tente mais tarde.',
      ok_sent: 'Publicado. Seu relato já aparece no mapa da comunidade.',
      archive_note: 'Mostrando {shown} de {total} relatos (os mais recentes). Refine com filtros ou busca.',
      archive_note_filtered: 'Mostrando {shown} de {total} correspondências.',
      loading_community: 'Carregando relatos da comunidade…',
      empty_community: 'Ainda não há relatos da comunidade. Seja o primeiro.',
      error_community: 'Não foi possível carregar os relatos da comunidade.',
      anonymous: 'Anônimo', approx: 'Localização aproximada (~1 km)', exact: 'Localização exata compartilhada pela testemunha',
      share: 'Compartilhar', copy_link: 'Copiar link', link_copied: 'Link copiado',
      detail_date: 'Data', detail_country: 'País', detail_place: 'Lugar', detail_shape: 'Forma', detail_source: 'Fonte',
      detail_coords: 'Coordenadas', detail_precision: 'Precisão', detail_view_source: 'Ver relato original',
      report_this: 'Relatar algo parecido', close: 'Fechar',
      ago_now: 'agora mesmo', ago_min: 'há {n} min', ago_h: 'há {n} h', ago_d: 'há {n} d',
      archive_kicker: 'ARQUIVO HISTÓRICO', community_kicker: 'COMUNIDADE · SEM VERIFICAÇÃO',
      page_title: 'UFO Toolkit — Mapa mundial de avistamentos OVNI/UAP'
    }
  };

  var SHAPE_LABELS = {
    es: { light: 'Luz', orb: 'Orbe / punto', disc: 'Disco', disk: 'Disco', triangle: 'Triángulo', cylinder: 'Cilindro', formation: 'Formación', fireball: 'Bólido', sphere: 'Esfera', other: 'Otro', unknown: 'No sé', circle: 'Círculo', oval: 'Óvalo', cigar: 'Cigarro', diamond: 'Diamante', chevron: 'Chevrón', egg: 'Huevo', changing: 'Cambiante', cone: 'Cono', cross: 'Cruz', teardrop: 'Lágrima', flash: 'Destello', round: 'Redondo', rectangle: 'Rectángulo', dome: 'Cúpula', crescent: 'Media luna', cloud: 'Nube', star: 'Estrella', saucer: 'Platillo', cube: 'Cubo', boomerang: 'Bumerán' },
    en: { light: 'Light', orb: 'Orb / point', disc: 'Disc', disk: 'Disc', triangle: 'Triangle', cylinder: 'Cylinder', formation: 'Formation', fireball: 'Fireball', sphere: 'Sphere', other: 'Other', unknown: 'Not sure', circle: 'Circle', oval: 'Oval', cigar: 'Cigar', diamond: 'Diamond', chevron: 'Chevron', egg: 'Egg', changing: 'Changing', cone: 'Cone', cross: 'Cross', teardrop: 'Teardrop', flash: 'Flash', round: 'Round', rectangle: 'Rectangle', dome: 'Dome', crescent: 'Crescent', cloud: 'Cloud', star: 'Star', saucer: 'Saucer', cube: 'Cube', boomerang: 'Boomerang' },
    pt: { light: 'Luz', orb: 'Orbe / ponto', disc: 'Disco', disk: 'Disco', triangle: 'Triângulo', cylinder: 'Cilindro', formation: 'Formação', fireball: 'Bólido', sphere: 'Esfera', other: 'Outro', unknown: 'Não sei', circle: 'Círculo', oval: 'Oval', cigar: 'Charuto', diamond: 'Diamante', chevron: 'Chevron', egg: 'Ovo', changing: 'Mutante', cone: 'Cone', cross: 'Cruz', teardrop: 'Lágrima', flash: 'Clarão', round: 'Redondo', rectangle: 'Retângulo', dome: 'Cúpula', crescent: 'Crescente', cloud: 'Nuvem', star: 'Estrela', saucer: 'Disco voador', cube: 'Cubo', boomerang: 'Bumerangue' }
  };

  var SOURCE_LABELS = {
    nuforc: 'NUFORC · The UAP Atlas', geipan: 'GEIPAN / CNES', ufosint: 'UFOSINT', gods_eye: "God's Eye // UAP",
    uapfun: 'uap.fun', ufocn: 'ufocn.org', ufojapan: 'UFO.JAPAN', ufokom: 'Ufo-kom.net'
  };
  var SOURCE_URLS = {
    nuforc: 'https://theuapatlas.com/data', geipan: 'https://www.cnes-geipan.fr/', ufosint: 'https://github.com/UFOSINT/ufosint-explorer',
    gods_eye: 'https://domw99.github.io/Gods-Eye-UAPs/', uapfun: 'https://uap.fun/', ufocn: 'http://www.ufocn.org/',
    ufojapan: 'https://ufojapan.xyz/', ufokom: 'https://www.ufo-com.net/observes/'
  };

  // ---------------------------------------------------------------- state
  var lang = 'es';
  var DATA = null;
  var map = null;
  var archiveLayer = null;
  var communityLayer = null;
  var communityItems = [];
  var communityState = 'idle'; // idle | loading | ok | error
  var detailEl = null;
  var layer = 'archive';
  var submitState = { lat: null, lng: null, shape: 'unknown', photoBlob: null, photoPreviewUrl: null };
  var pickMode = false;
  var lastArchiveStats = { shown: 0, total: 0, filtered: false };
  var displayNames = null;

  function t(key, vars) {
    var dict = I18N[lang] || I18N.es;
    var s = dict[key] != null ? dict[key] : (I18N.es[key] != null ? I18N.es[key] : key);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.replace('{' + k + '}', vars[k]); });
    return s;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function fmt(n) { try { return new Intl.NumberFormat(lang === 'pt' ? 'pt-BR' : lang === 'en' ? 'en-US' : 'es', { maximumFractionDigits: 0 }).format(n); } catch (e) { return String(n); } }

  function countryName(iso3) {
    if (!iso3) return '';
    try {
      if (!displayNames) displayNames = new Intl.DisplayNames([lang === 'pt' ? 'pt-BR' : lang === 'en' ? 'en' : 'es'], { type: 'region' });
      var name = displayNames.of(iso3);
      if (name && name !== iso3) return name;
    } catch (e) { /* ignore */ }
    return iso3;
  }
  function shapeLabel(s) {
    var k = (s || '').toLowerCase();
    if (!k) return t('detail_shape') === 'Forma' ? '—' : '—';
    var d = SHAPE_LABELS[lang] || SHAPE_LABELS.es;
    return d[k] || (k.charAt(0).toUpperCase() + k.slice(1));
  }
  function sourceLabel(s) { return SOURCE_LABELS[s] || (s || '').toUpperCase(); }
  function safeHttp(url) { return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : ''; }
  function photoUrl(path) { return path ? SUPABASE_URL + '/storage/v1/object/public/' + BUCKET + '/' + encodeURIComponent(path) : ''; }
  function ago(iso) {
    var ms = Date.parse(iso);
    if (!isFinite(ms)) return '';
    var diff = Math.max(0, Date.now() - ms) / 1000;
    if (diff < 90) return t('ago_now');
    if (diff < 3600) return t('ago_min', { n: Math.round(diff / 60) });
    if (diff < 86400) return t('ago_h', { n: Math.round(diff / 3600) });
    return t('ago_d', { n: Math.round(diff / 86400) });
  }

  // ---------------------------------------------------------------- i18n
  function applyLang(next) {
    lang = (I18N[next] ? next : 'es');
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    document.title = t('page_title');
    $all('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $all('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    $all('[data-setlang]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-setlang') === lang ? 'true' : 'false'); });
    try { localStorage.setItem('ufo_lang', lang); } catch (e) { /* ignore */ }
    displayNames = null;
    rebuildFilters();
    rebuildShapeChips();
    renderArchive();
    renderCommunity();
    updateLocNote();
    if (detailEl) closeDetail();
  }

  // ---------------------------------------------------------------- map
  function initMap() {
    if (!window.L) {
      showMapMsg('No se pudo cargar el mapa (Leaflet).', true);
      return;
    }
    map = L.map('map', { center: [18, -10], zoom: 3, minZoom: 2, worldCopyJump: true, preferCanvas: true, zoomControl: false });
    L.control.zoom({ position: 'topright' }).addTo(map);
    // Esri World Dark Gray (no API key needed) + reference labels overlay
    var esriAttr = 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ';
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 16, attribution: esriAttr
    }).addTo(map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 16, attribution: ''
    }).addTo(map);

    archiveLayer = (L.markerClusterGroup && L.markerClusterGroup({
      chunkedLoading: true, chunkDelay: 120, maxClusterRadius: 48, disableClusteringAtZoom: 9,
      spiderfyOnMaxZoom: true, showCoverageOnHover: false,
      iconCreateFunction: function (cluster) {
        var n = cluster.getChildCount();
        var size = n < 10 ? 30 : n < 100 ? 36 : n < 1000 ? 44 : 52;
        return L.divIcon({ html: '<div class="cluster" style="width:' + size + 'px;height:' + size + 'px">' + fmt(n) + '</div>', className: '', iconSize: [size, size] });
      }
    })) || L.layerGroup();
    communityLayer = (L.markerClusterGroup && L.markerClusterGroup({
      chunkedLoading: true, maxClusterRadius: 42, disableClusteringAtZoom: 11, showCoverageOnHover: false,
      iconCreateFunction: function (cluster) {
        var n = cluster.getChildCount();
        var size = n < 10 ? 32 : 40;
        return L.divIcon({ html: '<div class="cluster violet" style="width:' + size + 'px;height:' + size + 'px">' + n + '</div>', className: '', iconSize: [size, size] });
      }
    })) || L.layerGroup();
    map.addLayer(archiveLayer);
    map.addLayer(communityLayer);

    map.on('click', function (e) {
      if (!pickMode) return;
      pickMode = false;
      submitState.lat = e.latlng.lat; submitState.lng = e.latlng.lng;
      updateLocNote();
      showMapMsg('');
      var dlg = $('#submit-dialog');
      if (dlg && !dlg.open) dlg.showModal();
    });
    window.addEventListener('resize', function () { if (map) map.invalidateSize(); });
  }

  var mapMsgTimer = null;
  function showMapMsg(text, warn) {
    var el = $('#map-msg');
    if (!el) return;
    if (!text) { el.hidden = true; return; }
    el.textContent = text;
    el.className = 'map-msg' + (warn ? ' warn' : '');
    el.hidden = false;
    if (mapMsgTimer) clearTimeout(mapMsgTimer);
    if (!warn) mapMsgTimer = setTimeout(function () { el.hidden = true; }, 5000);
  }

  // ---------------------------------------------------------------- data
  function loadArchiveData() {
    DATA = window.UFO_DATA || null;
    if (!DATA) return;
    $('#stat-archive').textContent = fmt(DATA.total);
    $('#stat-countries').textContent = fmt(DATA.countries.filter(function (c) { return !!c; }).length);
    // source chips in info section
    var box = $('#source-chips');
    if (box) {
      box.innerHTML = '';
      DATA.sources.forEach(function (s) {
        var a = document.createElement('a');
        a.textContent = sourceLabel(s);
        a.href = SOURCE_URLS[s] || '#';
        a.target = '_blank'; a.rel = 'noopener';
        box.appendChild(a);
      });
    }
  }

  function rowToObj(i) {
    var r = DATA.rows[i];
    var ex = r[6] >= 0 ? DATA.extras[r[6]] : null;
    var url = r[7] >= 0 && DATA.urls ? DATA.urls[r[7]] : '';
    return {
      idx: i, lat: r[0] / 1e5, lng: r[1] / 1e5, date: String(r[2] || ''),
      shape: DATA.shapes[r[3]] || 'unknown', country: DATA.countries[r[4]] || '', source: DATA.sources[r[5]] || '',
      region: ex ? ex[0] : '', summary: ex ? ex[1] : '', url: safeHttp(url)
    };
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(yyyymmdd) {
    if (!yyyymmdd || yyyymmdd.length < 8) return yyyymmdd || '—';
    return yyyymmdd.slice(0, 4) + '-' + yyyymmdd.slice(4, 6) + '-' + yyyymmdd.slice(6, 8);
  }

  function rebuildFilters() {
    if (!DATA) return;
    var cSel = $('#country'), sSel = $('#shape'), srcSel = $('#source'), dSel = $('#decade');
    var prev = { c: cSel.value, s: sSel.value, src: srcSel.value, d: dSel.value };
    function fill(sel, items, labelFn) {
      var cur = sel.value;
      sel.innerHTML = '';
      var o0 = document.createElement('option'); o0.value = ''; o0.textContent = t('f_all'); sel.appendChild(o0);
      items.forEach(function (it) {
        var o = document.createElement('option'); o.value = it; o.textContent = labelFn ? labelFn(it) : it; sel.appendChild(o);
      });
      sel.value = items.indexOf(cur) >= 0 ? cur : '';
    }
    var countries = DATA.countryCounts.map(function (x) { return x[0]; });
    countries.sort(function (a, b) { return countryName(a).localeCompare(countryName(b), lang); });
    fill(cSel, countries, function (c) { return countryName(c) + ' (' + c + ')'; });
    fill(sSel, DATA.shapes.filter(function (s) { return !!s; }), function (s) { return shapeLabel(s); });
    fill(srcSel, DATA.sources, function (s) { return sourceLabel(s); });
    fill(dSel, DATA.decades.map(function (d) { return String(d); }), function (d) { return d + 's'; });
    void prev;
  }

  function currentFilters() {
    return {
      q: ($('#q').value || '').trim().toLowerCase(),
      country: $('#country').value, shape: $('#shape').value, source: $('#source').value, decade: $('#decade').value
    };
  }

  var archiveRenderToken = 0;
  function renderArchive() {
    if (!DATA || !archiveLayer) return;
    var f = currentFilters();
    var filtered = !!(f.q || f.country || f.shape || f.source || f.decade);
    var limit = filtered ? FILTERED_ARCHIVE_LIMIT : DEFAULT_ARCHIVE_LIMIT;
    var shapes = DATA.shapes, countries = DATA.countries, sources = DATA.sources, extras = DATA.extras;
    var rows = DATA.rows;
    var matched = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (f.country && countries[r[4]] !== f.country) continue;
      if (f.shape && shapes[r[3]] !== f.shape) continue;
      if (f.source && sources[r[5]] !== f.source) continue;
      if (f.decade) {
        var y = Math.floor((r[2] || 0) / 10000);
        if (y < +f.decade || y > +f.decade + 9) continue;
      }
      if (f.q) {
        var ex = r[6] >= 0 ? extras[r[6]] : null;
        var hay = (countries[r[4]] || '') + ' ' + (ex ? ex[0] : '') + ' ' + (shapes[r[3]] || '') + ' ' + (sources[r[5]] || '') + ' ' + (ex && ex[1] ? ex[1].slice(0, 120) : '');
        var code = countries[r[4]] || '';
        if (hay.toLowerCase().indexOf(f.q) < 0 && countryName(code).toLowerCase().indexOf(f.q) < 0) continue;
      }
      matched.push(i);
      if (filtered && matched.length >= limit) break;
    }
    var total = filtered ? matched.length : DATA.total;
    // Non-filtered: rows are sorted newest-first, so the first `limit` rows are the newest.
    var take = Math.min(matched.length, limit);
    var token = ++archiveRenderToken;
    var markers = new Array(take);
    for (var j = 0; j < take; j++) {
      var idx = matched[j], r2 = rows[idx];
      var shape = shapes[r2[3]] || '';
      var color = SHAPE_COLORS[shape] || DEFAULT_COLOR;
      markers[j] = L.marker([r2[0] / 1e5, r2[1] / 1e5], {
        icon: L.divIcon({ className: '', html: '<div class="pin" style="background:' + color + '"></div>', iconSize: [10, 10] }),
        keyboard: false
      });
      markers[j].__idx = idx;
      markers[j].on('click', function (ev) { openArchiveDetail(this.__idx); });
    }
    archiveLayer.clearLayers();
    archiveLayer.addLayers(markers);
    if (token !== archiveRenderToken) return;
    lastArchiveStats = { shown: take, total: total, filtered: filtered };
    var note = $('#archive-note');
    if (note) note.textContent = t(filtered ? 'archive_note_filtered' : 'archive_note', { shown: fmt(take), total: fmt(total) });
    // For filtered searches the archive layer becomes the focus
    if (filtered && layer === 'archive' && map) {
      try {
        var b = archiveLayer.getBounds && archiveLayer.getBounds();
        if (b && b.isValid() && take > 0) map.fitBounds(b.pad(0.2), { maxZoom: 7, animate: true });
      } catch (e) { /* ignore */ }
    }
  }

  function debounce(fn, ms) {
    var id = null;
    return function () { if (id) clearTimeout(id); id = setTimeout(fn, ms); };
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
    fetch(SUPABASE_URL + '/rest/v1/public_submissions?select=*&order=observed_at.desc&limit=500', { headers: communityHeaders() })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (items) { communityItems = Array.isArray(items) ? items : []; communityState = 'ok'; renderCommunity(); })
      .catch(function () { communityState = 'error'; renderCommunity(); });
  }

  function communityMarker(item) {
    var icon = L.divIcon({
      className: '',
      html: '<div class="pin community' + (item.photo_path ? ' has-photo' : '') + '"></div>',
      iconSize: [14, 14]
    });
    var m = L.marker([item.latitude, item.longitude], { icon: icon });
    m.on('click', function () { openCommunityDetail(item); });
    return m;
  }

  function renderCommunity() {
    var stat = $('#stat-community');
    if (stat) stat.textContent = communityState === 'ok' ? fmt(communityItems.length) : '—';
    var list = $('#community-list');
    if (!list) return;
    if (communityState === 'loading' && !communityItems.length) {
      list.innerHTML = '<p class="muted">' + esc(t('loading_community')) + '</p>';
    } else if (communityState === 'error' && !communityItems.length) {
      list.innerHTML = '<p class="muted">' + esc(t('error_community')) + '</p>';
    } else if (!communityItems.length) {
      list.innerHTML = '<p class="muted">' + esc(t('empty_community')) + '</p>';
    } else {
      var frag = document.createDocumentFragment();
      communityItems.forEach(function (item) {
        var card = document.createElement('button');
        card.type = 'button'; card.className = 'card';
        var photo = photoUrl(item.photo_path);
        if (photo) {
          var img = document.createElement('img');
          img.loading = 'lazy'; img.alt = item.title || ''; img.src = photo;
          img.onerror = function () { img.remove(); };
          card.appendChild(img);
        }
        var body = document.createElement('div'); body.className = 'card-body';
        var h3 = document.createElement('h3'); h3.textContent = item.title || ''; body.appendChild(h3);
        var p = document.createElement('p'); p.textContent = item.description || ''; body.appendChild(p);
        var meta = document.createElement('div'); meta.className = 'meta-row';
        var date = (item.observed_at || '').slice(0, 10);
        var place = [item.place, item.country ? countryName(item.country) : ''].filter(Boolean).join(' · ');
        [date, place || t('anonymous'), shapeLabel(item.shape), ago(item.created_at)].forEach(function (txt, k) {
          var pill = document.createElement('span'); pill.className = 'pill' + (k === 2 ? ' violet' : ''); pill.textContent = txt || '—'; meta.appendChild(pill);
        });
        body.appendChild(meta);
        card.appendChild(body);
        card.addEventListener('click', function () { openCommunityDetail(item, true); });
        frag.appendChild(card);
      });
      list.innerHTML = ''; list.appendChild(frag);
    }
    if (communityLayer) {
      communityLayer.clearLayers();
      if (communityItems.length) communityLayer.addLayers(communityItems.map(communityMarker));
    }
  }

  function setLayer(next) {
    layer = next === 'community' ? 'community' : 'archive';
    $all('[data-layer]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-layer') === layer ? 'true' : 'false'); });
    $('#archive-panel').hidden = layer !== 'archive';
    $('#community-panel').hidden = layer !== 'community';
    if (map) { map.removeLayer(archiveLayer); map.removeLayer(communityLayer); map.addLayer(layer === 'archive' ? archiveLayer : communityLayer); }
  }

  // ---------------------------------------------------------------- detail
  function openDetailShell(kicker, title) {
    detailEl = $('#detail');
    $('#detail-kicker').textContent = kicker;
    $('#detail-title').textContent = title;
    $('#detail-body').innerHTML = '';
    detailEl.hidden = false;
    detailEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function closeDetail() { detailEl = null; var d = $('#detail'); if (d) d.hidden = true; }

  function kv(label, value) {
    var d = document.createElement('div'); d.className = 'kv';
    var s = document.createElement('span'); s.textContent = label;
    var b = document.createElement('strong'); b.textContent = value == null || value === '' ? '—' : value;
    d.appendChild(s); d.appendChild(b); return d;
  }

  function openArchiveDetail(idx) {
    var o = rowToObj(idx);
    openDetailShell(t('archive_kicker') + ' · ' + sourceLabel(o.source), (o.shape ? shapeLabel(o.shape) + ' · ' : '') + (countryName(o.country) || '—'));
    var body = $('#detail-body');
    var grid = document.createElement('div'); grid.className = 'detail-grid';
    grid.appendChild(kv(t('detail_date'), fmtDate(o.date)));
    grid.appendChild(kv(t('detail_country'), countryName(o.country)));
    if (o.region) grid.appendChild(kv(t('detail_place'), o.region));
    grid.appendChild(kv(t('detail_shape'), o.shape ? shapeLabel(o.shape) : '—'));
    grid.appendChild(kv(t('detail_source'), sourceLabel(o.source)));
    grid.appendChild(kv(t('detail_coords'), o.lat.toFixed(2) + ', ' + o.lng.toFixed(2)));
    body.appendChild(grid);
    if (o.summary) { var p = document.createElement('p'); p.textContent = o.summary; body.appendChild(p); }
    if (o.url) {
      var a = document.createElement('a'); a.href = o.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = t('detail_view_source') + ' ↗';
      body.appendChild(a);
    }
    if (map) map.panTo([o.lat, o.lng]);
  }

  function openCommunityDetail(item, fly) {
    openDetailShell(t('community_kicker'), item.title || '—');
    var body = $('#detail-body');
    var photo = photoUrl(item.photo_path);
    if (photo) {
      var img = document.createElement('img'); img.src = photo; img.alt = item.title || ''; img.loading = 'lazy';
      img.onerror = function () { img.remove(); };
      body.appendChild(img);
    }
    var grid = document.createElement('div'); grid.className = 'detail-grid';
    grid.appendChild(kv(t('detail_date'), (item.observed_at || '').slice(0, 16).replace('T', ' ')));
    grid.appendChild(kv(t('detail_shape'), shapeLabel(item.shape)));
    grid.appendChild(kv(t('detail_place'), [item.place, item.country ? countryName(item.country) : ''].filter(Boolean).join(' · ') || '—'));
    grid.appendChild(kv(t('detail_precision'), item.location_precision === 'exact' ? t('exact') : t('approx')));
    grid.appendChild(kv(t('detail_coords'), Number(item.latitude).toFixed(2) + ', ' + Number(item.longitude).toFixed(2)));
    body.appendChild(grid);
    var desc = document.createElement('p'); desc.textContent = item.description || ''; body.appendChild(desc);
    var by = document.createElement('p'); by.className = 'muted'; by.textContent = (item.display_name || t('anonymous')) + ' · ' + ago(item.created_at); body.appendChild(by);
    var actions = document.createElement('div'); actions.className = 'loc-row';
    var shareBtn = document.createElement('button'); shareBtn.type = 'button'; shareBtn.className = 'btn ghost'; shareBtn.textContent = t('share');
    shareBtn.addEventListener('click', function () { shareCommunity(item, shareBtn); });
    actions.appendChild(shareBtn);
    var again = document.createElement('button'); again.type = 'button'; again.className = 'btn ghost'; again.textContent = t('report_this');
    again.addEventListener('click', function () { openSubmitDialog(); });
    actions.appendChild(again);
    body.appendChild(actions);
    if (map) map.panTo([item.latitude, item.longitude]);
  }

  function shareCommunity(item, btn) {
    var text = (item.title || '') + ' — ' + (item.place || '') + ' · UFO Toolkit';
    var url = item.id ? location.href.split('#')[0] + '#community=' + encodeURIComponent(item.id) : location.href;
    if (navigator.share) {
      navigator.share({ title: item.title || 'UFO Toolkit', text: text, url: url }).catch(function () { /* cancelled */ });
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text + ' ' + url).then(function () { btn.textContent = t('link_copied'); setTimeout(function () { btn.textContent = t('share'); }, 1800); });
    }
  }

  // ---------------------------------------------------------------- submit form
  function openSubmitDialog() {
    var dlg = $('#submit-dialog');
    var err = $('#form-error'); if (err) { err.hidden = true; err.textContent = ''; }
    var ok = $('#form-success'); if (ok) { ok.hidden = true; ok.textContent = ''; }
    if (!submitState.dateSet) {
      var now = new Date();
      $('#f-date').value = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
      $('#f-time').value = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
      submitState.dateSet = true;
    }
    updateLocNote();
    if (dlg && !dlg.open) dlg.showModal();
  }
  function closeSubmitDialog() { var dlg = $('#submit-dialog'); if (dlg && dlg.open) dlg.close(); }

  function rebuildShapeChips() {
    var box = $('#shape-chips');
    if (!box) return;
    box.innerHTML = '';
    SHAPES.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = shapeLabel(s);
      b.setAttribute('aria-pressed', submitState.shape === s ? 'true' : 'false');
      b.addEventListener('click', function () {
        submitState.shape = s;
        $all('.chip', box).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
      });
      box.appendChild(b);
    });
  }

  function updateLocNote() {
    var note = $('#loc-note');
    if (!note) return;
    if (submitState.lat == null) {
      note.textContent = pickMode ? t('loc_picking') : t('loc_none');
      return;
    }
    var exact = $('#f-exact') && $('#f-exact').checked;
    var lat = exact ? submitState.lat : Math.round(submitState.lat * 100) / 100;
    var lng = exact ? submitState.lng : Math.round(submitState.lng * 100) / 100;
    note.textContent = t('loc_set', { lat: lat.toFixed(4), lng: lng.toFixed(4) }) + ' · ' + (exact ? t('loc_exact_note') : t('loc_approx_note'));
  }

  function useMyLocation() {
    if (!navigator.geolocation) { showFormError(t('err_loc')); return; }
    var note = $('#loc-note'); if (note) note.textContent = '…';
    navigator.geolocation.getCurrentPosition(function (pos) {
      submitState.lat = pos.coords.latitude; submitState.lng = pos.coords.longitude;
      updateLocNote();
    }, function () { note.textContent = t('loc_none'); showFormError(t('err_loc')); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }

  function pickOnMap() {
    pickMode = true;
    closeSubmitDialog();
    updateLocNote();
    showMapMsg(t('loc_picking'));
    var m = $('#map'); if (m && m.scrollIntoView) m.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function preparePhoto(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error('empty'));
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return reject(new Error('type'));
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var scale = Math.min(1, 1600 / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
          var c = document.createElement('canvas'); c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          c.toBlob(function (blob) {
            URL.revokeObjectURL(url);
            if (!blob) return reject(new Error('encode'));
            var q = 0.84;
            function shrink(b) {
              if (b.size <= PHOTO_MAX_BYTES || q <= 0.45) {
                if (b.size > PHOTO_MAX_BYTES) reject(new Error('big')); else resolve(b);
                return;
              }
              q -= 0.1;
              c.toBlob(function (b2) { shrink(b2 || b); }, 'image/jpeg', q);
            }
            shrink(blob);
          }, 'image/jpeg', 0.84);
        } catch (e) { reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;
    });
  }

  function showFormError(msg) {
    var el = $('#form-error'); if (!el) return;
    el.textContent = msg; el.hidden = false;
    var ok = $('#form-success'); if (ok) ok.hidden = true;
  }

  function deviceId() {
    try {
      var id = localStorage.getItem('ufo_device_id');
      if (!id || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
        id = (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : String(Math.random()).slice(2) + Date.now().toString(36)).slice(0, 24);
        localStorage.setItem('ufo_device_id', id);
      }
      return id;
    } catch (e) { return 'web' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  }

  function sendReport(ev) {
    if (ev) ev.preventDefault();
    var title = ($('#f-title').value || '').trim();
    var desc = ($('#f-desc').value || '').trim();
    if (title.length < 3 || title.length > 90) return showFormError(t('err_title'));
    if (desc.length < 10 || desc.length > 800) return showFormError(t('err_desc'));
    if (submitState.lat == null || submitState.lng == null) return showFormError(t('err_loc'));

    var dateStr = $('#f-date').value, timeStr = $('#f-time').value || '00:00';
    var observed = new Date(dateStr + 'T' + timeStr);
    if (isNaN(observed.getTime())) observed = new Date();
    var nowMs = Date.now();
    if (observed.getTime() > nowMs + 3600 * 1000) return showFormError(t('err_invalid'));
    observed = new Date(Math.min(observed.getTime(), nowMs));

    var btn = $('#submit-send');
    btn.disabled = true; btn.textContent = t('form_sending');
    var errEl = $('#form-error'); errEl.hidden = true;

    var photoBlob = submitState.photoBlob;
    var photoName = null;
    var chain = Promise.resolve();
    if (photoBlob) {
      if (photoBlob.size > PHOTO_MAX_BYTES) { finishErr(t('err_photo')); return; }
      photoName = (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); })) + '.jpg';
      chain = chain.then(function () {
        return fetch(SUPABASE_URL + '/storage/v1/object/' + BUCKET + '/' + photoName, {
          method: 'POST',
          headers: communityHeaders({ 'Content-Type': 'image/jpeg' }),
          body: photoBlob
        }).then(function (r) { if (!r.ok) throw new Error('photo'); });
      });
    }
    chain.then(function () {
      var payload = {
        device_id: deviceId(),
        observed_at: observed.toISOString(),
        display_name: (($('#f-nick').value || '').trim() || null),
        title: title, description: desc, shape: submitState.shape || 'unknown',
        witness_count: null, duration_sec: null, country: null,
        place: (($('#f-place').value || '').trim() || null),
        latitude: submitState.lat, longitude: submitState.lng,
        location_precision: $('#f-exact').checked ? 'exact' : 'approx',
        photo_path: photoName, lang: lang, client_version: 'web-2.0'
      };
      return fetch(SUPABASE_URL + '/rest/v1/submissions', {
        method: 'POST',
        headers: communityHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify(payload)
      }).then(function (r) {
        if (!r.ok) return r.text().then(function (txt) { throw new Error(txt || ('HTTP ' + r.status)); });
      });
    }).then(function () {
      finishOk();
    }).catch(function (e) {
      if (!navigator.onLine || /Failed to fetch|NetworkError|Load failed/i.test(String(e && e.message))) finishErr(t('err_offline'));
      else {
        var msg = String((e && e.message) || '');
        if (msg.indexOf('RATE_LIMIT') >= 0) finishErr(t('err_rate'));
        else if (msg.indexOf('INVALID') >= 0 || msg.indexOf('PHOTO') >= 0) finishErr(msg.indexOf('PHOTO') >= 0 ? t('err_photo') : t('err_invalid'));
        else finishErr(t('err_server'));
      }
    });

    function finishErr(msg) {
      btn.disabled = false; btn.textContent = t('form_send');
      showFormError(msg);
    }
    function finishOk() {
      btn.disabled = false; btn.textContent = t('form_send');
      var ok = $('#form-success'); ok.textContent = t('ok_sent'); ok.hidden = false;
      resetForm(true);
      loadCommunity();
      setLayer('community');
      setTimeout(closeSubmitDialog, 1400);
    }
  }

  function resetForm(keepSuccess) {
    $('#f-title').value = ''; $('#f-desc').value = ''; $('#desc-count').textContent = '0';
    $('#f-nick').value = ''; $('#f-place').value = '';
    $('#f-exact').checked = false;
    if (submitState.photoPreviewUrl) { URL.revokeObjectURL(submitState.photoPreviewUrl); submitState.photoPreviewUrl = null; }
    submitState.photoBlob = null;
    var pv = $('#photo-preview'); if (pv) { pv.hidden = true; pv.removeAttribute('src'); }
    $('#f-photo').value = '';
    submitState.shape = 'unknown';
    rebuildShapeChips();
    submitState.lat = null; submitState.lng = null; pickMode = false;
    var now = new Date();
    $('#f-date').value = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
    $('#f-time').value = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    updateLocNote();
    if (!keepSuccess) { var err = $('#form-error'); if (err) err.hidden = true; }
  }

  // ---------------------------------------------------------------- boot
  function bind() {
    $all('[data-setlang]').forEach(function (b) {
      b.addEventListener('click', function () { applyLang(b.getAttribute('data-setlang')); });
    });
    $all('[data-layer]').forEach(function (b) {
      b.addEventListener('click', function () { setLayer(b.getAttribute('data-layer')); });
    });
    var debounced = debounce(renderArchive, 260);
    ['q'].forEach(function (id) { var el = $('#' + id); if (el) el.addEventListener('input', debounced); });
    ['country', 'shape', 'source', 'decade'].forEach(function (id) { var el = $('#' + id); if (el) el.addEventListener('change', renderArchive); });
    var clear = $('#clear-filters');
    if (clear) clear.addEventListener('click', function () {
      $('#q').value = ''; ['country', 'shape', 'source', 'decade'].forEach(function (id) { $('#' + id).value = ''; });
      renderArchive();
    });
    var dlg = $('#submit-dialog');
    ['open-submit', 'open-submit-2'].forEach(function (id) { var b = $('#' + id); if (b) b.addEventListener('click', openSubmitDialog); });
    ['submit-close', 'submit-cancel'].forEach(function (id) { var b = $('#' + id); if (b) b.addEventListener('click', closeSubmitDialog); });
    var useLoc = $('#use-location'); if (useLoc) useLoc.addEventListener('click', useMyLocation);
    var pick = $('#pick-on-map'); if (pick) pick.addEventListener('click', pickOnMap);
    var exact = $('#f-exact'); if (exact) exact.addEventListener('change', updateLocNote);
    var desc = $('#f-desc'); if (desc) desc.addEventListener('input', function () { $('#desc-count').textContent = String(desc.value.length); });
    var photo = $('#f-photo');
    if (photo) photo.addEventListener('change', function () {
      var file = photo.files && photo.files[0];
      if (!file) return;
      preparePhoto(file).then(function (blob) {
        if (submitState.photoPreviewUrl) URL.revokeObjectURL(submitState.photoPreviewUrl);
        submitState.photoBlob = blob;
        submitState.photoPreviewUrl = URL.createObjectURL(blob);
        var pv = $('#photo-preview'); pv.src = submitState.photoPreviewUrl; pv.hidden = false;
      }).catch(function (e) { showFormError(String(e && e.message) === 'big' ? t('err_photo') : t('err_photo')); });
    });
    var form = $('#submit-form'); if (form) form.addEventListener('submit', sendReport);
    var dclose = $('#detail-close'); if (dclose) dclose.addEventListener('click', closeDetail);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dlg && dlg.open) closeSubmitDialog(); });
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

  function init() {
    detailEl = null;
    initMap();
    bind();
    loadArchiveData();
    applyLang(resolveInitialLang());
    loadCommunity();
    window.addEventListener('online', function () { if (communityState === 'error') loadCommunity(); });
    // deep link: #community=<id> opens the report card
    if (location.hash.indexOf('#community=') === 0) {
      var id = decodeURIComponent(location.hash.slice('#community='.length));
      setTimeout(function () {
        var found = communityItems.filter(function (x) { return x.id === id; })[0];
        if (found) { setLayer('community'); openCommunityDetail(found, true); }
      }, 1500);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
