/**
 * @file changelog.ts
 * @description Control centralizado de versión y novedades ("What's New") de Miga Mía.
 *
 * CÓMO ACTUALIZAR EN CADA SUBIDA:
 * 1. Cambia `CURRENT_GAME_VERSION` a un nuevo identificador (ej. '1.4.1', '1.5.0').
 * 2. Actualiza la fecha, subtítulo y lista `items` dentro de `LATEST_GAME_CHANGELOG`.
 * El modal aparecerá automáticamente una sola vez por cuenta cuando la versión sea distinta
 * a la última vista por ese jugador.
 */

export const CURRENT_GAME_VERSION = '1.4.0';

export type ChangelogIconKind =
  | 'scale'
  | 'smartphone'
  | 'cloud'
  | 'shapes'
  | 'sparkles';

export interface ChangelogItem {
  id: string;
  icon: ChangelogIconKind;
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
}

export interface GameChangelogRelease {
  version: string;
  releaseDateEs: string;
  releaseDateEn: string;
  headlineEs: string;
  headlineEn: string;
  subtitleEs: string;
  subtitleEn: string;
  items: ChangelogItem[];
}

export const LATEST_GAME_CHANGELOG: GameChangelogRelease = {
  version: CURRENT_GAME_VERSION,
  releaseDateEs: 'Actualización reciente',
  releaseDateEn: 'Latest update',
  headlineEs: 'Novedades en Miga Mía',
  headlineEn: "What's New in Miga Mía",
  subtitleEs: 'Mejoras frescas recién salidas del horno para jugar más cómodo en cualquier pantalla.',
  subtitleEn: 'Fresh improvements straight out of the oven for smoother play on any screen.',
  items: [
    {
      id: 'hud-scale',
      icon: 'scale',
      titleEs: 'Escala del HUD en Ajustes',
      titleEn: 'HUD Scale in Settings',
      descEs:
        'Ahora puedes ajustar el tamaño de toda la interfaz (de 70% a 120%) o restablecerla cuando quieras; tu preferencia se guarda automáticamente.',
      descEn:
        'Adjust the entire interface size (70% to 120%) or reset it anytime; your preference is saved automatically.',
    },
    {
      id: 'mobile-view',
      icon: 'smartphone',
      titleEs: 'Vista optimizada para celular y laptop',
      titleEn: 'Mobile & Laptop Layout Polish',
      descEs:
        'En celular el HUD inicia con un tamaño compacto para dejar más visible tu panadería 3D, manteniendo la vista clásica intacta en laptop/PC.',
      descEn:
        'Mobile starts with a compact HUD so your 3D bakery stays wide open, while keeping the classic laptop/PC view intact.',
    },
    {
      id: 'cloud-backup',
      icon: 'cloud',
      titleEs: 'Sincronización segura y Código de Respaldo',
      titleEn: 'Safe Sync & Backup Codes',
      descEs:
        'Protegimos tu progreso al iniciar sesión en otro dispositivo y añadimos Exportar/Importar Código de Respaldo en Ajustes.',
      descEn:
        'Protected your progress when signing in on another device and added Export/Import Backup Codes in Settings.',
    },
    {
      id: 'distinct-icons',
      icon: 'shapes',
      titleEs: 'Iconos renovados y diferenciados',
      titleEn: 'Distinct, Coherent Icons',
      descEs:
        'Cada control, pestaña, ajuste y artículo del catálogo cuenta ahora con un icono propio para ubicarte de un vistazo.',
      descEn:
        'Every control, tab, setting, and catalog item now features its own distinct icon for instant clarity.',
    },
  ],
};
