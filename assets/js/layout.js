/* ===== Layout da Vaquinha (três shells) + biblioteca de componentes =====
   Shell PUBLIC (navbar + rodapé) para o site de campanhas, shell APP (sidebar +
   topbar) para as páginas app-*.html e shell BLANK (autenticação / 404). A
   escolha vem de <body data-shell>. Expõe os helpers UI.* e liga os handlers de
   tema, idioma, menus e modais.

   O RELÓGIO É GLOBAL: existe UM `setInterval` de 30 s neste arquivo (o mesmo
   passo do useNow do React). É ele que faz "dias restantes" cair e a campanha
   com prazo vencido virar encerrada sem ninguém recarregar. Nenhum cartão tem
   temporizador próprio — quem precisa reagir lê `UI.now()` e, se quiser um
   comportamento mais fino do que redesenhar a página inteira (uma tela com
   formulário, por exemplo), define `window.onTick`. */
(function (global) {
  const SHELL = (document.body.getAttribute('data-shell') || 'public').toLowerCase();
  const BASE_TITLE = 'Vaquinha — Financiamento coletivo';

  function t(key, opts) {
    return global.I18n ? global.I18n.t(key, opts) : key;
  }
  function tArr(key) {
    return global.I18n ? global.I18n.tArr(key) : [];
  }
  function lang() {
    return global.I18n ? global.I18n.getLang() : 'pt-BR';
  }

  const F = global.Format;
  const fmt = (v) => F.formatCurrency(v, lang());
  const fmtMoney = (v) => F.formatMoney(v, lang());
  const fmtCompact = (v) => F.formatCompact(v, lang());
  const fmtNumber = (v) => F.formatNumber(v, lang());
  const fmtDate = (v) => F.formatDate(v, lang());
  const fmtDateTime = (v) => F.formatDateTime(v, lang());
  const fmtTime = (v) => F.formatTime(v, lang());
  const fmtMonthYear = (v) => F.formatMonthYear(v, lang());
  const fmtPercent = (v) => F.formatPercent(v, lang());

  const icon = global.icon;
  const LANGS = global.I18n ? global.I18n.LANGUAGES : [{ code: 'pt-BR', flag: '🇧🇷', label: 'Português' }];

  /** Escapa um valor usado dentro de um atributo ou de um nó de texto. */
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Título do documento: "<página> · Vaquinha — Financiamento coletivo". */
  function setTitle(title) {
    document.title = title ? title + ' · ' + BASE_TITLE : BASE_TITLE;
  }

  // Carrega os scripts compartilhados uma única vez (pwa).
  (function loadScriptsOnce() {
    ['assets/js/pwa.js'].forEach((src) => {
      if (!document.querySelector('script[src="' + src + '"]')) {
        const sc = document.createElement('script');
        sc.src = src;
        document.head.appendChild(sc);
      }
    });
  })();

  // ============================================================
  // Relógio global — um único setInterval para o template inteiro
  // ============================================================
  let nowValue = Date.now();
  const TICK_MS = 30000;
  let tickId = null;

  /** Instante atual do relógio global. Use SEMPRE isto em vez de Date.now(). */
  function now() {
    return nowValue;
  }

  function startClock() {
    if (tickId !== null) return;
    tickId = global.setInterval(() => {
      nowValue = Date.now();
      if (SHELL === 'app') updateSidebar();
      if (typeof global.onTick === 'function') global.onTick(nowValue);
      else if (typeof global.renderPage === 'function') global.renderPage();
    }, TICK_MS);
  }

  /** Lê o parâmetro da query string — as rotas viram `pagina.html?slug=`. */
  function param(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function callRenderPage() {
    if (typeof global.renderPage === 'function') global.renderPage();
  }

  // ============================================================
  // Helpers de renderização compartilhados
  // ============================================================
  function langMenu() {
    return LANGS.map(
      (l) =>
        '<button type="button" class="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 ' +
        (l.code === lang() ? 'font-medium text-brand-600' : 'text-body') +
        '" data-action="set-lang" data-lang="' + l.code + '"><span>' + l.flag + '</span> ' + l.label +
        (l.code === lang() ? icon('check', { size: 14, className: 'ml-auto' }) : '') +
        '</button>'
    ).join('');
  }

  function langDropdown(id) {
    const current = LANGS.find((l) => l.code === lang()) || LANGS[0];
    return (
      '<div class="relative" id="' + id + '"><button type="button" data-action="toggle-lang" data-menu="#' + id +
      '-menu" aria-label="Language" title="' + esc(current.label) +
      '" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-base hover:bg-gray-50 dark:hover:bg-gray-800">' +
      current.flag +
      '</button><div id="' + id + '-menu" class="surface-card absolute right-0 mt-3 w-44 rounded-xl border py-1 shadow-theme-lg hidden z-50">' +
      langMenu() +
      '</div></div>'
    );
  }

  // ---- Avatar — porta o React Avatar ----
  const AVATAR_SIZE = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-16 w-16 text-lg',
  };
  function initials(name) {
    if (!name) return '?';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => (p[0] || '').toUpperCase())
      .join('');
  }
  // avatar(nameOrOpts, size) — opts: { src, name, size }
  function avatar(a, size) {
    let src, name;
    if (a && typeof a === 'object') {
      src = a.src;
      name = a.name;
      size = a.size || size;
    } else {
      name = a;
    }
    const dims = AVATAR_SIZE[size] || AVATAR_SIZE.md;
    if (src) {
      return (
        '<img src="' + esc(src) + '" alt="' + esc(name || '') +
        '" loading="lazy" class="shrink-0 rounded-full object-cover ' + dims + '"/>'
      );
    }
    return (
      '<span class="flex shrink-0 items-center justify-center rounded-full bg-brand-500 font-bold text-white ' +
      dims + '">' + esc(initials(name)) + '</span>'
    );
  }

  // ---- Badge — porta o React Badge ----
  const BADGE_SOFT = {
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
    success: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
    warning: 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
    error: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
    gray: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  };
  const BADGE_SOLID = {
    brand: 'bg-brand-500 text-white',
    success: 'bg-success-500 text-white',
    warning: 'bg-warning-500 text-white',
    error: 'bg-error-500 text-white',
    gray: 'bg-gray-500 text-white',
  };
  const BADGE_DOT = {
    brand: 'bg-brand-500',
    success: 'bg-success-500',
    warning: 'bg-warning-500',
    error: 'bg-error-500',
    gray: 'bg-gray-400',
  };
  // badge(label, color, opts) — opts: { variant:'soft'|'solid', dot:bool, icon:name }
  function badge(label, color, opts) {
    color = color || 'brand';
    opts = opts || {};
    const solid = opts.variant === 'solid';
    const styles = solid ? BADGE_SOLID[color] || BADGE_SOLID.brand : BADGE_SOFT[color] || BADGE_SOFT.brand;
    const dot = opts.dot
      ? '<span class="h-1.5 w-1.5 rounded-full ' + (solid ? 'bg-white' : BADGE_DOT[color] || BADGE_DOT.gray) + '"></span>'
      : '';
    const ic = opts.icon ? icon(opts.icon, { size: 12, strokeWidth: 2.2 }) : '';
    return (
      '<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ' + styles + '">' +
      dot + ic + label + '</span>'
    );
  }

  // ---- StatusPill — porta o React StatusPill ----
  const CAMPAIGN_COLOR = { rascunho: 'gray', analise: 'warning', 'no-ar': 'success', encerrada: 'brand' };
  const PLEDGE_COLOR = { confirmado: 'success', pendente: 'warning', recusado: 'error', estornado: 'gray' };
  const OUTCOME_COLOR = { sucesso: 'success', parcial: 'warning', falhou: 'error' };
  const OUTCOME_ICON = { sucesso: 'check-circle', parcial: 'hourglass', falhou: 'alert-triangle' };

  function campaignStatusPill(status) {
    return badge(t('status.' + status), CAMPAIGN_COLOR[status] || 'gray', { dot: true });
  }

  function pledgeStatusPill(status) {
    return badge(t('pledgeStatus.' + status), PLEDGE_COLOR[status] || 'gray', { dot: true });
  }

  function outcomePill(outcome) {
    return badge(t('outcome.' + outcome), OUTCOME_COLOR[outcome] || 'gray', { icon: OUTCOME_ICON[outcome] });
  }

  /** Selo do modelo de financiamento — tudo ou nada / flexível. */
  function modelPill(model, withHint) {
    const label =
      t('model.' + model) +
      (withHint ? '<span class="hidden font-normal opacity-80 sm:inline"> · ' + t('modelShort.' + model) + '</span>' : '');
    return badge(label, model === 'tudo-ou-nada' ? 'brand' : 'gray', {
      icon: model === 'tudo-ou-nada' ? 'target' : 'hourglass',
    });
  }

  // ---- StatsCard — porta o React StatsCard ----
  const KPI_BG = {
    brand: 'bg-brand-50 dark:bg-brand-500/15',
    success: 'bg-success-50 dark:bg-success-500/15',
    warning: 'bg-warning-50 dark:bg-warning-500/15',
    error: 'bg-error-50 dark:bg-error-500/15',
    info: 'bg-blue-light-50 dark:bg-blue-light-500/15',
  };
  const KPI_COLOR = {
    brand: 'text-brand-500',
    success: 'text-success-600',
    warning: 'text-warning-600',
    error: 'text-error-500',
    info: 'text-blue-light-500',
  };
  // statsCard(o) — o: { title, value, icon, accent, trend, trendValue }
  function statsCard(o) {
    const accent = o.accent || 'brand';
    const up = o.trend === 'up';
    const trend = o.trend
      ? '<span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ' +
        (up
          ? 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500'
          : 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500') +
        '">' + icon(up ? 'arrow-up' : 'arrow-down', { size: 12, strokeWidth: 2.5 }) + (o.trendValue || '') + '</span>'
      : '';
    return (
      '<div class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm md:p-6">' +
      '<div class="flex h-12 w-12 items-center justify-center rounded-xl ' + KPI_BG[accent] + '">' +
      icon(o.icon, { size: 22, className: KPI_COLOR[accent] }) +
      '</div>' +
      '<div class="mt-5 flex items-end justify-between gap-2">' +
      '<div class="min-w-0"><span class="text-sm text-muted">' + o.title + '</span>' +
      '<h4 class="mt-2 truncate text-title-sm font-bold text-heading">' + o.value + '</h4></div>' +
      trend +
      '</div></div>'
    );
  }

  function emptyState(o) {
    o = o || {};
    return (
      '<div class="flex flex-col items-center justify-center py-16 text-center">' +
      '<span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">' +
      icon(o.icon || 'package', { size: 28 }) +
      '</span>' +
      '<h3 class="mt-5 text-lg font-semibold text-heading">' + (o.title || '') + '</h3>' +
      (o.description ? '<p class="mt-2 max-w-sm text-sm text-muted">' + o.description + '</p>' : '') +
      (o.action ? '<div class="mt-6">' + o.action + '</div>' : '') +
      '</div>'
    );
  }

  function breadcrumb(items) {
    const lis = items
      .map((item, i) => {
        const last = i === items.length - 1;
        const ic = item.icon ? icon(item.icon, { size: 15 }) : '';
        const content =
          item.href && !last
            ? '<a href="' + item.href +
              '" class="inline-flex items-center gap-1.5 text-muted transition hover:text-brand-600 dark:hover:text-brand-400">' +
              ic + esc(item.label) + '</a>'
            : '<span ' + (last ? 'aria-current="page"' : '') + ' class="inline-flex items-center gap-1.5 ' +
              (last ? 'font-medium text-heading' : 'text-muted') + '">' + ic + esc(item.label) + '</span>';
        const sep = !last ? icon('chevron-right', { size: 14, className: 'text-gray-400' }) : '';
        return '<li class="flex min-w-0 items-center gap-1.5">' + content + sep + '</li>';
      })
      .join('');
    return '<nav aria-label="Breadcrumb"><ol class="flex flex-wrap items-center gap-1.5 text-sm">' + lis + '</ol></nav>';
  }

  function pageHeader(o) {
    return (
      '<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">' +
      '<div class="min-w-0">' +
      (o.crumbs && o.crumbs.length ? '<div class="mb-2">' + breadcrumb(o.crumbs) + '</div>' : '') +
      '<h1 class="text-2xl font-bold text-heading">' + esc(o.title) + '</h1>' +
      (o.subtitle ? '<p class="mt-1 text-sm text-muted">' + esc(o.subtitle) + '</p>' : '') +
      '</div>' +
      (o.action ? '<div class="shrink-0">' + o.action + '</div>' : '') +
      '</div>'
    );
  }

  function switchToggle(checked, attrs, size) {
    const sizeClass = size === 'sm' ? 'h-5 w-9' : 'h-6 w-11';
    const thumb = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
    const on = size === 'sm' ? 'translate-x-4' : 'translate-x-5';
    return (
      '<button type="button" role="switch" aria-checked="' + !!checked + '" ' + (attrs || '') +
      ' class="relative inline-flex shrink-0 items-center rounded-full transition ' + sizeClass + ' ' +
      (checked ? 'bg-brand-500' : 'bg-gray-200 dark:bg-gray-700') + '">' +
      '<span class="inline-block transform rounded-full bg-white shadow-theme-xs transition ' + thumb + ' ' +
      (checked ? on : 'translate-x-1') + '"></span></button>'
    );
  }

  // ---- FilterBar — porta o React FilterBar / FilterSelect ----
  // filterSelect(o) — o: { name, label, value, options:[{value,label}] }
  function filterSelect(o) {
    const opts = o.options
      .map(
        (op) =>
          '<option value="' + esc(op.value) + '"' + (String(op.value) === String(o.value) ? ' selected' : '') + '>' +
          esc(op.label) + '</option>'
      )
      .join('');
    return (
      '<label class="flex min-w-0 items-center gap-2 text-sm text-muted">' +
      (o.label ? '<span class="whitespace-nowrap">' + o.label + '</span>' : '') +
      '<select data-filter="' + o.name +
      '" class="focus-ring min-w-0 rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body">' +
      opts + '</select></label>'
    );
  }
  // filterBar(o) — o: { search:bool, searchValue, searchPlaceholder, children, action }
  function filterBar(o) {
    o = o || {};
    const search = o.search
      ? '<div class="relative w-full lg:max-w-xs"><span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">' +
        icon('search', { size: 16 }) +
        '</span><input data-filter-search value="' + esc(o.searchValue || '') + '" placeholder="' +
        esc(o.searchPlaceholder || '') +
        '" class="focus-ring w-full rounded-lg border border-themed bg-transparent py-2 pr-3 pl-9 text-sm text-body"/></div>'
      : '';
    return (
      '<div class="surface-card mb-5 flex flex-col gap-3 rounded-xl border p-4 lg:flex-row lg:items-center">' +
      search +
      (o.children ? '<div class="flex flex-wrap items-center gap-3">' + o.children + '</div>' : '') +
      (o.action ? '<div class="lg:ml-auto">' + o.action + '</div>' : '') +
      '</div>'
    );
  }

  // ---- Tabs — porta o React Tabs. O clique chama window.onTabChange ----
  function tabs(items, active) {
    active = active || 0;
    const heads = items
      .map(
        (it, i) =>
          '<button type="button" role="tab" aria-selected="' + (i === active) + '" data-tab="' + i +
          '" class="-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition ' +
          (i === active
            ? 'border-brand-500 text-brand-600 dark:text-brand-400'
            : 'border-transparent text-muted hover:border-gray-300 hover:text-body dark:hover:border-gray-700') +
          '">' + (it.icon ? icon(it.icon, { size: 16 }) : '') + it.label + '</button>'
      )
      .join('');
    return (
      '<div data-tabs><div class="no-scrollbar flex gap-1 overflow-x-auto border-b border-themed" role="tablist">' +
      heads + '</div>' +
      '<div data-tab-panel class="pt-5 text-sm text-body" role="tabpanel">' +
      (items[active] ? items[active].content : '') + '</div></div>'
    );
  }

  // ---- Pagination — porta o React Pagination. O clique chama window.onPageChange ----
  function pagination(page, totalPages) {
    if (totalPages <= 1) return '';
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) pages.push(i);
      else if (pages[pages.length - 1] !== '...') pages.push('...');
    }
    const btn =
      'flex h-10 min-w-10 items-center justify-center rounded-lg border border-themed px-3 text-sm font-medium transition disabled:opacity-40';
    const items = pages
      .map((p) =>
        p === '...'
          ? '<span class="px-1 text-muted">…</span>'
          : '<button type="button" data-page="' + p + '" class="' + btn + ' ' +
            (p === page ? 'border-brand-500 bg-brand-500 text-white' : 'text-body hover:text-heading') +
            '">' + p + '</button>'
      )
      .join('');
    return (
      '<nav class="flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">' +
      '<button type="button" data-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') +
      ' class="' + btn + ' text-muted hover:text-heading" aria-label="Previous">' +
      icon('chevron-left', { size: 16 }) + '</button>' +
      items +
      '<button type="button" data-page="' + (page + 1) + '"' + (page >= totalPages ? ' disabled' : '') +
      ' class="' + btn + ' text-muted hover:text-heading" aria-label="Next">' +
      icon('chevron-right', { size: 16 }) + '</button></nav>'
    );
  }

  // ---- Modal — porta o React ModalBase. Começa escondido ----
  const MODAL_SIZE = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  function modal(id, opts) {
    opts = opts || {};
    return (
      '<div id="' + id + '" class="fixed inset-0 z-[80] hidden" data-modal>' +
      '<div class="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" data-modal-close></div>' +
      '<div class="relative flex min-h-full items-center justify-center p-4"><div class="surface-card w-full ' +
      (MODAL_SIZE[opts.size] || MODAL_SIZE.md) + ' overflow-hidden rounded-2xl border shadow-theme-xl">' +
      '<header class="flex items-center justify-between gap-3 border-b border-themed px-5 py-4"><div class="min-w-0">' +
      '<h3 class="text-base font-semibold text-heading" data-modal-title>' + (opts.title || '') + '</h3>' +
      (opts.subtitle ? '<p class="mt-0.5 text-xs text-muted">' + opts.subtitle + '</p>' : '') + '</div>' +
      '<button type="button" data-modal-close class="shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200" aria-label="' +
      esc(t('common.close')) + '">' + icon('x', { size: 20 }) + '</button></header>' +
      '<div class="max-h-[70vh] overflow-y-auto px-5 py-5" data-modal-body>' + (opts.body || '') + '</div>' +
      (opts.footer
        ? '<footer class="flex items-center justify-end gap-2 border-t border-themed px-5 py-3" data-modal-footer>' +
          opts.footer + '</footer>'
        : '') +
      '</div></div></div>'
    );
  }
  function openModal(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.remove('hidden');
  }
  function closeModal(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // ---- AuthShell — layout em branco de login / registro ----
  function authShell(title, subtitle, inner, footer) {
    return (
      '<div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-brand-50 via-white to-brand-100 px-4 py-10 dark:from-gray-900 dark:via-gray-dark dark:to-gray-900">' +
      '<div class="pointer-events-none absolute inset-0 overflow-hidden">' +
      '<div class="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand-200/40 blur-3xl dark:bg-brand-500/10"></div>' +
      '<div class="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-warning-100/60 blur-3xl dark:bg-brand-700/10"></div></div>' +
      '<div class="relative w-full max-w-md"><div class="mb-6 flex flex-col items-center">' +
      '<a href="index.html" class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-theme-md">' +
      icon('heart', { size: 26 }) + '</a>' +
      '<h1 class="mt-5 text-title-sm font-bold text-heading">' + title + '</h1>' +
      '<p class="mt-2 text-center text-sm text-muted">' + subtitle + '</p></div>' +
      '<div class="surface-card rounded-2xl border p-6 shadow-theme-md md:p-8">' + inner + '</div>' +
      (footer ? '<p class="mt-6 text-center text-sm text-muted">' + footer + '</p>' : '') +
      '<p class="mt-6 text-center text-xs text-muted"><a href="index.html" class="hover:text-brand-500">← ' +
      t('brand') + '</a></p></div></div>'
    );
  }

  // ---- ApexCharts — porta o React ApexChart (mesmos padrões de tema) ----
  function chart(el, o) {
    if (typeof global.ApexCharts === 'undefined' || !el) return null;
    const dark = UIState.get().darkMode;
    const fg = dark ? '#98a2b3' : '#667085';
    const grid = dark ? '#1f2937' : '#e4e7ec';
    const options = o.options || {};
    const merged = {
      chart: {
        type: o.type,
        height: o.height || 300,
        width: o.width || '100%',
        fontFamily: 'Outfit, sans-serif',
        foreColor: fg,
        toolbar: { show: false },
        zoom: { enabled: false },
        ...options.chart,
      },
      series: o.series,
      colors: options.colors || ['#465fff', '#12b76a', '#f79009', '#f04438', '#0ba5ec'],
      grid: { borderColor: grid, strokeDashArray: 4, ...options.grid },
      tooltip: { theme: dark ? 'dark' : 'light', ...options.tooltip },
      legend: { labels: { colors: fg }, ...options.legend },
      dataLabels: { enabled: false, ...options.dataLabels },
      stroke: { curve: 'smooth', width: 2, ...options.stroke },
      ...options,
    };
    delete merged.type;
    const instance = new global.ApexCharts(el, merged);
    instance.render();
    return instance;
  }

  // ============================================================
  // Componentes de domínio (cf)
  // ============================================================

  /** Tempo relativo com plural correto em qualquer idioma. */
  function timeAgo(iso, className) {
    const parts = F.relativeParts(iso, now());
    const text = parts.count === 0 ? t('time.justNow') : t(parts.key, { count: parts.count });
    return '<span class="' + (className || '') + '">' + esc(text) + '</span>';
  }

  /**
   * Barra de meta. **Nada aqui é lido da campanha**: arrecadado, apoiadores e
   * percentual saem da soma dos apoios confirmados, e o prazo sai de `deadlineAt`.
   */
  function goalBar(campaign, pledges, opts) {
    opts = opts || {};
    const clock = opts.now != null ? opts.now : now();
    const raised = Query.raisedOf(pledges, campaign.id);
    const percent = Query.progressOf(raised, campaign.goal);
    const width = Query.barWidth(raised, campaign.goal);
    const backers = Query.backerCountOf(pledges, campaign.id);
    const live = Query.isLive(campaign, clock);
    const days = Query.daysLeftOf(campaign.deadlineAt, clock);
    const hours = Query.hoursLeftOf(campaign.deadlineAt, clock);
    const outcome = Query.outcomeOf(campaign, raised, clock);
    const reached = raised >= campaign.goal;

    const barColor = reached ? 'bg-success-500' : outcome === 'falhou' ? 'bg-error-400' : 'bg-brand-500';

    // Rascunho e análise ainda não têm prazo correndo: mostram a própria situação.
    const state = Query.effectiveStatus(campaign, clock);
    const deadlineLabel =
      state === 'no-ar'
        ? days <= 1
          ? hours <= 24 && hours > 0
            ? t('campaign.hoursLeft', { count: hours })
            : t('campaign.lastDay')
          : t('campaign.daysLeft', { count: days })
        : state === 'encerrada'
          ? t('campaign.ended')
          : t('status.' + state);

    if (opts.compact) {
      return (
        '<div class="min-w-0">' +
        '<div class="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">' +
        '<div class="h-full rounded-full transition-all ' + barColor + '" style="width:' + width + '%"></div></div>' +
        '<div class="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">' +
        '<span class="text-sm font-bold text-heading">' + fmtMoney(raised) + '</span>' +
        '<span class="text-xs text-muted">' + t('campaign.raisedOfGoal', { goal: fmtMoney(campaign.goal) }) + '</span>' +
        '<span class="ml-auto text-xs font-semibold ' + (reached ? 'text-success-600' : 'text-brand-500') + '">' +
        Math.round(percent) + '%</span></div>' +
        '<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">' +
        '<span class="inline-flex items-center gap-1">' + icon('users', { size: 13 }) +
        t('campaign.backers', { count: backers }) + '</span>' +
        '<span class="inline-flex items-center gap-1">' + icon('clock', { size: 13 }) + deadlineLabel + '</span>' +
        '</div></div>'
      );
    }

    return (
      '<div class="min-w-0">' +
      '<div class="flex flex-wrap items-end justify-between gap-2">' +
      '<div class="min-w-0"><p class="text-title-sm font-bold text-heading">' + fmtMoney(raised) + '</p>' +
      '<p class="mt-0.5 text-sm text-muted">' + t('campaign.raisedOfGoal', { goal: fmtMoney(campaign.goal) }) + '</p></div>' +
      '<span class="shrink-0 rounded-full px-3 py-1 text-sm font-bold ' +
      (reached
        ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
        : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400') +
      '">' + Math.round(percent) + '%</span></div>' +
      '<div class="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">' +
      '<div class="h-full rounded-full transition-all duration-500 ' + barColor + '" style="width:' + width + '%"></div></div>' +
      '<dl class="mt-4 grid grid-cols-2 gap-3">' +
      '<div class="min-w-0 rounded-xl border border-themed p-3"><dt class="text-xs text-muted">' +
      t('campaign.backersLabel') + '</dt><dd class="mt-0.5 text-lg font-bold text-heading">' + fmtNumber(backers) + '</dd></div>' +
      '<div class="min-w-0 rounded-xl border border-themed p-3"><dt class="text-xs text-muted">' +
      t('campaign.daysLeftLabel') + '</dt><dd class="mt-0.5 text-lg font-bold text-heading">' +
      (live ? fmtNumber(days) : '—') + '</dd></div>' +
      '<div class="col-span-2 min-w-0 rounded-xl border border-themed p-3"><dt class="text-xs text-muted">' +
      t('campaign.goal') + '</dt><dd class="mt-0.5 truncate text-lg font-bold text-heading">' +
      fmtMoney(campaign.goal) + '</dd></div></dl>' +
      '<div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">' +
      '<span class="inline-flex items-center gap-1.5 text-muted">' + icon('clock', { size: 15 }) + deadlineLabel + '</span>' +
      '<span class="inline-flex items-center gap-1.5 font-medium ' + (reached ? 'text-success-600' : 'text-brand-500') + '">' +
      icon(reached ? 'check-circle' : 'target', { size: 15 }) +
      (reached
        ? t('campaign.goalReached')
        : t('campaign.missing', { amount: fmtMoney(Query.missingToGoal(raised, campaign.goal)) })) +
      '</span></div></div>'
    );
  }

  // campaignCard(campaign, pledges, opts) — opts: { trending, featured, now }
  function campaignCard(campaign, pledges, opts) {
    opts = opts || {};
    const clock = opts.now != null ? opts.now : now();
    const featured = !!opts.featured;
    const category = Query.categoryById(Data.CATEGORIES, campaign.categoryId);
    const raised = Query.raisedOf(pledges, campaign.id);
    const live = Query.isLive(campaign, clock);
    const outcome = Query.outcomeOf(campaign, raised, clock);
    const almost = Query.isAlmostThere(campaign, pledges, clock);
    const reached = raised >= campaign.goal;
    const hot = opts.trending || Query.trendingScore(campaign, pledges, clock) > 0;

    const flags =
      (live && hot && !almost
        ? '<span class="inline-flex items-center gap-1 rounded-full bg-warning-500 px-2.5 py-1 text-xs font-semibold text-white shadow-theme-sm">' +
          icon('flame', { size: 12, strokeWidth: 2.2 }) + t('campaign.trending') + '</span>'
        : '') +
      (live && almost && !reached
        ? '<span class="inline-flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-1 text-xs font-semibold text-white shadow-theme-sm">' +
          icon('target', { size: 12, strokeWidth: 2.2 }) + t('campaign.almostThere') + '</span>'
        : '') +
      (reached
        ? '<span class="inline-flex items-center gap-1 rounded-full bg-success-500 px-2.5 py-1 text-xs font-semibold text-white shadow-theme-sm">' +
          icon('check-circle', { size: 12, strokeWidth: 2.2 }) + t('campaign.goalReached') + '</span>'
        : '');

    const href = 'campanha.html?slug=' + encodeURIComponent(campaign.slug);

    return (
      '<article class="surface-card group flex min-w-0 flex-col overflow-hidden rounded-2xl border shadow-theme-xs transition hover:shadow-theme-md' +
      (featured ? ' lg:flex-row' : '') + '">' +
      '<a href="' + href + '" class="relative block shrink-0 overflow-hidden' + (featured ? ' lg:w-1/2' : '') + '">' +
      '<img src="' + esc(Data.cfImage(campaign.coverSeed, featured ? 1200 : 720, featured ? 800 : 460)) +
      '" alt="' + esc(campaign.title) + '" loading="lazy" class="w-full object-cover transition duration-500 group-hover:scale-[1.03] ' +
      (featured ? 'aspect-[16/10] lg:h-full' : 'aspect-[16/10]') + '"/>' +
      '<div class="absolute top-3 left-3 flex flex-wrap gap-2">' + flags + '</div></a>' +
      '<div class="flex min-w-0 flex-1 flex-col p-5' + (featured ? ' lg:p-7' : '') + '">' +
      '<div class="flex flex-wrap items-center gap-2">' +
      (category
        ? '<a href="categoria.html?slug=' + encodeURIComponent(category.slug) +
          '" class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium" style="background-color:' +
          category.color + '1a;color:' + category.color + '">' + icon(category.icon, { size: 12 }) +
          esc(category.name) + '</a>'
        : '') +
      (outcome ? outcomePill(outcome) : modelPill(campaign.model)) +
      (!live && !outcome ? campaignStatusPill(campaign.status) : '') +
      '</div>' +
      '<h3 class="mt-3 min-w-0 font-bold text-heading ' + (featured ? 'text-title-sm' : 'text-lg') + '">' +
      '<a href="' + href + '" class="transition hover:text-brand-500">' + esc(campaign.title) + '</a></h3>' +
      '<p class="mt-2 min-w-0 text-sm leading-relaxed text-muted' + (featured ? '' : ' line-clamp-2') + '">' +
      esc(campaign.tagline) + '</p>' +
      '<div class="mt-4 pt-1">' + goalBar(campaign, pledges, { compact: !featured, now: clock }) + '</div>' +
      (featured
        ? '<div class="mt-6 flex flex-wrap gap-3">' +
          '<a href="' + (live ? 'apoiar.html?slug=' + encodeURIComponent(campaign.slug) : href) +
          '" class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600">' +
          icon('heart', { size: 16 }) + (live ? t('campaign.backNow') : t('campaign.viewCampaign')) + '</a>' +
          '<a href="' + href +
          '" class="inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">' +
          t('detail.story') + icon('arrow-right', { size: 16 }) + '</a></div>'
        : '') +
      '</div></article>'
    );
  }

  function categoryCard(category, campaigns, pledges) {
    const stats = Query.categoryStats(campaigns, pledges, category.id);
    return (
      '<a href="categoria.html?slug=' + encodeURIComponent(category.slug) +
      '" class="surface-card group flex min-w-0 flex-col rounded-2xl border p-5 transition hover:shadow-theme-md">' +
      '<span class="flex h-12 w-12 items-center justify-center rounded-xl" style="background-color:' +
      category.color + '1a;color:' + category.color + '">' + icon(category.icon, { size: 22 }) + '</span>' +
      '<h3 class="mt-4 min-w-0 truncate font-semibold text-heading transition group-hover:text-brand-500">' +
      esc(category.name) + '</h3>' +
      '<p class="mt-1 text-xs text-muted">' + t('category.statCampaigns', { count: stats.campaigns }) + '</p>' +
      '<p class="mt-3 truncate text-sm font-bold text-heading">' + fmtMoney(stats.raised) + '</p>' +
      '<p class="text-xs text-muted">' + t('category.statRaised') + '</p></a>'
    );
  }

  /**
   * Cartão de uma faixa de apoio. Faixa esgotada aparece riscada e não pode ser
   * escolhida — o restante sai de `stock` menos os apoios que seguram a vaga
   * (`claimedOf`), nunca do `claimed` gravado no objeto.
   */
  // rewardCard(reward, pledges, opts) — opts: { selected, selectable, disabled }
  function rewardCard(reward, pledges, opts) {
    opts = opts || {};
    const soldOut = Query.isSoldOut(reward, pledges);
    const low = Query.isLowStock(reward, pledges);
    const remaining = Query.remainingOf(reward, pledges);
    const claimed = Query.claimedOf(reward, pledges);
    const selected = !!opts.selected;
    const blocked = soldOut || !!opts.disabled;

    const border = selected
      ? 'border-brand-500 ring-2 ring-brand-500/20'
      : soldOut
        ? 'border-themed opacity-70'
        : 'border-themed hover:border-brand-300';

    const items = reward.items.length
      ? '<p class="mt-4 text-xs font-semibold tracking-wider text-muted uppercase">' + t('campaign.includes') + '</p>' +
        '<ul class="mt-2 space-y-1.5">' +
        reward.items
          .map(
            (item) =>
              '<li class="flex min-w-0 gap-2 text-sm text-body">' +
              icon('check', { size: 15, className: 'mt-0.5 shrink-0 text-success-500' }) +
              '<span class="min-w-0">' + esc(item) + '</span></li>'
          )
          .join('') +
        '</ul>'
      : '';

    const stockLine =
      remaining === null
        ? t('campaign.unlimited')
        : '<span class="' +
          (soldOut ? 'font-semibold text-error-500' : low ? 'font-semibold text-warning-600' : '') + '">' +
          t('campaign.remaining', { count: remaining, total: reward.stock }) + '</span>';

    const action = opts.selectable
      ? '<button type="button" data-reward="' + reward.id + '"' + (blocked ? ' disabled' : '') +
        ' class="focus-ring mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium transition ' +
        (selected
          ? 'bg-brand-500 text-white'
          : blocked
            ? 'cursor-not-allowed border border-themed text-muted opacity-60'
            : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800') +
        '">' + (selected ? icon('check', { size: 16 }) : '') +
        (soldOut ? t('campaign.soldOut') : selected ? t('back.selected') : t('back.select')) + '</button>'
      : '';

    return (
      '<div class="surface-card min-w-0 rounded-2xl border p-5 transition ' + border + '">' +
      '<div class="flex flex-wrap items-start justify-between gap-2">' +
      '<p class="text-lg font-bold text-brand-500">' + fmtMoney(reward.minAmount) + '</p>' +
      '<div class="flex flex-wrap items-center gap-1.5">' +
      '<span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ' +
      (reward.physical
        ? 'bg-blue-light-50 text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500'
        : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300') +
      '">' + icon(reward.physical ? 'truck' : 'zap', { size: 11 }) +
      (reward.physical ? t('campaign.physical') : t('campaign.digital')) + '</span>' +
      (soldOut
        ? '<span class="inline-flex items-center gap-1 rounded-full bg-error-50 px-2 py-0.5 text-[11px] font-semibold text-error-600 dark:bg-error-500/15 dark:text-error-500">' +
          icon('x', { size: 11, strokeWidth: 2.4 }) + t('campaign.soldOut') + '</span>'
        : '') +
      '</div></div>' +
      '<h4 class="mt-2 min-w-0 font-semibold text-heading' + (soldOut ? ' line-through decoration-error-400' : '') + '">' +
      esc(reward.title) + '</h4>' +
      '<p class="mt-1.5 min-w-0 text-sm leading-relaxed text-muted' + (soldOut ? ' line-through decoration-gray-400' : '') + '">' +
      esc(reward.description) + '</p>' +
      items +
      '<div class="mt-4 flex flex-col items-start gap-1.5 border-t border-themed pt-3 text-xs text-muted">' +
      '<p class="inline-flex items-center gap-1.5">' + icon('calendar', { size: 13 }) +
      t('campaign.delivery', { date: fmtMonthYear(reward.deliveryAt) }) + '</p>' +
      '<p class="inline-flex items-center gap-1.5">' + icon('package', { size: 13 }) + stockLine + '</p>' +
      (claimed > 0
        ? '<p class="inline-flex items-center gap-1.5">' + icon('users', { size: 13 }) +
          t('campaign.claimed', { count: claimed }) + '</p>'
        : '') +
      '</div>' + action + '</div>'
    );
  }

  // updateCard(update, opts) — opts: { campaign, withLink }
  function updateCard(update, opts) {
    opts = opts || {};
    const scheduled = update.scheduledAt !== null && new Date(update.scheduledAt).getTime() > now();
    return (
      '<article class="surface-card flex min-w-0 flex-col rounded-2xl border p-5">' +
      '<div class="flex flex-wrap items-center gap-2 text-xs">' +
      '<span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ' +
      (update.publicPost
        ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
        : 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500') +
      '">' + icon(update.publicPost ? 'globe' : 'lock', { size: 11 }) +
      (update.publicPost ? t('detail.publicUpdate') : t('detail.supportersOnly')) + '</span>' +
      (scheduled
        ? '<span class="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">' +
          icon('clock', { size: 11 }) + t('updatesAdmin.scheduledFor', { date: fmtDate(update.at) }) + '</span>'
        : timeAgo(update.at, 'text-muted')) +
      '</div>' +
      '<h3 class="mt-3 min-w-0 text-base font-semibold text-heading">' + esc(update.title) + '</h3>' +
      '<p class="mt-2 min-w-0 text-sm leading-relaxed text-muted">' + esc(update.body) + '</p>' +
      (opts.withLink && opts.campaign
        ? '<a href="campanha.html?slug=' + encodeURIComponent(opts.campaign.slug) +
          '" class="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-500 transition hover:text-brand-600">' +
          esc(opts.campaign.title) + icon('arrow-right', { size: 15 }) + '</a>'
        : '') +
      '</article>'
    );
  }

  /** Linha de apoiador recente. O anônimo some do público, mas não do criador. */
  function backerRow(pledge, backers, campaigns, reveal) {
    const anonLabel = t('campaign.anonymous');
    const name = Query.backerLabel(pledge, backers, !!reveal, anonLabel);
    const hidden = pledge.anonymous && !reveal;
    const reward = Query.rewardById(campaigns, pledge.rewardId);
    const backer = backers.find((b) => b.id === pledge.backerId);

    return (
      '<li class="flex min-w-0 items-center gap-3 py-3">' +
      (hidden
        ? '<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-gray-800">' +
          icon('user', { size: 20 }) + '</span>'
        : avatar({ src: backer && backer.avatar, name: name }, 'md')) +
      '<div class="min-w-0 flex-1">' +
      '<p class="flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-medium text-heading">' +
      '<span class="truncate">' + esc(name) + '</span>' +
      (pledge.anonymous && reveal
        ? '<span class="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">' +
          t('backersAdmin.anonymousTag') + '</span>'
        : '') +
      '</p>' +
      '<p class="mt-0.5 truncate text-xs text-muted">' + esc(reward ? reward.title : t('campaign.noReward')) + '</p>' +
      '</div>' +
      '<div class="shrink-0 text-right">' +
      '<p class="text-sm font-semibold text-heading">' + fmtMoney(pledge.amount) + '</p>' +
      timeAgo(pledge.at, 'text-xs text-muted') +
      '</div></li>'
    );
  }

  /**
   * História da campanha a partir dos blocos. É o MESMO componente usado na
   * página pública e na prévia do editor — o que se vê é o que sai.
   */
  function campaignBody(blocks, compact) {
    const text = compact ? 'text-sm leading-relaxed' : 'text-base leading-relaxed';
    const inner = blocks
      .map((block, i) => {
        switch (block.type) {
          case 'heading':
            return (
              '<h2 class="min-w-0 pt-1 font-bold text-heading ' + (compact ? 'text-lg' : 'text-xl sm:text-2xl') + '">' +
              esc(block.text) + '</h2>'
            );
          case 'quote':
            return (
              '<blockquote class="min-w-0 border-l-4 border-brand-500 py-1 pl-5 text-heading italic ' +
              (compact ? 'text-sm' : 'text-lg leading-relaxed') + '">' + esc(block.text) + '</blockquote>'
            );
          case 'list':
            return (
              '<ul class="space-y-2 pl-5">' +
              (block.items || [])
                .map((item) => '<li class="min-w-0 list-disc text-body marker:text-brand-500 ' + text + '">' + esc(item) + '</li>')
                .join('') +
              '</ul>'
            );
          case 'image':
            return (
              '<figure class="overflow-hidden rounded-xl border border-themed">' +
              '<img src="' + esc(Data.cfImage(block.seed || 'bloco-' + i, 1200, 700)) + '" alt="' +
              esc(block.caption || '') + '" loading="lazy" class="aspect-[12/7] w-full object-cover"/>' +
              (block.caption
                ? '<figcaption class="border-t border-themed px-4 py-2 text-xs text-muted">' + esc(block.caption) + '</figcaption>'
                : '') +
              '</figure>'
            );
          case 'video':
            return (
              '<figure class="overflow-hidden rounded-xl border border-themed"><div class="relative">' +
              '<img src="' + esc(Data.cfImage(block.seed || 'video-' + i, 1200, 700)) + '" alt="' +
              esc(block.caption || '') + '" loading="lazy" class="aspect-[12/7] w-full object-cover"/>' +
              '<span class="absolute inset-0 flex items-center justify-center bg-gray-900/35">' +
              '<span class="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-brand-600 shadow-theme-lg">' +
              icon('video', { size: 24 }) + '</span></span></div>' +
              (block.caption
                ? '<figcaption class="border-t border-themed px-4 py-2 text-xs text-muted">' + esc(block.caption) + '</figcaption>'
                : '') +
              '</figure>'
            );
          default:
            return '<p class="min-w-0 text-body ' + text + '">' + esc(block.text) + '</p>';
        }
      })
      .join('');
    return '<div class="' + (compact ? 'space-y-4' : 'space-y-6') + '">' + inner + '</div>';
  }

  const OUTCOME_TONE = {
    sucesso: {
      wrap: 'border-success-200 bg-success-50 dark:border-success-500/30 dark:bg-success-500/10',
      color: 'text-success-700 dark:text-success-500',
      icon: 'check-circle',
    },
    parcial: {
      wrap: 'border-warning-200 bg-warning-50 dark:border-warning-500/30 dark:bg-warning-500/10',
      color: 'text-warning-700 dark:text-warning-500',
      icon: 'hourglass',
    },
    falhou: {
      wrap: 'border-error-200 bg-error-50 dark:border-error-500/30 dark:bg-error-500/10',
      color: 'text-error-700 dark:text-error-500',
      icon: 'alert-triangle',
    },
  };

  /**
   * Diz, em uma frase, o que aconteceu quando o prazo acabou. O resultado sai do
   * modelo: tudo ou nada abaixo da meta não arrecadou; flexível fica com o valor.
   */
  function outcomeNotice(campaign, pledges, clock) {
    if (clock == null) clock = now();
    const raised = Query.raisedOf(pledges, campaign.id);
    const outcome = Query.outcomeOf(campaign, raised, clock);
    if (!outcome) return '';
    const tone = OUTCOME_TONE[outcome];
    return (
      '<div class="flex gap-3 rounded-xl border p-4 ' + tone.wrap + '">' +
      icon(tone.icon, { size: 20, className: 'mt-0.5 shrink-0 ' + tone.color }) +
      '<div class="min-w-0"><p class="text-sm font-semibold ' + tone.color + '">' +
      t('outcome.' + outcome) + ' · ' + t('model.' + campaign.model) + '</p>' +
      '<p class="mt-1 text-sm leading-relaxed text-body">' +
      t('outcomeDesc.' + outcome, { amount: fmtMoney(raised) }) + '</p></div></div>'
    );
  }

  const EXPENSE_COLORS = {
    producao: '#465fff',
    material: '#12b76a',
    logistica: '#f79009',
    equipe: '#0ba5ec',
    taxas: '#f04438',
    comunicacao: '#7592ff',
  };

  /** Soma das despesas por rubrica, com a fatia de cada uma sobre o total gasto. */
  function expenseBars(groups) {
    return (
      '<ul class="space-y-4">' +
      groups
        .map((group) => {
          const color = EXPENSE_COLORS[group.category] || '#98a2b3';
          return (
            '<li class="min-w-0">' +
            '<div class="flex flex-wrap items-baseline justify-between gap-2">' +
            '<span class="inline-flex min-w-0 items-center gap-2 text-sm font-medium text-heading">' +
            '<span class="h-2.5 w-2.5 shrink-0 rounded-full" style="background-color:' + color + '"></span>' +
            '<span class="truncate">' + t('expenseCategory.' + group.category) + '</span></span>' +
            '<span class="text-sm font-semibold text-heading">' + fmtMoney(group.amount) + '</span></div>' +
            '<div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">' +
            '<div class="h-full rounded-full" style="width:' + group.share + '%;background-color:' + color + '"></div></div>' +
            '<p class="mt-1 text-xs text-muted">' +
            t('accountability.shareOfSpent', { percent: group.share.toFixed(1) }) + ' · ' +
            t('accountability.entries', { count: group.count }) + '</p></li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }

  // campaignPicker(campaigns, value, opts) — opts: { label, allowAll, name }
  function campaignPicker(campaigns, value, opts) {
    opts = opts || {};
    const options = (opts.allowAll ? [{ value: 0, label: t('backersAdmin.allCampaigns') }] : []).concat(
      campaigns.map((c) => ({ value: c.id, label: c.title }))
    );
    return (
      '<label class="flex min-w-0 items-center gap-2 text-sm text-muted">' +
      '<span class="whitespace-nowrap">' + (opts.label || t('dashboard.pick')) + '</span>' +
      '<select data-picker="' + (opts.name || 'campaign') +
      '" class="focus-ring min-w-0 max-w-full flex-1 rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body">' +
      options
        .map(
          (o) =>
            '<option value="' + o.value + '"' + (String(o.value) === String(value == null ? 0 : value) ? ' selected' : '') +
            '>' + esc(o.label) + '</option>'
        )
        .join('') +
      '</select></label>'
    );
  }

  // ---- BlockEditor — porta o React BlockEditor ----
  const BLOCK_TYPES = [
    { type: 'paragraph', icon: 'file-text' },
    { type: 'heading', icon: 'list' },
    { type: 'list', icon: 'list' },
    { type: 'quote', icon: 'quote' },
    { type: 'image', icon: 'image' },
    { type: 'video', icon: 'video' },
  ];

  /** Bloco vazio do tipo pedido, já com os campos que aquele tipo usa. */
  function emptyBlock(type) {
    switch (type) {
      case 'list':
        return { type: type, items: [''] };
      case 'image':
      case 'video':
        return { type: type, seed: 'novo-bloco', caption: '' };
      default:
        return { type: type, text: '' };
    }
  }

  /**
   * mountBlockEditor(container, opts) — opts: { blocks, onChange(blocks) }
   * Editor da história em blocos: tipo, conteúdo e ordem de cada bloco.
   */
  function mountBlockEditor(container, opts) {
    const control =
      'focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body placeholder:text-muted';
    let blocks = opts.blocks.map((b) => ({ ...b, items: b.items ? b.items.slice() : undefined }));

    function commit() {
      opts.onChange(blocks.map((b) => ({ ...b, items: b.items ? b.items.slice() : undefined })));
    }

    function render() {
      const rows = blocks
        .map((block, index) => {
          const typeSelect =
            '<select data-block-type="' + index +
            '" class="focus-ring h-8 rounded-lg border border-themed bg-transparent px-2 text-xs font-medium text-body">' +
            BLOCK_TYPES.map(
              (tp) =>
                '<option value="' + tp.type + '"' + (tp.type === block.type ? ' selected' : '') + '>' +
                t('blocks.' + tp.type) + '</option>'
            ).join('') +
            '</select>';

          const controls =
            '<div class="flex items-center gap-1">' +
            '<button type="button" data-block-move="' + index + '" data-dir="-1"' + (index === 0 ? ' disabled' : '') +
            ' class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-heading disabled:opacity-30" aria-label="' +
            esc(t('editor.moveUp')) + '">' + icon('arrow-up', { size: 15 }) + '</button>' +
            '<button type="button" data-block-move="' + index + '" data-dir="1"' +
            (index === blocks.length - 1 ? ' disabled' : '') +
            ' class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-heading disabled:opacity-30" aria-label="' +
            esc(t('editor.moveDown')) + '">' + icon('arrow-down', { size: 15 }) + '</button>' +
            '<button type="button" data-block-remove="' + index +
            '" class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-error-500" aria-label="' +
            esc(t('common.remove')) + '">' + icon('trash', { size: 15 }) + '</button></div>';

          let body;
          if (block.type === 'list') {
            body =
              '<div class="space-y-2">' +
              (block.items || [])
                .map(
                  (item, j) =>
                    '<div class="flex gap-2"><input data-block-item="' + index + '" data-item="' + j + '" value="' +
                    esc(item) + '" class="' + control + '" placeholder="' + esc(t('editor.listItem')) + '"/>' +
                    '<button type="button" data-block-item-remove="' + index + '" data-item="' + j +
                    '" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500" aria-label="' +
                    esc(t('common.remove')) + '">' + icon('x', { size: 15 }) + '</button></div>'
                )
                .join('') +
              '<button type="button" data-block-item-add="' + index +
              '" class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body">' +
              icon('plus', { size: 13 }) + t('editor.addListItem') + '</button></div>';
          } else if (block.type === 'image' || block.type === 'video') {
            body =
              '<div class="grid gap-2 sm:grid-cols-2">' +
              '<label class="min-w-0 space-y-1"><span class="text-xs text-muted">' + t('editor.imageSeed') + '</span>' +
              '<input data-block-seed="' + index + '" value="' + esc(block.seed || '') + '" class="' + control +
              '" placeholder="horta-canteiros"/></label>' +
              '<label class="min-w-0 space-y-1"><span class="text-xs text-muted">' + t('editor.caption') + '</span>' +
              '<input data-block-caption="' + index + '" value="' + esc(block.caption || '') + '" class="' + control +
              '" placeholder="' + esc(t('editor.placeholderCaption')) + '"/></label></div>';
          } else if (block.type === 'heading') {
            body =
              '<input data-block-text="' + index + '" value="' + esc(block.text || '') + '" class="' + control +
              ' font-semibold" placeholder="' + esc(t('editor.placeholderHeading')) + '"/>';
          } else {
            body =
              '<textarea data-block-text="' + index + '" rows="' + (block.type === 'quote' ? 2 : 4) + '" class="' +
              control + '" placeholder="' +
              esc(block.type === 'quote' ? t('editor.placeholderQuote') : t('editor.placeholderParagraph')) + '">' +
              esc(block.text || '') + '</textarea>';
          }

          return (
            '<div class="rounded-xl border border-themed p-4">' +
            '<div class="mb-3 flex flex-wrap items-center justify-between gap-2">' + typeSelect + controls + '</div>' +
            body + '</div>'
          );
        })
        .join('');

      container.innerHTML =
        '<div class="space-y-4">' + rows +
        '<div class="flex flex-wrap gap-2 border-t border-themed pt-4">' +
        '<span class="self-center text-xs tracking-wider text-muted uppercase">' + t('editor.addBlock') + '</span>' +
        BLOCK_TYPES.map(
          (tp) =>
            '<button type="button" data-block-add="' + tp.type +
            '" class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">' +
            icon(tp.icon, { size: 14 }) + t('blocks.' + tp.type) + '</button>'
        ).join('') +
        '</div></div>';
    }

    container.addEventListener('click', (e) => {
      const move = e.target.closest('[data-block-move]');
      if (move) {
        const index = Number(move.getAttribute('data-block-move'));
        const target = index + Number(move.getAttribute('data-dir'));
        if (target < 0 || target >= blocks.length) return;
        const tmp = blocks[index];
        blocks[index] = blocks[target];
        blocks[target] = tmp;
        render();
        commit();
        return;
      }
      const remove = e.target.closest('[data-block-remove]');
      if (remove) {
        blocks.splice(Number(remove.getAttribute('data-block-remove')), 1);
        render();
        commit();
        return;
      }
      const add = e.target.closest('[data-block-add]');
      if (add) {
        blocks.push(emptyBlock(add.getAttribute('data-block-add')));
        render();
        commit();
        return;
      }
      const itemAdd = e.target.closest('[data-block-item-add]');
      if (itemAdd) {
        const index = Number(itemAdd.getAttribute('data-block-item-add'));
        blocks[index].items = (blocks[index].items || []).concat(['']);
        render();
        commit();
        return;
      }
      const itemRemove = e.target.closest('[data-block-item-remove]');
      if (itemRemove) {
        const index = Number(itemRemove.getAttribute('data-block-item-remove'));
        const j = Number(itemRemove.getAttribute('data-item'));
        blocks[index].items = (blocks[index].items || []).filter((_, k) => k !== j);
        render();
        commit();
      }
    });

    container.addEventListener('change', (e) => {
      const typeSel = e.target.closest('[data-block-type]');
      if (typeSel) {
        const index = Number(typeSel.getAttribute('data-block-type'));
        blocks[index] = emptyBlock(typeSel.value);
        render();
        commit();
      }
    });

    container.addEventListener('input', (e) => {
      const el = e.target;
      const text = el.closest('[data-block-text]');
      if (text) {
        blocks[Number(text.getAttribute('data-block-text'))].text = el.value;
        commit();
        return;
      }
      const seed = el.closest('[data-block-seed]');
      if (seed) {
        blocks[Number(seed.getAttribute('data-block-seed'))].seed = el.value;
        commit();
        return;
      }
      const caption = el.closest('[data-block-caption]');
      if (caption) {
        blocks[Number(caption.getAttribute('data-block-caption'))].caption = el.value;
        commit();
        return;
      }
      const item = el.closest('[data-block-item]');
      if (item) {
        const index = Number(item.getAttribute('data-block-item'));
        const j = Number(item.getAttribute('data-item'));
        blocks[index].items[j] = el.value;
        commit();
      }
    });

    render();
    return {
      setBlocks(next) {
        blocks = next.map((b) => ({ ...b, items: b.items ? b.items.slice() : undefined }));
        render();
      },
    };
  }

  /** Copia um texto para a área de transferência (com fallback). */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
      return;
    }
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    try {
      document.execCommand('copy');
    } catch (_) {}
    document.body.removeChild(el);
  }

  /** Exporta linhas para CSV de verdade: Blob, separador `;` e BOM para o Excel. */
  function downloadCsv(filename, rows) {
    const csv = rows
      .map((line) => line.map((cell) => '"' + String(cell == null ? '' : cell).replace(/"/g, '""') + '"').join(';'))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // ============================================================
  // Chrome público: navbar + rodapé
  // ============================================================
  const PUBLIC_LINKS = [
    { href: 'index.html', key: 'nav.home' },
    { href: 'campanhas.html', key: 'nav.discover' },
    { href: 'como-funciona.html', key: 'nav.howItWorks' },
  ];

  function currentPage() {
    return window.location.pathname.split('/').pop() || 'index.html';
  }

  function renderPublicNavbar() {
    const dark = UIState.get().darkMode;
    const isAuth = Auth.isAuthenticated();
    const here = currentPage();

    const linkCls = (active) =>
      'rounded-lg px-3 py-2 text-sm font-medium transition ' +
      (active ? 'text-brand-600 dark:text-brand-400' : 'text-body hover:text-heading');

    const links = PUBLIC_LINKS.map(
      (l) => '<a href="' + l.href + '" class="' + linkCls(here === l.href) + '">' + t(l.key) + '</a>'
    ).join('');
    const mobileLinks = PUBLIC_LINKS.map(
      (l) =>
        '<a href="' + l.href +
        '" class="rounded-lg px-3 py-2.5 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">' +
        t(l.key) + '</a>'
    ).join('');

    const account = isAuth
      ? '<a href="app.html" class="hidden h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">' +
        t('nav.dashboard') + '</a>'
      : '<a href="login.html" class="hidden h-10 items-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 sm:flex dark:hover:bg-gray-800">' +
        t('nav.login') + '</a>' +
        '<a href="registro.html" class="hidden h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">' +
        icon('rocket', { size: 16 }) + t('nav.startCampaign') + '</a>';

    return (
      '<div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">' +
      '<a href="index.html" class="flex min-w-0 items-center gap-2.5">' +
      '<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-theme-md">' +
      icon('heart', { size: 18 }) + '</span>' +
      '<span class="truncate text-lg font-bold text-heading">' + t('brand') + '</span></a>' +
      '<nav class="ml-6 hidden items-center gap-1 lg:flex">' + links + '</nav>' +
      '<div class="ml-auto flex items-center gap-1 sm:gap-2">' +
      '<a href="campanhas.html" aria-label="' + esc(t('common.search')) +
      '" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-body transition hover:bg-gray-50 lg:hidden dark:hover:bg-gray-800">' +
      icon('search', { size: 18 }) + '</a>' +
      '<button type="button" data-action="toggle-dark" aria-label="' + esc(t('common.theme')) +
      '" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">' +
      icon(dark ? 'sun' : 'moon', { size: 18 }) + '</button>' +
      langDropdown('tx-lang') +
      account +
      '<button type="button" data-action="toggle-mobile-menu" class="flex h-10 w-10 items-center justify-center rounded-lg text-body lg:hidden" aria-label="Menu">' +
      icon('menu', { size: 22 }) + '</button>' +
      '</div></div>' +
      '<div id="tx-mobile-menu" class="surface-card hidden border-t border-themed lg:hidden">' +
      '<nav class="flex flex-col gap-1 px-4 py-4 sm:px-6">' + mobileLinks +
      '<div class="mt-2 flex flex-col gap-2 border-t border-themed pt-3">' +
      (isAuth
        ? '<a href="app.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">' +
          t('nav.dashboard') + '</a>'
        : '<a href="login.html" class="flex h-11 items-center justify-center rounded-lg border border-themed text-sm font-medium text-body">' +
          t('nav.login') + '</a>' +
          '<a href="registro.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">' +
          t('nav.startCampaign') + '</a>') +
      '</div></nav></div>'
    );
  }

  function renderPublicFooter() {
    const year = new Date().getFullYear();
    const categories = Data.CATEGORIES.slice(0, 4)
      .map(
        (c) =>
          '<a href="categoria.html?slug=' + encodeURIComponent(c.slug) +
          '" class="text-muted transition hover:text-brand-600">' + esc(c.name) + '</a>'
      )
      .join('');

    return (
      '<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">' +
      '<div class="flex flex-col items-start justify-between gap-8 lg:flex-row">' +
      '<div class="max-w-sm min-w-0"><a href="index.html" class="flex items-center gap-2.5">' +
      '<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">' +
      icon('heart', { size: 18 }) + '</span>' +
      '<span class="text-lg font-bold text-heading">' + t('brand') + '</span></a>' +
      '<p class="mt-4 text-sm text-muted">' + t('footer.tagline') + '</p></div>' +
      '<div class="flex min-w-0 flex-wrap gap-x-10 gap-y-2 text-sm">' +
      '<a href="campanhas.html" class="text-muted transition hover:text-brand-600">' + t('footer.discover') + '</a>' +
      categories +
      '<a href="como-funciona.html" class="text-muted transition hover:text-brand-600">' + t('footer.howItWorks') + '</a>' +
      '</div></div>' +
      '<div class="mt-10 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row">' +
      '<p class="text-xs text-muted">© ' + year + ' ' + t('brand') + '. ' + t('footer.rights') + '</p>' +
      '<div class="flex items-center gap-4 text-xs text-muted">' +
      '<a href="#" class="hover:text-brand-500">' + t('footer.terms') + '</a>' +
      '<a href="#" class="hover:text-brand-500">' + t('footer.privacy') + '</a>' +
      '<a href="#" class="hover:text-brand-500">' + t('footer.help') + '</a>' +
      '</div></div></div>'
    );
  }

  // ============================================================
  // Chrome da área do criador: sidebar / topbar / rodapé
  // ============================================================
  const APP_SECTIONS = [
    {
      titleKey: 'appNav.campaignsSection',
      items: [
        { href: 'app.html', labelKey: 'appNav.dashboard', icon: 'dashboard' },
        { href: 'app-campanhas.html', labelKey: 'appNav.campaigns', icon: 'target' },
      ],
    },
    {
      titleKey: 'appNav.communitySection',
      items: [
        { href: 'app-apoiadores.html', labelKey: 'appNav.backers', icon: 'users' },
        { href: 'app-novidades.html', labelKey: 'appNav.updates', icon: 'megaphone' },
        { href: 'app-prestacao.html', labelKey: 'appNav.accountability', icon: 'receipt' },
      ],
    },
    {
      titleKey: 'appNav.settingsSection',
      items: [{ href: 'app-configuracoes.html', labelKey: 'appNav.settings', icon: 'settings' }],
    },
  ];

  function liveCount() {
    return CF.get().campaigns.filter((c) => c.creatorId === Data.DEMO_CREATOR_ID && Query.isLive(c, now())).length;
  }

  function renderSidebar() {
    const collapsed = UIState.get().sidebarCollapsed;
    let here = currentPage();
    if (here === 'app-editor.html') here = 'app-campanhas.html';
    const live = liveCount();

    const navCls = (active) =>
      'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ' +
      (collapsed ? 'justify-center ' : '') +
      (active ? 'is-sidebar-active' : 'is-sidebar-inactive');

    const sections = APP_SECTIONS.map(
      (section) =>
        '<nav>' +
        (collapsed
          ? ''
          : '<h3 class="mb-2 px-2 text-[11px] font-semibold tracking-wider uppercase">' + t(section.titleKey) + '</h3>') +
        '<ul class="flex flex-col gap-1">' +
        section.items
          .map((item) => {
            const active = item.href === here;
            const count =
              !collapsed && item.href === 'app-campanhas.html' && live > 0
                ? '<span class="rounded-full bg-success-500 px-2 py-0.5 text-[11px] font-semibold text-white">' + live + '</span>'
                : '';
            return (
              '<li><a href="' + item.href + '" class="' + navCls(active) + '"' +
              (collapsed ? ' title="' + esc(t(item.labelKey)) + '"' : '') + '>' +
              icon(item.icon, { size: 20 }) +
              (collapsed ? '' : '<span class="min-w-0 flex-1 truncate">' + t(item.labelKey) + '</span>' + count) +
              '</a></li>'
            );
          })
          .join('') +
        '</ul></nav>'
    ).join('');

    return (
      '<div class="flex items-center pt-7 pb-6 ' + (collapsed ? 'justify-center' : 'justify-between') + '">' +
      '<a href="app.html" class="flex min-w-0 items-center gap-2.5">' +
      '<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white shadow-theme-sm">' +
      icon('heart', { size: 18 }) + '</span>' +
      (collapsed ? '' : '<span data-brand-text class="truncate text-lg font-semibold">' + t('brand') + '</span>') +
      '</a>' +
      (collapsed
        ? ''
        : '<button type="button" data-action="toggle-sidebar" class="is-sidebar-inactive hidden h-8 w-8 items-center justify-center rounded-lg border border-themed lg:flex" title="' +
          esc(t('appNav.collapse')) + '">' + icon('chevron-right', { size: 14, className: 'rotate-180' }) + '</button>') +
      '</div>' +
      '<div class="no-scrollbar flex flex-col gap-5 overflow-y-auto pb-4">' + sections + '</div>' +
      '<div class="mt-auto space-y-3 border-t border-themed py-4">' +
      (collapsed
        ? ''
        : '<div class="rounded-xl bg-brand-50 p-4 dark:bg-brand-500/10">' +
          '<p class="text-xs font-medium text-muted">' + t('appNav.helpTitle') + '</p>' +
          '<p class="mt-0.5 text-sm font-semibold text-heading">' + t('appNav.helpDesc', { count: live }) + '</p>' +
          '<a href="app-campanhas.html" class="mt-3 flex h-9 w-full items-center justify-center rounded-lg bg-brand-500 text-xs font-medium text-white transition hover:bg-brand-600">' +
          t('appNav.openCampaigns') + '</a></div>') +
      '<button type="button" data-action="logout" class="' + navCls(false) + ' w-full"' +
      (collapsed ? ' title="' + esc(t('appNav.logout')) + '"' : '') + '>' +
      icon('logout', { size: 20 }) + (collapsed ? '' : '<span>' + t('appNav.logout') + '</span>') + '</button>' +
      '</div>'
    );
  }

  /** Avisos derivados dos próprios dados — nada de lista fixa. */
  function buildNotifications() {
    const st = CF.get();
    const clock = now();
    const mine = st.campaigns.filter((c) => c.creatorId === Data.DEMO_CREATOR_ID);
    const rows = [];

    const recent = st.pledges
      .filter((p) => mine.some((c) => c.id === p.campaignId) && p.status === 'confirmado')
      .sort((a, b) => (a.at < b.at ? 1 : -1))[0];
    if (recent) {
      const campaign = mine.find((c) => c.id === recent.campaignId);
      if (campaign) rows.push({ id: 'p' + recent.id, key: 'newPledge', name: campaign.title, at: recent.at });
    }

    for (const campaign of mine) {
      const raised = Query.raisedOf(st.pledges, campaign.id);
      if (Query.progressOf(raised, campaign.goal) >= 100) {
        rows.push({ id: 'g' + campaign.id, key: 'goalReached', name: campaign.title, at: campaign.deadlineAt });
      } else if (Query.isLive(campaign, clock) && Query.daysLeftOf(campaign.deadlineAt, clock) <= 7) {
        rows.push({ id: 'd' + campaign.id, key: 'deadlineNear', name: campaign.title, at: campaign.deadlineAt });
      }
    }
    return rows.slice(0, 5);
  }

  function renderTopbar() {
    const dark = UIState.get().darkMode;
    const user = Auth.getUser();
    const notifications = buildNotifications();
    const notifs = notifications
      .map(
        (n) =>
          '<li class="flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800">' +
          '<span class="mt-1.5 flex h-2 w-2 shrink-0 rounded-full bg-brand-500"></span>' +
          '<div class="min-w-0 flex-1"><p class="text-sm font-medium text-heading">' +
          t('notifications.' + n.key, { name: n.name }) + '</p>' +
          timeAgo(n.at, 'text-xs text-muted') + '</div></li>'
      )
      .join('');

    return (
      '<div class="flex flex-grow items-center justify-between gap-4 px-4 py-3 md:px-6 2xl:px-10">' +
      '<div class="flex min-w-0 items-center gap-3">' +
      '<button type="button" data-action="toggle-sidebar-responsive" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="Menu">' +
      icon('menu', { size: 20 }) + '</button>' +
      '<a href="app-campanhas.html" class="hidden h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">' +
      icon('plus', { size: 18 }) + t('appNav.newCampaign') + '</a>' +
      '</div>' +
      '<div class="flex items-center gap-2">' +
      '<a href="campanhas.html" class="hidden h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm text-muted transition hover:bg-gray-50 md:flex dark:hover:bg-gray-800">' +
      icon('globe', { size: 16 }) + t('appNav.viewSite') + '</a>' +
      langDropdown('tx-app-lang') +
      '<button type="button" data-action="toggle-dark" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="' +
      esc(t('common.theme')) + '">' + icon(dark ? 'sun' : 'moon', { size: 18 }) + '</button>' +
      '<div class="relative" id="tx-notif"><button type="button" data-action="toggle-menu" data-menu="#tx-notif-menu" class="relative flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="' +
      esc(t('appNav.notifications')) + '">' + icon('bell', { size: 18 }) +
      (notifications.length
        ? '<span class="absolute top-1.5 right-1.5 flex h-2 w-2"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-error-400 opacity-75"></span><span class="relative inline-flex h-2 w-2 rounded-full bg-error-500"></span></span>'
        : '') +
      '</button>' +
      '<div id="tx-notif-menu" class="surface-card absolute right-0 mt-3 hidden w-80 max-w-[calc(100vw-2rem)] rounded-xl border shadow-theme-lg z-50">' +
      '<div class="flex items-center justify-between border-b border-themed px-4 py-3"><p class="text-sm font-semibold text-heading">' +
      t('appNav.notifications') + '</p></div>' +
      '<ul class="max-h-72 divide-y divide-[color:var(--tx-border)] overflow-y-auto">' + notifs + '</ul></div></div>' +
      '<div class="relative" id="tx-profile"><button type="button" data-action="toggle-menu" data-menu="#tx-profile-menu" class="ml-1 flex items-center gap-3">' +
      '<span class="hidden text-right lg:block"><span class="block text-sm font-medium text-heading">' +
      esc((user && user.name) || '—') + '</span><span class="block text-xs text-muted">' +
      esc((user && user.role) || '—') + '</span></span>' +
      avatar((user && user.name) || '?', 'md') +
      icon('chevron-down', { size: 16, className: 'text-muted' }) + '</button>' +
      '<div id="tx-profile-menu" class="surface-card absolute right-0 mt-3 hidden w-56 rounded-xl border shadow-theme-lg z-50">' +
      '<div class="border-b border-themed px-4 py-3"><p class="truncate text-sm font-medium text-heading">' +
      esc((user && user.name) || '') + '</p><p class="truncate text-xs text-muted">' +
      esc((user && user.email) || '') + '</p></div>' +
      '<ul class="py-1"><li><a href="app-configuracoes.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">' +
      icon('settings', { size: 16 }) + ' ' + t('appNav.settings') + '</a></li>' +
      '<li><a href="index.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">' +
      icon('globe', { size: 16 }) + ' ' + t('appNav.viewSite') + '</a></li></ul>' +
      '<div class="border-t border-themed py-1"><button type="button" data-action="logout" class="flex w-full items-center gap-2 px-4 py-2 text-sm text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10">' +
      icon('logout', { size: 16 }) + ' ' + t('appNav.logout') + '</button></div></div></div>' +
      '</div></div>'
    );
  }

  function renderAppFooter() {
    const year = new Date().getFullYear();
    return (
      '<div class="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">' +
      '<p class="text-xs text-muted">© ' + year + ' ' + t('brand') + '. ' + t('footer.rights') + '</p>' +
      '<div class="flex items-center gap-4 text-xs text-muted">' +
      '<a href="#" class="hover:text-brand-500">' + t('footer.help') + '</a>' +
      '<a href="#" class="hover:text-brand-500">' + t('footer.terms') + '</a>' +
      '<a href="#" class="hover:text-brand-500">' + t('footer.privacy') + '</a></div></div>'
    );
  }

  // ============================================================
  // Banner de cookies + toasts
  // ============================================================
  function renderCookieBanner() {
    if (!UIState.get().showCookieBanner) return '';
    return (
      '<div class="fixed inset-x-0 bottom-0 z-[60] p-4">' +
      '<div class="surface-card mx-auto flex max-w-3xl flex-col gap-4 rounded-2xl border p-5 shadow-theme-xl sm:flex-row sm:items-center">' +
      '<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">' +
      icon('cookie', { size: 22 }) + '</span>' +
      '<div class="min-w-0 flex-1"><p class="text-sm font-semibold text-heading">' + t('cookie.title') + '</p>' +
      '<p class="mt-0.5 text-xs text-muted">' + t('cookie.desc') +
      ' <a href="#" class="font-medium text-brand-500 hover:text-brand-600">' + t('cookie.policy') + '</a></p></div>' +
      '<div class="flex shrink-0 items-center gap-2">' +
      '<button type="button" data-action="decline-cookies" class="focus-ring rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">' +
      t('cookie.decline') + '</button>' +
      '<button type="button" data-action="accept-cookies" class="focus-ring rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600">' +
      t('cookie.accept') + '</button>' +
      '</div></div></div>'
    );
  }
  function updateCookieBanner() {
    const el = document.getElementById('tx-cookie');
    if (el) el.innerHTML = renderCookieBanner();
  }

  const TOAST_STYLES = {
    success: { border: 'border-success-200 dark:border-success-500/30', icon: 'check', color: 'text-success-500' },
    error: { border: 'border-error-200 dark:border-error-500/30', icon: 'x', color: 'text-error-500' },
    warning: { border: 'border-warning-200 dark:border-warning-500/30', icon: 'bell', color: 'text-warning-500' },
    info: { border: 'border-blue-light-200 dark:border-blue-light-500/30', icon: 'bell', color: 'text-blue-light-500' },
  };
  function notify(message, type, duration) {
    type = type || 'info';
    duration = duration || 4000;
    const s = TOAST_STYLES[type] || TOAST_STYLES.info;
    const stack = document.getElementById('tx-toast-stack');
    if (!stack) {
      console.log('[notify]', message);
      return;
    }
    const el = document.createElement('div');
    el.className =
      'pointer-events-auto flex w-80 max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border bg-white p-4 shadow-theme-md dark:bg-gray-dark ' +
      s.border;
    el.innerHTML =
      '<span class="' + s.color + '">' + icon(s.icon, { size: 20 }) + '</span>' +
      '<div class="min-w-0 flex-1"><p class="text-sm font-medium text-heading">' + esc(message) + '</p></div>' +
      '<button type="button" class="shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">' +
      icon('x', { size: 16 }) + '</button>';
    el.querySelector('button').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }

  // ============================================================
  // Atualização do DOM
  // ============================================================
  function updateNavbar() {
    const el = document.getElementById('tx-navbar');
    if (el) el.innerHTML = renderPublicNavbar();
  }
  function updateFooter() {
    const el = document.getElementById('tx-footer');
    if (el) el.innerHTML = renderPublicFooter();
  }
  function updateSidebar() {
    const el = document.getElementById('tx-sidebar');
    if (!el) return;
    el.style.width = UIState.get().sidebarCollapsed ? '90px' : '280px';
    el.innerHTML = renderSidebar();
  }
  function updateTopbar() {
    const el = document.getElementById('tx-topbar');
    if (el) el.innerHTML = renderTopbar();
  }
  function updateAppFooter() {
    const el = document.getElementById('tx-app-footer');
    if (el) el.innerHTML = renderAppFooter();
  }
  function updateSidebarMobile() {
    const el = document.getElementById('tx-sidebar');
    const overlay = document.getElementById('tx-sidebar-overlay');
    if (!el) return;
    const open = UIState.get().sidebarMobileOpen;
    el.classList.toggle('translate-x-0', open);
    el.classList.toggle('-translate-x-full', !open);
    if (overlay) overlay.classList.toggle('hidden', !open);
  }

  // Navbar pública: fundo sólido só depois de rolar (espelha o React).
  function bindNavbarScroll() {
    const header = document.getElementById('tx-navbar');
    if (!header) return;
    const onScroll = () => {
      const scrolled = window.scrollY > 8;
      header.classList.toggle('surface-header', scrolled);
      header.classList.toggle('border-themed', scrolled);
      header.classList.toggle('backdrop-blur', scrolled);
      header.classList.toggle('border-transparent', !scrolled);
      header.classList.toggle('bg-transparent', !scrolled);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // ============================================================
  // Delegação de eventos
  // ============================================================
  function closeAllMenus(except) {
    document.querySelectorAll('[id$="-menu"]').forEach((m) => {
      if (m !== except) m.classList.add('hidden');
    });
  }

  function handleClick(e) {
    const trigger = e.target.closest('[data-action], [data-tab], [data-page], [data-modal-close]');

    if (
      !trigger ||
      ((trigger.getAttribute('data-action') || '').indexOf('toggle-menu') === -1 &&
        trigger.getAttribute('data-action') !== 'toggle-lang')
    ) {
      closeAllMenus();
    }
    if (!trigger) return;

    if (trigger.hasAttribute('data-tab')) {
      const wrap = trigger.closest('[data-tabs]');
      if (typeof global.onTabChange === 'function') global.onTabChange(Number(trigger.getAttribute('data-tab')), wrap);
      return;
    }
    if (trigger.hasAttribute('data-page')) {
      if (typeof global.onPageChange === 'function') global.onPageChange(Number(trigger.getAttribute('data-page')));
      return;
    }
    if (trigger.hasAttribute('data-modal-close')) {
      closeModal(trigger.closest('[data-modal]'));
      return;
    }

    const action = trigger.getAttribute('data-action');
    switch (action) {
      case 'toggle-dark':
        UIState.toggleDarkMode();
        if (SHELL === 'public') {
          updateNavbar();
          bindNavbarScroll();
        } else if (SHELL === 'app') updateTopbar();
        if (typeof global.onThemeChange === 'function') setTimeout(global.onThemeChange, 50);
        break;
      case 'toggle-lang':
      case 'toggle-menu': {
        e.stopPropagation();
        const sel = trigger.getAttribute('data-menu');
        const menu = sel && document.querySelector(sel);
        closeAllMenus(menu);
        if (menu) menu.classList.toggle('hidden');
        break;
      }
      case 'set-lang':
        e.stopPropagation();
        closeAllMenus();
        if (global.I18n) global.I18n.setLang(trigger.getAttribute('data-lang'));
        break;
      case 'toggle-mobile-menu': {
        const menu = document.getElementById('tx-mobile-menu');
        if (menu) menu.classList.toggle('hidden');
        break;
      }
      case 'toggle-sidebar':
        UIState.toggleSidebar();
        updateSidebar();
        break;
      case 'toggle-sidebar-responsive':
        if (window.innerWidth < 1024) UIState.toggleSidebarMobile();
        else {
          UIState.toggleSidebar();
          updateSidebar();
        }
        break;
      case 'close-sidebar-mobile':
        UIState.toggleSidebarMobile(false);
        break;
      case 'logout':
        Auth.logout();
        window.location.href = 'login.html';
        break;
      case 'accept-cookies':
        UIState.acceptCookies();
        updateCookieBanner();
        break;
      case 'decline-cookies':
        UIState.declineCookies();
        updateCookieBanner();
        break;
      case 'open-cookie-banner':
        UIState.openCookieBanner();
        updateCookieBanner();
        break;
    }
  }

  // ============================================================
  // Init
  // ============================================================
  function buildPublicShell(inner) {
    return (
      '<div class="flex min-h-screen flex-col overflow-x-hidden" style="background-color:var(--tx-body-bg)">' +
      '<header id="tx-navbar" class="sticky top-0 z-40 border-b transition-colors"></header>' +
      '<main id="tx-main" class="flex-1">' + inner + '</main>' +
      '<footer id="tx-footer" class="surface-card border-t border-themed"></footer>' +
      '<div id="tx-cookie"></div>' +
      '<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>' +
      '</div>'
    );
  }

  function buildAppShell(inner) {
    return (
      '<div class="flex h-screen overflow-hidden" style="background-color:var(--tx-body-bg)">' +
      '<aside id="tx-sidebar" class="surface-sidebar fixed top-0 left-0 z-50 flex h-screen flex-col overflow-y-hidden border-r px-4 transition-transform duration-300 -translate-x-full lg:static lg:translate-x-0" style="width:280px"></aside>' +
      '<div id="tx-sidebar-overlay" class="fixed inset-0 z-40 hidden bg-gray-900/50 lg:hidden" data-action="close-sidebar-mobile"></div>' +
      '<div class="relative flex flex-1 flex-col overflow-x-hidden overflow-y-auto">' +
      '<header id="tx-topbar" class="surface-header sticky top-0 z-30 flex w-full border-b"></header>' +
      '<main class="flex-1"><div class="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">' + inner + '</div></main>' +
      '<footer id="tx-app-footer" class="surface-header border-t px-4 py-4 md:px-6 2xl:px-10"></footer>' +
      '</div>' +
      '<div id="tx-cookie"></div>' +
      '<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>' +
      '</div>'
    );
  }

  function buildBlankShell(inner) {
    return (
      '<div class="overflow-x-hidden">' + inner +
      '<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div></div>'
    );
  }

  function init() {
    const app = document.getElementById('app');
    if (!app) return;

    if (SHELL === 'app' || document.body.getAttribute('data-guard') === 'true') {
      if (!Auth.requireAuth()) return;
    }

    const inner = app.innerHTML;
    if (SHELL === 'app') app.outerHTML = buildAppShell(inner);
    else if (SHELL === 'blank') app.outerHTML = buildBlankShell(inner);
    else app.outerHTML = buildPublicShell(inner);

    global.UIToast = notify;
    global.notify = notify;

    const renderChrome = () => {
      if (SHELL === 'public') {
        updateNavbar();
        bindNavbarScroll();
        updateFooter();
        updateCookieBanner();
      } else if (SHELL === 'app') {
        updateSidebar();
        updateTopbar();
        updateAppFooter();
        updateSidebarMobile();
        updateCookieBanner();
      }
    };
    renderChrome();

    document.addEventListener('i18n:changed', () => {
      renderChrome();
      callRenderPage();
    });

    UIState.subscribe(() => {
      if (SHELL === 'app') updateSidebarMobile();
    });

    // Os contadores da sidebar acompanham o store de campanhas.
    if (SHELL === 'app' && global.CF) {
      global.CF.subscribe(() => {
        updateSidebar();
        updateTopbar();
      });
    }

    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllMenus();
        document.querySelectorAll('[data-modal]:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        if (UIState.get().sidebarMobileOpen) UIState.toggleSidebarMobile(false);
      }
    });

    // O banner de cookies aparece na primeira visita (sem escolha registrada).
    if (SHELL !== 'blank' && !UIState.get().cookiesAccepted) {
      setTimeout(() => {
        UIState.openCookieBanner();
        updateCookieBanner();
      }, 800);
    }

    if (global.I18n) global.I18n.whenReady(callRenderPage);
    else callRenderPage();

    startClock();
  }

  // Helpers expostos para as páginas.
  global.UI = {
    t: t,
    tArr: tArr,
    lang: lang,
    esc: esc,
    setTitle: setTitle,
    now: now,
    param: param,
    fmt: fmt,
    fmtMoney: fmtMoney,
    fmtCompact: fmtCompact,
    fmtNumber: fmtNumber,
    fmtDate: fmtDate,
    fmtDateTime: fmtDateTime,
    fmtTime: fmtTime,
    fmtMonthYear: fmtMonthYear,
    fmtPercent: fmtPercent,
    icon: icon,
    notify: notify,
    copyText: copyText,
    downloadCsv: downloadCsv,
    avatar: avatar,
    initials: initials,
    badge: badge,
    campaignStatusPill: campaignStatusPill,
    pledgeStatusPill: pledgeStatusPill,
    outcomePill: outcomePill,
    modelPill: modelPill,
    statsCard: statsCard,
    emptyState: emptyState,
    breadcrumb: breadcrumb,
    pageHeader: pageHeader,
    switchToggle: switchToggle,
    filterBar: filterBar,
    filterSelect: filterSelect,
    tabs: tabs,
    pagination: pagination,
    modal: modal,
    openModal: openModal,
    closeModal: closeModal,
    authShell: authShell,
    chart: chart,
    timeAgo: timeAgo,
    goalBar: goalBar,
    campaignCard: campaignCard,
    categoryCard: categoryCard,
    rewardCard: rewardCard,
    updateCard: updateCard,
    backerRow: backerRow,
    campaignBody: campaignBody,
    outcomeNotice: outcomeNotice,
    expenseBars: expenseBars,
    campaignPicker: campaignPicker,
    mountBlockEditor: mountBlockEditor,
    emptyBlock: emptyBlock,
    rerender: callRenderPage,
  };
  global.Layout = { init: init, updateNavbar: updateNavbar, updateSidebar: updateSidebar, updateTopbar: updateTopbar, updateCookieBanner: updateCookieBanner };

  if (document.getElementById('app')) init();
  else document.addEventListener('DOMContentLoaded', init);
})(window);
