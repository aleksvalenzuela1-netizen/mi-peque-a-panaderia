/**
 * @file BakeryFriendsModal.tsx
 * @description Modal "Agregar / Buscar Panadería" para buscar a otros jugadores en Firestore
 * por nombre de panadería, por código `#1234` o con el formato completo `NombrePanadería#1234`,
 * y agregarlos/administrados en la lista de contactos (`users/{uid}/friends/{friendUid}`).
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Hash,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Store,
  Swords,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getWorldCityByCode } from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import {
  bakeryDirectoryService,
  BakeryFriendContact,
  BakeryIdentityProfile,
  buildFullBakeryTag,
} from '../services/bakeryDirectoryService';
import { loadLocalDuelReputation } from '../services/chefDuelScoringService';
import { runWithTapGuard } from '../utils/tapGuard';
import { CustomDuelRivalProfile } from './CulinaryDuelModal';

interface BakeryFriendsModalProps {
  accountId: string | null;
  bakeryName: string;
  bakeryTagCode: string;
  cityCode: string;
  level: number;
  onClose: () => void;
  onOpenEditIdentity?: () => void;
  onStartChefDuel?: (rival: CustomDuelRivalProfile) => void;
}

export const BakeryFriendsModal: React.FC<BakeryFriendsModalProps> = ({
  accountId,
  bakeryName,
  bakeryTagCode,
  cityCode,
  level,
  onClose,
  onOpenEditIdentity,
  onStartChefDuel,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const [activeTab, setActiveTab] = useState<'search' | 'friends'>('search');
  const [searchInput, setSearchInput] = useState('');
  const [lastSearchedQuery, setLastSearchedQuery] = useState('');
  const [results, setResults] = useState<BakeryIdentityProfile[]>([]);
  const [friends, setFriends] = useState<BakeryFriendContact[]>([]);
  const [lobbyRival, setLobbyRival] = useState<CustomDuelRivalProfile | null>(null);
  const [duelReputation] = useState<number>(() => loadLocalDuelReputation(accountId));

  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [addingUid, setAddingUid] = useState<string | null>(null);
  const [removingUid, setRemovingUid] = useState<string | null>(null);

  const [networkError, setNetworkError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'success' | 'info' | 'error';
    message: string;
  } | null>(null);
  const [copiedSelfTag, setCopiedSelfTag] = useState(false);

  const ownFullTag = useMemo(
    () => buildFullBakeryTag(bakeryName, bakeryTagCode || '0000'),
    [bakeryName, bakeryTagCode],
  );

  const friendUidSet = useMemo(() => {
    const set = new Set<string>();
    for (const f of friends) {
      set.add(f.friendUid);
      set.add(f.fullTag.toLowerCase());
    }
    return set;
  }, [friends]);

  const loadFriendsList = useCallback(async () => {
    setIsLoadingFriends(true);
    try {
      const res = await bakeryDirectoryService.listFriends(accountId);
      setFriends(res.friends);
      if (!res.ok && res.errorCode === 'network_error') {
        setNetworkError(
          isEn
            ? 'Could not sync live contacts from Firestore. Showing locally saved contacts.'
            : 'No se pudo sincronizar con Firestore en este momento. Mostrando contactos guardados localmente.',
        );
      }
    } catch {
      setNetworkError(
        isEn
          ? 'Network error while loading contacts.'
          : 'Error de red al cargar tu lista de contactos.',
      );
    } finally {
      setIsLoadingFriends(false);
    }
  }, [accountId, isEn]);

  const runSearch = useCallback(
    async (queryText: string) => {
      setIsSearching(true);
      setNetworkError(null);
      setLastSearchedQuery(queryText.trim());
      try {
        const res = await bakeryDirectoryService.searchBakeries(queryText, accountId);
        // Filtrar nuestra propia etiqueta si coincide por nombre+tag
        const filtered = res.results.filter(
          (item) => item.fullTag.toLowerCase() !== ownFullTag.toLowerCase(),
        );
        setResults(filtered);
        if (!res.ok && res.errorCode === 'network_error') {
          setNetworkError(
            isEn
              ? 'Connection error reaching Firestore directory. Showing cached results — tap Retry when back online.'
              : 'Error de red al consultar Firestore. Mostrando resultados en caché local — pulsa Reintentar al recuperar conexión.',
          );
        }
      } catch {
        setNetworkError(
          isEn
            ? 'Unexpected network error while searching bakeries.'
            : 'Ocurrió un error de red al buscar panaderías.',
        );
      } finally {
        setIsSearching(false);
      }
    },
    [accountId, isEn, ownFullTag],
  );

  // Asegurar que el perfil actual esté sincronizado en el directorio y cargar resultados iniciales
  useEffect(() => {
    if (bakeryName && /^\d{4}$/.test(bakeryTagCode)) {
      void bakeryDirectoryService.registerOrUpdateBakeryProfile({
        accountId: accountId || 'guest',
        bakeryName,
        tagCode: bakeryTagCode,
        cityCode,
        level,
      });
    }
    void loadFriendsList();
    void runSearch('');
  }, [accountId, bakeryName, bakeryTagCode, cityCode, level, loadFriendsList, runSearch]);

  // Búsqueda reactiva con debounce al escribir para encontrar jugadores al instante
  useEffect(() => {
    if (activeTab !== 'search') return;
    const timer = window.setTimeout(() => {
      void runSearch(searchInput);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput, activeTab, runSearch]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playUiTap();
    setFeedbackBanner(null);
    void runSearch(searchInput);
  };

  const handleCopyOwnTag = async () => {
    soundEngine.playUiTap();
    try {
      await navigator.clipboard.writeText(ownFullTag);
      setCopiedSelfTag(true);
      window.setTimeout(() => setCopiedSelfTag(false), 2200);
    } catch {
      setCopiedSelfTag(true);
      window.setTimeout(() => setCopiedSelfTag(false), 2200);
    }
  };

  const handleAddFriend = async (profile: BakeryIdentityProfile) => {
    if (addingUid) return;
    soundEngine.playUiTap();
    setAddingUid(profile.uid);
    setFeedbackBanner(null);
    setNetworkError(null);

    try {
      const res = await bakeryDirectoryService.addFriend(accountId, profile);
      if (res.status === 'added') {
        soundEngine.playUiStart();
        setFeedbackBanner({
          tone: 'success',
          message: isEn
            ? `Added "${profile.fullTag}" to your bakery contacts!`
            : `¡Agregaste a "${profile.fullTag}" a tu lista de panaderías amigas!`,
        });
        await loadFriendsList();
      } else if (res.status === 'already_added') {
        setFeedbackBanner({
          tone: 'info',
          message: isEn
            ? `"${profile.fullTag}" is already in your contacts list.`
            : `"${profile.fullTag}" ya está en tu lista de contactos.`,
        });
        await loadFriendsList();
      } else if (res.status === 'network_error') {
        setNetworkError(
          isEn
            ? 'Network error: Could not save contact to Firestore. Check your connection and try again.'
            : 'Error de red: No se pudo guardar el contacto en Firestore. Revisa tu conexión e inténtalo de nuevo.',
        );
      } else {
        setFeedbackBanner({
          tone: 'error',
          message: isEn
            ? 'Could not add this bakery profile.'
            : 'No se pudo agregar este perfil de panadería.',
        });
      }
    } catch {
      setNetworkError(
        isEn
          ? 'Network error while saving friend to Firestore.'
          : 'Error de red al guardar el contacto en Firestore.',
      );
    } finally {
      setAddingUid(null);
    }
  };

  const handleRemoveFriend = async (friend: BakeryFriendContact) => {
    if (removingUid) return;
    soundEngine.playUiTap();
    setRemovingUid(friend.friendUid);
    setFeedbackBanner(null);
    try {
      const res = await bakeryDirectoryService.removeFriend(accountId, friend.friendUid);
      if (res.ok) {
        setFriends((prev) => prev.filter((item) => item.friendUid !== friend.friendUid));
        setFeedbackBanner({
          tone: 'info',
          message: isEn
            ? `Removed "${friend.fullTag}" from contacts.`
            : `Se eliminó "${friend.fullTag}" de tus contactos.`,
        });
      } else {
        setNetworkError(
          isEn
            ? 'Network error while removing contact from Firestore.'
            : 'Error de red al eliminar el contacto en Firestore.',
        );
      }
    } finally {
      setRemovingUid(null);
    }
  };

  const formatCityBadge = (code: string) => {
    const cfg = getWorldCityByCode(code);
    if (!cfg) return code.toUpperCase();
    return isEn ? cfg.cityEn : cfg.cityEs;
  };

  return (
    <div
      className="fixed inset-0 z-40 flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#241108]/72 p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bakery-friends-modal-title"
        className="flex max-h-[86dvh] w-full max-w-[94vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f2b857]/85 bg-[#fffcf5] text-[#361c10] shadow-[0_20px_48px_rgba(24,10,4,0.52)] sm:max-w-[520px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-4 py-2.5 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#ffe9b3]/80 bg-[#f59e0b]/25 text-[#ffd54f]">
              <Users className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="bakery-friends-modal-title"
                className="font-display truncate text-base font-bold leading-tight text-[#fff9ef]"
              >
                {isEn ? 'Add / Search Bakery' : 'Agregar / Buscar Panadería'}
              </h2>
              <p className="truncate text-[10px] font-medium text-[#ffd54f]">
                {isEn
                  ? 'Directory & Bakery Contacts in Cloud Firestore'
                  : 'Directorio de Panaderías y Contactos en Firestore'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            aria-label={isEn ? 'Close' : 'Cerrar'}
          >
            <X className="h-3.5 w-3.5" />
            <span>{isEn ? 'Close' : 'Cerrar'}</span>
          </button>
        </div>

        {/* Tarjeta con la identidad propia del jugador (NombrePanadería#1234) */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#ead0a8] bg-gradient-to-r from-[#fff5e1] via-[#fffaf0] to-[#fff2d6] px-3.5 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#f59e0b]/40 bg-[#fef3c7] text-[#b45309]">
              <Store className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-bold uppercase tracking-wider text-[#8a5632]">
                {isEn ? 'Your Bakery ID' : 'Tu Identificador de Panadería'}
              </span>
              <div className="flex items-baseline gap-0.5 truncate">
                <span className="truncate text-xs font-extrabold text-[#361c10] sm:text-sm">
                  {bakeryName.trim() || 'Miga Mía'}
                </span>
                <span className="font-mono-tabular text-xs font-black text-[#b45309] sm:text-sm">
                  #{bakeryTagCode || '0000'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className="font-mono-tabular inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#10b981]/45 bg-[#ecfdf5] px-2 py-1 text-[11px] font-extrabold text-[#047857]"
              title={isEn ? 'Your Chef Duel Reputation' : 'Tu Reputación en Duelos Chef'}
            >
              <Award className="h-3.5 w-3.5 text-[#059669]" />
              <span>{duelReputation} Rep</span>
            </span>

            <button
              type="button"
              onClick={() => void handleCopyOwnTag()}
              className="flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-[#d99d4e]/60 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#5c2c10] shadow-2xs transition-colors hover:bg-[#fff4df]"
              title={isEn ? 'Copy your full tag' : 'Copiar tu etiqueta completa'}
            >
              {copiedSelfTag ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#059669]" />
                  <span className="text-[#059669]">{isEn ? 'Copied!' : '¡Copiado!'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#b45309]" />
                  <span>{isEn ? 'Copy Tag' : 'Copiar #Tag'}</span>
                </>
              )}
            </button>

            {onOpenEditIdentity && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  onOpenEditIdentity();
                }}
                className="flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-[#d99d4e]/60 bg-[#fff5e3] px-2 py-1 text-[11px] font-bold text-[#6b3410] transition-colors hover:bg-[#ffe8c2]"
                title={isEn ? 'Edit name or 4-digit code' : 'Editar nombre o código de 4 dígitos'}
              >
                <Pencil className="h-3 w-3 text-[#b45309]" />
                <span className="hidden sm:inline">{isEn ? 'Edit' : 'Editar'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Sala de espera sincronizada compacta para duelo Chef-vs-Chef cuando se selecciona un rival */}
        {lobbyRival && onStartChefDuel && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-[#f59e0b]/60 bg-gradient-to-r from-[#3f1a0c] via-[#5a2813] to-[#3f1a0c] px-3 py-2 text-[#fff9ef]">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#ffd54f]/60 bg-[#f59e0b]/25 text-[#ffd54f]">
                <Swords className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <span className="block text-[9px] font-extrabold uppercase tracking-wider text-[#ffd54f]">
                  {isEn ? 'Synchronized Chef-vs-Chef Lobby · Ready' : 'Sala de Espera Sincronizada · Listos'}
                </span>
                <div className="flex flex-wrap items-center gap-1 text-[11px] font-extrabold">
                  <span className="max-w-[140px] truncate text-[#a7f3d0]">{ownFullTag}</span>
                  <span className="rounded bg-[#f59e0b] px-1 py-0.2 text-[9px] font-black text-[#361c10]">
                    VS
                  </span>
                  <span className="max-w-[150px] truncate text-[#fde68a]">{lobbyRival.fullTag}</span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLobbyRival(null)}
                className="cursor-pointer rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 py-1 text-[10.5px] font-bold text-[#fff9ef] hover:bg-[#fffaf0]/25"
              >
                {isEn ? 'Cancel' : 'Cancelar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiStart();
                  onStartChefDuel(lobbyRival);
                }}
                className="flex cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-3 py-1 text-[11px] font-extrabold text-[#361c10] shadow-sm transition-transform hover:scale-[1.02]"
              >
                <Swords className="h-3 w-3" />
                <span>{isEn ? 'Launch Duel' : 'Iniciar Duelo'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Pestañas: Buscar Panadería vs Mis Contactos */}
        <div className="flex shrink-0 border-b border-[#ead0a8] bg-[#fdf5e6] px-3 pt-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              setActiveTab('search');
            }}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-t-xl border-b-2 px-3 py-2 text-xs font-extrabold transition-colors ${
              activeTab === 'search'
                ? 'border-[#b45309] bg-[#fffcf5] text-[#4a200d]'
                : 'border-transparent text-[#855434] hover:text-[#4a200d]'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            <span>{isEn ? 'Search Bakeries' : 'Buscar Panaderías'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              setActiveTab('friends');
            }}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-t-xl border-b-2 px-3 py-2 text-xs font-extrabold transition-colors ${
              activeTab === 'friends'
                ? 'border-[#b45309] bg-[#fffcf5] text-[#4a200d]'
                : 'border-transparent text-[#855434] hover:text-[#4a200d]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>
              {isEn ? 'My Contacts' : 'Mis Contactos'} ({friends.length})
            </span>
          </button>
        </div>

        {/* Contenido principal con scroll limpio */}
        <div className="bakery-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3.5 sm:p-4">
          {/* Banner de error de red amigable */}
          {networkError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-xl border border-[#f59e0b]/60 bg-[#fffbeb] px-3 py-2 text-xs font-semibold text-[#92400e]"
            >
              <div className="flex items-center gap-2">
                <WifiOff className="h-4 w-4 shrink-0 text-[#d97706]" />
                <span>{networkError}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  void loadFriendsList();
                  void runSearch(searchInput);
                }}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#d97706]/40 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#92400e] hover:bg-[#fef3c7]"
              >
                <RefreshCw className="h-3 w-3" />
                <span>{isEn ? 'Retry' : 'Reintentar'}</span>
              </button>
            </div>
          )}

          {/* Banner de confirmación (Ya agregado / Agregado con éxito) */}
          {feedbackBanner && (
            <div
              role="status"
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                feedbackBanner.tone === 'success'
                  ? 'border-[#10b981]/50 bg-[#ecfdf5] text-[#065f46]'
                  : feedbackBanner.tone === 'info'
                    ? 'border-[#0284c7]/45 bg-[#f0f9ff] text-[#075985]'
                    : 'border-[#ef4444]/45 bg-[#fef2f2] text-[#991b1b]'
              }`}
            >
              <div className="flex items-center gap-2">
                {feedbackBanner.tone === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{feedbackBanner.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackBanner(null)}
                className="cursor-pointer rounded p-0.5 opacity-70 hover:opacity-100"
                aria-label={isEn ? 'Dismiss' : 'Ocultar'}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'search' ? (
            <>
              {/* Formulario de búsqueda */}
              <form onSubmit={handleSearchSubmit} className="flex flex-col gap-1.5">
                <label
                  htmlFor="bakery-directory-search-input"
                  className="text-[11px] font-bold text-[#5a2e16]"
                >
                  {isEn
                    ? 'Search by full tag, #1234 code, or bakery name'
                    : 'Busca por etiqueta completa, código #1234 o nombre de panadería'}
                </label>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9a6b48]" />
                    <input
                      id="bakery-directory-search-input"
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder={
                        isEn
                          ? 'Ex: PanaderíaSol#1234 or #1234'
                          : 'Ej: PanaderíaSol#1234 o #1234'
                      }
                      className="h-10 w-full rounded-xl border-2 border-[#e4b36f] bg-white pr-8 pl-9 text-xs font-semibold text-[#361c10] placeholder:font-normal placeholder:text-[#a67c5b]/80 outline-none transition-colors focus:border-[#0d9488] focus:ring-2 focus:ring-[#0d9488]/20 sm:text-sm"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput('');
                          void runSearch('');
                        }}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-[#8c5835] hover:bg-[#fff0d4]"
                        aria-label={isEn ? 'Clear search' : 'Limpiar búsqueda'}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSearching}
                    className="flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#d97706] to-[#b45309] px-3.5 text-xs font-extrabold text-white shadow-2xs transition-all hover:from-[#f59e0b] hover:to-[#d97706] disabled:opacity-60"
                  >
                    {isSearching ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    <span>{isEn ? 'Search' : 'Buscar'}</span>
                  </button>
                </div>

                {/* Texto breve de ayuda debajo del campo explicando cómo buscar */}
                <p className="text-[10.5px] leading-snug text-[#7a4b2a]">
                  {isEn
                    ? 'Tip: Search by full tag (PanaderíaSol#1234), only the 4-digit code (#4821 or 4821), or part of the bakery name (La Espiga) — uppercase, accents, and extra spaces are ignored.'
                    : 'Puedes buscar por etiqueta completa (PanaderíaSol#1234), solo el código (#4821 o 4821) o parte del nombre (La Espiga), sin importar mayúsculas, acentos ni espacios.'}
                </p>

                {/* Ejemplos rápidos clicables */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#7a4b2a]">
                  <span className="font-bold">
                    {isEn ? 'Try an example:' : 'Prueba un ejemplo:'}
                  </span>
                  {['PanaderíaSol#1234', '#4821', 'La Espiga', 'Horno del Sol#1042'].map(
                    (example) => (
                      <button
                        key={example}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap();
                          setSearchInput(example);
                          void runSearch(example);
                        }}
                        className="cursor-pointer rounded-md border border-[#e3be8a] bg-[#fff5e2] px-2 py-0.5 font-mono font-bold text-[#5a2e16] transition-colors hover:border-[#d97706] hover:bg-[#ffe8bf]"
                      >
                        {example}
                      </button>
                    ),
                  )}
                </div>
              </form>

              {/* Estado de carga */}
              {isSearching ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#ead0a8] bg-[#fffaf0] py-8 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#d97706]" />
                  <p className="text-xs font-bold text-[#5c2c10]">
                    {isEn
                      ? 'Searching bakeries in Firestore...'
                      : 'Buscando panaderías en Firestore...'}
                  </p>
                </div>
              ) : results.length === 0 ? (
                /* Estado sin resultados */
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#dfb580] bg-[#fffaf0] px-4 py-7 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fef3c7] text-[#b45309]">
                    <Search className="h-5 w-5" />
                  </span>
                  <p className="text-sm font-extrabold text-[#4a200d]">
                    {isEn ? 'No matching bakeries found' : 'No se encontraron panaderías'}
                  </p>
                  <p className="max-w-[360px] text-xs text-[#7a4b2a]">
                    {lastSearchedQuery
                      ? isEn
                        ? `No bakery matched "${lastSearchedQuery}". Check the spelling or ask your friend for their exact Name#1234 tag.`
                        : `Ninguna panadería coincidió con "${lastSearchedQuery}". Verifica el nombre o pídele a tu amigo su etiqueta exacta NombrePanadería#1234.`
                      : isEn
                        ? 'Enter a bakery name, a #1234 code, or a full BakeryName#1234 tag above.'
                        : 'Escribe arriba el nombre de una panadería, un código #1234 o la etiqueta completa NombrePanadería#1234.'}
                  </p>
                </div>
              ) : (
                /* Lista de resultados coincidentes */
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#7a4b2a]">
                    <span>
                      {lastSearchedQuery
                        ? isEn
                          ? `Matching results for "${lastSearchedQuery}" (${results.length})`
                          : `Resultados para "${lastSearchedQuery}" (${results.length})`
                        : isEn
                          ? `Featured & registered bakeries (${results.length})`
                          : `Panaderías registradas en el directorio (${results.length})`}
                    </span>
                  </div>

                  {results.map((item) => {
                    const isAlreadyFriend =
                      friendUidSet.has(item.uid) ||
                      friendUidSet.has(item.fullTag.toLowerCase());
                    const isAddingThis = addingUid === item.uid;

                    return (
                      <div
                        key={item.uid}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-[#e5c290] bg-white px-3 py-2.5 shadow-2xs transition-colors hover:border-[#d99b43]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#f59e0b]/40 bg-gradient-to-b from-[#fff5df] to-[#fde5b4] text-[#b45309]">
                            <Store className="h-4 w-4" />
                          </span>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-sm font-extrabold text-[#361c10]">
                                {item.bakeryName}
                              </span>
                              <span className="font-mono-tabular inline-flex items-center rounded-md border border-[#f59e0b]/45 bg-[#fef3c7] px-1.5 py-0.5 text-xs font-black text-[#b45309]">
                                #{item.tagCode}
                              </span>
                            </div>

                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10.5px] font-semibold text-[#7a4b2a]">
                              <span className="inline-flex items-center gap-1">
                                <Globe className="h-3 w-3 text-[#b45309]" />
                                {formatCityBadge(item.cityCode)}
                              </span>
                              <span>·</span>
                              <span className="font-mono-tabular">
                                {isEn ? `Lv. ${item.level}` : `Nv. ${item.level}`}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {onStartChefDuel && (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playUiTap();
                                setLobbyRival({
                                  uid: item.uid,
                                  bakeryName: item.bakeryName,
                                  tagCode: item.tagCode,
                                  fullTag: item.fullTag,
                                  cityCode: item.cityCode,
                                  level: item.level,
                                });
                              }}
                              className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#d99b43] bg-[#fff5e2] px-2.5 py-1.5 text-xs font-extrabold text-[#6b3410] transition-colors hover:bg-[#ffe8bf]"
                              title={isEn ? 'Enter Chef-vs-Chef Duel Lobby' : 'Entrar a Sala de Duelo Chef-vs-Chef'}
                            >
                              <Swords className="h-3.5 w-3.5 text-[#b45309]" />
                              <span className="hidden sm:inline">{isEn ? 'Duel' : 'Retar'}</span>
                            </button>
                          )}

                          {isAlreadyFriend ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#10b981]/45 bg-[#ecfdf5] px-2.5 py-1.5 text-xs font-extrabold text-[#047857]">
                              <UserCheck className="h-3.5 w-3.5" />
                              <span>{isEn ? 'Added' : 'Ya agregado'}</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isAddingThis}
                              onClick={() =>
                                runWithTapGuard(
                                  `add_friend_${item.uid}`,
                                  () => void handleAddFriend(item),
                                  280,
                                )
                              }
                              className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#1cc88a] via-[#12a774] to-[#0b845c] px-3 py-1.5 text-xs font-extrabold text-white shadow-2xs transition-all hover:from-[#22d695] hover:to-[#0d9468] active:scale-[0.98] disabled:opacity-60"
                            >
                              {isAddingThis ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  <span>{isEn ? 'Adding...' : 'Agregando...'}</span>
                                </>
                              ) : (
                                <>
                                  <UserPlus className="h-3.5 w-3.5" />
                                  <span>{isEn ? 'Add' : 'Agregar'}</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            /* Pestaña Mis Contactos / Amigos guardados en Firestore */
            <div className="flex flex-col gap-2.5">
              {isLoadingFriends ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#ead0a8] bg-[#fffaf0] py-8 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#d97706]" />
                  <p className="text-xs font-bold text-[#5c2c10]">
                    {isEn ? 'Loading your bakery contacts...' : 'Cargando tus panaderías amigas...'}
                  </p>
                </div>
              ) : friends.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#dfb580] bg-[#fffaf0] px-4 py-8 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fef3c7] text-[#b45309]">
                    <Users className="h-5 w-5" />
                  </span>
                  <p className="text-sm font-extrabold text-[#4a200d]">
                    {isEn
                      ? 'Your bakery contacts list is empty'
                      : 'Aún no tienes panaderías agregadas'}
                  </p>
                  <p className="max-w-[360px] text-xs text-[#7a4b2a]">
                    {isEn
                      ? 'Use the "Search Bakeries" tab to search by bakery name, #1234, or BakeryName#1234 and add friends to your Firestore list.'
                      : 'Usa la pestaña "Buscar Panaderías" para buscar por nombre, por #1234 o por NombrePanadería#1234 y guardarlas en tu lista.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('search')}
                    className="mt-1 flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#d97706] to-[#b45309] px-3.5 py-2 text-xs font-extrabold text-white shadow-2xs hover:from-[#f59e0b] hover:to-[#d97706]"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Find Bakeries' : 'Buscar Panaderías'}</span>
                  </button>
                </div>
              ) : (
                friends.map((friend) => {
                  const isRemovingThis = removingUid === friend.friendUid;
                  return (
                    <div
                      key={friend.friendUid}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-[#e5c290] bg-white px-3 py-2.5 shadow-2xs"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#10b981]/40 bg-[#ecfdf5] text-[#059669]">
                          <Hash className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-extrabold text-[#361c10]">
                              {friend.bakeryName}
                            </span>
                            <span className="font-mono-tabular inline-flex items-center rounded-md border border-[#f59e0b]/45 bg-[#fef3c7] px-1.5 py-0.5 text-xs font-black text-[#b45309]">
                              #{friend.tagCode}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10.5px] font-semibold text-[#7a4b2a]">
                            <span className="inline-flex items-center gap-1">
                              <Globe className="h-3 w-3 text-[#b45309]" />
                              {formatCityBadge(friend.cityCode)}
                            </span>
                            <span>·</span>
                            <span className="font-mono-tabular">
                              {isEn ? `Lv. ${friend.level}` : `Nv. ${friend.level}`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {onStartChefDuel && (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playUiTap();
                              setLobbyRival({
                                uid: friend.friendUid,
                                bakeryName: friend.bakeryName,
                                tagCode: friend.tagCode,
                                fullTag: friend.fullTag,
                                cityCode: friend.cityCode,
                                level: friend.level,
                              });
                            }}
                            className="flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#d99b43] bg-[#fff5e2] px-2.5 py-1 text-[11px] font-extrabold text-[#6b3410] transition-colors hover:bg-[#ffe8bf]"
                            title={isEn ? 'Challenge friend to Chef Duel' : 'Retar a Duelo Chef'}
                          >
                            <Swords className="h-3.5 w-3.5 text-[#b45309]" />
                            <span>{isEn ? 'Duel' : 'Retar'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isRemovingThis}
                          onClick={() => void handleRemoveFriend(friend)}
                          className="flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#e05b4f]/45 bg-[#fff5f5] px-2.5 py-1 text-[11px] font-bold text-[#b42c22] transition-colors hover:bg-[#ffe4e1] disabled:opacity-50"
                          title={isEn ? 'Remove from contacts' : 'Quitar de mis contactos'}
                        >
                          {isRemovingThis ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          <span className="hidden sm:inline">{isEn ? 'Remove' : 'Quitar'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
