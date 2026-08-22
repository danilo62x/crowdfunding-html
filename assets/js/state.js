/* ===== Estado global de interface (tema + sidebar + cookies + favoritos) =====
   Porta o useUiStore do React. Chave de persistência: "cf-ui". */
(function (global) {
  const STORAGE_KEY = 'cf-ui';

  const DEFAULTS = {
    darkMode: false,
    sidebarCollapsed: false,
    sidebarMobileOpen: false,
    cookiesAccepted: false,
    showCookieBanner: false,
    /** Campanhas marcadas com estrela pelo visitante — persistido. */
    favorites: [],
  };

  let state = { ...DEFAULTS, favorites: [] };
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        state = {
          ...DEFAULTS,
          darkMode: !!p.darkMode,
          sidebarCollapsed: !!p.sidebarCollapsed,
          cookiesAccepted: !!p.cookiesAccepted,
          favorites: Array.isArray(p.favorites) ? p.favorites.slice() : [],
        };
      }
    } catch (_) {}
  }

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          darkMode: state.darkMode,
          sidebarCollapsed: state.sidebarCollapsed,
          cookiesAccepted: state.cookiesAccepted,
          favorites: state.favorites,
        })
      );
    } catch (_) {}
  }

  function set(patch) {
    state = { ...state, ...patch };
    persist();
    Array.from(listeners).forEach((cb) => cb(state));
  }

  function get() {
    return state;
  }

  function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  function applyTheme() {
    const root = document.documentElement;
    if (state.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }

  function toggleDarkMode() {
    set({ darkMode: !state.darkMode });
    applyTheme();
  }
  function setDarkMode(val) {
    set({ darkMode: val });
    applyTheme();
  }
  function toggleSidebar() {
    set({ sidebarCollapsed: !state.sidebarCollapsed });
  }
  function toggleSidebarMobile(val) {
    set({ sidebarMobileOpen: val !== undefined ? val : !state.sidebarMobileOpen });
  }
  function acceptCookies() {
    set({ cookiesAccepted: true, showCookieBanner: false });
  }
  function declineCookies() {
    set({ cookiesAccepted: false, showCookieBanner: false });
  }
  function openCookieBanner() {
    set({ showCookieBanner: true });
  }
  function closeCookieBanner() {
    set({ showCookieBanner: false });
  }

  // ---- Campanhas favoritas -------------------------------------------------

  function isFavorite(campaignId) {
    return state.favorites.indexOf(campaignId) !== -1;
  }
  function toggleFavorite(campaignId) {
    set({
      favorites: isFavorite(campaignId)
        ? state.favorites.filter((id) => id !== campaignId)
        : state.favorites.concat([campaignId]),
    });
  }

  function notify(message, type, duration) {
    if (global.UIToast) global.UIToast(message, type, duration);
    else console.log('[notify]', message);
  }

  load();
  applyTheme();

  global.UIState = {
    get,
    set,
    subscribe,
    applyTheme,
    toggleDarkMode,
    setDarkMode,
    toggleSidebar,
    toggleSidebarMobile,
    acceptCookies,
    declineCookies,
    openCookieBanner,
    closeCookieBanner,
    isFavorite,
    toggleFavorite,
    notify,
    notifySuccess: (m) => notify(m, 'success'),
    notifyError: (m) => notify(m, 'error'),
    notifyWarning: (m) => notify(m, 'warning'),
  };
})(window);
