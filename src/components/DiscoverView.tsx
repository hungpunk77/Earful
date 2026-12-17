import React, { memo, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Globe, Loader2, Plus, Radio, Search, X } from 'lucide-react';
import {
  getCountryDisplayName,
  getSortedCountryOptions,
  normalizeCountryCode,
  WORLDWIDE_COUNTRY_CODE,
} from '../lib/countries';
import { useI18n } from '../lib/i18n';
import { discoverPodcasts, getCachedDiscoverPodcasts, searchPodcasts } from '../lib/podcastApi';
import type { PlaybackProgress, PodcastEpisode, PodcastSearchResult } from '../types/podcast';
import { PodcastArtwork } from './PodcastArtwork';
import { ResumeEpisodesSection } from './ResumeEpisodesSection';

interface DiscoverViewProps {
  discoverCountry: string;
  subscribedUrls: Set<string>;
  isOnline: boolean;
  inProgressEpisodes: PodcastEpisode[];
  progressMap: Record<string, PlaybackProgress>;
  currentEpisodeId?: string;
  isPlaying: boolean;
  onChangeDiscoverCountry: (countryCode: string) => void;
  onPlayEpisode: (ep: PodcastEpisode) => void;
  onInspectEpisode: (ep: PodcastEpisode) => void;
  onRemoveInProgress: (episodeId: string) => void;
  onClearAllInProgress: () => void;
  onSelectChannelFeed: (feedUrl: string, preview?: PodcastSearchResult) => void;
  onQuickSubscribe: (item: PodcastSearchResult) => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = memo(({
  discoverCountry,
  subscribedUrls,
  isOnline,
  inProgressEpisodes,
  progressMap,
  currentEpisodeId,
  isPlaying,
  onChangeDiscoverCountry,
  onPlayEpisode,
  onInspectEpisode,
  onRemoveInProgress,
  onClearAllInProgress,
  onSelectChannelFeed,
  onQuickSubscribe,
}) => {
  const { lang, t } = useI18n();
  const activeCountry = normalizeCountryCode(discoverCountry);
  const [query, setQuery] = useState('');
  const [rssUrl, setRssUrl] = useState('');
  const [showRssInput, setShowRssInput] = useState(false);
  const [showCountryModal, setShowCountryModal] = useState(false);
  const [countryFilter, setCountryFilter] = useState('');
  const [activeCat, setActiveCat] = useState('featured');
  const [results, setResults] = useState<PodcastSearchResult[]>(
    () => getCachedDiscoverPodcasts('featured', activeCountry)?.items || []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedCountries = useMemo(() => getSortedCountryOptions(lang), [lang]);
  const filteredCountries = useMemo(() => {
    const q = countryFilter.trim().toLowerCase();
    if (!q) return sortedCountries;
    return sortedCountries.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [countryFilter, sortedCountries]);

  const activeCountryName = useMemo(
    () => getCountryDisplayName(activeCountry, lang, t.countryWorldwide),
    [activeCountry, lang, t.countryWorldwide]
  );

  useEffect(() => {
    if (!showCountryModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCountryModal(false);
      }
    };
    const onBack = (e: Event) => {
      e.stopImmediatePropagation();
      setShowCountryModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('earful:android-back', onBack, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('earful:android-back', onBack, true);
    };
  }, [showCountryModal]);

  const categories = [
    { id: 'featured', label: t.catFeatured },
    { id: 'tech', label: t.catTech },
    { id: 'science', label: t.catScience },
    { id: 'business', label: t.catBusiness },
    { id: 'culture', label: t.catCulture },
    { id: 'news', label: t.catNews },
    { id: 'health', label: t.catHealth },
  ];

  useEffect(() => {
    const q = query.trim();
    if (q.length > 0) {
      if (!isOnline) return;
      let cancelled = false;
      setLoading(true);
      setError(null);
      searchPodcasts(q, activeCountry)
        .then((items) => {
          if (!cancelled) setResults(items);
        })
        .catch((err) => {
          if (!cancelled) setError(err instanceof Error ? err.message : t.searchError);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }

    let cancelled = false;
    setError(null);

    const cached = getCachedDiscoverPodcasts(activeCat, activeCountry);
    if (cached && cached.items.length > 0) {
      setResults(cached.items);
      setLoading(false);
      if (cached.isFresh || !isOnline) {
        return;
      }
      // Stale-while-revalidate silently in background without showing a spinner
      discoverPodcasts(activeCat, activeCountry)
        .then((items) => {
          if (!cancelled && items.length > 0) setResults(items);
        })
        .catch(() => {
          // Keep showing cached items
        });
      return () => {
        cancelled = true;
      };
    }

    if (!isOnline) return;
    setLoading(true);

    discoverPodcasts(activeCat, activeCountry)
      .then((items) => {
        if (!cancelled) setResults(items);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : t.loadingError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCat, activeCountry, isOnline, query, t.loadingError, t.searchError]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    try {
      const items = await searchPodcasts(q, activeCountry);
      setResults(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.searchError);
    } finally {
      setLoading(false);
    }
  };

  const handleRssSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = rssUrl.trim();
    if (!clean.startsWith('http')) {
      setError(t.invalidRssUrl);
      return;
    }
    setError(null);
    onSelectChannelFeed(clean);
  };

  const handleSelectCountry = (code: string) => {
    onChangeDiscoverCountry(code);
    setShowCountryModal(false);
    setCountryFilter('');
  };

  return (
    <div className="space-y-4 sm:space-y-6 min-w-0 max-w-full">
      {/* Continue Listening Strip (Home Screen Only) */}
      <ResumeEpisodesSection
        episodes={inProgressEpisodes}
        progressMap={progressMap}
        currentEpisodeId={currentEpisodeId}
        isPlaying={isPlaying}
        onPlayEpisode={onPlayEpisode}
        onInspectEpisode={onInspectEpisode}
        onRemoveEpisode={onRemoveInProgress}
        onClearAll={onClearAllInProgress}
      />

      {/* Search, Country Globe & RSS Toolbar */}
      <div className="space-y-2.5 min-w-0">
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 min-w-0">
          <div className="flex-1 flex gap-2 min-w-0">
            <form onSubmit={handleSearch} className="flex-1 flex gap-2 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full min-w-0 min-h-[42px] sm:min-h-[46px] pl-9 pr-3 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !isOnline}
                className="min-h-[42px] sm:min-h-[46px] px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
              >
                {t.searchButton}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setShowCountryModal(true);
                window.dispatchEvent(new CustomEvent('earful:push-back-guard'));
              }}
              aria-label={`${t.countrySelectorButton}: ${activeCountryName}`}
              title={`${t.countrySelectorButton}: ${activeCountryName}`}
              className={`min-h-[42px] sm:min-h-[46px] min-w-[44px] px-3 rounded-xl border inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeCountry !== WORLDWIDE_COUNTRY_CODE
                  ? 'border-transparent font-semibold'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161E] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
              style={
                activeCountry !== WORLDWIDE_COUNTRY_CODE
                  ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }
                  : undefined
              }
            >
              <Globe className="w-4 h-4 shrink-0" />
              {activeCountry !== WORLDWIDE_COUNTRY_CODE && (
                <span className="text-xs font-mono-num uppercase tracking-wide">
                  {activeCountry.toUpperCase()}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowRssInput((v) => !v)}
            className="min-h-[40px] sm:min-h-[46px] px-3.5 sm:px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161E] text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Radio className="w-4 h-4" />
            <span>{t.customRssUrl}</span>
          </button>
        </div>

        {showRssInput && (
          <form
            onSubmit={handleRssSubmit}
            className="flex flex-col sm:flex-row gap-2 p-3 rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 min-w-0"
          >
            <input
              type="url"
              value={rssUrl}
              onChange={(e) => setRssUrl(e.target.value)}
              placeholder={t.rssPlaceholder}
              className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#0B0D12] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
              required
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold bg-slate-900 dark:bg-slate-800 text-white hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.openChannel}
            </button>
          </form>
        )}
      </div>

      {/* Country Selector Modal */}
      <AnimatePresence>
        {showCountryModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setShowCountryModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[82vh] flex flex-col rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Globe className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {t.countrySelectorTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCountryModal(false)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  aria-label={t.close}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 border-b border-slate-200 dark:border-slate-800">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={countryFilter}
                    onChange={(e) => setCountryFilter(e.target.value)}
                    placeholder={t.countryFilterPlaceholder}
                    className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#0B0D12] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {/* Pinned Worldwide Option */}
                <button
                  type="button"
                  onClick={() => handleSelectCountry(WORLDWIDE_COUNTRY_CODE)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between gap-3 text-sm transition-colors cursor-pointer ${
                    activeCountry === WORLDWIDE_COUNTRY_CODE
                      ? 'font-semibold'
                      : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                  style={
                    activeCountry === WORLDWIDE_COUNTRY_CODE
                      ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }
                      : undefined
                  }
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Globe className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t.countryWorldwide}</span>
                  </span>
                  {activeCountry === WORLDWIDE_COUNTRY_CODE && <Check className="w-4 h-4 shrink-0" />}
                </button>

                <div className="my-1.5 border-t border-slate-200 dark:border-slate-800" />

                {/* Alphabetical Country List */}
                {filteredCountries.map((country) => {
                  const selected = activeCountry === country.code;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => handleSelectCountry(country.code)}
                      className={`w-full min-h-[42px] px-3.5 rounded-xl flex items-center justify-between gap-3 text-sm transition-colors cursor-pointer ${
                        selected
                          ? 'font-semibold'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                      style={
                        selected
                          ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }
                          : undefined
                      }
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs font-mono-num uppercase text-slate-400 w-6 text-left shrink-0">
                          {country.code.toUpperCase()}
                        </span>
                        <span className="truncate">{country.name}</span>
                      </span>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 min-w-0 max-w-full no-scrollbar">
        {categories.map((cat) => {
          const active = activeCat === cat.id && query.trim() === '';
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setQuery('');
                setActiveCat(cat.id);
              }}
              className={`min-h-[36px] sm:min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'shadow-sm'
                  : 'bg-slate-200/70 dark:bg-[#13161E] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
              style={
                active
                  ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }
                  : undefined
              }
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {!isOnline && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs sm:text-sm text-amber-700 dark:text-amber-300">
          {t.offlineBannerDiscover}
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs sm:text-sm text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--accent-primary)' }} />
          <span className="text-sm">{t.loadingChannels}</span>
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
          {t.noSearchResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 min-w-0">
          {results.map((item) => {
            const isSub = subscribedUrls.has(item.feedUrl);
            return (
              <div
                key={item.id}
                className="cv-card rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-3 sm:p-4 flex gap-3 items-start hover:border-slate-300 dark:hover:border-slate-700 transition-colors min-w-0"
              >
                <button
                  type="button"
                  onClick={() => onSelectChannelFeed(item.feedUrl, item)}
                  className="shrink-0 cursor-pointer"
                >
                  <PodcastArtwork
                    src={item.artworkUrl}
                    alt={item.title}
                    size="md"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl"
                  />
                </button>

                <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[64px] sm:min-h-[80px]">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectChannelFeed(item.feedUrl, item)}
                      className="text-left w-full cursor-pointer"
                    >
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 hover:underline">
                        {item.title}
                      </h3>
                    </button>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.author}
                      {item.genres[0] ? ` · ${item.genres[0]}` : ''}
                    </p>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-num text-slate-400 truncate">
                      {item.trackCount > 0 ? t.episodesCountShort(item.trackCount) : 'RSS'}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        isSub ? onSelectChannelFeed(item.feedUrl, item) : onQuickSubscribe(item)
                      }
                      className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        isSub
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {isSub ? (
                        <span>{t.subscribed}</span>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>{t.subscribe}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
