export type GameCategory = 'Action' | 'Puzzle' | 'Classic' | 'Custom';

export interface GameEntry {
  id: string;
  title: string;
  category: GameCategory;
  players: string;
  controls: string;
  description: string;
  thumbnail: string;
  featured?: boolean;
  iframe: string;
  isCustom?: boolean;
}

export interface ParsedIframe {
  src: string;
  title: string;
  allow: string;
  loading: 'lazy' | 'eager';
}

export function isSafeIframeUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('//')) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
    return true;
  }
  if (!trimmed.includes(':')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseIframeTag(iframeHtml: string, fallbackTitle: string): ParsedIframe | null {
  const raw = iframeHtml.trim();
  const srcMatch = raw.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  const candidateSrc = srcMatch ? (srcMatch[1] ?? srcMatch[2] ?? srcMatch[3] ?? '').trim() : '';

  if (!isSafeIframeUrl(candidateSrc)) {
    return null;
  }

  const titleMatch = raw.match(/\btitle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  const allowMatch = raw.match(/\ballow\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  const loadingMatch = raw.match(/\bloading\s*=\s*(?:"([^"]*)"|'([^']*)')/i);

  return {
    src: candidateSrc,
    title: (titleMatch?.[1] ?? titleMatch?.[2] ?? fallbackTitle).trim() || fallbackTitle,
    allow: (allowMatch?.[1] ?? allowMatch?.[2] ?? 'fullscreen; autoplay').trim(),
    loading: loadingMatch?.[1]?.toLowerCase() === 'eager' ? 'eager' : 'lazy',
  };
}

export function buildIframeTag(input: string, title: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/<iframe[\s>]/i.test(trimmed)) {
    const parsed = parseIframeTag(trimmed, title);
    if (!parsed) return null;
    const safeTitle = title.replace(/"/g, '&quot;');
    const safeSrc = parsed.src.replace(/"/g, '&quot;');
    return `<iframe src="${safeSrc}" title="${safeTitle}" loading="lazy" allow="${parsed.allow}"></iframe>`;
  }

  if (!isSafeIframeUrl(trimmed)) {
    return null;
  }

  const safeTitle = title.replace(/"/g, '&quot;');
  const safeSrc = trimmed.replace(/"/g, '&quot;');
  return `<iframe src="${safeSrc}" title="${safeTitle}" loading="lazy" allow="fullscreen; autoplay"></iframe>`;
}
