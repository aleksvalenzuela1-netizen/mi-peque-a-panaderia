/**
 * @file changelog.ts
 * @description Control 100% automático de novedades por despliegue en Vercel.
 * Lee el COMMIT_SHA, COMMIT_MESSAGE y timestamp inyectados por Vite en tiempo de compilación,
 * clasifica internamente los cambios del commit y genera un resumen breve, claro y amigable
 * en español mexicano e inglés natural, sin exponer rutas, archivos, variables ni texto técnico.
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

export type PlayerChangeCategory =
  | 'ui_visual'
  | 'modals_buttons'
  | 'audio'
  | 'text_i18n'
  | 'save_cloud'
  | 'bakery_gameplay'
  | 'customers_staff'
  | 'decor_furniture'
  | 'performance'
  | 'general_fix';

export interface BuildChangeLine {
  id: string;
  category: PlayerChangeCategory;
  text: string;
  textEs: string;
  textEn: string;
}

export interface FormattedCommitUpdate {
  badgeKind: ChangeBadgeKind;
  badgeLabelEs: string;
  badgeLabelEn: string;
  categories: PlayerChangeCategory[];
  summary: string;
  summaryEs: string;
  summaryEn: string;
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

interface CategoryRule {
  id: PlayerChangeCategory;
  pattern: RegExp;
  textEs: string;
  textEn: string;
}

const CONVENTIONAL_PREFIX_RE =
  /^(feat|fix|chore|refactor|style|perf|docs|build|ci|test|revert)(?:\(([^)]*)\))?!?\s*:\s*/i;

const COMMIT_TRAILER_RE = /^(?:co-authored-by|signed-off-by|reviewed-by|acked-by):/i;

