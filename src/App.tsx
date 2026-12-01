import {useEffect, useMemo, useState} from 'react';
import {Bookmark, Play, Search, Shuffle} from 'lucide-react';
import {GameCover} from './components/GameCover';
import {GameTheater} from './components/GameTheater';
import {JsonCatalogModal} from './components/JsonCatalogModal';
import {GameEntry} from './types/game';

type FilterTab = 'All' | 'Action' | 'Puzzle' | 'Classic' | 'Saved';

const FAVORITES_KEY = 'pocketvault_favorites_v1';
const CUSTOM_GAMES_KEY = 'pocketvault_custom_games_v1';

export default function App() {
  const [baseGames, setBaseGames] = useState<GameEntry[]>([]);
  const [customGames, setCustomGames] = useState<GameEntry[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_GAMES_KEY);
      return raw ? (JSON.parse(raw) as GameEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeGame, setActiveGame] = useState<GameEntry | null>(null);
  const [modalMode, setModalMode] = useState<'add' | 'json' | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('./games.json')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load games.json catalog');
        return res.json() as Promise<GameEntry[]>;
      })
      .then((data) => {
        if (!cancelled) {
          setBaseGames(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load catalog');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const allGames = useMemo(() => [...baseGames, ...customGames], [baseGames, customGames]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleAddGame = (game: GameEntry) => {
    setCustomGames((prev) => {
      const next = [...prev, game];
      localStorage.setItem(CUSTOM_GAMES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleDeleteCustomGame = (id: string) => {
    setCustomGames((prev) => {
      const next = prev.filter((g) => g.id !== id);
      localStorage.setItem(CUSTOM_GAMES_KEY, JSON.stringify(next));
      return next;
    });
    if (activeGame?.id === id) {
      setActiveGame(null);
    }
  };

  const handleResetCustomGames = () => {
    setCustomGames([]);
    localStorage.removeItem(CUSTOM_GAMES_KEY);
    if (activeGame?.isCustom) {
      setActiveGame(null);
    }
  };

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allGames.filter((game) => {
      if (activeFilter === 'Saved' && !favorites.includes(game.id)) return false;
      if (
        activeFilter !== 'All' &&
        activeFilter !== 'Saved' &&
        game.category !== activeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        game.title.toLowerCase().includes(q) ||
        game.category.toLowerCase().includes(q) ||
        game.controls.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q)
      );
    });
  }, [allGames, activeFilter, favorites, searchQuery]);

  const featuredGame = useMemo(
    () => allGames.find((g) => g.featured) ?? allGames[0] ?? null,
    [allGames]
  );

  const handleNavCategory = (tab: FilterTab) => {
    setActiveGame(null);
    setActiveFilter(tab);
    setTimeout(() => {
      document.getElementById('game-library')?.scrollIntoView({behavior: 'smooth'});
    }, 40);
  };

  const handleRandomGame = () => {
    if (allGames.length === 0) return;
    const pool = activeGame
      ? allGames.filter((g) => g.id !== activeGame.id)
      : allGames;
    const target = pool[Math.floor(Math.random() * pool.length)] ?? allGames[0];
    setActiveGame(target);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0e14] text-slate-100">
      <header className="sticky top-0 z-30 bg-[#0b0e14]/95 backdrop-blur-md border-b border-white/8">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveGame(null);
              setActiveFilter('All');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            PocketVault
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
          >
            <button
              type="button"
              onClick={() => handleNavCategory('All')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !activeGame && activeFilter === 'All'
                  ? 'text-white border-amber-500'
                  : 'border-transparent hover:text-white'
              }`}
            >
              All Games
            </button>
            <button
              type="button"
              onClick={() => handleNavCategory('Action')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !activeGame && activeFilter === 'Action'
                  ? 'text-white border-amber-500'
                  : 'border-transparent hover:text-white'
              }`}
            >
              Action
            </button>
            <button
              type="button"
              onClick={() => handleNavCategory('Puzzle')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !activeGame && activeFilter === 'Puzzle'
                  ? 'text-white border-amber-500'
                  : 'border-transparent hover:text-white'
              }`}
            >
              Puzzle
            </button>
            <button
              type="button"
              onClick={() => handleNavCategory('Classic')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !activeGame && activeFilter === 'Classic'
                  ? 'text-white border-amber-500'
                  : 'border-transparent hover:text-white'
              }`}
            >
              Classic
            </button>
            <button
              type="button"
              onClick={() => setModalMode('json')}
              className="py-1 border-b-2 border-transparent hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              JSON Catalog
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setModalMode('add')}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add Game
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeGame ? (
          <GameTheater
            game={activeGame}
            allGames={allGames}
            isFavorite={favorites.includes(activeGame.id)}
            onToggleFavorite={toggleFavorite}
            onBack={() => setActiveGame(null)}
            onSelectGame={(game) => {
              setActiveGame(game);
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
          />
        ) : (
          <>
            {featuredGame && (
              <section className="max-w-6xl mx-auto px-6 pt-10 pb-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-[#131820] border border-white/8 rounded-2xl overflow-hidden">
                  <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-between gap-6">
                    <div className="space-y-4">
                      <p className="text-xs font-medium text-amber-400">
                        Featured Pick · {featuredGame.category} · {featuredGame.players}
                      </p>
                      <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
                        Instant unblocked arcade games, ready in your browser.
                      </h1>
                      <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-xl">
                        Every title loads directly as a sandboxed iframe entry from{' '}
                        <code className="font-mono text-xs text-slate-200">games.json</code>
                        . Zero downloads, zero tracking, and keyboard-ready controls.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      <button
                        type="button"
                        onClick={() => setActiveGame(featuredGame)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-amber-500 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                        Play {featuredGame.title}
                      </button>
                      <button
                        type="button"
                        onClick={handleRandomGame}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-300 bg-[#0b0e14] border border-white/10 rounded-lg hover:text-white hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Shuffle className="w-4 h-4" aria-hidden="true" />
                        Random Game
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-[340px]">
                    <GameCover
                      thumbnail={featuredGame.thumbnail}
                      title={featuredGame.title}
                      className="lg:h-full"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#0b0e14]/85 via-[#0b0e14]/20 to-transparent flex items-end p-6"
                      aria-hidden="true"
                    >
                      <div>
                        <div className="font-display text-lg font-semibold text-white">
                          {featuredGame.title}
                        </div>
                        <div className="text-xs text-slate-300">
                          {featuredGame.controls}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <section id="game-library" className="max-w-6xl mx-auto px-6 py-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/8">
                <div
                  className="flex items-center gap-1 p-1 bg-[#131820] border border-white/8 rounded-lg overflow-x-auto"
                  role="tablist"
                  aria-label="Filter games by category"
                >
                  {(['All', 'Action', 'Puzzle', 'Classic', 'Saved'] as FilterTab[]).map(
                    (tab) => (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={activeFilter === tab}
                        onClick={() => setActiveFilter(tab)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          activeFilter === tab
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {tab === 'Saved' ? `Saved (${favorites.length})` : tab}
                      </button>
                    )
                  )}
                </div>

                <div className="relative w-full md:w-72">
                  <Search
                    className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search games or controls..."
                    aria-label="Search games"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#131820] border border-white/10 rounded-lg text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-6">
                  {Array.from({length: 8}).map((_, idx) => (
                    <div
                      key={idx}
                      className="bg-[#131820] border border-white/8 rounded-xl overflow-hidden h-72 animate-pulse"
                    />
                  ))}
                </div>
              ) : loadError ? (
                <div className="my-10 p-8 bg-[#131820] border border-white/10 rounded-xl text-center">
                  <p className="text-sm text-rose-400 font-medium">{loadError}</p>
                </div>
              ) : filteredGames.length === 0 ? (
                <div className="my-10 p-10 bg-[#131820] border border-white/8 rounded-xl text-center space-y-3">
                  <p className="text-sm text-slate-300 font-medium">
                    No games match your current filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter('All');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-6">
                  {filteredGames.map((game) => {
                    const saved = favorites.includes(game.id);
                    return (
                      <article
                        key={game.id}
                        className="group bg-[#131820] border border-white/8 rounded-xl overflow-hidden flex flex-col transition-colors duration-150 hover:border-amber-500/45"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveGame(game);
                            window.scrollTo({top: 0, behavior: 'smooth'});
                          }}
                          className="relative aspect-[4/3] w-full overflow-hidden bg-[#0b0e14] block text-left cursor-pointer"
                        >
                          <GameCover
                            thumbnail={game.thumbnail}
                            title={game.title}
                            className="transition-transform duration-200 group-hover:scale-[1.03]"
                          />
                        </button>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveGame(game);
                                  window.scrollTo({top: 0, behavior: 'smooth'});
                                }}
                                className="font-display text-base font-semibold text-white group-hover:text-amber-400 transition-colors text-left truncate cursor-pointer"
                              >
                                {game.title}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleFavorite(game.id)}
                                aria-label={
                                  saved
                                    ? `Remove ${game.title} from saved`
                                    : `Save ${game.title}`
                                }
                                aria-pressed={saved}
                                className={`p-1 rounded transition-colors shrink-0 cursor-pointer ${
                                  saved
                                    ? 'text-amber-400'
                                    : 'text-slate-500 hover:text-slate-200'
                                }`}
                              >
                                <Bookmark
                                  className={`w-4 h-4 ${saved ? 'fill-current' : ''}`}
                                />
                              </button>
                            </div>

                            <p className="text-xs text-slate-400 truncate">
                              {game.category} · {game.players}
                            </p>
                            <p className="text-xs text-slate-400/90 line-clamp-2 leading-relaxed pt-0.5">
                              {game.description}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-white/6 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-slate-500 truncate">
                              {game.controls}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveGame(game);
                                window.scrollTo({top: 0, behavior: 'smooth'});
                              }}
                              className="text-xs font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Play Now
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="mt-12 border-t border-white/8">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="tabular-nums">
            PocketVault Arcade · {allGames.length} Iframe Games Indexed
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setModalMode('json')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Inspect games.json
            </button>
            <button
              type="button"
              onClick={() => setModalMode('add')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Add Custom Iframe
            </button>
          </div>
        </div>
      </footer>

      {modalMode && (
        <JsonCatalogModal
          mode={modalMode}
          games={allGames}
          onClose={() => setModalMode(null)}
          onAddGame={handleAddGame}
          onDeleteCustomGame={handleDeleteCustomGame}
          onResetCustomGames={handleResetCustomGames}
        />
      )}
    </div>
  );
}
