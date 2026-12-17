(() => {
  const AA = (globalThis.AIArena = globalThis.AIArena || {});

  const TYPE_META = {
    bug: { label: 'BUG HUNTER', cls: 'tag-bug', instruction: 'Tap the exact buggy line in the code' },
    shape: { label: 'MATH SPRINT', cls: 'tag-shape', instruction: 'Lock in the exact shape or value' },
    scenario: { label: 'ARCHITECT CALL', cls: 'tag-scenario', instruction: 'Choose the production-grade engineering call' },
    blitz: { label: 'INTUITION BLITZ', cls: 'tag-blitz', instruction: 'True or False — watch for subtle traps' },
  };

  class AIArenaApp {
    constructor() {
      this.profile = AA.Engine.loadProfile();
      AA.Audio.setMuted(Boolean(this.profile.muted));

      this.activeTab = 'arena';
      this.selectedStance = 'balanced';
      this.deferredInstallPrompt = null;

      // Active match state
      this.match = null;
      this.rafId = null;

      this.cacheElements();
      this.bindEvents();
      this.setupPWA();
      this.renderAllTabs();
      this.switchTab('arena');
    }

    cacheElements() {
      const $ = (id) => document.getElementById(id);
      this.el = {
        appShell: $('app-shell'),
        topEloPill: $('top-elo-pill'),
        soundBtn: $('sound-btn'),
        installBtn: $('install-btn'),

        // Tabs & nav
        bottomNav: $('bottom-nav'),
        tabArena: $('tab-arena'),
        tabDrills: $('tab-drills'),
        tabLadder: $('tab-ladder'),
        viewMatch: $('view-match'),
        viewSummary: $('view-summary'),

        // Arena home elements
        rankTierName: $('rank-tier-name'),
        rankEloNum: $('rank-elo-num'),
        rankNextText: $('rank-next-text'),
        rankProgressFill: $('rank-progress-fill'),
        homeWins: $('home-wins'),
        homeStreak: $('home-streak'),
        homeDailyStreak: $('home-daily-streak'),
        scopeM12Btn: $('scope-m12-btn'),
        scopeAllBtn: $('scope-all-btn'),
        stancePicker: $('stance-picker'),
        playRankedBtn: $('play-ranked-btn'),
        playBlitzBtn: $('play-blitz-btn'),
        blitzBestLabel: $('blitz-best-label'),
        playDailyBtn: $('play-daily-btn'),
        dailyStatusBadge: $('daily-status-badge'),

        // Drills elements
        weakSpotCard: $('weak-spot-card'),
        weakSpotDesc: $('weak-spot-desc'),
        playWeakBtn: $('play-weak-btn'),
        moduleList: $('module-list'),

        // Ladder elements
        standingsList: $('standings-list'),
        historyList: $('history-list'),

        // Match arena elements
        matchExitBtn: $('match-exit-btn'),
        matchModeLabel: $('match-mode-label'),
        matchRoundBadge: $('match-round-badge'),
        matchTimerVal: $('match-timer-val'),
        matchTimerFill: $('match-timer-fill'),
        duelScoreboard: $('duel-scoreboard'),
        blitzScoreboard: $('blitz-scoreboard'),

        playerHpText: $('player-hp-text'),
        playerHpFill: $('player-hp-fill'),
        playerComboPill: $('player-combo-pill'),
        rivalNameText: $('rival-name-text'),
        rivalEloText: $('rival-elo-text'),
        rivalHpText: $('rival-hp-text'),
        rivalHpFill: $('rival-hp-fill'),
        rivalRaceFill: $('rival-race-fill'),
        rivalRaceText: $('rival-race-text'),

        blitzScoreVal: $('blitz-score-val'),
        blitzComboVal: $('blitz-combo-val'),
        blitzAnsweredVal: $('blitz-answered-val'),

        challengeCard: $('challenge-card'),
        qTypeTag: $('q-type-tag'),
        qTopicTag: $('q-topic-tag'),
        qPrompt: $('q-prompt'),
        qFormula: $('q-formula'),
        qCodeBlock: $('q-code-block'),
        qOptions: $('q-options'),
        qFeedbackBanner: $('q-feedback-banner'),
        qFeedbackHeadline: $('q-feedback-headline'),
        qFeedbackExplain: $('q-feedback-explain'),
        qNextBtn: $('q-next-btn'),

        powerBar: $('power-bar'),
        powerPruneBtn: $('power-prune-btn'),
        powerClockBtn: $('power-clock-btn'),
        matchStanceCycleBtn: $('match-stance-cycle-btn'),

        // Summary elements
        summaryBadge: $('summary-badge'),
        summaryTitle: $('summary-title'),
        summarySubtitle: $('summary-subtitle'),
        summaryEloBox: $('summary-elo-box'),
        summaryStats: $('summary-stats'),
        summaryFilmList: $('summary-film-list'),
        summaryRematchBtn: $('summary-rematch-btn'),
        summaryHomeBtn: $('summary-home-btn'),

        // Install modal
        installModal: $('install-modal'),
        installModalClose: $('install-modal-close'),
        nativeInstallRow: $('native-install-row'),
        triggerNativeInstallBtn: $('trigger-native-install-btn'),
      };
    }

    setupPWA() {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }

      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        this.deferredInstallPrompt = e;
        this.el.installBtn.classList.add('is-highlighted');
      });

      window.addEventListener('appinstalled', () => {
        this.deferredInstallPrompt = null;
        this.el.installModal.hidden = true;
        this.el.installBtn.textContent = 'Installed ✓';
      });
    }

    bindEvents() {
      // Bottom tab navigation
      this.el.bottomNav.querySelectorAll('[data-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          AA.Audio.tap();
          this.switchTab(btn.dataset.tab);
        });
      });

      // Top bar controls
      this.el.soundBtn.addEventListener('click', () => {
        const nextMuted = !AA.Audio.muted;
        AA.Audio.setMuted(nextMuted);
        this.profile.muted = nextMuted;
        AA.Engine.saveProfile(this.profile);
        this.updateSoundButton();
        if (!nextMuted) AA.Audio.tap();
      });

      this.el.installBtn.addEventListener('click', async () => {
        AA.Audio.tap();
        if (this.deferredInstallPrompt) {
          this.el.nativeInstallRow.hidden = false;
        } else {
          this.el.nativeInstallRow.hidden = true;
        }
        this.el.installModal.hidden = false;
      });

      this.el.triggerNativeInstallBtn.addEventListener('click', async () => {
        if (!this.deferredInstallPrompt) return;
        this.deferredInstallPrompt.prompt();
        await this.deferredInstallPrompt.userChoice;
        this.deferredInstallPrompt = null;
        this.el.installModal.hidden = true;
      });

      this.el.installModalClose.addEventListener('click', () => {
        this.el.installModal.hidden = true;
      });
      this.el.installModal.addEventListener('click', (e) => {
        if (e.target === this.el.installModal) this.el.installModal.hidden = true;
      });

      // Curriculum Scope toggle
      this.el.scopeM12Btn.addEventListener('click', () => {
        AA.Audio.tap();
        this.profile.scope = 'm12';
        AA.Engine.saveProfile(this.profile);
        this.renderArenaHome();
      });
      this.el.scopeAllBtn.addEventListener('click', () => {
        AA.Audio.tap();
        this.profile.scope = 'all';
        AA.Engine.saveProfile(this.profile);
        this.renderArenaHome();
      });

      // Tactical stance picker
      this.el.stancePicker.querySelectorAll('[data-stance]').forEach((btn) => {
        btn.addEventListener('click', () => {
          AA.Audio.tap();
          this.selectedStance = btn.dataset.stance;
          this.renderStancePicker();
        });
      });

      // Launch game modes
      this.el.playRankedBtn.addEventListener('click', () => {
        AA.Audio.tap();
        this.startMatch({ mode: 'ranked' });
      });
      this.el.playBlitzBtn.addEventListener('click', () => {
        AA.Audio.tap();
        this.startMatch({ mode: 'blitz' });
      });
      this.el.playDailyBtn.addEventListener('click', () => {
        AA.Audio.tap();
        this.startMatch({ mode: 'daily' });
      });
      this.el.playWeakBtn.addEventListener('click', () => {
        AA.Audio.tap();
        this.startMatch({ mode: 'drill', weakOnly: true, title: 'Weak-Spot Repair' });
      });

      // Match controls
      this.el.matchExitBtn.addEventListener('click', () => {
        AA.Audio.tap();
        this.abortMatch();
      });
      this.el.qNextBtn.addEventListener('click', () => {
        AA.Audio.tap();
        this.advanceRound();
      });
      this.el.powerPruneBtn.addEventListener('click', () => this.usePowerPrune());
      this.el.powerClockBtn.addEventListener('click', () => this.usePowerClock());
      this.el.matchStanceCycleBtn.addEventListener('click', () => this.cycleMatchStance());

      // Summary buttons
      this.el.summaryRematchBtn.addEventListener('click', () => {
        AA.Audio.tap();
        if (this.lastMatchConfig) {
          this.startMatch(this.lastMatchConfig);
        } else {
          this.startMatch({ mode: 'ranked' });
        }
      });
      this.el.summaryHomeBtn.addEventListener('click', () => {
        AA.Audio.tap();
        this.renderAllTabs();
        this.switchTab('arena');
      });
    }

    updateSoundButton() {
      const muted = AA.Audio.muted;
      this.el.soundBtn.textContent = muted ? '🔇' : '🔊';
      this.el.soundBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    }

    switchTab(tab) {
      this.activeTab = tab;
      this.el.viewMatch.hidden = true;
      this.el.viewSummary.hidden = true;
      this.el.bottomNav.hidden = false;

      this.el.tabArena.hidden = tab !== 'arena';
      this.el.tabDrills.hidden = tab !== 'drills';
      this.el.tabLadder.hidden = tab !== 'ladder';

      this.el.bottomNav.querySelectorAll('[data-tab]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.tab === tab);
      });

      if (tab === 'drills') this.renderDrillsTab();
      if (tab === 'ladder') this.renderLadderTab();
      if (tab === 'arena') this.renderArenaHome();
    }

    renderAllTabs() {
      this.updateSoundButton();
      this.renderArenaHome();
      this.renderDrillsTab();
      this.renderLadderTab();
    }

    renderStancePicker() {
      this.el.stancePicker.querySelectorAll('[data-stance]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.stance === this.selectedStance);
      });
    }

    renderArenaHome() {
      const p = this.profile;
      const rankInfo = AA.Engine.getRankForElo(p.elo);

      this.el.topEloPill.textContent = `${p.elo} ELO`;
      this.el.rankTierName.textContent = rankInfo.current.name;
      this.el.rankTierName.style.color = rankInfo.current.color;
      this.el.rankEloNum.textContent = `${p.elo}`;
      this.el.rankNextText.textContent = rankInfo.next
        ? `${rankInfo.next.minElo - p.elo} ELO to ${rankInfo.next.name}`
        : 'Peak Division — Grandmaster';
      this.el.rankProgressFill.style.width = `${Math.round(rankInfo.progress * 100)}%`;

      this.el.homeWins.textContent = `${p.wins}W–${p.losses}L`;
      this.el.homeStreak.textContent = p.streak > 0 ? `🔥 ${p.streak}` : '0';
      this.el.homeDailyStreak.textContent = p.dailyStreak > 0 ? `⚡ ${p.dailyStreak}d` : '0d';

      this.el.scopeM12Btn.classList.toggle('is-active', p.scope === 'm12');
      this.el.scopeAllBtn.classList.toggle('is-active', p.scope === 'all');
      this.renderStancePicker();

      this.el.blitzBestLabel.textContent = p.blitzBest > 0 ? `Best: ${p.blitzBest} pts` : '60s Sprint';
      const doneToday = p.lastDailyDate === AA.Engine.todayKey();
      this.el.dailyStatusBadge.textContent = doneToday ? 'Cleared ✓' : '+25 ELO';
      this.el.dailyStatusBadge.classList.toggle('is-done', doneToday);
    }

    renderDrillsTab() {
      const weakCount = AA.Engine.getWeakCount(this.profile);
      this.el.weakSpotDesc.textContent =
        weakCount > 0
          ? `${weakCount} missed concept${weakCount === 1 ? '' : 's'} queued for spaced-repetition repair.`
          : 'No weak spots yet — play a Ranked Duel and missed plays will queue right here.';
      this.el.playWeakBtn.textContent = weakCount > 0 ? `Drill ${weakCount} Weak Spots` : 'Mixed Warm-Up';

      this.el.moduleList.innerHTML = AA.Data.MODULES.map((m) => {
        const stat = AA.Engine.getModuleMastery(this.profile, m.id);
        const badge = m.starter ? '<span class="mod-pill is-focus">Active Track</span>' : '<span class="mod-pill">Unlockable</span>';
        return `
          <div class="module-card">
            <div class="module-card-top">
              <div>
                <div class="module-kicker">${m.short} ${badge}</div>
                <div class="module-name">${m.name}</div>
              </div>
              <button type="button" class="btn-mini-play" data-drill-mod="${m.id}">Drill →</button>
            </div>
            <p class="module-desc">${m.desc}</p>
            <div class="module-bar-row">
              <div class="module-bar"><div class="module-bar-fill" style="width:${stat.pct}%"></div></div>
              <span class="module-stat">${stat.mastered}/${stat.total}</span>
            </div>
          </div>
        `;
      }).join('');

      this.el.moduleList.querySelectorAll('[data-drill-mod]').forEach((btn) => {
        btn.addEventListener('click', () => {
          AA.Audio.tap();
          const modId = parseInt(btn.dataset.drillMod, 10);
          const mod = AA.Data.MODULES.find((m) => m.id === modId);
          this.startMatch({ mode: 'drill', moduleFilter: modId, title: `${mod.short}: ${mod.name}` });
        });
      });
    }

    renderLadderTab() {
      const standings = AA.Engine.getStandings(this.profile);
      this.el.standingsList.innerHTML = standings
        .map((row, idx) => `
          <div class="standing-row ${row.isPlayer ? 'is-player' : ''}">
            <span class="standing-pos">#${idx + 1}</span>
            <div class="standing-info">
              <span class="standing-name">${row.handle}</span>
              <span class="standing-rank" style="color:${row.rank.color}">${row.rank.name} · ${row.tag}</span>
            </div>
            <span class="standing-elo">${row.elo}</span>
          </div>
        `)
        .join('');

      const hist = this.profile.history || [];
      if (hist.length === 0) {
        this.el.historyList.innerHTML = '<p class="empty-note">Play your first Ranked 1v1 Duel to log match history.</p>';
      } else {
        this.el.historyList.innerHTML = hist
          .slice(0, 10)
          .map((h) => {
            const deltaText = h.eloDelta >= 0 ? `+${h.eloDelta}` : `${h.eloDelta}`;
            return `
              <div class="history-row">
                <span class="history-badge ${h.won ? 'is-win' : 'is-loss'}">${h.won ? 'WIN' : 'LOSS'}</span>
                <div class="history-meta">
                  <div class="history-opp">vs ${h.rival}</div>
                  <div class="history-sub">${h.scoreLine} · ${h.accuracy}% acc</div>
                </div>
                <span class="history-delta ${h.eloDelta >= 0 ? 'is-pos' : 'is-neg'}">${deltaText}</span>
              </div>
            `;
          })
          .join('');
      }
    }

    // =========================================================================
    // MATCH LIFECYCLE
    // =========================================================================
    startMatch(config) {
      this.stopLoop();
      this.lastMatchConfig = config;

      const mode = config.mode;
      const isDuel = mode === 'ranked' || mode === 'daily';
      const isBlitz = mode === 'blitz';

      let deck;
      if (mode === 'daily') {
        const seed = AA.Engine.hashString(`daily-${AA.Engine.todayKey()}-${this.profile.scope}`);
        deck = AA.Engine.buildDeck({ scope: this.profile.scope, count: 6, seed, profile: this.profile });
      } else if (isBlitz) {
        deck = AA.Engine.buildDeck({ scope: this.profile.scope, count: 40, profile: this.profile });
      } else if (mode === 'drill') {
        deck = AA.Engine.buildDeck({
          scope: 'all',
          moduleFilter: config.moduleFilter ?? null,
          weakOnly: Boolean(config.weakOnly),
          count: 7,
          profile: this.profile,
        });
      } else {
        deck = AA.Engine.buildDeck({ scope: this.profile.scope, count: 8, profile: this.profile });
      }

      const rival = isDuel
        ? mode === 'daily'
          ? { handle: 'Daily_Sentinel', tag: 'GAUNTLET', elo: this.profile.elo + 20, acc: 0.78, minMs: 4200, maxMs: 9000 }
          : AA.Engine.pickRivalForElo(this.profile.elo)
        : null;

      this.match = {
        mode,
        title:
          config.title ||
          (mode === 'ranked'
            ? 'Ranked 1v1 Duel'
            : mode === 'daily'
              ? 'Daily Gauntlet'
              : mode === 'blitz'
                ? '60s Blitz'
                : 'Module Drill'),
        deck,
        roundIdx: 0,
        maxRounds: isBlitz ? deck.length : Math.min(mode === 'daily' ? 6 : 7, deck.length),
        rival,
        stance: this.selectedStance,

        playerHp: 100,
        rivalHp: 100,
        combo: 0,
        maxCombo: 0,
        score: 0,
        correctCount: 0,
        totalAnswered: 0,
        totalResponseMs: 0,
        reviewLog: [],

        // Power-ups (1 each per match)
        pruneLeft: isBlitz ? 0 : 1,
        clockLeft: isBlitz ? 0 : 1,

        // Per-round timing
        phase: 'playing', // 'playing' | 'feedback' | 'done'
        roundStartMs: 0,
        roundDurationMs: 18000,
        blitzRemainingMs: 60000,
        lastTickMs: 0,
        rivalLockMs: 7000,
        rivalCorrect: true,
        rivalLocked: false,
        prunedIndices: new Set(),
      };

      // Switch view
      this.el.tabArena.hidden = true;
      this.el.tabDrills.hidden = true;
      this.el.tabLadder.hidden = true;
      this.el.viewSummary.hidden = true;
      this.el.bottomNav.hidden = true;
      this.el.viewMatch.hidden = false;

      this.el.matchModeLabel.textContent = this.match.title;
      this.el.duelScoreboard.hidden = !isDuel;
      this.el.blitzScoreboard.hidden = isDuel;
      this.el.powerBar.hidden = isBlitz;

      if (rival) {
        this.el.rivalNameText.textContent = rival.handle;
        this.el.rivalEloText.textContent = `${rival.elo} ELO`;
      }

      this.loadRound();
      this.startLoop();
    }

    abortMatch() {
      this.stopLoop();
      this.match = null;
      this.renderAllTabs();
      this.switchTab('arena');
    }

    loadRound() {
      const m = this.match;
      if (!m) return;

      // Replenish deck in Blitz if player blazes through all questions
      if (m.roundIdx >= m.deck.length) {
        if (m.mode === 'blitz') {
          m.deck = m.deck.concat(AA.Engine.buildDeck({ scope: this.profile.scope, count: 25, profile: this.profile }));
        } else {
          this.finishMatch();
          return;
        }
      }

      const q = m.deck[m.roundIdx];
      const stance = AA.Engine.STANCES[m.stance];

      m.phase = 'playing';
      m.prunedIndices = new Set();
      m.roundStartMs = performance.now();
      m.lastTickMs = m.roundStartMs;
      m.roundDurationMs = (q.type === 'blitz' ? Math.max(10, stance.clockSec - 5) : stance.clockSec) * 1000;

      if (m.rival) {
        const span = m.rival.maxMs - m.rival.minMs;
        m.rivalLockMs = m.rival.minMs + Math.random() * span;
        m.rivalCorrect = Math.random() < m.rival.acc;
        m.rivalLocked = false;
      }

      this.renderScoreboard();
      this.renderPowerBar();
      this.renderChallenge(q);
    }

    renderScoreboard() {
      const m = this.match;
      if (!m) return;

      if (m.mode === 'ranked' || m.mode === 'daily') {
        this.el.matchRoundBadge.textContent = `R${m.roundIdx + 1}/${m.maxRounds}`;
        this.el.playerHpText.textContent = `${Math.max(0, Math.round(m.playerHp))} HP`;
        this.el.playerHpFill.style.width = `${Math.max(0, Math.min(100, m.playerHp))}%`;
        this.el.playerHpFill.classList.toggle('is-danger', m.playerHp <= 35);

        this.el.rivalHpText.textContent = `${Math.max(0, Math.round(m.rivalHp))} HP`;
        this.el.rivalHpFill.style.width = `${Math.max(0, Math.min(100, m.rivalHp))}%`;
        this.el.rivalHpFill.classList.toggle('is-danger', m.rivalHp <= 35);

        this.el.playerComboPill.hidden = m.combo < 2;
        this.el.playerComboPill.textContent = `${m.combo}x STREAK`;
      } else if (m.mode === 'blitz') {
        this.el.matchRoundBadge.textContent = 'BLITZ';
        this.el.blitzScoreVal.textContent = `${m.score}`;
        this.el.blitzComboVal.textContent = `x${Math.min(5, Math.max(1, m.combo + 1))}`;
        this.el.blitzAnsweredVal.textContent = `${m.correctCount}/${m.totalAnswered}`;
      } else {
        this.el.matchRoundBadge.textContent = `Q${m.roundIdx + 1}/${m.maxRounds}`;
        this.el.blitzScoreVal.textContent = `${m.correctCount}/${m.totalAnswered}`;
        this.el.blitzComboVal.textContent = `x${Math.max(1, m.combo)}`;
        this.el.blitzAnsweredVal.textContent = `Mod Drill`;
      }
    }

    renderPowerBar() {
      const m = this.match;
      if (!m) return;
      const q = m.deck[m.roundIdx];
      const canPrune = m.pruneLeft > 0 && m.phase === 'playing' && q && q.type !== 'blitz';
      this.el.powerPruneBtn.disabled = !canPrune;
      this.el.powerPruneBtn.textContent = `✂️ Prune (${m.pruneLeft})`;

      this.el.powerClockBtn.disabled = m.clockLeft <= 0 || m.phase !== 'playing';
      this.el.powerClockBtn.textContent = `⏱️ +7s (${m.clockLeft})`;

      const st = AA.Engine.STANCES[m.stance];
      this.el.matchStanceCycleBtn.textContent = `${st.icon} ${st.name}`;
    }

    renderChallenge(q) {
      const meta = TYPE_META[q.type] || TYPE_META.scenario;
      this.el.qTypeTag.textContent = `${meta.label} · MOD ${q.module}`;
      this.el.qTypeTag.className = `q-type-tag ${meta.cls}`;
      this.el.qTopicTag.textContent = q.topic;
      this.el.qPrompt.innerHTML = formatInlineCode(q.prompt);

      this.el.qFeedbackBanner.hidden = true;
      this.el.challengeCard.classList.remove('shake-hit', 'flash-crit');

      if (q.formula) {
        this.el.qFormula.hidden = false;
        this.el.qFormula.textContent = q.formula;
      } else {
        this.el.qFormula.hidden = true;
      }

      if (q.type === 'bug') {
        this.el.qCodeBlock.hidden = false;
        this.el.qOptions.hidden = true;
        this.el.qCodeBlock.innerHTML = q.lines
          .map(
            (line, idx) => `
              <button type="button" class="code-line-btn" data-ans-idx="${idx}">
                <span class="code-line-num">${idx + 1}</span>
                <code class="code-line-text">${escapeHtml(line)}</code>
              </button>
            `
          )
          .join('');
        this.el.qCodeBlock.querySelectorAll('[data-ans-idx]').forEach((btn) => {
          btn.addEventListener('click', () => this.submitAnswer(parseInt(btn.dataset.ansIdx, 10)));
        });
      } else {
        this.el.qCodeBlock.hidden = true;
        this.el.qOptions.hidden = false;
        const letters = ['A', 'B', 'C', 'D'];
        this.el.qOptions.classList.toggle('is-blitz-grid', q.type === 'blitz');
        this.el.qOptions.innerHTML = q.options
          .map(
            (opt, idx) => `
              <button type="button" class="option-btn" data-ans-idx="${idx}">
                <span class="option-key">${q.type === 'blitz' ? (idx === 0 ? 'T' : 'F') : letters[idx]}</span>
                <span class="option-text">${formatInlineCode(opt)}</span>
              </button>
            `
          )
          .join('');
        this.el.qOptions.querySelectorAll('[data-ans-idx]').forEach((btn) => {
          btn.addEventListener('click', () => this.submitAnswer(parseInt(btn.dataset.ansIdx, 10)));
        });
      }
    }

    usePowerPrune() {
      const m = this.match;
      if (!m || m.phase !== 'playing' || m.pruneLeft <= 0) return;
      const q = m.deck[m.roundIdx];
      if (!q || q.type === 'blitz') return;

      const total = q.type === 'bug' ? q.lines.length : q.options.length;
      const wrongIndices = [];
      for (let i = 0; i < total; i++) {
        if (i !== q.answer) wrongIndices.push(i);
      }
      // Remove up to 2 wrong choices
      const toRemove = Math.min(2, Math.max(1, wrongIndices.length - 1));
      for (let k = 0; k < toRemove; k++) {
        const pickIdx = Math.floor(Math.random() * wrongIndices.length);
        const removed = wrongIndices.splice(pickIdx, 1)[0];
        m.prunedIndices.add(removed);
        const container = q.type === 'bug' ? this.el.qCodeBlock : this.el.qOptions;
        const btn = container.querySelector(`[data-ans-idx="${removed}"]`);
        if (btn) {
          btn.disabled = true;
          btn.classList.add('is-pruned');
        }
      }

      m.pruneLeft -= 1;
      AA.Audio.powerup();
      this.renderPowerBar();
    }

    usePowerClock() {
      const m = this.match;
      if (!m || m.phase !== 'playing' || m.clockLeft <= 0) return;
      m.clockLeft -= 1;
      m.roundDurationMs += 7000;
      if (m.rival && !m.rivalLocked) {
        m.rivalLockMs += 3000;
      }
      AA.Audio.powerup();
      this.renderPowerBar();
    }

    cycleMatchStance() {
      const m = this.match;
      if (!m) return;
      const order = ['balanced', 'aggressive', 'defensive'];
      const next = order[(order.indexOf(m.stance) + 1) % order.length];
      m.stance = next;
      this.selectedStance = next;
      AA.Audio.tap();
      this.renderPowerBar();
    }

    submitAnswer(choiceIdx, timedOut = false) {
      const m = this.match;
      if (!m || m.phase !== 'playing') return;

      const q = m.deck[m.roundIdx];
      const now = performance.now();
      const elapsedMs = Math.max(250, now - m.roundStartMs);
      const isCorrect = !timedOut && choiceIdx === q.answer;
      const stance = AA.Engine.STANCES[m.stance];

      m.totalAnswered += 1;
      m.totalResponseMs += elapsedMs;

      // Persist concept stats for spaced repetition!
      const st = (this.profile.stats[q.id] = this.profile.stats[q.id] || { seen: 0, right: 0, wrong: 0 });
      st.seen += 1;
      if (isCorrect) {
        st.right += 1;
        m.correctCount += 1;
        m.combo += 1;
        if (m.combo > m.maxCombo) m.maxCombo = m.combo;
      } else {
        st.wrong += 1;
        st.lastMissedAt = Date.now();
        m.combo = 0;
      }
      AA.Engine.saveProfile(this.profile);

      // Highlight answer buttons
      const container = q.type === 'bug' ? this.el.qCodeBlock : this.el.qOptions;
      container.querySelectorAll('[data-ans-idx]').forEach((btn) => {
        const idx = parseInt(btn.dataset.ansIdx, 10);
        btn.disabled = true;
        if (idx === q.answer) btn.classList.add('is-correct');
        else if (!timedOut && idx === choiceIdx && !isCorrect) btn.classList.add('is-wrong');
      });

      // Resolve damage / score
      let headline = '';
      let isCrit = false;

      if (m.mode === 'blitz') {
        if (isCorrect) {
          const mult = Math.min(5, m.combo);
          const pts = 100 * mult;
          m.score += pts;
          m.blitzRemainingMs = Math.min(60000, m.blitzRemainingMs + 2000);
          headline = `+${pts} PTS · +2s COMBO x${mult}`;
          AA.Audio.hit(m.combo, mult >= 3);
        } else {
          m.blitzRemainingMs = Math.max(0, m.blitzRemainingMs - 3000);
          headline = 'MISS · -3s TIME PENALTY';
          AA.Audio.miss();
        }
        m.reviewLog.push({ q, isCorrect, elapsedMs, timedOut });
        this.renderScoreboard();
        // Fast transition in Blitz!
        m.phase = 'feedback';
        this.showFeedback(isCorrect, headline, q.explain, true);
        setTimeout(() => {
          if (this.match === m && m.phase === 'feedback') {
            if (m.blitzRemainingMs <= 0) this.finishMatch();
            else this.advanceRound();
          }
        }, isCorrect ? 620 : 1250);
        return;
      }

      if (m.mode === 'ranked' || m.mode === 'daily') {
        const beatRival = !m.rivalLocked;
        const speedBonus = Math.max(0, Math.round((1 - elapsedMs / m.roundDurationMs) * 8));
        const streakBonus = Math.min(10, Math.max(0, (m.combo - 1) * 4));

        if (isCorrect) {
          const baseDmg = beatRival ? 24 : 17;
          const dmg = Math.round((baseDmg + speedBonus + streakBonus) * stance.atkMult);
          m.rivalHp = Math.max(0, m.rivalHp - dmg);
          isCrit = beatRival;
          headline = beatRival
            ? `FIRST STRIKE CRIT · -${dmg} RIVAL HP`
            : `CLUTCH COUNTER · -${dmg} RIVAL HP`;
          if (!beatRival && m.rivalCorrect) {
            const chip = Math.round(7 * stance.defMult);
            m.playerHp = Math.max(1, m.playerHp - chip);
            headline = `COUNTERED! -${dmg} RIVAL · -${chip} YOU`;
          }
          AA.Audio.hit(m.combo, isCrit);
          if (isCrit) this.el.challengeCard.classList.add('flash-crit');
        } else {
          const rivalHit = Math.round((m.rivalCorrect ? 26 : 16) * stance.defMult);
          m.playerHp = Math.max(0, m.playerHp - rivalHit);
          headline = timedOut
            ? `SHOT CLOCK EXPIRED · -${rivalHit} HP`
            : `RIVAL STRIKES · -${rivalHit} HP`;
          AA.Audio.miss();
          this.el.challengeCard.classList.add('shake-hit');
        }
      } else {
        // Drill mode
        if (isCorrect) {
          headline = `SHARP CALL · ${(elapsedMs / 1000).toFixed(1)}s`;
          AA.Audio.hit(m.combo, false);
        } else {
          headline = timedOut ? 'TIME UP — REVIEW CONCEPT' : 'MISSED — LOCK THIS IN';
          AA.Audio.miss();
          this.el.challengeCard.classList.add('shake-hit');
        }
      }

      m.reviewLog.push({ q, isCorrect, elapsedMs, timedOut });
      m.phase = 'feedback';
      this.renderScoreboard();
      this.renderPowerBar();
      this.showFeedback(isCorrect, headline, q.explain, false);
    }

    showFeedback(isCorrect, headline, explain, isBlitz) {
      this.el.qFeedbackBanner.hidden = false;
      this.el.qFeedbackBanner.classList.toggle('is-good', isCorrect);
      this.el.qFeedbackBanner.classList.toggle('is-bad', !isCorrect);
      this.el.qFeedbackHeadline.textContent = headline;
      this.el.qFeedbackExplain.innerHTML = formatInlineCode(explain);

      const m = this.match;
      const matchWillEnd =
        (m.mode === 'ranked' || m.mode === 'daily') &&
        (m.playerHp <= 0 || m.rivalHp <= 0 || m.roundIdx + 1 >= m.maxRounds);
      this.el.qNextBtn.hidden = isBlitz;
      this.el.qNextBtn.textContent = matchWillEnd || m.roundIdx + 1 >= m.maxRounds ? 'View Breakdown →' : 'Next Round →';
    }

    advanceRound() {
      const m = this.match;
      if (!m) return;

      if (m.mode === 'ranked' || m.mode === 'daily') {
        if (m.playerHp <= 0 || m.rivalHp <= 0 || m.roundIdx + 1 >= m.maxRounds) {
          this.finishMatch();
          return;
        }
      } else if (m.mode === 'drill') {
        if (m.roundIdx + 1 >= m.maxRounds) {
          this.finishMatch();
          return;
        }
      } else if (m.mode === 'blitz' && m.blitzRemainingMs <= 0) {
        this.finishMatch();
        return;
      }

      m.roundIdx += 1;
      this.loadRound();
    }

    finishMatch() {
      const m = this.match;
      if (!m) return;
      this.stopLoop();
      m.phase = 'done';

      const acc = m.totalAnswered > 0 ? Math.round((m.correctCount / m.totalAnswered) * 100) : 0;
      const avgSec = m.totalAnswered > 0 ? (m.totalResponseMs / m.totalAnswered / 1000).toFixed(1) : '0.0';

      let badge = 'COMPLETE';
      let title = 'Session Complete';
      let subtitle = '';
      let eloHtml = '';
      let won = true;

      if (m.mode === 'ranked' || m.mode === 'daily') {
        won = m.rivalHp <= 0 || (m.playerHp > 0 && m.playerHp >= m.rivalHp);
        const prevRank = AA.Engine.getRankForElo(this.profile.elo).current;
        const prevElo = this.profile.elo;

        let bonus = 0;
        if (won && m.correctCount === m.totalAnswered && m.totalAnswered >= 3) bonus += 6;
        if (m.mode === 'daily' && won && this.profile.lastDailyDate !== AA.Engine.todayKey()) {
          bonus += 15;
          this.profile.dailyStreak += 1;
          this.profile.lastDailyDate = AA.Engine.todayKey();
        }

        const delta = AA.Engine.computeEloDelta(prevElo, m.rival.elo, won, bonus);
        this.profile.elo = Math.max(800, prevElo + delta);
        if (this.profile.elo > this.profile.peakElo) this.profile.peakElo = this.profile.elo;

        if (won) {
          this.profile.wins += 1;
          this.profile.streak += 1;
          if (this.profile.streak > this.profile.bestStreak) this.profile.bestStreak = this.profile.streak;
        } else {
          this.profile.losses += 1;
          this.profile.streak = 0;
        }

        const scoreLine = `${Math.round(m.playerHp)}–${Math.round(m.rivalHp)} HP`;
        this.profile.history.unshift({
          rival: m.rival.handle,
          won,
          scoreLine,
          accuracy: acc,
          eloDelta: delta,
          at: Date.now(),
        });
        this.profile.history = this.profile.history.slice(0, 20);
        AA.Engine.saveProfile(this.profile);

        const newRank = AA.Engine.getRankForElo(this.profile.elo).current;
        const promoted = newRank.minElo > prevRank.minElo;

        badge = won ? (promoted ? `PROMOTED · ${newRank.name.toUpperCase()}` : 'VICTORY') : 'DEFEAT';
        title = won ? `You defeated ${m.rival.handle}` : `${m.rival.handle} took the match`;
        subtitle = won
          ? `Final Integrity ${scoreLine} · ${acc}% accuracy`
          : `Final Integrity ${scoreLine} · Review missed plays below and run it back!`;

        eloHtml = `
          <div class="elo-change-pill ${delta >= 0 ? 'is-pos' : 'is-neg'}">
            <span>${prevElo}</span>
            <span>→</span>
            <strong>${this.profile.elo} ELO</strong>
            <span class="elo-delta-tag">${delta >= 0 ? `+${delta}` : delta}</span>
          </div>
        `;
        if (won) AA.Audio.victory();
        else AA.Audio.defeat();
      } else if (m.mode === 'blitz') {
        const isRecord = m.score > this.profile.blitzBest;
        if (isRecord) {
          this.profile.blitzBest = m.score;
          AA.Engine.saveProfile(this.profile);
        }
        badge = isRecord ? 'NEW PERSONAL BEST' : 'BLITZ FINISHED';
        title = `${m.score} Points`;
        subtitle = `${m.correctCount} right out of ${m.totalAnswered} in 60 seconds`;
        eloHtml = `<div class="elo-change-pill is-pos"><strong>Best: ${this.profile.blitzBest} pts</strong></div>`;
        AA.Audio.victory();
      } else {
        badge = acc >= 80 ? 'SHARP DRILL' : 'DRILL COMPLETE';
        title = `${m.correctCount} / ${m.totalAnswered} Locked In`;
        subtitle = `${m.title} · Avg speed ${avgSec}s`;
        eloHtml = `<div class="elo-change-pill is-pos"><strong>Accuracy ${acc}%</strong></div>`;
        AA.Audio.victory();
      }

      this.el.viewMatch.hidden = true;
      this.el.viewSummary.hidden = false;
      this.el.summaryBadge.textContent = badge;
      this.el.summaryBadge.className = `summary-badge ${won ? 'is-win' : 'is-loss'}`;
      this.el.summaryTitle.textContent = title;
      this.el.summarySubtitle.textContent = subtitle;
      this.el.summaryEloBox.innerHTML = eloHtml;

      this.el.summaryStats.innerHTML = `
        <div class="s-stat"><span>Accuracy</span><strong>${acc}%</strong></div>
        <div class="s-stat"><span>Avg Speed</span><strong>${avgSec}s</strong></div>
        <div class="s-stat"><span>Max Streak</span><strong>${m.maxCombo}x</strong></div>
      `;

      // Film Room: show missed questions FIRST so the player learns immediately
      const sortedReview = [...m.reviewLog].sort((a, b) => Number(a.isCorrect) - Number(b.isCorrect));
      this.el.summaryFilmList.innerHTML = sortedReview
        .map((item) => {
          const correctText =
            item.q.type === 'bug'
              ? `Line ${item.q.answer + 1}: ${item.q.lines[item.q.answer].trim()}`
              : item.q.options[item.q.answer];
          return `
            <details class="film-item ${item.isCorrect ? 'is-right' : 'is-missed'}" ${!item.isCorrect ? 'open' : ''}>
              <summary class="film-summary">
                <span class="film-dot ${item.isCorrect ? 'is-right' : 'is-missed'}">${item.isCorrect ? '✓' : '✕'}</span>
                <span class="film-topic">Mod ${item.q.module} · ${item.q.topic}</span>
                <span class="film-time">${(item.elapsedMs / 1000).toFixed(1)}s</span>
              </summary>
              <div class="film-body">
                <p class="film-q">${formatInlineCode(item.q.prompt)}</p>
                <p class="film-ans"><strong>Answer:</strong> ${formatInlineCode(correctText)}</p>
                <p class="film-exp">${formatInlineCode(item.q.explain)}</p>
              </div>
            </details>
          `;
        })
        .join('');

      this.el.topEloPill.textContent = `${this.profile.elo} ELO`;
    }

    startLoop() {
      const tick = (now) => {
        const m = this.match;
        if (!m) return;

        if (m.phase === 'playing') {
          if (m.mode === 'blitz') {
            const dt = now - m.lastTickMs;
            m.lastTickMs = now;
            m.blitzRemainingMs = Math.max(0, m.blitzRemainingMs - dt);
            const pct = (m.blitzRemainingMs / 60000) * 100;
            this.el.matchTimerVal.textContent = `${(m.blitzRemainingMs / 1000).toFixed(1)}s`;
            this.el.matchTimerFill.style.width = `${pct}%`;
            this.el.matchTimerFill.classList.toggle('is-low', m.blitzRemainingMs < 12000);
            if (m.blitzRemainingMs <= 0) {
              this.finishMatch();
              return;
            }
          } else {
            const elapsed = now - m.roundStartMs;
            const rem = Math.max(0, m.roundDurationMs - elapsed);
            const pct = (rem / m.roundDurationMs) * 100;
            this.el.matchTimerVal.textContent = `${(rem / 1000).toFixed(1)}s`;
            this.el.matchTimerFill.style.width = `${pct}%`;
            this.el.matchTimerFill.classList.toggle('is-low', rem < 5000);

            if (m.rival) {
              const rivalPct = Math.min(100, (elapsed / m.rivalLockMs) * 100);
              this.el.rivalRaceFill.style.width = `${rivalPct}%`;
              if (elapsed >= m.rivalLockMs && !m.rivalLocked) {
                m.rivalLocked = true;
              }
              this.el.rivalRaceText.textContent = m.rivalLocked
                ? `${m.rival.handle} locked in!`
                : `${m.rival.handle} analyzing...`;
              this.el.rivalRaceText.classList.toggle('is-locked', m.rivalLocked);
            }

            if (rem <= 0) {
              this.submitAnswer(-1, true);
            }
          }
        }

        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function formatInlineCode(str) {
    const safe = escapeHtml(str);
    return safe
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
  }

  document.addEventListener('DOMContentLoaded', () => {
    AA.app = new AIArenaApp();
  });
})();
