import React, { memo, useEffect, useState } from 'react';
import { Loader2, Plus, Radio, Search } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { discoverPodcasts, getCachedDiscoverPodcasts, searchPodcasts } from '../lib/podcastApi';
import type { PlaybackProgress, PodcastEpisode, PodcastSearchResult } from '../types/podcast';
import { PodcastArtwork } from './PodcastArtwork';
import { ResumeEpisodesSection } from './ResumeEpisodesSection';

interface DiscoverViewProps {
  subscribedUrls: Set<string>;
  isOnline: boolean;
  inProgressEpisodes: PodcastEpisode[];
  progressMap: Record<string, PlaybackProgress>;
  currentEpisodeId?: string;
  isPlaying: boolean;
  onPlayEpisode: (ep: PodcastEpisode) => void;
  onInspectEpisode: (ep: PodcastEpisode) => void;
  onRemoveInProgress: (episodeId: string) => void;
  onClearAllInProgress: () => void;
  onSelectChannelFeed: (feedUrl: string, preview?: PodcastSearchResult) => void;
  onQuickSubscribe: (item: PodcastSearchResult) => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = memo(({
  subscribedUrls,
  isOnline,
  inProgressEpisodes,
  progressMap,
  currentEpisodeId,
  isPlaying,
  onPlayEpisode,
  onInspectEpisode,
  onRemoveInProgress,
  onClearAllInProgress,
  onSelectChannelFeed,
  onQuickSubscribe,
}) => {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [rssUrl, setRssUrl] = useState('');
  const [showRssInput, setShowRssInput] = useState(false);
  const [activeCat, setActiveCat] = useState('featured');
  const [results, setResults] = useState<PodcastSearchResult[]>(
    () => getCachedDiscoverPodcasts('featured')?.items || []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    if (query.trim().length > 0) return;
    let cancelled = false;
    setError(null);

    const cached = getCachedDiscoverPodcasts(activeCat);
    if (cached && cached.items.length > 0) {
      setResults(cached.items);
      setLoading(false);
      if (cached.isFresh || !isOnline) {
        return;
      }
      // Stale-while-revalidate silently in background without showing a spinner
      discoverPodcasts(activeCat)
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

    discoverPodcasts(activeCat)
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
  }, [activeCat, isOnline, query, t.loadingError]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    try {
      const items = await searchPodcasts(q);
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

      {/* Search & RSS Toolbar */}
      <div className="space-y-2.5 min-w-0">
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 min-w-0">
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
