/* ===== Format helpers — porta o React src/lib/format.ts =====
   Moeda (com e sem centavos), número, data, mês/ano por extenso e as peças do
   tempo relativo. `relativeParts` devolve a CHAVE e o número: quem chama passa
   o `count` para o t(), e o plural sai das regras do idioma ativo. */
(function (global) {
  const LOCALE_MAP = {
    'pt-BR': { locale: 'pt-BR', currency: 'BRL' },
    en: { locale: 'en-US', currency: 'USD' },
    es: { locale: 'es-ES', currency: 'EUR' },
  };

  function cfgFor(lang) {
    return LOCALE_MAP[lang || 'pt-BR'] || LOCALE_MAP['pt-BR'];
  }

  /** Moeda com centavos, respeitando o idioma ativo (BRL por padrão). */
  function formatCurrency(value, lang) {
    const cfg = cfgFor(lang);
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }

  /** Valor inteiro em moeda, sem centavos — para metas e KPIs. */
  function formatMoney(value, lang) {
    const cfg = cfgFor(lang);
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  }

  /** Número compacto, ex.: 2840 -> 2,8 mil */
  function formatCompact(value, lang) {
    return new Intl.NumberFormat(cfgFor(lang).locale, {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  }

  /** Inteiro com separador de milhar. */
  function formatNumber(value, lang) {
    return new Intl.NumberFormat(cfgFor(lang).locale).format(value);
  }

  /** Data (medium) no idioma ativo. */
  function formatDate(iso, lang) {
    return new Intl.DateTimeFormat(cfgFor(lang).locale, { dateStyle: 'medium' }).format(new Date(iso));
  }

  /** Data + hora (short) no idioma ativo. */
  function formatDateTime(iso, lang) {
    return new Intl.DateTimeFormat(cfgFor(lang).locale, { dateStyle: 'short', timeStyle: 'short' }).format(
      new Date(iso)
    );
  }

  /** Só HH:mm. */
  function formatTime(iso, lang) {
    return new Intl.DateTimeFormat(cfgFor(lang).locale, { timeStyle: 'short' }).format(new Date(iso));
  }

  /** Mês e ano por extenso — usado nas datas de entrega das recompensas. */
  function formatMonthYear(iso, lang) {
    return new Intl.DateTimeFormat(cfgFor(lang).locale, { month: 'long', year: 'numeric' }).format(new Date(iso));
  }

  /** Percentual com uma casa, ex.: 0.7312 -> "73,1%". */
  function formatPercent(ratio, lang) {
    return new Intl.NumberFormat(cfgFor(lang).locale, {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(ratio);
  }

  /** Duração legível a partir de minutos, ex.: 90 -> "1h30", 45 -> "45min". */
  function formatDuration(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}min`;
    if (m === 0) return `${h}h`;
    return `${h}h${String(m).padStart(2, '0')}`;
  }

  /**
   * Peça de tempo relativo: devolve a chave de i18n e o número. Quem chama
   * decide a forma (t(key, { count })), então o plural segue o idioma ativo.
   */
  function relativeParts(iso, now) {
    if (now == null) now = Date.now();
    const diff = Math.max(0, now - new Date(iso).getTime());
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return { key: 'time.justNow', count: 0 };
    if (minutes < 60) return { key: 'time.minutesAgo', count: minutes };
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return { key: 'time.hoursAgo', count: hours };
    const days = Math.floor(hours / 24);
    if (days < 30) return { key: 'time.daysAgo', count: days };
    const months = Math.floor(days / 30);
    if (months < 12) return { key: 'time.monthsAgo', count: months };
    return { key: 'time.yearsAgo', count: Math.floor(months / 12) };
  }

  /** Data curta para o input `date` (yyyy-mm-dd). */
  function toDateInput(iso) {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  /** ISO a partir do valor de um input `date`, fixando o fim do dia. */
  function fromDateInput(value, endOfDay) {
    if (endOfDay === undefined) endOfDay = true;
    const d = new Date(`${value}T${endOfDay ? '23:59' : '12:00'}:00`);
    return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  }

  global.Format = {
    formatCurrency,
    formatMoney,
    formatCompact,
    formatNumber,
    formatDate,
    formatDateTime,
    formatTime,
    formatMonthYear,
    formatPercent,
    formatDuration,
    relativeParts,
    toDateInput,
    fromDateInput,
  };
})(window);
