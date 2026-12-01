const FAVORITES_KEY = 'pocketvault_favorites_v1';
const CUSTOM_GAMES_KEY = 'pocketvault_custom_games_v1';

/**
 * @typedef {Object} GameEntry
 * @property {string} id
 * @property {string} title
 * @property {string} category
 * @property {string} players
 * @property {string} controls
 * @property {string} description
 * @property {string} thumbnail
 * @property {boolean=} featured
 * @property {string} iframe
 * @property {boolean=} isCustom
 */

const state = {
  baseGames: /** @type {GameEntry[]} */ ([]),
  customGames: /** @type {GameEntry[]} */ (readStorage(CUSTOM_GAMES_KEY, [])),
  favorites: /** @type {string[]} */ (readStorage(FAVORITES_KEY, [])),
  assetPrefix: './',
  activeFilter: 'All',
  searchQuery: '',
  activeGame: /** @type {GameEntry | null} */ (null),
  showTheaterJson: false,
  modalTab: 'add',
  reloadCounter: 0,
};

const els = {
  brandLink: document.getElementById('brandLink'),
  navLinks: Array.from(document.querySelectorAll('.nav-link[data-nav]')),
  navJsonBtn: document.getElementById('navJsonBtn'),
  addGameBtn: document.getElementById('addGameBtn'),
  catalogView: document.getElementById('catalogView'),
  heroSection: document.getElementById('heroSection'),
  heroMeta: document.getElementById('heroMeta'),
  heroPlayBtn: document.getElementById('heroPlayBtn'),
  heroPlayLabel: document.getElementById('heroPlayLabel'),
  randomGameBtn: document.getElementById('randomGameBtn'),
  heroCoverSlot: document.getElementById('heroCoverSlot'),
  heroOverlayTitle: document.getElementById('heroOverlayTitle'),
  heroOverlayControls: document.getElementById('heroOverlayControls'),
  filterTabs: Array.from(document.querySelectorAll('.tab-btn[data-filter]')),
  savedTabBtn: document.getElementById('savedTabBtn'),
  searchInput: /** @type {HTMLInputElement | null} */ (document.getElementById('searchInput')),
  gridStatus: document.getElementById('gridStatus'),
  gamesGrid: document.getElementById('gamesGrid'),
  theaterView: document.getElementById('theaterView'),
  backToCatalogBtn: document.getElementById('backToCatalogBtn'),
  theaterTitle: document.getElementById('theaterTitle'),
  theaterMeta: document.getElementById('theaterMeta'),
  theaterSaveBtn: document.getElementById('theaterSaveBtn'),
  theaterSaveLabel: document.getElementById('theaterSaveLabel'),
  theaterRestartBtn: document.getElementById('theaterRestartBtn'),
  theaterJsonBtn: document.getElementById('theaterJsonBtn'),
  theaterFullscreenBtn: document.getElementById('theaterFullscreenBtn'),
  theaterStage: document.getElementById('theaterStage'),
  theaterJsonPanel: document.getElementById('theaterJsonPanel'),
  theaterJsonLabel: document.getElementById('theaterJsonLabel'),
  theaterJsonCode: document.getElementById('theaterJsonCode'),
  theaterDesc: document.getElementById('theaterDesc'),
  theaterPeers: document.getElementById('theaterPeers'),
  footerCount: document.getElementById('footerCount'),
  footerInspectBtn: document.getElementById('footerInspectBtn'),
  footerAddBtn: document.getElementById('footerAddBtn'),
  catalogModal: document.getElementById('catalogModal'),
  modalTabAdd: document.getElementById('modalTabAdd'),
  modalTabJson: document.getElementById('modalTabJson'),
  modalCloseBtn: document.getElementById('modalCloseBtn'),
  addGameForm: /** @type {HTMLFormElement | null} */ (document.getElementById('addGameForm')),
  inputTitle: /** @type {HTMLInputElement | null} */ (document.getElementById('inputTitle')),
  inputCategory: /** @type {HTMLSelectElement | null} */ (document.getElementById('inputCategory')),
  inputIframe: /** @type {HTMLTextAreaElement | null} */ (document.getElementById('inputIframe')),
  inputControls: /** @type {HTMLInputElement | null} */ (document.getElementById('inputControls')),
  inputDesc: /** @type {HTMLInputElement | null} */ (document.getElementById('inputDesc')),
  formError: document.getElementById('formError'),
  formCancelBtn: document.getElementById('formCancelBtn'),
  jsonPanelBody: document.getElementById('jsonPanelBody'),
  copyJsonBtn: document.getElementById('copyJsonBtn'),
  downloadJsonBtn: document.getElementById('downloadJsonBtn'),
  customGamesList: document.getElementById('customGamesList'),
  fullJsonOutput: document.getElementById('fullJsonOutput'),
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * @param {string} rawUrl
 * @returns {boolean}
 */
function isSafeIframeUrl(rawUrl) {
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

/**
 * @param {string} iframeHtml
 * @param {string} fallbackTitle
 */
function parseIframeTag(iframeHtml, fallbackTitle) {
  const raw = iframeHtml.trim();
  const srcMatch = raw.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  const candidateSrc = srcMatch ? (srcMatch[1] ?? srcMatch[2] ?? srcMatch[3] ?? '').trim() : '';

  if (!isSafeIframeUrl(candidateSrc)) {
    return null;
  }

  let resolvedSrc = candidateSrc;
  if (state.assetPrefix === './public/' && resolvedSrc.startsWith('./games/')) {
    resolvedSrc = './public/' + resolvedSrc.slice(2);
  } else if (state.assetPrefix === './public/' && resolvedSrc.startsWith('/games/')) {
    resolvedSrc = './public' + resolvedSrc;
  }

  const titleMatch = raw.match(/\btitle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  const allowMatch = raw.match(/\ballow\s*=\s*(?:"([^"]*)"|'([^']*)')/i);

  return {
    src: resolvedSrc,
    title: (titleMatch?.[1] ?? titleMatch?.[2] ?? fallbackTitle).trim() || fallbackTitle,
    allow: (allowMatch?.[1] ?? allowMatch?.[2] ?? 'fullscreen; autoplay').trim(),
  };
}

/**
 * @param {string} input
 * @param {string} title
 * @returns {string | null}
 */
function buildIframeTag(input, title) {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const safeTitle = title.replace(/"/g, '&quot;');

  if (/<iframe[\s>]/i.test(trimmed)) {
    const parsed = parseIframeTag(trimmed, title);
    if (!parsed) return null;
    const safeSrc = parsed.src.replace(/"/g, '&quot;');
    return `<iframe src="${safeSrc}" title="${safeTitle}" loading="lazy" allow="${parsed.allow}"></iframe>`;
  }

  if (!isSafeIframeUrl(trimmed)) return null;
  const safeSrc = trimmed.replace(/"/g, '&quot;');
  return `<iframe src="${safeSrc}" title="${safeTitle}" loading="lazy" allow="fullscreen; autoplay"></iframe>`;
}

/**
 * @returns {GameEntry[]}
 */
function getAllGames() {
  return [...state.baseGames, ...state.customGames];
}

/**
 * @param {string} thumbnail
 * @param {string} title
 * @param {string} extraClass
 * @returns {HTMLElement}
 */
function createCoverElement(thumbnail, title, extraClass = '') {
  if (thumbnail === 'svg:rbc27') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 400 300');
    svg.setAttribute('aria-label', `${title} artwork`);
    svg.setAttribute('class', `card-cover-svg ${extraClass}`);
    svg.innerHTML =
      '<rect width="400" height="300" fill="#0f291e"/>' +
      '<rect x="0" y="0" width="44" height="300" fill="#143d2b"/>' +
      '<rect x="356" y="0" width="44" height="300" fill="#143d2b"/>' +
      '<line x1="44" y1="0" x2="44" y2="300" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>' +
      '<line x1="122" y1="0" x2="122" y2="300" stroke="rgba(255,255,255,0.16)" stroke-width="2"/>' +
      '<line x1="200" y1="0" x2="200" y2="300" stroke="rgba(255,255,255,0.26)" stroke-width="2"/>' +
      '<line x1="278" y1="0" x2="278" y2="300" stroke="rgba(255,255,255,0.16)" stroke-width="2"/>' +
      '<line x1="356" y1="0" x2="356" y2="300" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>' +
      '<ellipse cx="200" cy="150" rx="56" ry="34" fill="#b45309" stroke="#fcd34d" stroke-width="3"/>' +
      '<line x1="176" y1="150" x2="224" y2="150" stroke="#fef3c7" stroke-width="3"/>' +
      '<line x1="188" y1="142" x2="188" y2="158" stroke="#fef3c7" stroke-width="2.5"/>' +
      '<line x1="200" y1="142" x2="200" y2="158" stroke="#fef3c7" stroke-width="2.5"/>' +
      '<line x1="212" y1="142" x2="212" y2="158" stroke="#fef3c7" stroke-width="2.5"/>';
    return svg;
  }

  if (thumbnail === 'svg:paddle-rally') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 400 300');
    svg.setAttribute('aria-label', `${title} artwork`);
    svg.setAttribute('class', `card-cover-svg ${extraClass}`);
    svg.innerHTML =
      '<rect width="400" height="300" fill="#0f141c"/>' +
      '<line x1="200" y1="24" x2="200" y2="276" stroke="#334155" stroke-width="3" stroke-dasharray="10 10"/>' +
      '<rect x="38" y="92" width="14" height="96" rx="4" fill="#10b981"/>' +
      '<rect x="348" y="126" width="14" height="96" rx="4" fill="#f59e0b"/>' +
      '<circle cx="222" cy="144" r="10" fill="#f8fafc"/>' +
      '<path d="M90 120 L210 144" stroke="rgba(248,250,252,0.18)" stroke-width="2" stroke-dasharray="4 6"/>';
    return svg;
  }

  if (thumbnail === 'svg:sky-hopper') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 400 300');
    svg.setAttribute('aria-label', `${title} artwork`);
    svg.setAttribute('class', `card-cover-svg ${extraClass}`);
    svg.innerHTML =
      '<rect width="400" height="300" fill="#0f141c"/>' +
      '<rect x="170" y="0" width="44" height="92" fill="#1e293b" stroke="#334155" stroke-width="2"/>' +
      '<rect x="170" y="190" width="44" height="110" fill="#1e293b" stroke="#334155" stroke-width="2"/>' +
      '<rect x="296" y="0" width="44" height="132" fill="#1e293b" stroke="#334155" stroke-width="2"/>' +
      '<rect x="296" y="226" width="44" height="74" fill="#1e293b" stroke="#334155" stroke-width="2"/>' +
      '<polygon points="120,144 82,128 92,144 82,160" fill="#10b981"/>' +
      '<path d="M40 165 Q70 152 88 144" fill="none" stroke="rgba(16,185,129,0.35)" stroke-width="2" stroke-dasharray="5 5"/>';
    return svg;
  }

  const createFallback = () => {
    const box = document.createElement('div');
    box.className = 'card-cover-fallback';
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('width', '34');
    icon.setAttribute('height', '34');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', '#f59e0b');
    icon.setAttribute('stroke-width', '2');
    icon.setAttribute('stroke-linecap', 'round');
    icon.setAttribute('stroke-linejoin', 'round');
    icon.innerHTML =
      '<line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/>' +
      '<line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/>' +
      '<rect x="2" y="6" width="20" height="12" rx="2"/>';
    const label = document.createElement('span');
    label.style.fontFamily = 'var(--font-display)';
    label.style.fontSize = '14px';
    label.style.fontWeight = '600';
    label.textContent = title;
    box.append(icon, label);
    return box;
  };

  if (!thumbnail || thumbnail.startsWith('svg:')) {
    return createFallback();
  }

  const img = document.createElement('img');
  img.src = thumbnail;
  img.alt = `${title} cover art`;
  img.referrerPolicy = 'no-referrer';
  img.className = `card-thumb-img ${extraClass}`;
  img.addEventListener('error', () => {
    img.replaceWith(createFallback());
  });
  return img;
}

function toggleFavorite(id) {
  if (state.favorites.includes(id)) {
    state.favorites = state.favorites.filter((item) => item !== id);
  } else {
    state.favorites = [...state.favorites, id];
  }
  writeStorage(FAVORITES_KEY, state.favorites);
  render();
}

/**
 * @param {GameEntry} game
 */
function openGame(game) {
  state.activeGame = game;
  state.showTheaterJson = false;
  state.reloadCounter += 1;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderHero() {
  const all = getAllGames();
  const featured = all.find((g) => g.featured) ?? all[0] ?? null;
  if (!featured || !els.heroSection) {
    els.heroSection?.classList.add('hidden');
    return;
  }

  els.heroSection.classList.remove('hidden');
  if (els.heroMeta) {
    els.heroMeta.textContent = `Featured Pick · ${featured.category} · ${featured.players}`;
  }
  if (els.heroPlayLabel) {
    els.heroPlayLabel.textContent = `Play ${featured.title}`;
  }
  if (els.heroPlayBtn) {
    els.heroPlayBtn.onclick = () => openGame(featured);
  }
  if (els.heroOverlayTitle) {
    els.heroOverlayTitle.textContent = featured.title;
  }
  if (els.heroOverlayControls) {
    els.heroOverlayControls.textContent = featured.controls;
  }
  if (els.heroCoverSlot) {
    els.heroCoverSlot.replaceChildren(createCoverElement(featured.thumbnail, featured.title));
  }
}

function renderGrid() {
  if (!els.gamesGrid || !els.gridStatus) return;

  const all = getAllGames();
  const q = state.searchQuery.trim().toLowerCase();
  const filtered = all.filter((game) => {
    if (state.activeFilter === 'Saved' && !state.favorites.includes(game.id)) return false;
    if (
      state.activeFilter !== 'All' &&
      state.activeFilter !== 'Saved' &&
      game.category !== state.activeFilter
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

  if (els.savedTabBtn) {
    els.savedTabBtn.textContent = `Saved (${state.favorites.length})`;
  }

  els.filterTabs.forEach((btn) => {
    const active = btn.dataset.filter === state.activeFilter;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  els.navLinks.forEach((btn) => {
    const active = !state.activeGame && btn.dataset.nav === state.activeFilter;
    btn.classList.toggle('active', active);
  });

  if (filtered.length === 0) {
    els.gamesGrid.replaceChildren();
    els.gridStatus.classList.remove('hidden');
    els.gridStatus.replaceChildren();
    const p = document.createElement('p');
    p.textContent = 'No games match your current filter.';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn-primary btn-sm';
    resetBtn.textContent = 'Reset Filters';
    resetBtn.onclick = () => {
      state.activeFilter = 'All';
      state.searchQuery = '';
      if (els.searchInput) els.searchInput.value = '';
      render();
    };
    els.gridStatus.append(p, resetBtn);
    return;
  }

  els.gridStatus.classList.add('hidden');
  const cards = filtered.map((game) => {
    const saved = state.favorites.includes(game.id);
    const article = document.createElement('article');
    article.className = 'game-card';

    const thumbBtn = document.createElement('button');
    thumbBtn.type = 'button';
    thumbBtn.className = 'card-thumb-btn';
    thumbBtn.onclick = () => openGame(game);
    thumbBtn.appendChild(createCoverElement(game.thumbnail, game.title));

    const body = document.createElement('div');
    body.className = 'card-body';

    const infoWrap = document.createElement('div');
    const topRow = document.createElement('div');
    topRow.className = 'card-top';

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.className = 'card-title-btn';
    titleBtn.textContent = game.title;
    titleBtn.onclick = () => openGame(game);

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = `card-fav-btn${saved ? ' saved' : ''}`;
    favBtn.setAttribute('aria-label', saved ? `Remove ${game.title} from saved` : `Save ${game.title}`);
    favBtn.setAttribute('aria-pressed', String(saved));
    favBtn.innerHTML = `<svg viewBox="0 0 24 24" class="icon-sm" fill="${saved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;
    favBtn.onclick = () => toggleFavorite(game.id);

    topRow.append(titleBtn, favBtn);

    const meta = document.createElement('p');
    meta.className = 'card-meta';
    meta.textContent = `${game.category} · ${game.players}`;

    const desc = document.createElement('p');
    desc.className = 'card-desc';
    desc.textContent = game.description;

    infoWrap.append(topRow, meta, desc);

    const footer = document.createElement('div');
    footer.className = 'card-footer';

    const ctrl = document.createElement('span');
    ctrl.className = 'card-controls';
    ctrl.textContent = game.controls;

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'card-play-btn';
    playBtn.textContent = 'Play Now';
    playBtn.onclick = () => openGame(game);

    footer.append(ctrl, playBtn);
    body.append(infoWrap, footer);
    article.append(thumbBtn, body);
    return article;
  });

  els.gamesGrid.replaceChildren(...cards);
}

function renderTheater() {
  const game = state.activeGame;
  if (!game || !els.theaterView || !els.catalogView) {
    els.theaterView?.classList.add('hidden');
    els.catalogView?.classList.remove('hidden');
    return;
  }

  els.catalogView.classList.add('hidden');
  els.theaterView.classList.remove('hidden');

  if (els.theaterTitle) els.theaterTitle.textContent = game.title;
  if (els.theaterMeta) els.theaterMeta.textContent = `${game.category} · ${game.players} · ${game.controls}`;
  if (els.theaterDesc) els.theaterDesc.textContent = game.description;

  const saved = state.favorites.includes(game.id);
  if (els.theaterSaveBtn) {
    els.theaterSaveBtn.classList.toggle('is-active', saved);
    els.theaterSaveBtn.setAttribute('aria-pressed', String(saved));
  }
  if (els.theaterSaveLabel) {
    els.theaterSaveLabel.textContent = saved ? 'Saved' : 'Save';
  }

  if (els.theaterJsonBtn) {
    els.theaterJsonBtn.classList.toggle('is-active', state.showTheaterJson);
    els.theaterJsonBtn.setAttribute('aria-expanded', String(state.showTheaterJson));
  }
  if (els.theaterJsonPanel && els.theaterJsonLabel && els.theaterJsonCode) {
    els.theaterJsonPanel.classList.toggle('hidden', !state.showTheaterJson);
    els.theaterJsonLabel.textContent = `Stored JSON entry for ${game.title}`;
    els.theaterJsonCode.textContent = JSON.stringify(game, null, 2);
  }

  const parsed = parseIframeTag(game.iframe, game.title);
  if (els.theaterStage) {
    const existingKey = els.theaterStage.dataset.renderKey;
    const nextKey = `${game.id}-${state.reloadCounter}`;
    if (existingKey !== nextKey) {
      els.theaterStage.dataset.renderKey = nextKey;
      els.theaterStage.replaceChildren();
      if (parsed) {
        const iframe = document.createElement('iframe');
        iframe.src = parsed.src;
        iframe.title = parsed.title;
        iframe.allow = parsed.allow;
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'no-referrer';
        iframe.loading = 'eager';
        iframe.className = 'theater-iframe';
        const focusIframe = () => {
          try {
            iframe.focus();
          } catch {
            // Ignore cross-origin focus error
          }
        };
        iframe.addEventListener('load', focusIframe);
        els.theaterStage.onclick = focusIframe;
        els.theaterStage.appendChild(iframe);
      } else {
        const err = document.createElement('div');
        err.className = 'grid-status';
        err.textContent = 'Invalid or unsafe iframe source URL in JSON entry.';
        els.theaterStage.appendChild(err);
      }
    }
  }

  if (els.theaterPeers) {
    const peers = getAllGames()
      .filter((g) => g.id !== game.id)
      .slice(0, 5);
    const label = document.createElement('span');
    label.className = 'peer-label';
    label.textContent = 'Switch game:';
    const buttons = peers.map((peer) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-ghost';
      btn.textContent = peer.title;
      btn.onclick = () => openGame(peer);
      return btn;
    });
    els.theaterPeers.replaceChildren(label, ...buttons);
  }
}

function renderModal() {
  if (!els.catalogModal) return;
  const all = getAllGames();

  if (els.modalTabJson) {
    els.modalTabJson.textContent = `View games.json (${all.length})`;
  }
  els.modalTabAdd?.classList.toggle('active', state.modalTab === 'add');
  els.modalTabJson?.classList.toggle('active', state.modalTab === 'json');
  els.addGameForm?.classList.toggle('hidden', state.modalTab !== 'add');
  els.jsonPanelBody?.classList.toggle('hidden', state.modalTab !== 'json');

  const exportPayload = JSON.stringify(
    all.map(({ isCustom: _isCustom, ...rest }) => rest),
    null,
    2
  );
  if (els.fullJsonOutput) {
    els.fullJsonOutput.textContent = exportPayload;
  }

  if (els.customGamesList) {
    if (state.customGames.length === 0) {
      els.customGamesList.classList.add('hidden');
      els.customGamesList.replaceChildren();
    } else {
      els.customGamesList.classList.remove('hidden');
      const head = document.createElement('div');
      head.className = 'custom-list-head';
      const title = document.createElement('span');
      title.textContent = `Custom Added Games (${state.customGames.length})`;
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'custom-list-clear';
      clearBtn.textContent = 'Clear Custom';
      clearBtn.onclick = () => {
        if (state.activeGame?.isCustom) state.activeGame = null;
        state.customGames = [];
        writeStorage(CUSTOM_GAMES_KEY, []);
        render();
      };
      head.append(title, clearBtn);

      const rows = state.customGames.map((cg) => {
        const row = document.createElement('div');
        row.className = 'custom-row';
        const name = document.createElement('span');
        name.textContent = cg.title;
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'custom-del-btn';
        delBtn.textContent = 'Remove';
        delBtn.onclick = () => {
          if (state.activeGame?.id === cg.id) state.activeGame = null;
          state.customGames = state.customGames.filter((item) => item.id !== cg.id);
          writeStorage(CUSTOM_GAMES_KEY, state.customGames);
          render();
        };
        row.append(name, delBtn);
        return row;
      });

      els.customGamesList.replaceChildren(head, ...rows);
    }
  }
}

function openModal(tab) {
  state.modalTab = tab;
  els.formError?.classList.add('hidden');
  els.catalogModal?.classList.remove('hidden');
  renderModal();
}

function closeModal() {
  els.catalogModal?.classList.add('hidden');
}

function render() {
  if (els.footerCount) {
    els.footerCount.textContent = `PocketVault Arcade · ${getAllGames().length} Iframe Games Indexed`;
  }
  renderHero();
  renderGrid();
  renderTheater();
  if (els.catalogModal && !els.catalogModal.classList.contains('hidden')) {
    renderModal();
  }
}

async function init() {
  if (els.gridStatus) {
    els.gridStatus.classList.remove('hidden');
    els.gridStatus.textContent = 'Loading games.json catalog...';
  }

  try {
    let loaded = null;
    try {
      const res = await fetch('./games.json');
      if (res.ok) {
        loaded = { games: await res.json(), prefix: './' };
      }
    } catch {
      // Fallback below
    }

    if (!loaded) {
      const fallback = await fetch('./public/games.json');
      if (!fallback.ok) {
        throw new Error('Unable to load games.json catalog');
      }
      loaded = { games: await fallback.json(), prefix: './public/' };
    }

    state.baseGames = loaded.games;
    state.assetPrefix = loaded.prefix;
    render();
  } catch (err) {
    if (els.gridStatus) {
      els.gridStatus.classList.remove('hidden');
      els.gridStatus.textContent = err instanceof Error ? err.message : 'Failed to load catalog';
    }
  }
}

els.brandLink?.addEventListener('click', (e) => {
  e.preventDefault();
  state.activeGame = null;
  state.activeFilter = 'All';
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

els.navLinks.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.activeGame = null;
    state.activeFilter = btn.dataset.nav || 'All';
    render();
    setTimeout(() => {
      document.getElementById('game-library')?.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  });
});

els.filterTabs.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.activeFilter = btn.dataset.filter || 'All';
    render();
  });
});

els.searchInput?.addEventListener('input', (e) => {
  state.searchQuery = /** @type {HTMLInputElement} */ (e.target).value;
  renderGrid();
});

els.randomGameBtn?.addEventListener('click', () => {
  const all = getAllGames();
  if (!all.length) return;
  const pick = all[Math.floor(Math.random() * all.length)];
  openGame(pick);
});

els.backToCatalogBtn?.addEventListener('click', () => {
  state.activeGame = null;
  render();
});

els.theaterSaveBtn?.addEventListener('click', () => {
  if (state.activeGame) toggleFavorite(state.activeGame.id);
});

els.theaterRestartBtn?.addEventListener('click', () => {
  state.reloadCounter += 1;
  renderTheater();
});

els.theaterJsonBtn?.addEventListener('click', () => {
  state.showTheaterJson = !state.showTheaterJson;
  renderTheater();
});

els.theaterFullscreenBtn?.addEventListener('click', () => {
  if (!els.theaterStage) return;
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  } else {
    els.theaterStage.requestFullscreen?.().catch(() => {});
  }
});

els.addGameBtn?.addEventListener('click', () => openModal('add'));
els.navJsonBtn?.addEventListener('click', () => openModal('json'));
els.footerInspectBtn?.addEventListener('click', () => openModal('json'));
els.footerAddBtn?.addEventListener('click', () => openModal('add'));
els.modalCloseBtn?.addEventListener('click', closeModal);
els.formCancelBtn?.addEventListener('click', closeModal);
els.modalTabAdd?.addEventListener('click', () => {
  state.modalTab = 'add';
  renderModal();
});
els.modalTabJson?.addEventListener('click', () => {
  state.modalTab = 'json';
  renderModal();
});

els.catalogModal?.addEventListener('click', (e) => {
  if (e.target === els.catalogModal) closeModal();
});

els.addGameForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!els.inputTitle || !els.inputCategory || !els.inputIframe || !els.inputControls || !els.inputDesc || !els.formError) {
    return;
  }

  const title = els.inputTitle.value.trim();
  if (!title) {
    els.formError.textContent = 'Enter a game title.';
    els.formError.classList.remove('hidden');
    return;
  }

  const iframeTag = buildIframeTag(els.inputIframe.value, title);
  if (!iframeTag) {
    els.formError.textContent = 'Enter a valid <iframe src="..."> snippet or an http(s) / relative game URL.';
    els.formError.classList.remove('hidden');
    return;
  }

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const newGame = {
    id: `${slug || 'custom-game'}-${Date.now().toString(36)}`,
    title,
    category: els.inputCategory.value || 'Custom',
    players: '1 Player',
    controls: els.inputControls.value.trim() || 'Keyboard / Mouse',
    description: els.inputDesc.value.trim() || 'Custom iframe game added to the local JSON catalog.',
    thumbnail: 'svg:custom',
    featured: false,
    iframe: iframeTag,
    isCustom: true,
  };

  state.customGames = [...state.customGames, newGame];
  writeStorage(CUSTOM_GAMES_KEY, state.customGames);

  els.inputTitle.value = '';
  els.inputIframe.value = '';
  els.inputDesc.value = '';
  els.formError.classList.add('hidden');
  state.modalTab = 'json';
  render();
});

els.copyJsonBtn?.addEventListener('click', async () => {
  if (!els.fullJsonOutput || !els.copyJsonBtn) return;
  try {
    await navigator.clipboard.writeText(els.fullJsonOutput.textContent || '');
    els.copyJsonBtn.textContent = 'Copied';
    setTimeout(() => {
      if (els.copyJsonBtn) els.copyJsonBtn.textContent = 'Copy JSON';
    }, 1800);
  } catch {
    // Ignore clipboard failure
  }
});

els.downloadJsonBtn?.addEventListener('click', () => {
  if (!els.fullJsonOutput) return;
  const blob = new Blob([els.fullJsonOutput.textContent || '[]'], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'games.json';
  a.click();
  URL.revokeObjectURL(url);
});

init();
