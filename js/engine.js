(() => {
  const AA = (globalThis.AIArena = globalThis.AIArena || {});
  const STORAGE_KEY = 'ai_arena_profile_v1';

  const RANKS = [
    { id: 'bronze-3', name: 'Bronze III', tier: 'Bronze', minElo: 0, color: '#b57b4c' },
    { id: 'bronze-2', name: 'Bronze II', tier: 'Bronze', minElo: 950, color: '#c98a55' },
    { id: 'bronze-1', name: 'Bronze I', tier: 'Bronze', minElo: 1030, color: '#d89b63' },
    { id: 'silver-2', name: 'Silver II', tier: 'Silver', minElo: 1120, color: '#9fb2c2' },
    { id: 'silver-1', name: 'Silver I', tier: 'Silver', minElo: 1220, color: '#bfd0de' },
    { id: 'gold-2', name: 'Gold II', tier: 'Gold', minElo: 1330, color: '#dfb04f' },
    { id: 'gold-1', name: 'Gold I', tier: 'Gold', minElo: 1450, color: '#f2c86b' },
    { id: 'plat-1', name: 'Platinum', tier: 'Platinum', minElo: 1580, color: '#58c7b8' },
    { id: 'diamond', name: 'Diamond', tier: 'Diamond', minElo: 1730, color: '#6cbcf0' },
    { id: 'gm', name: 'Grandmaster', tier: 'Grandmaster', minElo: 1900, color: '#f3ede2' },
  ];

  const RIVALS = [
    { id: 'r1', handle: 'Tolu_NumPy', tag: 'MOD 1', elo: 960, acc: 0.62, minMs: 5800, maxMs: 11200, style: 'Balanced' },
    { id: 'r2', handle: 'Kaito_Vec', tag: 'MATH', elo: 1015, acc: 0.68, minMs: 5200, maxMs: 10400, style: 'Fast Starter' },
    { id: 'r3', handle: 'Zara_ReAct', tag: 'AGENT', elo: 1080, acc: 0.72, minMs: 4900, maxMs: 9800, style: 'Aggressive' },
    { id: 'r4', handle: 'Amara_Tools', tag: 'GUARD', elo: 1160, acc: 0.76, minMs: 4400, maxMs: 9200, style: 'Defensive' },
    { id: 'r5', handle: 'Devon_Eval', tag: 'RAG', elo: 1260, acc: 0.80, minMs: 4100, maxMs: 8500, style: 'Methodical' },
    { id: 'r6', handle: 'Sora_PyTorch', tag: 'GRAD', elo: 1380, acc: 0.84, minMs: 3700, maxMs: 7900, style: 'Speed Demon' },
    { id: 'r7', handle: 'Lina_GPT', tag: 'ATTN', elo: 1510, acc: 0.87, minMs: 3300, maxMs: 7200, style: 'Precision' },
    { id: 'r8', handle: 'Viktor_LoRA', tag: 'RANK8', elo: 1660, acc: 0.90, minMs: 2900, maxMs: 6500, style: 'Relentless' },
    { id: 'r9', handle: 'KarpathyBot', tag: 'ZERO2H', elo: 1850, acc: 0.93, minMs: 2500, maxMs: 5800, style: 'Final Boss' },
  ];

  const STANCES = {
    balanced: { id: 'balanced', name: 'Balanced', icon: '⚖️', clockSec: 18, atkMult: 1.0, defMult: 1.0, desc: 'Standard clock & damage' },
    aggressive: { id: 'aggressive', name: 'Aggressive', icon: '⚔️', clockSec: 13, atkMult: 1.4, defMult: 1.3, desc: '13s clock · +40% dmg · higher risk' },
    defensive: { id: 'defensive', name: 'Defensive', icon: '🛡️', clockSec: 23, atkMult: 0.82, defMult: 0.6, desc: '23s clock · -40% damage taken' },
  };

  function getRankForElo(elo) {
    let current = RANKS[0];
    let next = RANKS[1];
    for (let i = 0; i < RANKS.length; i++) {
      if (elo >= RANKS[i].minElo) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const span = next ? next.minElo - current.minElo : 1;
    const progress = next ? Math.max(0, Math.min(1, (elo - current.minElo) / span)) : 1;
    return { current, next, progress };
  }

  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function defaultProfile() {
    return {
      handle: 'You',
      elo: 1000,
      peakElo: 1000,
      wins: 0,
      losses: 0,
      streak: 0,
      bestStreak: 0,
      blitzBest: 0,
      dailyStreak: 0,
      lastDailyDate: null,
      scope: 'm12', // 'm12' (Modules 1-2 focus) | 'all' (Modules 1-6)
      muted: false,
      stats: {}, // questionId -> { seen, right, wrong, lastMissedAt }
      history: [], // recent matches
    };
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultProfile();
      return { ...defaultProfile(), ...JSON.parse(raw) };
    } catch {
      return defaultProfile();
    }
  }

  function saveProfile(profile) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore quota/private mode errors
    }
  }

  function pickRivalForElo(elo) {
    // Pick a rival close to player's ELO with slight variety
    const sorted = [...RIVALS].sort((a, b) => Math.abs(a.elo - elo) - Math.abs(b.elo - elo));
    const pool = sorted.slice(0, Math.min(3, sorted.length));
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    // Jitter rival ELO slightly so matches feel fresh
    const jitter = Math.round((Math.random() * 2 - 1) * 18);
    return { ...chosen, elo: Math.max(900, chosen.elo + jitter) };
  }

  function computeEloDelta(playerElo, rivalElo, won, bonus = 0) {
    const K = 32;
    const expected = 1 / (1 + Math.pow(10, (rivalElo - playerElo) / 400));
    const score = won ? 1 : 0;
    const base = Math.round(K * (score - expected));
    if (won) return Math.max(12, base + bonus);
    return Math.min(-8, base);
  }

  /**
   * Build a smart shuffled question deck prioritizing missed/unseen concepts.
   */
  function buildDeck({ scope = 'm12', moduleFilter = null, weakOnly = false, count = 10, seed = null, profile }) {
    const all = AA.Data.QUESTIONS;
    let pool = all.filter((q) => {
      if (moduleFilter !== null) return q.module === moduleFilter;
      if (scope === 'm12') return q.module <= 2;
      return true;
    });

    if (weakOnly && profile?.stats) {
      const weak = pool.filter((q) => {
        const s = profile.stats[q.id];
        return s && s.wrong > 0 && s.wrong >= s.right;
      });
      if (weak.length >= 3) {
        pool = weak;
      } else {
        // Prioritize any missed questions first, then unseen
        const missed = all.filter((q) => (profile.stats[q.id]?.wrong || 0) > 0);
        if (missed.length > 0) {
          const rest = pool.filter((q) => !missed.includes(q));
          pool = [...missed, ...rest];
        }
      }
    }

    const rng = seed !== null ? seededRng(seed) : Math.random;

    // Score each question so missed & unseen appear slightly more often without feeling repetitive
    const scored = pool.map((q) => {
      const st = profile?.stats?.[q.id];
      let priority = rng();
      if (!weakOnly && seed === null) {
        if (!st) priority += 0.35; // boost unseen
        else if (st.wrong > st.right) priority += 0.55; // spaced repetition boost!
      }
      return { q, priority };
    });

    scored.sort((a, b) => b.priority - a.priority);
    const chosen = scored.slice(0, Math.min(count, scored.length)).map((item) => shuffleOptions(item.q, rng));
    return chosen;
  }

  /**
   * Shuffle options for scenario & shape questions (preserve line order for 'bug' and True/False for 'blitz').
   */
  function shuffleOptions(q, rng = Math.random) {
    if (q.type === 'bug' || q.type === 'blitz') {
      return { ...q };
    }
    const pairs = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answer }));
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }
    return {
      ...q,
      options: pairs.map((p) => p.text),
      answer: pairs.findIndex((p) => p.isCorrect),
    };
  }

  function getWeakCount(profile) {
    if (!profile?.stats) return 0;
    return Object.values(profile.stats).filter((s) => s.wrong > 0 && s.wrong >= s.right).length;
  }

  function getModuleMastery(profile, moduleId) {
    const qs = AA.Data.QUESTIONS.filter((q) => q.module === moduleId);
    if (qs.length === 0) return { mastered: 0, total: 0, pct: 0 };
    let mastered = 0;
    for (const q of qs) {
      const s = profile.stats?.[q.id];
      if (s && s.right > 0 && s.right >= s.wrong) mastered++;
    }
    return {
      mastered,
      total: qs.length,
      pct: Math.round((mastered / qs.length) * 100),
    };
  }

  function getStandings(profile) {
    const list = RIVALS.map((r) => ({
      handle: r.handle,
      tag: r.tag,
      elo: r.elo,
      isPlayer: false,
      rank: getRankForElo(r.elo).current,
    }));
    list.push({
      handle: profile.handle === 'You' ? 'You' : `${profile.handle} (You)`,
      tag: 'YOU',
      elo: profile.elo,
      isPlayer: true,
      rank: getRankForElo(profile.elo).current,
    });
    list.sort((a, b) => b.elo - a.elo);
    return list;
  }

  AA.Engine = {
    RANKS,
    RIVALS,
    STANCES,
    getRankForElo,
    todayKey,
    hashString,
    loadProfile,
    saveProfile,
    pickRivalForElo,
    computeEloDelta,
    buildDeck,
    getWeakCount,
    getModuleMastery,
    getStandings,
  };
})();
