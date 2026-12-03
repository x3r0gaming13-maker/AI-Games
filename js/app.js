/* ============================================================
   GameHub — app shell: catalog, navigation, search, stats
   ============================================================ */
(function () {
  'use strict';

  /* ---------- Game catalog (single source of truth) ---------- */
  const CATEGORIES = {
    arcade:     { label: 'Arcade',     icon: '🕹️' },
    adventure:  { label: 'Adventure',  icon: '🗺️' },
    puzzle:     { label: 'Puzzle',     icon: '🧩' },
    classics:   { label: 'Classics',   icon: '🏆' },
    rhythm:     { label: 'Rhythm',     icon: '🎵' },
    multiplayer:{ label: 'Multiplayer',icon: '🌐' },
    tools:      { label: 'Tools',      icon: '🛠️' },
  };

  const GAMES = [
    { id:'brawl',    name:'Pixel Brawl',            icon:'🥊', cat:'multiplayer', play:'Play',
      desc:'Original 4-player platform fighter with knockback, stocks, special attacks, and a moving stage. Local or online.' },
    { id:'br10',     name:'2D Battle Royale Online',icon:'👑', cat:'multiplayer', play:'Play',
      desc:'Online-only battle royale for up to 10 players. Loot, shoot, and be the last player standing.' },
    { id:'battle',   name:'2D Battle Royale',       icon:'🪂', cat:'arcade', play:'Play',
      desc:'Loot, fight bots, and survive the shrinking storm.' },
    { id:'soulbound',name:'Soulbound: Pixel Quest', icon:'💠', cat:'adventure', play:'Play',
      desc:'A pixel-art RPG adventure with five enemies and a boss battle.' },
    { id:'hulktale', name:'HULKTALE',               icon:'💚', cat:'adventure', play:'Play',
      desc:'An Undertale parody starring the Hulk. Meet Flowey, Toriel, Sans, and Papyrus in this pixel-art adventure.' },
    { id:'deltatale',name:'Deltatale',              icon:'📜', cat:'adventure', play:'Play',
      desc:'A story-driven RPG adventure where you explore a strange world, meet unusual characters, face mysterious enemies, and make choices that shape your journey.' },
    { id:'rhythm',   name:'Neon Showdown',          icon:'🎤', cat:'rhythm', play:'Play',
      desc:'An original four-lane rhythm battle with an electronic soundtrack.', records:true },
    { id:'editor',   name:'Neon Chart Editor',      icon:'🛠️', cat:'rhythm', play:'Open',
      desc:'Create rhythm charts, preview them, save JSON, and export an original WAV click track.' },
    { id:'snake',    name:'Snake',                 icon:'🐍', cat:'arcade', play:'Play',
      desc:'The forbidden game has been declassified. Classic snake — grow, dodge, and beat your best.', records:true },
    { id:'meteor',   name:'Meteor Dodge',          icon:'☄️', cat:'arcade', play:'Play',
      desc:'Move left and right and survive the falling meteors.', records:true },
    { id:'pong',     name:'Mini Pong',             icon:'🏓', cat:'classics', play:'Play',
      desc:'Use your paddle to beat the computer. First to 7 wins.', records:true },
    { id:'memory',   name:'Memory Match',          icon:'🧠', cat:'puzzle', play:'Play',
      desc:'Flip cards and find every matching pair.', records:true },
    { id:'tictactoe',name:'Tic-Tac-Toe',           icon:'❌', cat:'puzzle', play:'Play',
      desc:'Classic strategy game — challenge the CPU or a friend.', records:true },
    { id:'reaction', name:'Reaction Rush',         icon:'⚡', cat:'classics', play:'Play',
      desc:'Wait for green, then click as fast as you can.', records:true },
    { id:'clicker',  name:'Clicker Simulator',      icon:'🖱️', cat:'classics', play:'Play',
      desc:'Click, upgrade your power, and build an automatic coin empire.' },
    { id:'proxy',    name:'Nebula Search',         icon:'🌐', cat:'tools', play:'Open',
      desc:'A browser-style launchpad with quick links and an embedded viewer for sites that allow it.' },
  ];

  /* ---------- Stats / records (localStorage) ---------- */
  const STATS_KEY = 'gamehubStats';
  function loadStats() {
    try { return JSON.parse(localStorage.getItem(STATS_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveStats(s) {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) {}
  }

  const GH = window.GH = {
    games: GAMES,
    categories: CATEGORIES,

    /** Get the stored record for a game id. */
    stat(id) { return loadStats()[id] || null; },

    /**
     * Record a score. Returns true if it is a new best.
     * opts: { label, better: 'high'|'low' }
     */
    record(id, value, opts) {
      opts = opts || {};
      const better = opts.better || 'high';
      const stats = loadStats();
      const cur = stats[id];
      const isBetter = !cur || (better === 'high' ? value > cur.value : value < cur.value);
      if (isBetter) {
        stats[id] = { value: value, label: opts.label || 'Best', at: Date.now() };
        saveStats(stats);
        GH.refreshBadges();
      }
      return isBetter;
    },

    /** Read a legacy per-game localStorage number (used by older games). */
    legacy(key) {
      const n = Number(localStorage.getItem(key));
      return Number.isFinite(n) && n > 0 ? n : null;
    },

    /** Navigate to a game screen by section id ('home' returns to the hub). */
    go(id) {
      const home = document.getElementById('home');
      document.querySelectorAll('main > .player').forEach(s => s.classList.add('hidden'));
      if (id === 'home') {
        home.classList.remove('hidden');
        document.dispatchEvent(new CustomEvent('gh:home'));
      } else {
        home.classList.add('hidden');
        const sec = document.getElementById(id);
        if (sec) sec.classList.remove('hidden');
        document.dispatchEvent(new CustomEvent('gh:open', { detail: id }));
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    /** Register a callback fired when a game screen opens. Returns unregister fn. */
    onOpen(id, fn) {
      const handler = e => { if (e.detail === id) fn(); };
      document.addEventListener('gh:open', handler);
      return () => document.removeEventListener('gh:open', handler);
    },

    /** True if a game section is currently on screen. */
    visible(id) {
      const s = document.getElementById(id);
      return !!s && !s.classList.contains('hidden');
    },

    /** True if the event target is a text field (don't hijack typing). */
    typing(e) {
      const t = e.target;
      return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    },

    /** Register a callback fired when returning home. */
    onHome(fn) {
      const handler = () => fn();
      document.addEventListener('gh:home', handler);
      return () => document.removeEventListener('gh:home', handler);
    },

    refreshBadges() {
      document.querySelectorAll('.game[data-id]').forEach(card => {
        const badge = card.querySelector('.record-badge');
        if (!badge) return;
        const rec = GH.stat(card.dataset.id);
        badge.textContent = rec ? `🏆 ${rec.label}: ${rec.value}` : '';
      });
    },
  };

  /* ---------- Render catalog ---------- */
  const grid = document.getElementById('games');
  const search = document.getElementById('search');
  const filtersEl = document.getElementById('filters');
  let activeCat = 'all';

  function catLabel(id) { return (CATEGORIES[id] && CATEGORIES[id].label) || id; }

  function render() {
    grid.innerHTML = '';
    let shown = 0;
    GAMES.forEach(g => {
      if (activeCat !== 'all' && g.cat !== activeCat) return;
      const q = (search.value || '').trim().toLowerCase();
      const hay = (g.name + ' ' + g.desc + ' ' + g.cat + ' ' + catLabel(g.cat) + ' ' + (g.tags || '')).toLowerCase();
      if (q && !hay.includes(q)) return;
      shown++;

      const card = document.createElement('article');
      card.className = 'game';
      card.dataset.id = g.id;
      card.dataset.name = g.name;
      card.innerHTML = `
        <div class="top">
          <span class="cat-tag">${catLabel(g.cat)}</span>
        </div>
        <div class="icon">${g.icon}</div>
        <h3>${g.name}</h3>
        <p>${g.desc}</p>
        <div class="record-badge"></div>
        <button class="play" type="button" ${g.comingSoon ? 'disabled' : ''}>${g.play || 'Play'}</button>`;
      card.addEventListener('click', () => { if (!g.comingSoon) GH.go(g.id); });
      grid.appendChild(card);
    });

    if (!shown) {
      grid.innerHTML = `<div class="no-results"><div class="big">🕹️</div>
        <div><b>No games found.</b> Try a different search or category.</div></div>`;
    }
    GH.refreshBadges();
  }

  /* ---------- Filters ---------- */
  function renderFilters() {
    filtersEl.innerHTML = '';
    const cats = ['all', ...Object.keys(CATEGORIES)];
    cats.forEach(c => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (activeCat === c ? ' active' : '');
      b.textContent = c === 'all' ? '✨ All Games' : `${CATEGORIES[c].icon} ${CATEGORIES[c].label}`;
      b.onclick = () => { activeCat = c; renderFilters(); render(); };
      filtersEl.appendChild(b);
    });
  }

  search.addEventListener('input', render);

  /* "/" focuses search, Esc clears it */
  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
      e.preventDefault();
      search.focus();
    } else if (e.key === 'Escape' && document.activeElement === search) {
      search.value = '';
      render();
      search.blur();
    }
  });

  /* ---------- Surprise me ---------- */
  const surprise = document.getElementById('surprise');
  if (surprise) {
    surprise.addEventListener('click', () => {
      const g = GAMES[Math.floor(Math.random() * GAMES.length)];
      if (!g.comingSoon) GH.go(g.id);
    });
  }

  /* ---------- Back buttons ---------- */
  document.querySelectorAll('[data-back]').forEach(btn => {
    btn.addEventListener('click', () => GH.go('home'));
  });

  /* Migrate legacy per-game records into the shared store (once). */
  (function migrate() {
    const legacy = [
      ['meteor', 'meteorBest', v => `Survived ${Math.floor(v)} pts`],
      ['reaction', 'reactionBest', v => `${v} ms`],
      ['snake', 'snakeBest', v => `${v} pts`],
      ['tictactoe', 'tttBest', v => `${v} pts`],
    ];
    const stats = loadStats();
    let dirty = false;
    legacy.forEach(([id, key, label]) => {
      if (stats[id]) return;
      const n = GH.legacy(key);
      if (n != null) {
        stats[id] = { value: n, label: label(n), at: Date.now() };
        dirty = true;
      }
    });
    if (dirty) saveStats(stats);
  })();

  renderFilters();
  render();
})();
