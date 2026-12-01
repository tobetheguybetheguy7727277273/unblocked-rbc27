import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, Bookmark, Code2, Maximize2, RotateCcw} from 'lucide-react';
import {GameEntry, parseIframeTag} from '../types/game';

interface GameTheaterProps {
  game: GameEntry;
  allGames: GameEntry[];
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onBack: () => void;
  onSelectGame: (game: GameEntry) => void;
}

export function GameTheater({
  game,
  allGames,
  isFavorite,
  onToggleFavorite,
  onBack,
  onSelectGame,
}: GameTheaterProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [showJson, setShowJson] = useState(false);

  const parsed = parseIframeTag(game.iframe, game.title);

  useEffect(() => {
    setReloadKey((k) => k + 1);
  }, [game.id]);

  const handleFocusIframe = () => {
    try {
      iframeRef.current?.focus();
    } catch {
      // Ignore cross-origin focus restrictions
    }
  };

  const handleFullscreen = () => {
    const target = stageRef.current;
    if (!target) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      target.requestFullscreen?.().catch(() => {});
    }
  };

  const quickPeers = allGames.filter((g) => g.id !== game.id).slice(0, 5);

  return (
    <section className="max-w-6xl mx-auto px-6 py-8" aria-label="Game Player">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-300 bg-[#131820] border border-white/10 rounded-lg hover:text-white hover:border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Catalog
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-50 truncate">
              {game.title}
            </h1>
            <p className="text-xs text-slate-400 truncate">
              {game.category} · {game.players} · {game.controls}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(game.id)}
            aria-pressed={isFavorite}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFavorite
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-[#131820] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            {isFavorite ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-[#131820] border border-white/10 rounded-lg hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restart
          </button>
          <button
            type="button"
            onClick={() => setShowJson((v) => !v)}
            aria-expanded={showJson}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showJson
                ? 'bg-slate-800 border-white/25 text-white'
                : 'bg-[#131820] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            Iframe JSON
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            Fullscreen
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        onClick={handleFocusIframe}
        className="w-full aspect-[16/10] max-h-[74vh] bg-[#07090d] border border-white/10 rounded-xl overflow-hidden shadow-2xl"
      >
        {parsed ? (
          <iframe
            key={`${game.id}-${reloadKey}`}
            ref={iframeRef}
            src={parsed.src}
            title={parsed.title}
            allow={parsed.allow}
            loading="eager"
            onLoad={handleFocusIframe}
            className="w-full h-full border-0 block bg-[#0b0e14]"
            sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
            <p className="text-sm font-medium text-rose-400">
              Invalid or unsafe iframe source URL in JSON entry.
            </p>
          </div>
        )}
      </div>

      {showJson && (
        <div className="mt-4 p-4 bg-[#131820] border border-white/10 rounded-xl">
          <div className="text-xs font-medium text-slate-400 mb-2">
            Stored JSON entry for {game.title}
          </div>
          <pre className="font-mono text-xs text-emerald-300 overflow-x-auto leading-relaxed">
            {JSON.stringify(game, null, 2)}
          </pre>
        </div>
      )}

      <div className="mt-6 pt-5 border-t border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
          {game.description}
        </p>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <span className="text-xs text-slate-500 mr-1">Switch game:</span>
          {quickPeers.map((peer) => (
            <button
              key={peer.id}
              type="button"
              onClick={() => onSelectGame(peer)}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-300 bg-[#131820] border border-white/8 rounded-md hover:border-amber-500/40 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {peer.title}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
