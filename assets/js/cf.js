/* ===== Stores da Vaquinha — porta o useCrowdStore e o usePledgeStore =====
   CF      -> campanhas, recompensas, apoios, apoiadores, novidades e despesas.
              Chave "cf-data". CRUD, apoiar, estornar, publicar campanha e
              publicar novidade.
   Draft   -> apoio em andamento (recompensa escolhida, valor, endereço, nota).
              Chave "cf-pledge" — é o que faz o rascunho sobreviver à troca de
              página: cada rota é um documento novo, então o estado volta do
              localStorage e a pessoa continua de onde parou.
   Os dois expõem subscribe(cb) para as páginas reagirem a cada mutação. */
(function (global) {
  const STORAGE_KEY = 'cf-data';
  const PLEDGE_KEY = 'cf-pledge';

  const nextId = (rows) => (rows.length ? Math.max.apply(null, rows.map((r) => r.id)) + 1 : 1);

  const cloneCampaign = (c) => ({
    ...c,
    blocks: c.blocks.map((b) => ({ ...b, items: b.items ? b.items.slice() : undefined })),
    rewards: c.rewards.map((r) => ({ ...r, items: r.items.slice() })),
  });

  function seed() {
    return {
      campaigns: Data.CAMPAIGNS.map(cloneCampaign),
      pledges: Data.PLEDGES.map((p) => ({ ...p })),
      backers: Data.BACKERS.map((b) => ({ ...b })),
      updates: Data.UPDATES.map((u) => ({ ...u })),
      expenses: Data.EXPENSES.map((e) => ({ ...e })),
      profile: { ...Data.CREATOR_PROFILE },
    };
  }

  let state = seed();
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        state = {
          campaigns: p.campaigns || state.campaigns,
          pledges: p.pledges || state.pledges,
          backers: p.backers || state.backers,
          updates: p.updates || state.updates,
          expenses: p.expenses || state.expenses,
          profile: p.profile || state.profile,
        };
      }
    } catch (_) {}
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function emit() {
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

  /** Mantém o campo `claimed` alinhado com os apoios que seguram a faixa. */
  function syncClaimed(campaigns, pledges, campaignId) {
    return campaigns.map((c) =>
      c.id === campaignId
        ? { ...c, rewards: c.rewards.map((r) => ({ ...r, claimed: Query.claimedOf(r, pledges) })) }
        : c
    );
  }

  // ---- Campanhas ----------------------------------------------------------

  function addCampaign(data) {
    const campaign = {
      id: nextId(state.campaigns),
      slug: Query.slugify(data.title) || 'campanha-' + Date.now(),
      title: data.title,
      tagline: data.tagline,
      coverSeed: Query.slugify(data.title) || 'nova-campanha',
      categoryId: data.categoryId,
      creatorId: 1,
      blocks: data.blocks || [{ type: 'paragraph', text: '' }],
      goal: data.goal,
      model: data.model,
      status: 'rascunho',
      launchedAt: new Date().toISOString(),
      deadlineAt: data.deadlineAt,
      rewards: [],
    };
    state = { ...state, campaigns: state.campaigns.concat([campaign]) };
    emit();
    return campaign;
  }

  function updateCampaign(id, patch) {
    state = { ...state, campaigns: state.campaigns.map((c) => (c.id === id ? { ...c, ...patch } : c)) };
    emit();
  }

  function removeCampaign(id) {
    state = {
      ...state,
      campaigns: state.campaigns.filter((c) => c.id !== id),
      pledges: state.pledges.filter((p) => p.campaignId !== id),
      updates: state.updates.filter((u) => u.campaignId !== id),
      expenses: state.expenses.filter((e) => e.campaignId !== id),
    };
    emit();
  }

  /** Rascunho -> em análise. */
  function submitCampaign(id) {
    updateCampaign(id, { status: 'analise' });
  }

  /** Em análise ou rascunho -> no ar, com o prazo recontado a partir de hoje. */
  function publishCampaign(id, deadlineAt) {
    const campaign = state.campaigns.find((c) => c.id === id);
    if (!campaign) return;
    updateCampaign(id, {
      status: 'no-ar',
      launchedAt: new Date().toISOString(),
      deadlineAt: deadlineAt != null ? deadlineAt : campaign.deadlineAt,
    });
  }

  function closeCampaign(id) {
    updateCampaign(id, { status: 'encerrada', deadlineAt: new Date().toISOString() });
  }

  // ---- Recompensas --------------------------------------------------------

  function addReward(campaignId, data) {
    const campaign = state.campaigns.find((c) => c.id === campaignId);
    if (!campaign) return undefined;
    const allRewards = state.campaigns.reduce((acc, c) => acc.concat(c.rewards), []);
    const reward = { ...data, id: nextId(allRewards), campaignId: campaignId, claimed: 0 };
    state = {
      ...state,
      campaigns: state.campaigns.map((c) =>
        c.id === campaignId ? { ...c, rewards: c.rewards.concat([reward]) } : c
      ),
    };
    emit();
    return reward;
  }

  function updateReward(campaignId, rewardId, patch) {
    state = {
      ...state,
      campaigns: state.campaigns.map((c) =>
        c.id === campaignId
          ? { ...c, rewards: c.rewards.map((r) => (r.id === rewardId ? { ...r, ...patch } : r)) }
          : c
      ),
    };
    emit();
  }

  function removeReward(campaignId, rewardId) {
    state = {
      ...state,
      campaigns: state.campaigns.map((c) =>
        c.id === campaignId ? { ...c, rewards: c.rewards.filter((r) => r.id !== rewardId) } : c
      ),
      pledges: state.pledges.map((p) => (p.rewardId === rewardId ? { ...p, rewardId: null } : p)),
    };
    emit();
  }

  // ---- Apoios -------------------------------------------------------------

  function back(input) {
    let backer = state.backers.find((b) => b.email.toLowerCase() === String(input.email).trim().toLowerCase());
    if (!backer) {
      backer = {
        id: nextId(state.backers),
        name: String(input.name || '').trim() || 'Apoiador',
        avatar: '',
        email: String(input.email || '').trim(),
        since: new Date().toISOString(),
        pledgeCount: 0,
      };
      state = { ...state, backers: state.backers.concat([backer]) };
    }

    const pledge = {
      id: nextId(state.pledges),
      campaignId: input.campaignId,
      rewardId: input.rewardId,
      backerId: backer.id,
      amount: input.amount,
      at: new Date().toISOString(),
      status: 'confirmado',
      anonymous: input.anonymous,
      address: input.address,
      note: input.note,
    };

    const pledges = state.pledges.concat([pledge]);
    state = {
      ...state,
      pledges: pledges,
      backers: state.backers.map((b) => (b.id === backer.id ? { ...b, pledgeCount: b.pledgeCount + 1 } : b)),
      campaigns: syncClaimed(state.campaigns, pledges, input.campaignId),
    };
    emit();
    return pledge;
  }

  function setPledgeStatus(id, status) {
    const pledges = state.pledges.map((p) => (p.id === id ? { ...p, status: status } : p));
    const target = pledges.find((p) => p.id === id);
    state = {
      ...state,
      pledges: pledges,
      campaigns: target ? syncClaimed(state.campaigns, pledges, target.campaignId) : state.campaigns,
    };
    emit();
  }

  /** Estorna o apoio — o valor sai do arrecadado na mesma hora. */
  function cancelPledge(id) {
    setPledgeStatus(id, 'estornado');
  }

  function removePledge(id) {
    const target = state.pledges.find((p) => p.id === id);
    const pledges = state.pledges.filter((p) => p.id !== id);
    state = {
      ...state,
      pledges: pledges,
      campaigns: target ? syncClaimed(state.campaigns, pledges, target.campaignId) : state.campaigns,
    };
    emit();
  }

  // ---- Novidades ----------------------------------------------------------

  function addUpdate(data) {
    const update = {
      id: nextId(state.updates),
      campaignId: data.campaignId,
      title: data.title,
      body: data.body,
      at: data.scheduledAt != null ? data.scheduledAt : new Date().toISOString(),
      publicPost: data.publicPost,
      scheduledAt: data.scheduledAt,
    };
    state = { ...state, updates: state.updates.concat([update]) };
    emit();
    return update;
  }

  function editUpdate(id, patch) {
    state = { ...state, updates: state.updates.map((u) => (u.id === id ? { ...u, ...patch } : u)) };
    emit();
  }

  function removeUpdate(id) {
    state = { ...state, updates: state.updates.filter((u) => u.id !== id) };
    emit();
  }

  /** Publica agora uma novidade agendada. */
  function publishUpdate(id) {
    const now = new Date().toISOString();
    state = {
      ...state,
      updates: state.updates.map((u) => (u.id === id ? { ...u, at: now, scheduledAt: null } : u)),
    };
    emit();
  }

  // ---- Prestação de contas ------------------------------------------------

  function addExpense(data) {
    const expense = { ...data, id: nextId(state.expenses) };
    state = { ...state, expenses: state.expenses.concat([expense]) };
    emit();
    return expense;
  }

  function editExpense(id, patch) {
    state = { ...state, expenses: state.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)) };
    emit();
  }

  function removeExpense(id) {
    state = { ...state, expenses: state.expenses.filter((e) => e.id !== id) };
    emit();
  }

  function updateProfile(patch) {
    state = { ...state, profile: { ...state.profile, ...patch } };
    emit();
  }

  function reset() {
    state = seed();
    emit();
  }

  const EXPENSE_CATEGORIES = ['producao', 'material', 'logistica', 'equipe', 'taxas', 'comunicacao'];

  load();

  global.CF = {
    EXPENSE_CATEGORIES: EXPENSE_CATEGORIES,
    get: get,
    subscribe: subscribe,
    addCampaign: addCampaign,
    updateCampaign: updateCampaign,
    removeCampaign: removeCampaign,
    submitCampaign: submitCampaign,
    publishCampaign: publishCampaign,
    closeCampaign: closeCampaign,
    addReward: addReward,
    updateReward: updateReward,
    removeReward: removeReward,
    back: back,
    setPledgeStatus: setPledgeStatus,
    cancelPledge: cancelPledge,
    removePledge: removePledge,
    addUpdate: addUpdate,
    editUpdate: editUpdate,
    removeUpdate: removeUpdate,
    publishUpdate: publishUpdate,
    addExpense: addExpense,
    editExpense: editExpense,
    removeExpense: removeExpense,
    updateProfile: updateProfile,
    reset: reset,
  };

  // ==========================================================================
  // Draft — apoio em andamento. Chave "cf-pledge".
  // ==========================================================================

  const BLANK = {
    campaignId: null,
    rewardId: null,
    amount: 0,
    address: '',
    anonymous: false,
    note: '',
    name: '',
    email: '',
    lastPledgeId: null,
  };

  let draft = { ...BLANK };
  const draftListeners = new Set();

  function draftLoad() {
    try {
      const raw = localStorage.getItem(PLEDGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) || {};
      draft = {
        campaignId: p.campaignId != null ? p.campaignId : null,
        rewardId: p.rewardId != null ? p.rewardId : null,
        amount: Number(p.amount) || 0,
        address: p.address || '',
        anonymous: !!p.anonymous,
        note: p.note || '',
        name: p.name || '',
        email: p.email || '',
        lastPledgeId: p.lastPledgeId != null ? p.lastPledgeId : null,
      };
    } catch (_) {}
  }

  function draftPersist() {
    try {
      localStorage.setItem(PLEDGE_KEY, JSON.stringify(draft));
    } catch (_) {}
  }

  function draftSet(patch) {
    draft = { ...draft, ...patch };
    draftPersist();
    Array.from(draftListeners).forEach((cb) => cb(draft));
  }

  function draftGet() {
    return draft;
  }

  function draftSubscribe(cb) {
    draftListeners.add(cb);
    return () => draftListeners.delete(cb);
  }

  /** Abre (ou troca) o rascunho de apoio de uma campanha. */
  function draftStart(campaignId, rewardId, amount) {
    if (rewardId === undefined) rewardId = null;
    if (amount === undefined) amount = 0;
    // Trocar de campanha começa um rascunho novo; a mesma campanha mantém o
    // que já estava preenchido.
    if (draft.campaignId !== campaignId) {
      draftSet({ ...BLANK, campaignId: campaignId, rewardId: rewardId, amount: amount });
      return;
    }
    if (rewardId !== null) draftSet({ rewardId: rewardId, amount: amount || draft.amount });
  }

  /** Ao trocar de faixa, sobe o valor para o mínimo dela quando estiver abaixo. */
  function draftSetReward(rewardId, minAmount) {
    const current = draft.amount;
    draftSet({ rewardId: rewardId, amount: current < minAmount ? minAmount : current });
  }

  global.Draft = {
    get: draftGet,
    subscribe: draftSubscribe,
    start: draftStart,
    setReward: draftSetReward,
    setAmount: (amount) => draftSet({ amount: amount }),
    setAddress: (address) => draftSet({ address: address }),
    setAnonymous: (value) => draftSet({ anonymous: value }),
    setNote: (note) => draftSet({ note: note }),
    setContact: (name, email) => draftSet({ name: name, email: email }),
    finish: (pledgeId) => draftSet({ lastPledgeId: pledgeId }),
    reset: () => draftSet({ ...BLANK }),
  };

  draftLoad();
})(window);
