import {useState} from 'react';
import {Gamepad2} from 'lucide-react';

interface GameCoverProps {
  thumbnail: string;
  title: string;
  className?: string;
}

export function GameCover({thumbnail, title, className = ''}: GameCoverProps) {
  const [imgError, setImgError] = useState(false);

  if (thumbnail === 'svg:paddle-rally') {
    return (
      <div
        className={`relative w-full h-full bg-[#111622] flex items-center justify-center overflow-hidden ${className}`}
        aria-label={`${title} artwork`}
      >
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#0f141c" />
          <line x1="200" y1="24" x2="200" y2="276" stroke="#334155" strokeWidth="3" strokeDasharray="10 10" />
          <rect x="38" y="92" width="14" height="96" rx="4" fill="#10b981" />
          <rect x="348" y="126" width="14" height="96" rx="4" fill="#f59e0b" />
          <circle cx="222" cy="144" r="10" fill="#f8fafc" />
          <path d="M90 120 L210 144" stroke="rgba(248,250,252,0.18)" strokeWidth="2" strokeDasharray="4 6" />
        </svg>
      </div>
    );
  }

  if (thumbnail === 'svg:sky-hopper') {
    return (
      <div
        className={`relative w-full h-full bg-[#111622] flex items-center justify-center overflow-hidden ${className}`}
        aria-label={`${title} artwork`}
      >
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#0f141c" />
          <rect x="170" y="0" width="44" height="92" fill="#1e293b" stroke="#334155" strokeWidth="2" />
          <rect x="170" y="190" width="44" height="110" fill="#1e293b" stroke="#334155" strokeWidth="2" />
          <rect x="296" y="0" width="44" height="132" fill="#1e293b" stroke="#334155" strokeWidth="2" />
          <rect x="296" y="226" width="44" height="74" fill="#1e293b" stroke="#334155" strokeWidth="2" />
          <polygon points="120,144 82,128 92,144 82,160" fill="#10b981" />
          <path d="M40 165 Q70 152 88 144" fill="none" stroke="rgba(16,185,129,0.35)" strokeWidth="2" strokeDasharray="5 5" />
        </svg>
      </div>
    );
  }

  if (!thumbnail || thumbnail.startsWith('svg:') || imgError) {
    return (
      <div
        className={`relative w-full h-full bg-gradient-to-br from-[#161d29] to-[#0d1118] flex flex-col items-center justify-center gap-2 p-6 text-center ${className}`}
      >
        <Gamepad2 className="w-9 h-9 text-amber-400/80" aria-hidden="true" />
        <span className="font-display text-sm font-semibold text-slate-200 line-clamp-2">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={thumbnail}
      alt={`${title} cover art`}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
