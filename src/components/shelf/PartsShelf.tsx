import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Clock, Plus, Search, Star, X } from 'lucide-react';
import { CATEGORY_META, PartCategory } from '@/parts/types';
import {
  getPartDefinition,
  getPartModelQuality,
  getPartSubcategory,
  getSubcategoriesForCategory,
  MODEL_QUALITY_META,
  searchParts,
} from '@/parts/registry';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useUiStore } from '@/state/useUiStore';
import { EMPTY_RUNTIME_STATE } from '@/engine/types';
import { GlassCircleButton } from '@/components/glass/GlassPrimitives';

const FAVORITES_STORAGE_KEY = 'circuitforge_favorite_parts_v1';

function loadFavoritePartIds(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

const CATEGORIES: Array<{ id: PartCategory | 'all' | 'favorites' | 'recent'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'favorites', label: '★ Favorites' },
  { id: 'recent', label: '🕒 Recent' },
  { id: 'power', label: 'Power' },
  { id: 'passive', label: 'Passive' },
  { id: 'output', label: 'Output' },
  { id: 'input', label: 'Input' },
  { id: 'ic', label: 'ICs' },
  { id: 'brain', label: 'Brains' },
];

export const PartsShelf: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoritePartIds());

  const isShelfOpen = useUiStore((s) => s.isShelfOpen);
  const setShelfOpen = useUiStore((s) => s.setShelfOpen);
  const category = useUiStore((s) => s.shelfCategory);
  const setCategory = useUiStore((s) => s.setShelfCategory);
  const subcategory = useUiStore((s) => s.shelfSubcategory);
  const setSubcategory = useUiStore((s) => s.setShelfSubcategory);
  const query = useUiStore((s) => s.shelfQuery);
  const setQuery = useUiStore((s) => s.setShelfQuery);
  const showFavoritesOnly = useUiStore((s) => s.shelfFavoritesOnly);
  const setShowFavoritesOnly = useUiStore((s) => s.setShelfFavoritesOnly);
  const showRecentOnly = useUiStore((s) => s.shelfRecentOnly);
  const setShowRecentOnly = useUiStore((s) => s.setShelfRecentOnly);
  const recentPartIds = useUiStore((s) => s.recentPartIds);

  const addPart = useCircuitStore((s) => s.addPart);
  const parts = useCircuitStore((s) => s.parts);
  const viewport = useCircuitStore((s) => s.viewport);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
      }
    } catch {
      // ignore storage write errors
    }
  }, [favoriteIds]);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const availableSubcategories = useMemo(() => {
    if (showFavoritesOnly || showRecentOnly) return [];
    return getSubcategoriesForCategory(category);
  }, [category, showFavoritesOnly, showRecentOnly]);

  const filteredParts = useMemo(() => {
    if (showRecentOnly) {
      const norm = query.trim().toLowerCase();
      return recentPartIds
        .map((id) => getPartDefinition(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .filter(
          (p) =>
            !norm ||
            p.id.toLowerCase().includes(norm) ||
            p.name.toLowerCase().includes(norm) ||
            p.tags.some((t) => t.toLowerCase().includes(norm))
        );
    }
    const activeSub = showFavoritesOnly ? 'all' : subcategory;
    const base = searchParts(query, showFavoritesOnly ? 'all' : category, activeSub);
    return showFavoritesOnly ? base.filter((p) => favoriteSet.has(p.id)) : base;
  }, [query, category, subcategory, showFavoritesOnly, showRecentOnly, favoriteSet, recentPartIds]);

  const toggleFavorite = (partId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(partId) ? prev.filter((id) => id !== partId) : [...prev, partId]
    );
  };

  const handleQuickAdd = (partId: string) => {
    const baseX = (220 - viewport.x) / viewport.zoom;
    const baseY = (200 - viewport.y) / viewport.zoom;
    const col = parts.length % 3;
    const row = Math.floor(parts.length / 3) % 4;
    addPart(partId, baseX + col * 140, baseY + row * 110);
  };

  return (
    <AnimatePresence>
      {isShelfOpen && (
        <motion.aside
          aria-label="Parts Shelf"
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          className="glass-popover absolute bottom-0 left-[60px] top-0 z-30 flex w-[268px] flex-col overflow-hidden p-3.5 shadow-2xl sm:w-[292px] lg:p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <h2 className="text-lg font-light tracking-tight text-[var(--text-primary)]">
                Parts Shelf
              </h2>
              <span className="rounded-full bg-white/25 px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                {filteredParts.length}
              </span>
            </div>
            <GlassCircleButton label="Close Parts Shelf (Esc)" onClick={() => setShelfOpen(false)}>
              <X className="h-3.5 w-3.5" />
            </GlassCircleButton>
          </div>

          {/* Search (remembered across open/close) */}
          <label className="relative mb-2.5 block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setShelfOpen(false);
                }
              }}
              placeholder="Search name, pin, IC, tag..."
              aria-label="Search parts"
              className="glass-focus w-full rounded-full border border-white/35 bg-white/20 py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </label>

          {/* Category Pill Tags */}
          <div className="mb-2 flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active =
                cat.id === 'favorites'
                  ? showFavoritesOnly
                  : cat.id === 'recent'
                  ? showRecentOnly
                  : !showFavoritesOnly && !showRecentOnly && cat.id === category;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    if (cat.id === 'favorites') {
                      setShowFavoritesOnly(!showFavoritesOnly);
                    } else if (cat.id === 'recent') {
                      setShowRecentOnly(!showRecentOnly);
                    } else {
                      setCategory(cat.id);
                    }
                  }}
                  className={`glass-focus rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'glass-accent-btn'
                      : 'border border-white/30 bg-white/15 text-[var(--text-secondary)] hover:bg-white/30'
                  }`}
                >
                  {cat.label}
                  {cat.id === 'favorites' && favoriteIds.length > 0
                    ? ` (${favoriteIds.length})`
                    : ''}
                  {cat.id === 'recent' && recentPartIds.length > 0
                    ? ` (${recentPartIds.length})`
                    : ''}
                </button>
              );
            })}
          </div>

          {/* Subcategory filter bar */}
          {availableSubcategories.length > 1 && (
            <div className="glass-scroll mb-2.5 flex gap-1 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSubcategory('all')}
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                  subcategory === 'all'
                    ? 'bg-orange-500 text-white'
                    : 'border border-white/25 bg-white/10 text-[var(--text-secondary)] hover:bg-white/25'
                }`}
              >
                All types
              </button>
              {availableSubcategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubcategory(sub)}
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                    subcategory === sub
                      ? 'bg-orange-500 text-white'
                      : 'border border-white/25 bg-white/10 text-[var(--text-secondary)] hover:bg-white/25'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {/* Scrollable parts list */}
          <div className="glass-scroll flex-1 space-y-2 overflow-y-auto pr-1">
            {filteredParts.map((part) => {
              const badge = CATEGORY_META[part.category];
              const qMeta = MODEL_QUALITY_META[getPartModelQuality(part)];
              const sub = getPartSubcategory(part);
              return (
                <div
                  key={part.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/circuitforge-part', part.id);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  className="glass-sheen group flex cursor-grab items-center gap-2.5 rounded-2xl border border-white/30 bg-white/15 p-2.5 transition hover:bg-white/25 active:cursor-grabbing"
                >
                  <div className="flex h-12 w-14 shrink-0 items-center justify-center rounded-xl bg-white/30 p-1 dark:bg-black/25">
                    <svg
                      viewBox={`0 0 ${part.width} ${part.height}`}
                      className="max-h-full max-w-full overflow-visible"
                    >
                      {part.renderSvg({
                        instance: {
                          instanceId: `preview_${part.id}`,
                          partId: part.id,
                          x: 0,
                          y: 0,
                          rotation: 0,
                          props: part.defaultProps,
                        },
                        isSelected: false,
                        isRunning: false,
                        isDarkTheme: false,
                        runtime: EMPTY_RUNTIME_STATE,
                      })}
                    </svg>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {part.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleFavorite(part.id)}
                          title={
                            favoriteSet.has(part.id)
                              ? `Remove ${part.name} from favorites`
                              : `Add ${part.name} to favorites`
                          }
                          aria-label={
                            favoriteSet.has(part.id)
                              ? `Unfavorite ${part.name}`
                              : `Favorite ${part.name}`
                          }
                          className={`glass-focus flex h-6 w-6 items-center justify-center rounded-full transition ${
                            favoriteSet.has(part.id)
                              ? 'text-amber-400'
                              : 'text-[var(--text-muted)] opacity-60 hover:opacity-100'
                          }`}
                        >
                          <Star
                            className="h-3.5 w-3.5"
                            fill={favoriteSet.has(part.id) ? 'currentColor' : 'none'}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(part.id)}
                          title={`Add ${part.name} to canvas`}
                          aria-label={`Add ${part.name}`}
                          className="glass-btn flex h-6 w-6 shrink-0 items-center justify-center rounded-full opacity-80 group-hover:opacity-100"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <span
                        className={`inline-block rounded-full px-1.5 py-0.5 text-[9.5px] font-medium ${badge.badgeClass}`}
                      >
                        {sub}
                      </span>
                      <span
                        title={qMeta.summary}
                        className={`inline-block rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${qMeta.badgeClass}`}
                      >
                        {qMeta.shortLabel}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredParts.length === 0 && (
              <div className="rounded-2xl border border-dashed border-white/30 p-4 text-center text-xs text-[var(--text-secondary)]">
                {showRecentOnly ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> No recently placed parts yet.
                  </span>
                ) : (
                  'No matching parts found.'
                )}
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
