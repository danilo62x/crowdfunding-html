/* ===== Consultas derivadas — porta o React src/data/query.ts =====
   Aqui mora a regra de ouro do template: arrecadado, nº de apoiadores, % da
   meta, estoque das recompensas e a própria situação da campanha são TODOS
   calculados a partir dos apoios e do prazo. Estornar um apoio tira o valor da
   conta na mesma hora; o prazo vencer encerra a campanha sem recarregar. */
(function (global) {
  const MS_DAY = 86400000;

  /** Valor mínimo de um apoio sem recompensa. */
  const MIN_FREE_AMOUNT = 10;

  /** Percentual a partir do qual a campanha entra em "quase lá". */
  const ALMOST_THERE = 80;

  /** Janela usada no cálculo de "em alta". */
  const TRENDING_WINDOW_HOURS = 48;

  // -------------------------------------------------------------------------
  // Apoios — a base de tudo que é derivado
  // -------------------------------------------------------------------------

  /** Só o apoio confirmado entra no arrecadado. Recusado e estornado saem na hora. */
  function isCounted(pledge) {
    return pledge.status === 'confirmado';
  }

  /** Confirmado ou pendente segura a vaga da recompensa. */
  function holdsStock(pledge) {
    return pledge.status === 'confirmado' || pledge.status === 'pendente';
  }

  function pledgesOf(pledges, campaignId) {
    return pledges.filter((p) => p.campaignId === campaignId);
  }

  /** Arrecadado = soma dos apoios confirmados. Nunca é um campo da campanha. */
  function raisedOf(pledges, campaignId) {
    return pledges.reduce((sum, p) => (p.campaignId === campaignId && isCounted(p) ? sum + p.amount : sum), 0);
  }

  /** Número de apoiadores distintos com apoio confirmado. */
  function backerCountOf(pledges, campaignId) {
    const ids = new Set();
    for (const p of pledges) if (p.campaignId === campaignId && isCounted(p)) ids.add(p.backerId);
    return ids.size;
  }

  /** Percentual da meta, sem teto — pode passar de 100. */
  function progressOf(raised, goal) {
    if (goal <= 0) return 0;
    return (raised / goal) * 100;
  }

  /** Percentual limitado a 100, para a largura da barra. */
  function barWidth(raised, goal) {
    return Math.max(0, Math.min(100, progressOf(raised, goal)));
  }

  // -------------------------------------------------------------------------
  // Prazo e situação
  // -------------------------------------------------------------------------

  function msLeft(deadlineAt, now) {
    return new Date(deadlineAt).getTime() - (now == null ? Date.now() : now);
  }

  /** Dias inteiros restantes, nunca negativo. */
  function daysLeftOf(deadlineAt, now) {
    return Math.max(0, Math.ceil(msLeft(deadlineAt, now) / MS_DAY));
  }

  /** Horas restantes — usado quando falta menos de um dia. */
  function hoursLeftOf(deadlineAt, now) {
    return Math.max(0, Math.ceil(msLeft(deadlineAt, now) / 3600000));
  }

  function isExpired(deadlineAt, now) {
    return msLeft(deadlineAt, now) <= 0;
  }

  /**
   * Situação de verdade da campanha. Uma campanha "no ar" cujo prazo já venceu
   * aparece como encerrada na mesma hora, sem precisar recarregar nem gravar nada.
   */
  function effectiveStatus(campaign, now) {
    if (campaign.status === 'no-ar' && isExpired(campaign.deadlineAt, now)) return 'encerrada';
    return campaign.status;
  }

  function isLive(campaign, now) {
    return effectiveStatus(campaign, now) === 'no-ar';
  }

  /**
   * Resultado de uma campanha encerrada:
   * - `sucesso` — bateu a meta, o dinheiro é liberado;
   * - `parcial` — flexível abaixo da meta, fica com o que arrecadou;
   * - `falhou`  — tudo-ou-nada abaixo da meta, os apoios seriam estornados.
   */
  function outcomeOf(campaign, raised, now) {
    if (effectiveStatus(campaign, now) !== 'encerrada') return null;
    if (raised >= campaign.goal) return 'sucesso';
    return campaign.model === 'flexivel' ? 'parcial' : 'falhou';
  }

  /** O que a campanha de fato recebe. No tudo-ou-nada sem meta, nada. */
  function settledAmount(campaign, raised, now) {
    return outcomeOf(campaign, raised, now) === 'falhou' ? 0 : raised;
  }

  /** Quanto falta para a meta (zero quando já bateu). */
  function missingToGoal(raised, goal) {
    return Math.max(0, goal - raised);
  }

  // -------------------------------------------------------------------------
  // Estoque das recompensas
  // -------------------------------------------------------------------------

  /** Vagas já tomadas — derivado dos apoios, não do campo gravado. */
  function claimedOf(reward, pledges) {
    return pledges.reduce((n, p) => (p.rewardId === reward.id && holdsStock(p) ? n + 1 : n), 0);
  }

  /** Vagas restantes. `null` = faixa sem limite. */
  function remainingOf(reward, pledges) {
    if (reward.stock === null) return null;
    return Math.max(0, reward.stock - claimedOf(reward, pledges));
  }

  function isSoldOut(reward, pledges) {
    const left = remainingOf(reward, pledges);
    return left !== null && left <= 0;
  }

  /** Faixa apertada — mostra o aviso de "últimas unidades". */
  function isLowStock(reward, pledges) {
    const left = remainingOf(reward, pledges);
    return left !== null && left > 0 && left <= 5;
  }

  // -------------------------------------------------------------------------
  // Em alta e quase lá
  // -------------------------------------------------------------------------

  function raisedSince(pledges, campaignId, sinceMs) {
    return pledges.reduce(
      (sum, p) =>
        p.campaignId === campaignId && isCounted(p) && new Date(p.at).getTime() >= sinceMs ? sum + p.amount : sum,
      0
    );
  }

  /**
   * "Em alta" é calculado, não é um campo: arrecadado nas últimas 48 horas
   * dividido pelos dias que a campanha está no ar.
   */
  function trendingScore(campaign, pledges, now) {
    if (now == null) now = Date.now();
    if (!isLive(campaign, now)) return 0;
    const windowStart = now - TRENDING_WINDOW_HOURS * 3600000;
    const recent = raisedSince(pledges, campaign.id, windowStart);
    const daysLive = Math.max(1, (now - new Date(campaign.launchedAt).getTime()) / MS_DAY);
    return recent / daysLive;
  }

  /** Acima de 80% da meta e ainda no ar. */
  function isAlmostThere(campaign, pledges, now) {
    if (!isLive(campaign, now)) return false;
    return progressOf(raisedOf(pledges, campaign.id), campaign.goal) >= ALMOST_THERE;
  }

  function trendingCampaigns(campaigns, pledges, limit, now) {
    if (limit == null) limit = 4;
    if (now == null) now = Date.now();
    return campaigns
      .filter((c) => isLive(c, now))
      .map((c) => ({ c: c, score: trendingScore(c, pledges, now) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.c);
  }

  function almostThereCampaigns(campaigns, pledges, now) {
    return campaigns
      .filter((c) => isAlmostThere(c, pledges, now))
      .sort((a, b) => progressOf(raisedOf(pledges, b.id), b.goal) - progressOf(raisedOf(pledges, a.id), a.goal));
  }

  // -------------------------------------------------------------------------
  // Séries e rankings
  // -------------------------------------------------------------------------

  const dayKey = (iso) => iso.slice(0, 10);

  /** Arrecadação por dia nos últimos `days` dias. */
  function dailySeries(pledges, campaignId, days, now) {
    if (days == null) days = 30;
    if (now == null) now = Date.now();
    const buckets = new Map();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now - i * MS_DAY);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, { date: key, amount: 0, count: 0 });
    }
    for (const p of pledges) {
      if (p.campaignId !== campaignId || !isCounted(p)) continue;
      const bucket = buckets.get(dayKey(p.at));
      if (!bucket) continue;
      bucket.amount += p.amount;
      bucket.count += 1;
    }
    return Array.from(buckets.values());
  }

  /** Faixas mais escolhidas, da mais popular para a menos. */
  function topRewards(campaign, pledges) {
    return campaign.rewards
      .map((reward) => {
        const rows = pledges.filter((p) => p.rewardId === reward.id && isCounted(p));
        return {
          reward: reward,
          count: rows.length,
          amount: rows.reduce((sum, p) => sum + p.amount, 0),
        };
      })
      .sort((a, b) => b.count - a.count || b.amount - a.amount);
  }

  function recentPledges(pledges, campaignId, limit) {
    if (limit == null) limit = 8;
    return pledges
      .filter((p) => p.campaignId === campaignId && isCounted(p))
      .sort((a, b) => (a.at < b.at ? 1 : -1))
      .slice(0, limit);
  }

  // -------------------------------------------------------------------------
  // Prestação de contas
  // -------------------------------------------------------------------------

  function expensesOf(expenses, campaignId) {
    return expenses.filter((e) => e.campaignId === campaignId);
  }

  function expenseTotal(expenses, campaignId) {
    return expensesOf(expenses, campaignId).reduce((sum, e) => sum + e.amount, 0);
  }

  /** Soma as despesas por rubrica e devolve a fatia de cada uma. */
  function expenseByCategory(expenses, campaignId) {
    const rows = expensesOf(expenses, campaignId);
    const total = rows.reduce((sum, e) => sum + e.amount, 0);
    const map = new Map();
    for (const e of rows) {
      const current = map.get(e.category) || { category: e.category, amount: 0, share: 0, count: 0 };
      current.amount += e.amount;
      current.count += 1;
      map.set(e.category, current);
    }
    return Array.from(map.values())
      .map((g) => ({ ...g, share: total > 0 ? (g.amount / total) * 100 : 0 }))
      .sort((a, b) => b.amount - a.amount);
  }

  // -------------------------------------------------------------------------
  // Nomes, buscas e filtros
  // -------------------------------------------------------------------------

  /**
   * Nome mostrado para um apoio. No site público o apoio anônimo vira
   * "Apoiador anônimo"; na área do criador (reveal) o nome aparece.
   */
  function backerLabel(pledge, backers, reveal, anonLabel) {
    if (pledge.anonymous && !reveal) return anonLabel;
    const found = backers.find((b) => b.id === pledge.backerId);
    return found ? found.name : anonLabel;
  }

  function backerById(backers, id) {
    return backers.find((b) => b.id === id);
  }

  function campaignBySlug(campaigns, slug) {
    return campaigns.find((c) => c.slug === slug);
  }

  function categoryById(categories, id) {
    return categories.find((c) => c.id === id);
  }

  function categoryBySlug(categories, slug) {
    return categories.find((c) => c.slug === slug);
  }

  function creatorById(creators, id) {
    return creators.find((c) => c.id === id);
  }

  function rewardById(campaigns, id) {
    if (id === null || id === undefined) return undefined;
    for (const c of campaigns) {
      const found = c.rewards.find((r) => r.id === id);
      if (found) return found;
    }
    return undefined;
  }

  function updatesOf(updates, campaignId, onlyPublished, now) {
    if (onlyPublished === undefined) onlyPublished = true;
    if (now == null) now = Date.now();
    return updates
      .filter((u) => u.campaignId === campaignId)
      .filter((u) => !onlyPublished || new Date(u.at).getTime() <= now)
      .sort((a, b) => (a.at < b.at ? 1 : -1));
  }

  function slugify(text) {
    return text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * filterCampaigns(campaigns, filter, pledges, now)
   * filter: { search, categoryId, status, withinDays }
   */
  function filterCampaigns(campaigns, filter, pledges, now) {
    if (now == null) now = Date.now();
    const term = (filter.search || '').trim().toLowerCase();
    return campaigns.filter((c) => {
      if (filter.categoryId != null && c.categoryId !== filter.categoryId) return false;
      if (filter.status && filter.status !== 'todas' && effectiveStatus(c, now) !== filter.status) return false;
      if (filter.withinDays != null) {
        if (!isLive(c, now)) return false;
        if (daysLeftOf(c.deadlineAt, now) > filter.withinDays) return false;
      }
      if (term) {
        const haystack = (c.title + ' ' + c.tagline).toLowerCase();
        if (haystack.indexOf(term) === -1) return false;
      }
      return true;
    });
  }

  /** sort: 'em-alta' | 'quase-la' | 'recentes' | 'encerrando' */
  function sortCampaigns(campaigns, sort, pledges, now) {
    if (now == null) now = Date.now();
    const list = campaigns.slice();
    switch (sort) {
      case 'quase-la':
        return list.sort(
          (a, b) => progressOf(raisedOf(pledges, b.id), b.goal) - progressOf(raisedOf(pledges, a.id), a.goal)
        );
      case 'recentes':
        return list.sort((a, b) => (a.launchedAt < b.launchedAt ? 1 : -1));
      case 'encerrando':
        return list.sort((a, b) => {
          const aLive = isLive(a, now);
          const bLive = isLive(b, now);
          if (aLive !== bLive) return aLive ? -1 : 1;
          return msLeft(a.deadlineAt, now) - msLeft(b.deadlineAt, now);
        });
      default:
        return list.sort((a, b) => trendingScore(b, pledges, now) - trendingScore(a, pledges, now));
    }
  }

  /** Resumo de uma categoria: campanhas, arrecadado e apoiadores. */
  function categoryStats(campaigns, pledges, categoryId) {
    const rows = campaigns.filter(
      (c) => c.categoryId === categoryId && c.status !== 'rascunho' && c.status !== 'analise'
    );
    const ids = new Set(rows.map((c) => c.id));
    const counted = pledges.filter((p) => ids.has(p.campaignId) && isCounted(p));
    const backers = new Set(counted.map((p) => p.backerId));
    return {
      campaigns: rows.length,
      raised: counted.reduce((sum, p) => sum + p.amount, 0),
      backers: backers.size,
      live: rows.filter((c) => isLive(c)).length,
    };
  }

  // -------------------------------------------------------------------------
  // Validação do apoio
  // -------------------------------------------------------------------------

  /**
   * Regras do apoio:
   * - o valor precisa alcançar o mínimo da faixa escolhida;
   * - apoio sem recompensa é permitido, com um mínimo simbólico;
   * - faixa esgotada não pode ser escolhida;
   * - **o endereço só é exigido quando a recompensa é física**.
   */
  function validatePledge(amount, reward, address, pledges) {
    const errors = {};

    if (reward && isSoldOut(reward, pledges)) {
      errors.reward = { key: 'back.errors.soldOut' };
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      errors.amount = { key: 'back.errors.amountRequired' };
    } else if (reward && amount < reward.minAmount) {
      errors.amount = { key: 'back.errors.belowMin', params: { min: reward.minAmount } };
    } else if (!reward && amount < MIN_FREE_AMOUNT) {
      errors.amount = { key: 'back.errors.belowFreeMin', params: { min: MIN_FREE_AMOUNT } };
    }

    if (reward && reward.physical && !String(address || '').trim()) {
      errors.address = { key: 'back.errors.addressRequired' };
    }

    return errors;
  }

  function hasErrors(errors) {
    return Boolean(errors.amount || errors.address || errors.reward);
  }

  global.Query = {
    MS_DAY: MS_DAY,
    MIN_FREE_AMOUNT: MIN_FREE_AMOUNT,
    ALMOST_THERE: ALMOST_THERE,
    TRENDING_WINDOW_HOURS: TRENDING_WINDOW_HOURS,
    isCounted: isCounted,
    holdsStock: holdsStock,
    pledgesOf: pledgesOf,
    raisedOf: raisedOf,
    backerCountOf: backerCountOf,
    progressOf: progressOf,
    barWidth: barWidth,
    msLeft: msLeft,
    daysLeftOf: daysLeftOf,
    hoursLeftOf: hoursLeftOf,
    isExpired: isExpired,
    effectiveStatus: effectiveStatus,
    isLive: isLive,
    outcomeOf: outcomeOf,
    settledAmount: settledAmount,
    missingToGoal: missingToGoal,
    claimedOf: claimedOf,
    remainingOf: remainingOf,
    isSoldOut: isSoldOut,
    isLowStock: isLowStock,
    raisedSince: raisedSince,
    trendingScore: trendingScore,
    isAlmostThere: isAlmostThere,
    trendingCampaigns: trendingCampaigns,
    almostThereCampaigns: almostThereCampaigns,
    dailySeries: dailySeries,
    topRewards: topRewards,
    recentPledges: recentPledges,
    expensesOf: expensesOf,
    expenseTotal: expenseTotal,
    expenseByCategory: expenseByCategory,
    backerLabel: backerLabel,
    backerById: backerById,
    campaignBySlug: campaignBySlug,
    categoryById: categoryById,
    categoryBySlug: categoryBySlug,
    creatorById: creatorById,
    rewardById: rewardById,
    updatesOf: updatesOf,
    slugify: slugify,
    filterCampaigns: filterCampaigns,
    sortCampaigns: sortCampaigns,
    categoryStats: categoryStats,
    validatePledge: validatePledge,
    hasErrors: hasErrors,
  };
})(window);