function wordPattern(expr: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${expr})(?![\\p{L}\\p{N}])`, 'iu');
}

const INFER_FIX_RE = wordPattern(
  'fix|fixed|fixing|bug|bugs|bugfix|hotfix|error|errors|crash|crashes|broken|issue|issues|corrige|corregir|corrigi[oó]|correcci[oó]n|arregla|arreglar|arregl[oó]|soluciona|solucion[oó]|resuelve|resolvi[oó]|fallo|fallos|prevent|evita|evitar',
);

const INFER_UPDATE_PREFIX_RE = /^(?:update|updated|updating|actualiza|actualizar|actualiz[oó]|ajust|mejor|clean|refactor|style|perf|chore|merge)\b/i;

const INFER_FEATURE_RE = wordPattern(
  'feat|feature|add|added|adding|implement|implemented|create|created|agrega|agregar|agreg[oó]|a[nñ]ade|a[nñ]adir|nueva\\s+funci[oó]n|nuevo\\s+bot[oó]n|implementa|implement[oó]',
);

/**
 * Reglas de clasificación interna.
 * Se evalúan sobre una versión normalizada del commit (solo para detectar qué área cambió)
 * y SIEMPRE producen frases limpias y directas para el jugador en español mexicano e inglés.
 */
const CATEGORY_RULES: ReadonlyArray<CategoryRule> = [
  {
    id: 'modals_buttons',
    pattern: wordPattern(
      'modal|modals|popup|dialog|di[aá]logo|ventana|ventanas|button|buttons|bot[oó]n|botones|menu|men[uú]|panel|drawer|tab|tabs|pesta[nñ]a|pesta[nñ]as|whatsnew\\p{L}*|whats\\s+new|novedades|changelog|resumen|end\\s+of\\s+day|entendido|tooltip|badge|insignia|pause|pausa|settings|ajustes|configuraci[oó]n|guide|gu[ií]a|tutorial|backdrop|dismiss|close\\s+button|cerrar',
    ),
    textEs: 'Se mejoró cómo funcionan ciertos botones y ventanas.',
    textEn: 'Improved how certain buttons and windows work.',
  },
  {
    id: 'ui_visual',
    pattern: wordPattern(
      'ui|ux|hud|css|style|styles|estilo|estilos|tailwind|design|dise[nñ]o|apariencia|visual|visuales|layout|responsive|adaptable|theme|tema|color|colores|font|fuente|icon|icons|icono|iconos|animation|animations|animaci[oó]n|animaciones|camera|c[aá]mara|graphics|gr[aá]ficos|shadow|shadows|sombra|sombras|particle|particles|part[ií]cula|part[ií]culas|lighting|iluminaci[oó]n|3d|scene|escena|canvas|title\\s+screen|portada|compact|scale|escala|pantalla|pantallas|screen|screens|mobile\\s+view|desktop\\s+view',
    ),
    textEs: 'Se ajustó el diseño y la apariencia de las pantallas.',
    textEn: 'Adjusted the design and appearance of screens.',
  },
  {
    id: 'audio',
    pattern: wordPattern(
      'audio|sound|sounds|sonido|sonidos|sfx|music|m[uú]sica|mute|silencio|volume|volumen|chime|bell|campana|ambient|ambiente|track|synth|mp3|wav|ogg|efecto\\s+de\\s+audio|efectos\\s+de\\s+audio',
    ),
    textEs: 'Se hicieron cambios en los sonidos y efectos de audio.',
    textEn: 'Updated sounds and audio effects.',
  },
  {
    id: 'text_i18n',
    pattern: wordPattern(
      'i18n|translation|translations|traducci[oó]n|traducciones|traducir|idioma|idiomas|language|languages|lang|locale|spanish|espa[nñ]ol|english|ingl[eé]s|text|texts|texto|textos|copy|label|labels|etiqueta|etiquetas|wording|typo|ortograf[ií]a|redacci[oó]n',
    ),
    textEs: 'Se mejoraron los textos en pantalla.',
    textEn: 'Improved on-screen text and language details.',
  },
  {
    id: 'save_cloud',
    pattern: wordPattern(
      'save|saves|saved|saving|guardar|guardado|cloud|nube|sync|synced|syncing|synchronization|sincroniz\\p{L}*|firebase|firestore|auth|authentication|account|accounts|cuenta|cuentas|login|logout|sign\\s+in|sign\\s+out|google|backup|backups|respaldo|respaldos|local\\s+storage|profile|perfil|cross\\s+device|dispositivos|offline\\s+sync|internet\\s+connection',
    ),
    textEs: 'Se mejoró el guardado de tu progreso y la sincronización de tu cuenta.',
    textEn: 'Improved progress saving and account sync.',
  },
  {
    id: 'bakery_gameplay',
    pattern: wordPattern(
      'bakery|panader[ií]a|oven|ovens|horno|hornos|bake|hornear|bread|breads|pan|panes|pastry|pastries|reposter[ií]a|recipe|recipes|receta|recetas|flour|harina|money|cash|dinero|caja|price|prices|precio|precios|expense|expenses|gasto|gastos|profit|ganancia|balance|level|levels|nivel|niveles|upgrade|upgrades|inventory|inventario|almac[eé]n|warehouse|vending|expendedora|delivery|domicilio|mission|missions|misi[oó]n|misiones|reward|rewards|recompensa|recompensas|streak|racha|duel|duelo|rush\\s+hour|hora\\s+pico|closed\\s+state|economy|econom[ií]a|shop|tienda|order|orders|pedido|pedidos|gameplay|partida',
    ),
    textEs: 'Se ajustaron detalles de la panadería, las ventas y el progreso diario.',
    textEn: 'Tuned bakery gameplay, sales, and daily progression.',
  },
  {
    id: 'customers_staff',
    pattern: wordPattern(
      'customer|customers|cliente|clientes|npc|npcs|staff|personal|employee|employees|empleado|empleados|baker|bakers|panadero|panaderos|cashier|cajero|thief|ladr[oó]n|review|reviews|rese[nñ]a|rese[nñ]as|rating|calificaci[oó]n|queue|fila',
    ),
    textEs: 'Se mejoró cómo actúan los clientes y el personal de tu panadería.',
    textEn: 'Improved customer and staff behavior in your bakery.',
  },
  {
    id: 'decor_furniture',
    pattern: wordPattern(
      'furniture|mobiliario|table|tables|mesa|mesas|chair|chairs|silla|sillas|stool|stools|taburete|taburetes|counter|counters|mostrador|mostradores|vitrina|bench|banca|banco|terrace|terraza|terrazas|grass|pasto|railing|railings|barandal|barandales|sidewalk|banqueta|decor|decoraci[oó]n|bistro|bistr[oó]|catalog|cat[aá]logo|oak',
    ),
    textEs: 'Se ajustó el mobiliario y la decoración de tu panadería.',
    textEn: 'Updated furniture and decoration in your bakery.',
  },
  {
    id: 'performance',
    pattern: wordPattern(
      'perf|performance|rendimiento|fps|fluidez|smooth|smoother|lag|slow|lento|optimize|optimized|optimizaci[oó]n|optimizar|memory|memoria|speed|velocidad|carga\\s+r[aá]pida|fast|faster',
    ),
    textEs: 'Se mejoró la velocidad y fluidez del juego.',
    textEn: 'Improved game speed and smoothness.',
  },
  {
    id: 'general_fix',
    pattern: wordPattern(
      'crash|crashes|cierre\\s+inesperado|blank\\s+canvas|blank\\s+screen|black\\s+screen|pantalla\\s+en\\s+blanco|pantalla\\s+en\\s+negro|stability|estabilidad|crazygames|postmessage|iframe|sdk|pwa|freeze|congel\\p{L}*|stuck|compatibility|compatibilidad',
    ),
    textEs: 'Se corrigieron detalles para mejorar el funcionamiento del juego.',
    textEn: 'Fixed details to keep the game running smoothly.',
  },
];

const FALLBACK_SUMMARY: Record<ChangeBadgeKind, { es: string; en: string }> = {
  feature: {
    es: 'Se agregaron novedades y mejoras para tu panadería.',
    en: 'Added new updates and improvements for your bakery.',
  },
  fix: {
    es: 'Se corrigieron detalles para mejorar el funcionamiento del juego.',
    en: 'Fixed details to keep the game running smoothly.',
  },
  update: {
    es: 'Se corrigieron detalles para mejorar el funcionamiento del juego.',
    en: 'Made general adjustments to improve how the game runs.',
  },
};

const MULTI_CHANGE_INTRO: Record<ChangeBadgeKind, { es: string; en: string }> = {
  feature: {
    es: 'Llegaron novedades a tu panadería en esta actualización:',
    en: 'Fresh additions arrived for your bakery in this update:',
  },
  fix: {
    es: 'Hicimos varios ajustes y correcciones en el juego:',
    en: 'We made a few fixes and adjustments to the game:',
  },
  update: {
    es: 'En esta actualización hicimos varios ajustes en tu panadería:',
    en: 'We made a few improvements to your bakery in this update:',
  },
};

const MAX_DISPLAYED_CATEGORIES = 4;

/**
 * Normaliza el texto técnico del commit únicamente para clasificación interna:
 * preserva identificadores compuestos conocidos (postMessage, WhatsNewModal),
 * separa camelCase/PascalCase y convierte rutas, guiones y extensiones en palabras simples.
 */
function normalizeCommitForClassification(text: string): string {
  return text
    .replace(/postMessage/gi, ' postmessage ')
    .replace(/whatsNewModal/gi, ' whatsnewmodal ')
    .replace(/whatsNew/gi, ' whatsnew ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[/\\._\-:;()[\]{}'"`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function resolveBadgeMetadata(
  rawType: string | null,
  normalizedSignal: string,
): {
  badgeKind: ChangeBadgeKind;
  badgeLabelEs: string;
  badgeLabelEn: string;
} {
  const normalizedType = (rawType ?? '').toLowerCase();

  let badgeKind: ChangeBadgeKind = 'update';
  if (normalizedType === 'feat') {
    badgeKind = 'feature';
  } else if (normalizedType === 'fix') {
    badgeKind = 'fix';
  } else if (!normalizedType && normalizedSignal) {
    if (INFER_FIX_RE.test(normalizedSignal)) {
      badgeKind = 'fix';
    } else if (
      !INFER_UPDATE_PREFIX_RE.test(normalizedSignal) &&
      INFER_FEATURE_RE.test(normalizedSignal)
    ) {
      badgeKind = 'feature';
    }
  }

  if (badgeKind === 'feature') {
    return {
      badgeKind: 'feature',
      badgeLabelEs: 'Nueva función',
      badgeLabelEn: 'New feature',
    };
  }
  if (badgeKind === 'fix') {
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

/**
 * Clasifica un mensaje de commit y devuelve un resumen breve, claro y 100% libre de
 * texto técnico, nombres de archivo, rutas o palabras mezcladas en inglés/español.
 */
export function formatCommitMessage(rawMessage: string): FormattedCommitUpdate {
  const trimmed = (rawMessage ?? '').trim();
  if (!trimmed) {
    const badge = resolveBadgeMetadata(null, '');
    return {
      ...badge,
      categories: ['general_fix'],
      summary: FALLBACK_SUMMARY.update.es,
      summaryEs: FALLBACK_SUMMARY.update.es,
      summaryEn: FALLBACK_SUMMARY.update.en,
      details: [],
    };
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !COMMIT_TRAILER_RE.test(line));

  if (lines.length === 0) {
    const badge = resolveBadgeMetadata(null, '');
    return {
      ...badge,
      categories: ['general_fix'],
      summary: FALLBACK_SUMMARY.update.es,
      summaryEs: FALLBACK_SUMMARY.update.es,
      summaryEn: FALLBACK_SUMMARY.update.en,
      details: [],
    };
  }

  let detectedType: string | null = null;
  let detectedScope = '';
  const cleanedLines = lines.map((line, index) => {
    const match = CONVENTIONAL_PREFIX_RE.exec(line);
    if (match) {
      if (index === 0) {
        detectedType = match[1].toLowerCase();
        detectedScope = (match[2] ?? '').trim();
      }
      return `${match[2] ?? ''} ${line.slice(match[0].length)}`.trim();
    }
    return line;
  });

  const combinedForInference = normalizeCommitForClassification(
    [detectedScope, ...cleanedLines].filter(Boolean).join(' '),
  );
  const badge = resolveBadgeMetadata(detectedType, combinedForInference);

  const matchedRules = CATEGORY_RULES.filter((rule) =>
    rule.pattern.test(combinedForInference),
  );

  // Si hubo categorías específicas (audio, pantallas, textos, etc.) además de general_fix,
  // priorizamos los cambios concretos y evitamos duplicar con el comodín genérico cuando ya hay 3+.
  const filteredRules =
    matchedRules.length > 1 && matchedRules.some((r) => r.id !== 'general_fix')
      ? matchedRules.filter((r) => r.id !== 'general_fix')
      : matchedRules;

  const selectedRules = filteredRules.slice(0, MAX_DISPLAYED_CATEGORIES);

  if (selectedRules.length === 0) {
    const fallback = FALLBACK_SUMMARY[badge.badgeKind];
    return {
      ...badge,
      categories: ['general_fix'],
      summary: fallback.es,
      summaryEs: fallback.es,
      summaryEn: fallback.en,
      details: [],
    };
  }

  if (selectedRules.length === 1) {
    const single = selectedRules[0];
    return {
      ...badge,
      categories: [single.id],
      summary: single.textEs,
      summaryEs: single.textEs,
      summaryEn: single.textEn,
      details: [],
    };
  }

  const intro = MULTI_CHANGE_INTRO[badge.badgeKind];
  const details: BuildChangeLine[] = selectedRules.map((rule, index) => ({
    id: `build-change-${index}-${rule.id}`,
    category: rule.id,
    text: rule.textEs,
    textEs: rule.textEs,
    textEn: rule.textEn,
  }));

  return {
    ...badge,
    categories: selectedRules.map((rule) => rule.id),
    summary: intro.es,
    summaryEs: intro.es,
    summaryEn: intro.en,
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
  summaryEs: parsedCommit.summaryEs,
  summaryEn: parsedCommit.summaryEn,
  changes: parsedCommit.details,
};
