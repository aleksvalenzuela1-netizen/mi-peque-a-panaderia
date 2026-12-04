/**
 * @file changelog.ts
 * @description Control 100% automático de novedades por despliegue en Vercel.
 * Lee el COMMIT_SHA, COMMIT_MESSAGE y timestamp inyectados por Vite en tiempo de compilación,
 * elimina prefijos de Conventional Commits y traduce/adapta automáticamente mensajes en inglés
 * a un español natural y amigable para los jugadores de la panadería.
 */

export const LAST_SEEN_BUILD_STORAGE_KEY = 'migamia_last_seen_build';

const RAW_BUILD_ID =
  typeof __APP_BUILD_ID__ === 'string' && __APP_BUILD_ID__.trim().length > 0
    ? __APP_BUILD_ID__.trim()
    : `build-${Date.now()}`;

const RAW_COMMIT_SHA =
  typeof __APP_COMMIT_SHA__ === 'string' ? __APP_COMMIT_SHA__.trim() : '';

const RAW_COMMIT_MESSAGE =
  typeof __APP_COMMIT_MESSAGE__ === 'string' ? __APP_COMMIT_MESSAGE__.trim() : '';

const RAW_BUILD_TIMESTAMP =
  typeof __APP_BUILD_TIMESTAMP__ === 'string' && __APP_BUILD_TIMESTAMP__.trim().length > 0
    ? __APP_BUILD_TIMESTAMP__.trim()
    : new Date().toISOString();

export const CURRENT_GAME_VERSION = RAW_BUILD_ID;

export type ChangeBadgeKind = 'feature' | 'fix' | 'update';

export interface BuildChangeLine {
  id: string;
  text: string;
  textEs: string;
  textEn: string;
}

export interface FormattedCommitUpdate {
  badgeKind: ChangeBadgeKind;
  badgeLabelEs: string;
  badgeLabelEn: string;
  summary: string | null;
  summaryEs: string | null;
  summaryEn: string | null;
  details: BuildChangeLine[];
}

export interface GameChangelogRelease {
  buildId: string;
  shortTag: string;
  isGitCommit: boolean;
  buildTimestamp: string;
  badgeKind: ChangeBadgeKind;
  badgeLabelEs: string;
  badgeLabelEn: string;
  headlineEs: string;
  headlineEn: string;
  summaryEs: string;
  summaryEn: string;
  changes: BuildChangeLine[];
}

const CONVENTIONAL_PREFIX_RE =
  /^(feat|fix|chore|refactor|style|perf|docs|build|ci|test|revert)(?:\([^)]*\))?!?\s*:\s*/i;

