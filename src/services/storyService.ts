/**
 * @file storyService.ts
 * @description Persistencia y gestión de hitos narrativos ("Escenas con Historia")
 * separados por usuario y por ciudad en localStorage para evitar repeticiones molestas
 * y permitir consultar las crónicas desbloqueadas en cualquier momento.
 */

const STORY_SEEN_KEY_PREFIX = 'migamia_story_seen_';
const STORY_UNLOCKED_GLOBAL_PREFIX = 'migamia_story_unlocked_';

function getCityStoryKey(accountId: string | null, cityCode: string): string {
  const user = String(accountId || 'guest').trim() || 'guest';
  const city = String(cityCode || 'mx').trim().toLowerCase() || 'mx';
  return `${STORY_SEEN_KEY_PREFIX}${user}_${city}`;
}

function getGlobalUnlockedKey(accountId: string | null): string {
  const user = String(accountId || 'guest').trim() || 'guest';
  return `${STORY_UNLOCKED_GLOBAL_PREFIX}${user}`;
}

export const storyService = {
  isSceneSeen(accountId: string | null, cityCode: string, sceneId: string): boolean {
    try {
      const raw = localStorage.getItem(getCityStoryKey(accountId, cityCode));
      if (!raw) return false;
      const parsed = JSON.parse(raw) as string[];
      return Array.isArray(parsed) && parsed.includes(sceneId);
    } catch {
      return false;
    }
  },

  markSceneSeen(accountId: string | null, cityCode: string, sceneId: string): void {
    try {
      const cityKey = getCityStoryKey(accountId, cityCode);
      const rawCity = localStorage.getItem(cityKey);
      const cityList: string[] = rawCity ? JSON.parse(rawCity) : [];
      if (!cityList.includes(sceneId)) {
        cityList.push(sceneId);
        localStorage.setItem(cityKey, JSON.stringify(cityList));
      }

      // Guardar también en el registro global de crónicas desbloqueadas del jugador
      const globalKey = getGlobalUnlockedKey(accountId);
      const rawGlobal = localStorage.getItem(globalKey);
      const globalList: string[] = rawGlobal ? JSON.parse(rawGlobal) : [];
      if (!globalList.includes(sceneId)) {
        globalList.push(sceneId);
        localStorage.setItem(globalKey, JSON.stringify(globalList));
      }
    } catch {
      // Ignorar errores de almacenamiento
    }
  },

  getSeenScenesForCity(accountId: string | null, cityCode: string): string[] {
    try {
      const raw = localStorage.getItem(getCityStoryKey(accountId, cityCode));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  getAllUnlockedScenes(accountId: string | null): string[] {
    try {
      const raw = localStorage.getItem(getGlobalUnlockedKey(accountId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },
};
