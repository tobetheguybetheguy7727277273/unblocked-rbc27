import {useState} from 'react';
import {Check, Copy, Download, Plus, Trash2, X} from 'lucide-react';
import {buildIframeTag, GameCategory, GameEntry} from '../types/game';

interface JsonCatalogModalProps {
  mode: 'add' | 'json';
  games: GameEntry[];
  onClose: () => void;
  onAddGame: (game: GameEntry) => void;
  onDeleteCustomGame: (id: string) => void;
  onResetCustomGames: () => void;
}

export function JsonCatalogModal({
  mode: initialMode,
  games,
  onClose,
  onAddGame,
  onDeleteCustomGame,
  onResetCustomGames,
}: JsonCatalogModalProps) {
  const [tab, setTab] = useState<'add' | 'json'>(initialMode);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GameCategory>('Action');
  const [controls, setControls] = useState('Keyboard / Mouse');
  const [description, setDescription] = useState('');
  const [iframeInput, setIframeInput] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const exportPayload = JSON.stringify(
    games.map(({isCustom: _isCustom, ...rest}) => rest),
    null,
    2
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Enter a game title.');
      return;
    }

    const iframeTag = buildIframeTag(iframeInput, cleanTitle);
    if (!iframeTag) {
      setError('Enter a valid <iframe src="..."> snippet or an http(s) / relative game URL.');
      return;
    }

    const slug = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const newGame: GameEntry = {
      id: `${slug || 'custom-game'}-${Date.now().toString(36)}`,
      title: cleanTitle,
      category,
      players: '1 Player',
      controls: controls.trim() || 'Keyboard / Mouse',
      description:
        description.trim() || 'Custom iframe game added to the local JSON catalog.',
      thumbnail: 'svg:custom',
      featured: false,
      iframe: iframeTag,
      isCustom: true,
    };

    onAddGame(newGame);
    setTitle('');
    setDescription('');
    setIframeInput('');
    setTab('json');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([exportPayload], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'games.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const customGames = games.filter((g) => g.isCustom);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Manage Iframe JSON Catalog"
    >
      <div className="w-full max-w-2xl bg-[#131820] border border-white/12 rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
          <div className="flex items-center gap-1 p-1 bg-[#0b0e14] rounded-lg border border-white/8">
            <button
              type="button"
              onClick={() => setTab('add')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'add'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Add Iframe Game
            </button>
            <button
              type="button"
              onClick={() => setTab('json')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'json'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              View games.json ({games.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/6 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {tab === 'add' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-slate-400">
                Add a game by pasting its HTML <code className="font-mono text-amber-300">&lt;iframe&gt;</code> tag or embed URL. It will be stored in your browser and included in the exported <code className="font-mono text-slate-200">games.json</code>.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="game-title" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Game Title
                  </label>
                  <input
                    id="game-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Slope Run"
                    className="w-full px-3 py-2 text-sm bg-[#0b0e14] border border-white/10 rounded-lg text-white placeholder:text-slate-500"
                  />
                </div>
                <div>
                  <label htmlFor="game-category" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Category
                  </label>
                  <select
                    id="game-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GameCategory)}
                    className="w-full px-3 py-2 text-sm bg-[#0b0e14] border border-white/10 rounded-lg text-white"
                  >
                    <option value="Action">Action</option>
                    <option value="Puzzle">Puzzle</option>
                    <option value="Classic">Classic</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="game-iframe" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Iframe HTML or Game URL
                </label>
                <textarea
                  id="game-iframe"
                  rows={3}
                  value={iframeInput}
                  onChange={(e) => setIframeInput(e.target.value)}
                  placeholder='<iframe src="https://example.com/game/index.html" title="My Game" allow="fullscreen"></iframe>'
                  className="w-full px-3 py-2 text-xs font-mono bg-[#0b0e14] border border-white/10 rounded-lg text-emerald-300 placeholder:text-slate-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="game-controls" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Controls
                  </label>
                  <input
                    id="game-controls"
                    type="text"
                    value={controls}
                    onChange={(e) => setControls(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#0b0e14] border border-white/10 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label htmlFor="game-desc" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Short Description
                  </label>
                  <input
                    id="game-desc"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="One-line summary of the game"
                    className="w-full px-3 py-2 text-sm bg-[#0b0e14] border border-white/10 rounded-lg text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-rose-400" role="alert">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Save to Catalog
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-400">
                  Live <code className="font-mono text-slate-200">games.json</code> manifest storing every game as an <code className="font-mono text-amber-300">&lt;iframe&gt;</code> entry.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0b0e14] border border-white/10 rounded-lg hover:border-white/25 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 rounded-lg hover:bg-amber-400 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download games.json
                  </button>
                </div>
              </div>

              {customGames.length > 0 && (
                <div className="p-3 bg-[#0b0e14] border border-white/8 rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">
                      Custom Added Games ({customGames.length})
                    </span>
                    <button
                      type="button"
                      onClick={onResetCustomGames}
                      className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Clear Custom
                    </button>
                  </div>
                  <div className="divide-y divide-white/6">
                    {customGames.map((cg) => (
                      <div key={cg.id} className="flex items-center justify-between py-1.5 text-xs">
                        <span className="text-slate-200 font-medium truncate">{cg.title}</span>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomGame(cg.id)}
                          aria-label={`Remove ${cg.title}`}
                          className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <pre className="p-4 bg-[#0b0e14] border border-white/8 rounded-lg font-mono text-xs text-slate-300 overflow-x-auto max-h-80 leading-relaxed">
                {exportPayload}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