function wordPattern(expr: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}_])(?:${expr})(?![\\p{L}\\p{N}_])`, 'giu');
}

const SPANISH_HINT_RE =
  /[áéíóúñ¡¿]|(?<![\p{L}\p{N}_])(agrega|agregar|agregó|añade|añadir|corrige|corregir|corrigió|mejora|mejorar|mejoró|actualiza|actualizar|actualizó|elimina|eliminar|oculta|ocultar|muestra|mostrar|guarda|guardar|guardado|panadería|panaderia|progreso|novedades|ventana|botón|boton|horno|hornos|clientes|almacén|almacen|mesas|terraza|ajustes|interfaz|despliegue|compilación|compilacion|nube|cuenta|cuentas|dispositivos|celular|computadora|para|según|segun|sin|cuando|después|despues|antes|entre|desde|hasta)(?![\p{L}\p{N}_])/giu;

const ENGLISH_HINT_RE =
  /(?<![\p{L}\p{N}_])(add|added|adding|fix|fixed|fixing|update|updated|updating|improve|improved|improving|remove|removed|removing|hide|hidden|hiding|show|showing|enable|enabled|disable|disabled|prevent|ensure|support|optimize|optimized|polish|refactor|clean|migrate|integrate|implement|wire|allow|format|translate|sync|synced|syncing|synchronization|cloud|save|saved|saving|saves|backup|backups|progress|account|accounts|login|logout|sign|google|firebase|firestore|level|levels|money|cash|oven|ovens|bakery|customer|customers|inventory|storage|warehouse|upgrade|upgrades|item|items|table|tables|chair|chairs|terrace|vending|delivery|mobile|desktop|laptop|device|devices|screen|modal|button|buttons|badge|icon|icons|hud|ui|ux|bug|bugs|issue|issues|error|errors|crash|performance|layout|responsive|offline|online|internet|connection|deploy|deployment|build|commit|changelog|release|version|with|without|from|across|between|when|while|after|before|until|only|into|the|and|for)(?![\p{L}\p{N}_])/giu;

/**
 * Frases completas y términos compuestos frecuentes en el juego y desarrollo.
 * Se aplican antes que el diccionario palabra por palabra (de mayor a menor especificidad).
 */
const PHRASE_DICTIONARY_ES: ReadonlyArray<readonly [RegExp, string]> = [
  [wordPattern('whatsnewmodal(?:\\.tsx)?'), 'la ventana de novedades'],
  [wordPattern('titlescreen(?:\\.tsx)?'), 'la pantalla de portada'],
  [wordPattern('saveservice(?:\\.ts)?'), 'el sistema de guardado'],
  [wordPattern('authservice(?:\\.ts)?'), 'el sistema de cuentas'],
  [wordPattern('cloudsyncservice(?:\\.ts)?'), 'la sincronización en la nube'],
  [wordPattern('admanager(?:\\.ts)?'), 'el sistema de anuncios'],
  [wordPattern('automatic\\s+cloud\\s+synchronization'), 'sincronización automática en la nube'],
  [wordPattern('automatic\\s+cloud\\s+sync'), 'sincronización automática en la nube'],
  [wordPattern('cloud\\s+synchronization'), 'sincronización en la nube'],
  [wordPattern('cloud\\s+sync(?:ing)?'), 'sincronización en la nube'],
  [wordPattern('cloud\\s+saves?'), 'guardado en la nube'],
  [wordPattern('cloud\\s+saving'), 'guardado en la nube'],
  [wordPattern('cross[\\s-]+device\\s+sync(?:hronization)?'), 'sincronización entre dispositivos'],
  [wordPattern('cross[\\s-]+device'), 'entre dispositivos'],
  [wordPattern('across\\s+(?:all\\s+)?devices'), 'en todos tus dispositivos'],
  [wordPattern('between\\s+mobile\\s+and\\s+desktop'), 'entre celular y computadora'],
  [wordPattern('between\\s+desktop\\s+and\\s+mobile'), 'entre computadora y celular'],
  [wordPattern('on\\s+mobile\\s+and\\s+desktop'), 'en celular y computadora'],
  [wordPattern('mobile\\s+and\\s+desktop'), 'celular y computadora'],
  [wordPattern('between\\s+devices'), 'entre dispositivos'],
  [wordPattern('active\\s+internet\\s+connection'), 'conexión activa a internet'],
  [wordPattern('internet\\s+connection'), 'conexión a internet'],
  [wordPattern('sign\\s+in\\s+with\\s+google'), 'inicio de sesión con Google'],
  [wordPattern('google\\s+sign[\\s-]+in'), 'inicio de sesión con Google'],
  [wordPattern('google\\s+login'), 'inicio de sesión con Google'],
  [wordPattern('external\\s+login(?:\\s+ui)?'), 'inicio de sesión externo'],
  [wordPattern('first\\s+sign[\\s-]+in'), 'primer inicio de sesión'],
  [wordPattern('first\\s+login'), 'primer inicio de sesión'],
  [wordPattern('sign[\\s-]+in'), 'inicio de sesión'],
  [wordPattern('sign[\\s-]+out'), 'cierre de sesión'],
  [wordPattern('log[\\s-]+in'), 'inicio de sesión'],
  [wordPattern('log[\\s-]+out'), 'cierre de sesión'],
  [wordPattern('user\\s+authentication'), 'acceso a tu cuenta'],
  [wordPattern('authentication'), 'acceso a tu cuenta'],
  [wordPattern('backup\\s+codes?'), 'códigos de respaldo'],
  [wordPattern('portable\\s+backup'), 'respaldo portátil'],
  [wordPattern('save\\s+progress'), 'guardado del progreso'],
  [wordPattern('saved\\s+progress'), 'progreso guardado'],
  [wordPattern('save[\\s-]+game'), 'guardado de partida'],
  [wordPattern('save\\s+data'), 'datos de la partida'],
  [wordPattern('save\\s+system'), 'sistema de guardado'],
  [wordPattern('local\\s+progress'), 'progreso local'],
  [wordPattern('game\\s+progress'), 'progreso de la partida'],
  [wordPattern('player\\s+progress'), 'progreso del jugador'],
  [wordPattern('auto[\\s-]?save'), 'guardado automático'],
  [wordPattern('automatic\\s+changelog'), 'novedades automáticas'],
  [wordPattern('what\'?s\\s+new(?:\\s+modal)?'), 'ventana de novedades'],
  [wordPattern('release\\s+notes?'), 'notas de actualización'],
  [wordPattern('changelog(?:\\s+modal)?'), 'ventana de novedades'],
  [wordPattern('hud\\s+scale\\s+settings'), 'ajustes de tamaño de la interfaz'],
  [wordPattern('ui\\s+scale\\s+settings'), 'ajustes de tamaño de la interfaz'],
  [wordPattern('hud\\s+scale'), 'tamaño de la interfaz'],
  [wordPattern('ui\\s+scale'), 'tamaño de la interfaz'],
  [wordPattern('compact\\s+hud'), 'interfaz compacta'],
  [wordPattern('oven\\s+speed\\s+bug'), 'error en la velocidad del horno'],
  [wordPattern('oven\\s+speed'), 'velocidad del horno'],
  [wordPattern('bakery\\s+performance'), 'rendimiento de la panadería'],
  [wordPattern('game\\s+performance'), 'rendimiento del juego'],
  [wordPattern('performance\\s+improvements?'), 'mejoras de rendimiento'],
  [wordPattern('performance\\s+optimizations?'), 'optimización de rendimiento'],
  [wordPattern('level\\s+upgrades?'), 'mejoras de nivel'],
  [wordPattern('bakery\\s+upgrades?'), 'mejoras de la panadería'],
  [wordPattern('bug\\s*fix(?:es)?'), 'corrección de errores'],
  [wordPattern('ui\\s+polish'), 'mejoras visuales en la interfaz'],
  [wordPattern('ui\\s+improvements?'), 'mejoras en la interfaz'],
  [wordPattern('ux\\s+improvements?'), 'mejoras en la experiencia de juego'],
  [wordPattern('mobile\\s+layout'), 'diseño en celular'],
  [wordPattern('mobile\\s+view'), 'vista en celular'],
  [wordPattern('desktop\\s+view'), 'vista en computadora'],
  [wordPattern('offline\\s+earnings?'), 'ganancias mientras no juegas'],
  [wordPattern('offline\\s+mode'), 'modo sin conexión'],
  [wordPattern('daily\\s+operating\\s+expenses?'), 'gastos diarios de operación'],
  [wordPattern('daily\\s+expenses?'), 'gastos diarios'],
  [wordPattern('operating\\s+costs?'), 'costos de operación'],
  [wordPattern('vending\\s+machine'), 'máquina expendedora'],
  [wordPattern('oak\\s+bistro\\s+tables?'), 'mesas bistró de roble'],
  [wordPattern('bistro\\s+tables?'), 'mesas bistró'],
  [wordPattern('store\\s+all\\s+in\\s+storage'), 'guardar todo en el almacén'],
  [wordPattern('storage\\s+count'), 'conteo del almacén'],
  [wordPattern('equipment\\s+count'), 'conteo de equipo'],
  [wordPattern('unlocked\\s+items?'), 'artículos desbloqueados'],
  [wordPattern('placed\\s+items?'), 'artículos colocados'],
  [wordPattern('stored\\s+items?'), 'artículos en el almacén'],
  [wordPattern('display\\s+capacity'), 'capacidad de la vitrina'],
  [wordPattern('delivery\\s+orders?'), 'pedidos a domicilio'],
  [wordPattern('rush\\s+hour'), 'hora pico'],
  [wordPattern('daily\\s+streak'), 'racha diaria'],
  [wordPattern('daily\\s+rewards?'), 'recompensas diarias'],
  [wordPattern('closed\\s+state'), 'estado cerrado'],
  [wordPattern('when\\s+closed'), 'cuando la panadería está cerrada'],
  [wordPattern('blank\\s+canvas\\s+crash'), 'cierre inesperado con pantalla en blanco'],
  [wordPattern('blank\\s+canvas'), 'pantalla en blanco'],
  [wordPattern('blank\\s+screen'), 'pantalla en blanco'],
  [wordPattern('black\\s+screen'), 'pantalla en negro'],
  [wordPattern('frame\\s*rate'), 'fluidez gráfica'],
  [wordPattern('memory\\s+leak'), 'consumo de memoria'],
  [wordPattern('error\\s+handling'), 'estabilidad ante errores'],
  [wordPattern('error\\s+boundary'), 'protección contra fallos'],
  [wordPattern('runtime\\s+error'), 'error en ejecución'],
  [wordPattern('syntax\\s+error'), 'error interno'],
  [wordPattern('security\\s+rules?'), 'seguridad de los datos'],
  [wordPattern('firestore\\s+rules?'), 'seguridad de los datos'],
  [wordPattern('commit\\s+messages?'), 'mensajes de novedades'],
  [wordPattern('on\\s+vercel\\s+deploy(?:ment)?s?'), 'en cada nueva actualización'],
  [wordPattern('vercel\\s+deploy(?:ment)?s?'), 'cada nueva actualización'],
  [wordPattern('auto[\\s-]?deploy(?:ment)?'), 'actualización automática'],
  [wordPattern('postmessage'), 'comunicación interna'],
  [wordPattern('local\\s*storage'), 'memoria del navegador'],
  [wordPattern('instead\\s+of'), 'en lugar de'],
  [wordPattern('so\\s+that'), 'para que'],
  [wordPattern('make\\s+sure'), 'asegura que'],
  [wordPattern('set\\s+up'), 'configuración de'],
  [wordPattern('clean\\s+up'), 'limpieza de'],
  [wordPattern('initial\\s+commit'), 'primera versión publicada de la panadería'],
  [wordPattern('merge\\s+pull\\s+request'), 'integración de cambios'],
  [wordPattern('merge\\s+branch'), 'integración de cambios'],
];

/**
 * Verbos de acción iniciales típicos de commits en inglés -> encabezado natural en español.
 */
const LEADING_VERB_ES: ReadonlyArray<readonly [RegExp, string]> = [
  [/^(?:add|added|adding)\s+/i, 'Se agregó '],
  [/^(?:fix|fixed|fixing|resolve|resolved)\s+/i, 'Se corrigió '],
  [/^(?:update|updated|updating)\s+/i, 'Se actualizó '],
  [/^(?:improve|improved|improving|enhance|enhanced)\s+/i, 'Se mejoró '],
  [/^(?:remove|removed|removing|delete|deleted)\s+/i, 'Se eliminó '],
  [/^(?:hide|hid|hidden|hiding)\s+/i, 'Se ocultó '],
  [/^(?:show|showed|shown|showing|display)\s+/i, 'Se muestra '],
  [/^(?:enable|enabled|enabling)\s+/i, 'Se activó '],
  [/^(?:disable|disabled|disabling)\s+/i, 'Se desactivó '],
  [/^(?:optimize|optimized|optimizing)\s+/i, 'Se optimizó '],
  [/^(?:polish|polished|polishing)\s+/i, 'Se pulió '],
  [/^(?:refactor|refactored|refactoring)\s+/i, 'Se optimizó internamente '],
  [/^(?:migrate|migrated|migrating)\s+/i, 'Se migró '],
  [/^(?:integrate|integrated|integrating|wire|wired|connect|connected)\s+/i, 'Se integró '],
  [/^(?:implement|implemented|implementing|create|created|build|built)\s+/i, 'Se implementó '],
  [/^(?:prevent|prevented|preventing|block|blocked)\s+/i, 'Se evitó '],
  [/^(?:ensure|ensured|guarantee)\s+/i, 'Se aseguró '],
  [/^(?:allow|allowed|allowing|support|supported)\s+/i, 'Ahora se permite '],
  [/^(?:adjust|adjusted|tweak|tweaked|configure|configured)\s+/i, 'Se ajustó '],
  [/^(?:sync|synced|syncing|synchronize|synchronized)\s+/i, 'Se sincronizó '],
  [/^(?:save|saved|saving|store|stored|persist|persisted)\s+/i, 'Se guarda '],
  [/^(?:load|loaded|loading|restore|restored)\s+/i, 'Se carga '],
  [/^(?:format|formatted|formatting)\s+/i, 'Se dio formato a '],
  [/^(?:translate|translated|translating)\s+/i, 'Se tradujo '],
  [/^(?:protect|protected|preserve|preserved)\s+/i, 'Se protegió '],
  [/^(?:replace|replaced)\s+/i, 'Se reemplazó '],
  [/^(?:move|moved)\s+/i, 'Se movió '],
  [/^(?:use|used|using)\s+/i, 'Ahora se usa '],
  [/^(?:keep|kept)\s+/i, 'Se mantiene '],
];

/**
 * Términos técnicos que nunca deben quedar en inglés literal aunque el mensaje ya venga en español.
 */
const TECHNICAL_TERMS_ALWAYS_ES: ReadonlyArray<readonly [RegExp, string]> = [
  [wordPattern('cloud\\s+sync(?:hronization)?'), 'sincronización en la nube'],
  [wordPattern('cloud\\s+saves?'), 'guardado en la nube'],
  [wordPattern('cloud'), 'nube'],
  [wordPattern('synchronization'), 'sincronización'],
  [wordPattern('sync(?:ing)?'), 'sincronización'],
  [wordPattern('synced'), 'sincronizado'],
  [wordPattern('saves'), 'guardados'],
  [wordPattern('save'), 'guardado'],
  [wordPattern('backups'), 'respaldos'],
  [wordPattern('backup'), 'respaldo'],
  [wordPattern('ui|ux|hud'), 'interfaz'],
  [wordPattern('bugs'), 'errores'],
  [wordPattern('bug'), 'error'],
  [wordPattern('performance'), 'rendimiento'],
  [wordPattern('responsive'), 'adaptable'],
  [wordPattern('layout'), 'diseño'],
  [wordPattern('modal'), 'ventana'],
  [wordPattern('popup'), 'ventana emergente'],
  [wordPattern('tooltip'), 'aviso'],
  [wordPattern('offline'), 'sin conexión'],
  [wordPattern('online'), 'en línea'],
  [wordPattern('mobile'), 'celular'],
  [wordPattern('desktop'), 'computadora'],
  [wordPattern('login'), 'inicio de sesión'],
  [wordPattern('logout'), 'cierre de sesión'],
  [wordPattern('changelog'), 'novedades'],
  [wordPattern('deploy(?:ment)?s?'), 'actualización'],
  [wordPattern('builds?'), 'compilación'],
  [wordPattern('commits?'), 'cambios'],
  [wordPattern('crash(?:es)?'), 'cierre inesperado'],
  [wordPattern('fallback'), 'respaldo'],
  [wordPattern('storage|warehouse'), 'almacén'],
  [wordPattern('ovens'), 'hornos'],
  [wordPattern('oven'), 'horno'],
  [wordPattern('levels'), 'niveles'],
  [wordPattern('level'), 'nivel'],
  [wordPattern('inventory'), 'inventario'],
  [wordPattern('upgrades'), 'mejoras'],
  [wordPattern('upgrade'), 'mejora'],
  [wordPattern('settings'), 'ajustes'],
  [wordPattern('features'), 'funciones'],
  [wordPattern('feature'), 'función'],
  [wordPattern('fix(?:es)?'), 'corrección'],
  [wordPattern('refactor'), 'optimización interna'],
  [wordPattern('firestore|firebase'), 'la nube'],
  [wordPattern('vercel'), 'el servidor'],
  [wordPattern('vite'), 'el sistema de compilación'],
  [wordPattern('iframe'), 'marco del juego'],
  [wordPattern('sdk'), 'integración del juego'],
  [wordPattern('database'), 'base de datos'],
  [wordPattern('backend'), 'servidor'],
  [wordPattern('frontend'), 'interfaz'],
  [wordPattern('timestamp'), 'fecha de guardado'],
  [wordPattern('sha'), 'identificador'],
  [wordPattern('fps'), 'fluidez'],
  [wordPattern('lag'), 'lentitud'],
  [wordPattern('delivery'), 'entregas a domicilio'],
  [wordPattern('feedback'), 'respuesta visual'],
  [wordPattern('preview'), 'vista previa'],
  [wordPattern('canvas'), 'escena 3D'],
];

/**
 * Diccionario de vocabulario general del juego, verbos intermedios y conectores para textos en inglés.
 */
const WORD_DICTIONARY_ES: ReadonlyArray<readonly [RegExp, string]> = [
  // Verbos intermedios frecuentes tras "and / to / for"
  [wordPattern('improve|enhance'), 'mejorar'],
  [wordPattern('improved|enhanced'), 'mejorado'],
  [wordPattern('add'), 'agregar'],
  [wordPattern('added'), 'agregado'],
  [wordPattern('update'), 'actualizar'],
  [wordPattern('updated'), 'actualizado'],
  [wordPattern('remove|delete'), 'eliminar'],
  [wordPattern('removed|deleted'), 'eliminado'],
  [wordPattern('hide'), 'ocultar'],
  [wordPattern('hidden'), 'oculto'],
  [wordPattern('show|display'), 'mostrar'],
  [wordPattern('enable'), 'activar'],
  [wordPattern('enabled'), 'activado'],
  [wordPattern('disable'), 'desactivar'],
  [wordPattern('disabled'), 'desactivado'],
  [wordPattern('optimize'), 'optimizar'],
  [wordPattern('optimized'), 'optimizado'],
  [wordPattern('prevent|block'), 'evitar'],
  [wordPattern('ensure'), 'asegurar'],
  [wordPattern('allow'), 'permitir'],
  [wordPattern('preserve|protect'), 'proteger'],
  [wordPattern('restore'), 'restaurar'],
  [wordPattern('load'), 'cargar'],
  [wordPattern('store|persist'), 'guardar'],
  [wordPattern('adjust|configure'), 'ajustar'],
  [wordPattern('polish'), 'pulir'],
  [wordPattern('translate'), 'traducir'],
  [wordPattern('format'), 'formatear'],
  [wordPattern('handle'), 'gestionar'],
  [wordPattern('keep'), 'mantener'],
  [wordPattern('use'), 'usar'],
  // Vocabulario del juego y UI
  [wordPattern('bakery'), 'panadería'],
  [wordPattern('bakeries'), 'panaderías'],
  [wordPattern('bread'), 'pan'],
  [wordPattern('breads'), 'panes'],
  [wordPattern('pastry'), 'repostería'],
  [wordPattern('pastries'), 'piezas de repostería'],
  [wordPattern('flour'), 'harina'],
  [wordPattern('recipe'), 'receta'],
  [wordPattern('recipes'), 'recetas'],
  [wordPattern('customer'), 'cliente'],
  [wordPattern('customers'), 'clientes'],
  [wordPattern('staff'), 'personal'],
  [wordPattern('employee'), 'empleado'],
  [wordPattern('employees'), 'empleados'],
  [wordPattern('baker'), 'panadero'],
  [wordPattern('bakers'), 'panaderos'],
  [wordPattern('cashier'), 'cajero'],
  [wordPattern('money|cash'), 'dinero'],
  [wordPattern('coins'), 'monedas'],
  [wordPattern('tickets'), 'boletos'],
  [wordPattern('equipment'), 'equipo'],
  [wordPattern('item'), 'artículo'],
  [wordPattern('items'), 'artículos'],
  [wordPattern('furniture'), 'mobiliario'],
  [wordPattern('table'), 'mesa'],
  [wordPattern('tables'), 'mesas'],
  [wordPattern('chair'), 'silla'],
  [wordPattern('chairs'), 'sillas'],
  [wordPattern('stool'), 'taburete'],
  [wordPattern('stools'), 'taburetes'],
  [wordPattern('counter'), 'mostrador'],
  [wordPattern('counters'), 'mostradores'],
  [wordPattern('bench'), 'banco'],
  [wordPattern('terrace'), 'terraza'],
  [wordPattern('terraces'), 'terrazas'],
  [wordPattern('grass'), 'pasto'],
  [wordPattern('railing'), 'barandal'],
  [wordPattern('railings'), 'barandales'],
  [wordPattern('sidewalk'), 'banqueta'],
  [wordPattern('camera'), 'cámara'],
  [wordPattern('shop'), 'tienda'],
  [wordPattern('city'), 'ciudad'],
  [wordPattern('cities'), 'ciudades'],
  [wordPattern('world'), 'mundo'],
  [wordPattern('mission'), 'misión'],
  [wordPattern('missions'), 'misiones'],
  [wordPattern('reward'), 'recompensa'],
  [wordPattern('rewards'), 'recompensas'],
  [wordPattern('duel'), 'duelo'],
  [wordPattern('review'), 'reseña'],
  [wordPattern('reviews'), 'reseñas'],
  [wordPattern('rating'), 'calificación'],
  [wordPattern('popularity'), 'popularidad'],
  [wordPattern('cleanliness'), 'limpieza'],
  [wordPattern('thief'), 'ladrón'],
  [wordPattern('speed'), 'velocidad'],
  [wordPattern('capacity'), 'capacidad'],
  [wordPattern('price'), 'precio'],
  [wordPattern('prices'), 'precios'],
  [wordPattern('sound'), 'sonido'],
  [wordPattern('sounds'), 'sonidos'],
  [wordPattern('music'), 'música'],
  [wordPattern('graphics'), 'gráficos'],
  [wordPattern('shadows'), 'sombras'],
  [wordPattern('particles'), 'partículas'],
  [wordPattern('guide'), 'guía'],
  [wordPattern('pause'), 'pausa'],
  [wordPattern('title'), 'portada'],
  [wordPattern('menu'), 'menú'],
  [wordPattern('account'), 'cuenta'],
  [wordPattern('accounts'), 'cuentas'],
  [wordPattern('profile'), 'perfil'],
  [wordPattern('guest'), 'invitado'],
  [wordPattern('progress'), 'progreso'],
  [wordPattern('device'), 'dispositivo'],
  [wordPattern('devices'), 'dispositivos'],
  [wordPattern('phone'), 'celular'],
  [wordPattern('laptop'), 'computadora'],
  [wordPattern('browser'), 'navegador'],
  [wordPattern('screen'), 'pantalla'],
  [wordPattern('screens'), 'pantallas'],
  [wordPattern('button'), 'botón'],
  [wordPattern('buttons'), 'botones'],
  [wordPattern('tab'), 'pestaña'],
  [wordPattern('tabs'), 'pestañas'],
  [wordPattern('badge'), 'insignia'],
  [wordPattern('label'), 'etiqueta'],
  [wordPattern('icon'), 'icono'],
  [wordPattern('icons'), 'iconos'],
  [wordPattern('interface'), 'interfaz'],
  [wordPattern('issue'), 'problema'],
  [wordPattern('issues'), 'problemas'],
  [wordPattern('errors'), 'errores'],
  [wordPattern('automatic'), 'automática'],
  [wordPattern('automatically'), 'automáticamente'],
  [wordPattern('manual'), 'manual'],
  [wordPattern('manually'), 'manualmente'],
  [wordPattern('message'), 'mensaje'],
  [wordPattern('messages'), 'mensajes'],
  [wordPattern('text'), 'texto'],
  [wordPattern('updates'), 'actualizaciones'],
  [wordPattern('change'), 'cambio'],
  [wordPattern('changes'), 'cambios'],
  [wordPattern('improvement'), 'mejora'],
  [wordPattern('improvements'), 'mejoras'],
  [wordPattern('version'), 'versión'],
  [wordPattern('versions'), 'versiones'],
  [wordPattern('data'), 'datos'],
  [wordPattern('state'), 'estado'],
  [wordPattern('limit'), 'límite'],
  [wordPattern('count'), 'conteo'],
  [wordPattern('list'), 'lista'],
  [wordPattern('history'), 'historial'],
  [wordPattern('support'), 'soporte'],
  [wordPattern('gameplay'), 'partida'],
  [wordPattern('game'), 'juego'],
  [wordPattern('player'), 'jugador'],
  [wordPattern('players'), 'jugadores'],
  [wordPattern('user'), 'usuario'],
  [wordPattern('users'), 'usuarios'],
  [wordPattern('new'), 'nuevo'],
  [wordPattern('old|previous'), 'anterior'],
  [wordPattern('current'), 'actual'],
  [wordPattern('latest'), 'más reciente'],
  [wordPattern('existing'), 'existente'],
  [wordPattern('fresh'), 'nuevo'],
  [wordPattern('clean'), 'limpio'],
  [wordPattern('smooth'), 'fluido'],
  [wordPattern('smoother'), 'más fluido'],
  [wordPattern('fast'), 'rápido'],
  [wordPattern('faster'), 'más rápido'],
  [wordPattern('better'), 'mejor'],
  [wordPattern('missing'), 'faltante'],
  [wordPattern('broken'), 'dañado'],
  [wordPattern('invalid'), 'inválido'],
  [wordPattern('duplicate'), 'duplicado'],
  [wordPattern('empty'), 'vacío'],
  [wordPattern('open'), 'abierta'],
  [wordPattern('closed'), 'cerrada'],
  [wordPattern('properly|cleanly|correctly'), 'correctamente'],
  [wordPattern('safely'), 'de forma segura'],
  [wordPattern('directly'), 'directamente'],
  [wordPattern('always'), 'siempre'],
  [wordPattern('never'), 'nunca'],
  [wordPattern('now'), 'ahora'],
  [wordPattern('also'), 'también'],
  [wordPattern('only'), 'solo'],
  [wordPattern('all'), 'todos'],
  [wordPattern('each|every'), 'cada'],
  [wordPattern('more'), 'más'],
  [wordPattern('less'), 'menos'],
  [wordPattern('without'), 'sin'],
  [wordPattern('with'), 'con'],
  [wordPattern('between'), 'entre'],
  [wordPattern('across'), 'en'],
  [wordPattern('from'), 'desde'],
  [wordPattern('for'), 'para'],
  [wordPattern('when'), 'cuando'],
  [wordPattern('while'), 'mientras'],
  [wordPattern('after'), 'después de'],
  [wordPattern('before'), 'antes de'],
  [wordPattern('during'), 'durante'],
  [wordPattern('until'), 'hasta'],
  [wordPattern('into|in|on|at'), 'en'],
  [wordPattern('of'), 'de'],
  [wordPattern('by'), 'por'],
  [wordPattern('about'), 'sobre'],
  [wordPattern('to'), 'a'],
  [wordPattern('and'), 'y'],
  [wordPattern('or'), 'o'],
  [wordPattern('your'), 'tu'],
  [wordPattern('the'), 'el'],
  [wordPattern('an|a'), 'un'],
  [wordPattern('not'), 'no'],
  [wordPattern('files?'), 'archivos'],
  [wordPattern('code(?:base)?'), 'sistema'],
  [wordPattern('script'), 'proceso interno'],
  [wordPattern('config(?:uration)?'), 'configuración'],
  [wordPattern('env(?:ironment)?'), 'entorno'],
  [wordPattern('variables?'), 'ajustes'],
];

function capitalizeFirstLetter(input: string): string {
  if (!input) return '';
  return input.replace(/^[¡¿"'(\[]*\p{L}/u, (seg) => {
    const lastIdx = seg.length - 1;
    return seg.slice(0, lastIdx) + seg.charAt(lastIdx).toLocaleUpperCase();
  });
}

function isLikelyEnglishText(text: string): boolean {
  if (!text) return false;
  const englishMatches = text.match(ENGLISH_HINT_RE) ?? [];
  const spanishMatches = text.match(SPANISH_HINT_RE) ?? [];
  if (englishMatches.length === 0) return false;
  if (spanishMatches.length === 0) return true;
  return englishMatches.length > spanishMatches.length;
}

function polishSpanishGrammar(text: string): string {
  let out = text
    // Quitar extensiones o nombres técnicos de archivo crudos que puedan venir en el commit
    .replace(/(?<![\p{L}\p{N}_])[\w-]+\.(?:tsx|ts|jsx|js|json|css|html|mjs|rules)(?![\p{L}\p{N}_])/giu, '')
    // Contracciones naturales del español
    .replace(wordPattern('de\\s+el'), 'del')
    .replace(wordPattern('a\\s+el'), 'al')
    // Concordancia básica de género con sustantivos frecuentes
    .replace(
      /(?<![\p{L}\p{N}_])el\s+(panadería|interfaz|nube|ventana|pantalla|actualización|sincronización|mejora|corrección|cuenta|tienda|mesa|silla|terraza|banqueta|cámara|máquina|lista|función|conexión|experiencia|velocidad|capacidad|música|guía|portada|pausa|calificación|popularidad|limpieza|racha|versión|compilación|configuración|protección|estabilidad|optimización|integración|seguridad|base de datos|memoria|vista|etiqueta|insignia|pestaña)(?![\p{L}\p{N}_])/giu,
      'la $1',
    )
    .replace(
      /(?<![\p{L}\p{N}_])un\s+(panadería|interfaz|nube|ventana|pantalla|actualización|sincronización|mejora|corrección|cuenta|tienda|mesa|silla|terraza|banqueta|cámara|máquina|lista|función|conexión|experiencia|velocidad|capacidad|música|guía|portada|pausa|calificación|popularidad|limpieza|racha|versión|compilación|configuración|protección|estabilidad|optimización|integración|seguridad|vista|etiqueta|insignia|pestaña|nueva)(?![\p{L}\p{N}_])/giu,
      'una $1',
    )
    .replace(
      /(?<![\p{L}\p{N}_])el\s+(clientes|hornos|panes|empleados|panaderos|dispositivos|errores|cambios|ajustes|artículos|niveles|guardados|respaldos|sonidos|gráficos|botones|iconos|mensajes|datos|problemas|jugadores|usuarios|precios|boletos|pedidos|gastos|costos|taburetes|mostradores|barandales)(?![\p{L}\p{N}_])/giu,
      'los $1',
    )
    .replace(
      /(?<![\p{L}\p{N}_])el\s+(mejoras|mesas|sillas|terrazas|novedades|pantallas|pestañas|funciones|actualizaciones|versiones|recompensas|misiones|recetas|reseñas|monedas|cuentas|ciudades|sombras|partículas|entregas)(?![\p{L}\p{N}_])/giu,
      'las $1',
    )
    .replace(
      /(?<![\p{L}\p{N}_])nuevo\s+(función|actualización|mejora|ventana|pantalla|receta|terraza|mesa|interfaz|sincronización|versión|compilación)(?![\p{L}\p{N}_])/giu,
      'nueva $1',
    )
    .replace(
      /(?<![\p{L}\p{N}_])automática\s+(guardado|respaldo|progreso|horno|ajuste|cambio)(?![\p{L}\p{N}_])/giu,
      'automático $1',
    )
    .replace(/(?<![\p{L}\p{N}_])Se\s+agregó\s+el\s+sincronización(?![\p{L}\p{N}_])/giu, 'Se agregó la sincronización')
    .replace(/(?<![\p{L}\p{N}_])Se\s+corrigió\s+el\s+error(?![\p{L}\p{N}_])/giu, 'Se corrigió un error')
    .replace(/(?<![\p{L}\p{N}_])(de|en|la|el|los|las|un|una|y|para|con)\s+\1(?![\p{L}\p{N}_])/giu, '$1')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  out = out.replace(/^[,;:\-–—\s]+/, '').trim();
  return capitalizeFirstLetter(out);
}

/**
 * Traduce y adapta automáticamente un mensaje técnico o en inglés a un español natural
 * y amigable para los jugadores de Miga Mía, evitando que queden palabras técnicas en inglés.
 */
export function translateCommitLineToSpanish(cleanText: string): string {
  if (!cleanText) return '';

  let result = cleanText;
  const englishDetected = isLikelyEnglishText(result);

  if (englishDetected) {
    // 1. Verbo inicial del commit en inglés
    for (const [pattern, replacement] of LEADING_VERB_ES) {
      if (pattern.test(result)) {
        result = result.replace(pattern, replacement);
        break;
      }
    }

    // 2. Frases completas y expresiones compuestas
    for (const [pattern, replacement] of PHRASE_DICTIONARY_ES) {
      result = result.replace(pattern, replacement);
    }

    // 3. Vocabulario técnico y del juego (sin romper letras acentuadas ya insertadas)
    for (const [pattern, replacement] of TECHNICAL_TERMS_ALWAYS_ES) {
      result = result.replace(pattern, replacement);
    }
    for (const [pattern, replacement] of WORD_DICTIONARY_ES) {
      result = result.replace(pattern, replacement);
    }
  } else {
    // Si ya viene en español (o mezclado), traducir frases compuestas y términos técnicos en inglés
    for (const [pattern, replacement] of PHRASE_DICTIONARY_ES) {
      result = result.replace(pattern, replacement);
    }
    for (const [pattern, replacement] of TECHNICAL_TERMS_ALWAYS_ES) {
      result = result.replace(pattern, replacement);
    }
  }

  return polishSpanishGrammar(result);
}

function resolveBadgeMetadata(rawType: string | null): {
  badgeKind: ChangeBadgeKind;
  badgeLabelEs: string;
  badgeLabelEn: string;
} {
  const normalized = (rawType ?? '').toLowerCase();
  if (normalized === 'feat') {
    return {
      badgeKind: 'feature',
      badgeLabelEs: 'Nueva función',
      badgeLabelEn: 'New feature',
    };
  }
  if (normalized === 'fix') {
    return {
      badgeKind: 'fix',
      badgeLabelEs: 'Mejora y corrección',
      badgeLabelEn: 'Improvement & fix',
    };
  }
  return {
    badgeKind: 'update',
    badgeLabelEs: 'Actualización',
    badgeLabelEn: 'Update',
  };
}

function cleanAndCapitalizeCommitLine(rawLine: string): {
  detectedType: string | null;
  text: string;
} {
  let working = rawLine
    .trim()
    .replace(/^[-*•·]\s+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .trim();

  let detectedType: string | null = null;
  const match = CONVENTIONAL_PREFIX_RE.exec(working);
  if (match) {
    detectedType = match[1].toLowerCase();
    working = working.slice(match[0].length);
  }

  working = working
    .replace(/_+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    detectedType,
    text: capitalizeFirstLetter(working),
  };
}

/**
 * Formatea un mensaje de commit técnico para mostrarlo de forma amigable al jugador:
 * - Elimina prefijos de Conventional Commits (con o sin alcance).
 * - Limpia guiones bajos y espacios extra, y capitaliza la primera letra.
 * - Detecta texto en inglés y lo traduce/adapta automáticamente a español natural para el jugador.
 * - Devuelve la etiqueta amigable según el tipo de cambio sin exponer palabras técnicas.
 */
export function formatCommitMessage(rawMessage: string): FormattedCommitUpdate {
  if (!rawMessage || !rawMessage.trim()) {
    return {
      ...resolveBadgeMetadata(null),
      summary: null,
      summaryEs: null,
      summaryEn: null,
      details: [],
    };
  }

  const lines = rawMessage
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/^co-authored-by:/i.test(line));

  if (lines.length === 0) {
    return {
      ...resolveBadgeMetadata(null),
      summary: null,
      summaryEs: null,
      summaryEn: null,
      details: [],
    };
  }

  const firstLine = cleanAndCapitalizeCommitLine(lines[0]);
  const badge = resolveBadgeMetadata(firstLine.detectedType);
  const summaryEn = firstLine.text || null;
  const summaryEs = summaryEn ? translateCommitLineToSpanish(summaryEn) || summaryEn : null;

  const details = lines
    .slice(1)
    .map((line) => cleanAndCapitalizeCommitLine(line).text)
    .filter((text) => text.length > 0)
    .map((textEn, index) => {
      const textEs = translateCommitLineToSpanish(textEn) || textEn;
      return {
        id: `build-change-${index}`,
        text: textEs,
        textEs,
        textEn,
      };
    });

  return {
    ...badge,
    summary: summaryEs,
    summaryEs,
    summaryEn,
    details,
  };
}

function buildShortTag(buildId: string, commitSha: string): string {
  if (commitSha) {
    return `#${commitSha.slice(0, 7)}`;
  }
  const numeric = buildId.replace(/^build-/, '');
  return `#${numeric.slice(-6) || 'build'}`;
}

const parsedCommit = formatCommitMessage(RAW_COMMIT_MESSAGE);

export const LATEST_GAME_CHANGELOG: GameChangelogRelease = {
  buildId: CURRENT_GAME_VERSION,
  shortTag: buildShortTag(CURRENT_GAME_VERSION, RAW_COMMIT_SHA),
  isGitCommit: Boolean(RAW_COMMIT_SHA),
  buildTimestamp: RAW_BUILD_TIMESTAMP,
  badgeKind: parsedCommit.badgeKind,
  badgeLabelEs: parsedCommit.badgeLabelEs,
  badgeLabelEn: parsedCommit.badgeLabelEn,
  headlineEs: 'Novedades en Miga Mía',
  headlineEn: "What's New in Miga Mía",
  summaryEs:
    parsedCommit.summaryEs ??
    'Se ha publicado una nueva actualización de Miga Mía con mejoras recientes y ajustes de estabilidad.',
  summaryEn:
    parsedCommit.summaryEn ??
    'A new update of Miga Mía has been deployed with recent improvements and stability fixes.',
  changes: parsedCommit.details,
};
