/* Pixel Brawl — 4-player platform fighter, local or online (PeerJS) */
(function () {
  'use strict';

  const sec = document.getElementById('brawl');
  const c = document.getElementById('brawlCanvas');
  const x = c.getContext('2d');
  const st = document.getElementById('brawlStatus');
  const se = document.getElementById('brawlStocks');
  const me = document.getElementById('brawlMode');
  const os = document.getElementById('brawlOnlineStatus');
  const W = c.width, H = c.height;

  const C = [
    { l: 'a', r: 'd', j: 'w', a: 'f', s: 'g' },
    { l: 'arrowleft', r: 'arrowright', j: 'arrowup', a: 'k', s: 'l' },
    { l: 'j', r: 'l', j: 'i', a: 'o', s: 'p' },
    { l: 'n', r: 'm', j: 'h', a: 'u', s: 'y' }
  ];
  const cols = ['#38bdf8', '#fb7185', '#facc15', '#a78bfa'];
  const names = ['Bolt', 'Nova', 'Pixel', 'Echo'];
  const ps = [
    { x: 330, y: 405, w: 240, h: 18 },
    { x: 100, y: 310, w: 170, h: 16 },
    { x: 630, y: 310, w: 170, h: 16 },
    { x: 405, y: 245, w: 90, h: 14 }
  ];

  let keys = new Set(), fs = [], parts = [], run = false, win = null,
      last = 0, mode = 'local', slot = 0, peer = null, conns = [],
      room = '', sendT = 0, stateT = 0, rin = [{}, {}, {}, {}],
      dtG = .016, playerCount = 1;

  const mk = i => ({
    id: i, x: 170 + i * 185, y: 200, vx: 0, vy: 0, p: 0, stocks: 3,
    jumps: 2, face: i % 2 ? -1 : 1, atk: 0, cd: 0, sp: 0, inv: 0, dead: 0, jk: 0, ak: 0, sk: 0
  });

  const inp = i => {
    const q = C[i];
    return { l: keys.has(q.l), r: keys.has(q.r), j: keys.has(q.j), a: keys.has(q.a), s: keys.has(q.s) };
  };

  function reset() {
    fs = [0, 1, 2, 3].map(mk);
    for (let i = playerCount; i < 4; i++) fs[i].dead = 1;
    run = false; win = null; parts = [];
    st.textContent = 'Press Start Match.';
    se.textContent = '3';
    me.textContent = mode === 'local' ? 'Local 1–4 Player' : 'Online Room ' + room + ' • You are P' + (slot + 1);
  }

  function recordWin() {
    if (!win) return;
    const youWon = mode === 'local' || win.id === slot;
    if (!youWon) return;
    const prev = GH.stat('brawl');
    GH.record('brawl', (prev ? prev.value : 0) + 1, { label: 'Matches won' });
  }

  function burst(f) {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.283, s = 50 + Math.random() * 150;
      parts.push({ x: f.x, y: f.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: .35, c: cols[f.id] });
    }
  }

  function ko(f) {
    f.stocks--; burst(f);
    if (f.stocks <= 0) f.dead = 1;
    else {
      f.x = 170 + f.id * 185; f.y = 120; f.vx = f.vy = 0;
      f.p = 0; f.jumps = 2; f.inv = 1.5;
    }
  }

  function hit(a, b, d, k) {
    b.p += d;
    b.vx += k * a.face * (1 + b.p / 100);
    b.vy -= k * .45 * (1 + b.p / 100);
    burst(b);
  }

  function atk(f) {
    if (f.atk || f.cd || f.dead) return;
    f.atk = .15; f.cd = .25;
    for (const b of fs) {
      if (b !== f && !b.dead && b.inv <= 0 && Math.abs(b.x - f.x) < 58 && Math.abs(b.y - f.y) < 52) hit(f, b, 7, 170);
    }
  }

  function sp(f) {
    if (f.sp || f.cd || f.dead) return;
    f.sp = .25; f.cd = .6;
    f.vx += f.face * 300;
    for (const b of fs) {
      if (b !== f && !b.dead && b.inv <= 0 && Math.abs(b.x - f.x) < 72 && Math.abs(b.y - f.y) < 55) hit(f, b, 13, 300);
    }
  }

  function step(f, q) {
    if (!q) return;
    const L = q.l, R = q.r;
    if (L) { f.vx -= 850 * dtG; f.face = -1; }
    if (R) { f.vx += 850 * dtG; f.face = 1; }
    if (!L && !R) f.vx *= Math.pow(.002, dtG);
    f.vx = Math.max(-250, Math.min(250, f.vx));
    if (q.j && !f.jk) { if (f.jumps > 0) { f.vy = -390; f.jumps--; } f.jk = 1; }
    if (!q.j) f.jk = 0;
    if (q.a && !f.ak) { atk(f); f.ak = 1; }
    if (!q.a) f.ak = 0;
    if (q.s && !f.sk) { sp(f); f.sk = 1; }
    if (!q.s) f.sk = 0;
  }

  function update(dt) {
    dtG = dt;
    for (const f of fs) {
      if (f.dead) continue;
      step(f, mode === 'local' ? inp(f.id) : (f.id === slot ? inp(f.id) : rin[f.id]));
      f.vy += 900 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      for (const p of ps) {
        if (f.vy >= 0 && f.x + 14 > p.x && f.x - 14 < p.x + p.w && f.y + 21 >= p.y && f.y + 21 <= p.y + 25) {
          f.y = p.y - 21; f.vy = 0; f.jumps = 2;
        }
      }
      f.x = Math.max(18, Math.min(W - 18, f.x));
      if (f.y > H + 60) ko(f);
      f.atk = Math.max(0, f.atk - dt);
      f.cd = Math.max(0, f.cd - dt);
      f.sp = Math.max(0, f.sp - dt);
      f.inv = Math.max(0, f.inv - dt);
    }
    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 240 * dt; p.l -= dt;
    }
    parts = parts.filter(p => p.l > 0);
    const alive = fs.filter(f => !f.dead);
    if (run && alive.length <= 1) {
      run = false;
      win = alive[0] || null;
      st.textContent = win ? names[win.id] + ' wins!' : 'Draw!';
      recordWin();
      broadcast({ t: 'state', ...state() });
    }
    se.textContent = Math.max(0, ...fs.map(f => f.stocks));
  }

  function state() {
    return {
      run,
      win: win ? win.id : null,
      fs: fs.map(f => ({
        x: f.x, y: f.y, vx: f.vx, vy: f.vy, p: f.p, stocks: f.stocks,
        jumps: f.jumps, face: f.face, atk: f.atk, sp: f.sp, inv: f.inv, dead: f.dead
      }))
    };
  }

  function load(m) {
    if (!m.fs) return;
    fs = m.fs.map((v, i) => Object.assign(mk(i), v));
    run = !!m.run;
    win = m.win == null ? null : fs[m.win];
    se.textContent = Math.max(0, ...fs.map(f => f.stocks));
    if (!run && win) st.textContent = names[win.id] + ' wins!';
  }

  function broadcast(m) {
    for (const cn of conns) {
      if (cn && cn.open) { try { cn.send(m); } catch (e) {} }
    }
  }

  function close() {
    if (peer) { try { peer.destroy(); } catch (e) {} peer = null; }
    conns = [];
    rin = [{}, {}, {}, {}];
  }

  function chooseCount(n) {
    playerCount = n;
    document.getElementById('brawlPlayerCount').textContent = n;
    document.getElementById('brawlPlayerMenu').style.display = 'none';
    document.getElementById('brawlGameUI').style.display = 'block';
    mode = 'local';
    close();
    reset();
    os.textContent = 'Local ' + n + ' player mode.';
  }

  function host() {
    if (!window.Peer) { os.textContent = 'Online library failed to load.'; return; }
    close();
    mode = 'host';
    slot = 0;
    room = Math.random().toString(36).slice(2, 8).toUpperCase();
    peer = new Peer('pb-' + room, { debug: 0 });
    peer.on('open', () => {
      os.textContent = 'Room ready! Code: ' + room;
      reset();
    });
    peer.on('connection', cn => {
      const s = [1, 2, 3].find(i => !conns[i]);
      if (s === undefined) { cn.on('open', () => cn.close()); return; }
      conns[s] = cn;
      cn.on('open', () => {
        cn.send({ t: 'assign', slot: s });
        cn.send({ t: 'state', ...state() });
        os.textContent = 'Online: ' + conns.filter(Boolean).length + ' opponent(s) connected.';
      });
      cn.on('data', m => { if (m.t === 'input') rin[s] = m.input || {}; });
      cn.on('close', () => { conns[s] = null; rin[s] = {}; });
    });
    peer.on('error', e => os.textContent = 'Room error: ' + (e.type || 'connection failed'));
  }

  function join() {
    if (!window.Peer) { os.textContent = 'Online library failed to load.'; return; }
    const code = document.getElementById('brawlRoomInput').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) { os.textContent = 'Enter a 6-character room code.'; return; }
    close();
    mode = 'client';
    room = code;
    slot = -1;
    peer = new Peer({ debug: 0 });
    peer.on('open', () => {
      const cn = peer.connect('pb-' + code, { reliable: true });
      conns[0] = cn;
      cn.on('data', m => {
        if (m.t === 'assign') {
          slot = m.slot;
          me.textContent = 'Online Room ' + room + ' • You are P' + (slot + 1);
          os.textContent = 'Connected! Waiting for host.';
        } else if (m.t === 'state') load(m);
      });
      cn.on('close', () => os.textContent = 'Disconnected from host.');
      cn.on('error', () => os.textContent = 'Connection failed.');
    });
    peer.on('error', e => os.textContent = 'Could not join room: ' + (e.type || 'unknown error'));
  }

  function draw() {
    x.clearRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1b3159');
    g.addColorStop(1, '#080c18');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,.08)';
    for (let i = 0; i < 18; i++) x.fillRect((i * 157) % W, 50 + (i % 4) * 38, 3, 3);
    for (const p of ps) {
      x.fillStyle = '#334155'; x.fillRect(p.x, p.y, p.w, p.h);
      x.fillStyle = '#64748b'; x.fillRect(p.x, p.y, p.w, 4);
    }
    for (const f of fs) {
      if (f.dead) continue;
      x.save();
      x.translate(f.x, f.y);
      if (f.face < 0) x.scale(-1, 1);
      x.globalAlpha = f.inv > 0 && Math.floor(f.inv * 12) % 2 ? .3 : 1;
      x.fillStyle = cols[f.id];
      x.fillRect(-14, -21, 28, 42);
      x.fillStyle = '#e2e8f0';
      x.fillRect(-10, -30, 20, 12);
      x.fillStyle = '#111827';
      x.fillRect(-6, -27, 4, 4);
      x.fillRect(3, -27, 4, 4);
      x.fillStyle = '#0f172a';
      x.fillRect(-11, 15, 8, 9);
      x.fillRect(4, 15, 8, 9);
      if (f.atk) { x.fillStyle = '#fff'; x.fillRect(17, -8, 30, 7); }
      if (f.sp) { x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 31, 0, 7); x.stroke(); }
      x.restore();
      x.fillStyle = '#fff';
      x.font = 'bold 12px Arial';
      x.textAlign = 'center';
      x.fillText(names[f.id] + ' ' + Math.round(f.p) + '%', f.x, f.y - 42);
    }
    for (const p of parts) {
      x.globalAlpha = p.l / .35;
      x.fillStyle = p.c;
      x.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    x.globalAlpha = 1;
    x.fillStyle = 'rgba(0,0,0,.55)';
    x.fillRect(10, 10, 570, 34);
    x.fillStyle = '#fff';
    x.font = 'bold 14px Arial';
    x.textAlign = 'left';
    x.fillText(fs.map((f, i) => 'P' + (i + 1) + ' ' + Math.max(0, f.stocks)).join('  •  '), 20, 32);
    if (!run) {
      x.fillStyle = 'rgba(0,0,0,.48)';
      x.fillRect(0, 0, W, H);
      x.fillStyle = '#fff';
      x.textAlign = 'center';
      x.font = 'bold 34px Arial';
      x.fillText(win ? names[win.id] + ' WINS!' : 'PIXEL BRAWL', W / 2, 175);
      x.font = '16px Arial';
      x.fillText(win ? 'Reset for another match.' : mode === 'local' ? 'Start Match below.' : 'Host can start the match.', W / 2, 205);
    }
  }

  function loop(t) {
    const dt = Math.min(.033, (t - last) / 1000 || 0);
    last = t;
    if (GH.visible('brawl')) {
      if (run && (mode === 'local' || mode === 'host')) update(dt);
      if (mode === 'host') {
        stateT += dt;
        if (stateT > .05) { stateT = 0; broadcast({ t: 'state', ...state() }); }
      }
      if (mode === 'client') {
        sendT += dt;
        if (sendT > .04) {
          sendT = 0;
          const cn = conns[0];
          if (cn && cn.open && slot >= 0) cn.send({ t: 'input', input: inp(slot) });
        }
      }
    }
    draw();
    requestAnimationFrame(loop);
  }

  GH.onOpen('brawl', () => {
    mode = 'local';
    close();
    reset();
    os.textContent = 'Host a room or enter a room code to play online.';
  });
  GH.onHome(() => { run = false; close(); });

  document.getElementById('brawlLocal').addEventListener('click', () => {
    document.getElementById('brawlGameUI').style.display = 'none';
    document.getElementById('brawlPlayerMenu').style.display = 'block';
    run = false;
    close();
  });
  document.querySelectorAll('.brawlCount').forEach(b => b.addEventListener('click', () => chooseCount(+b.dataset.count)));
  document.getElementById('brawlHost').addEventListener('click', host);
  document.getElementById('brawlJoin').addEventListener('click', join);
  document.getElementById('brawlStart').addEventListener('click', () => {
    if (mode === 'client') { os.textContent = 'Only the host can start the online match.'; return; }
    reset();
    run = true;
    st.textContent = 'FIGHT!';
    if (mode === 'host') broadcast({ t: 'state', ...state() });
  });
  document.getElementById('brawlReset').addEventListener('click', () => {
    reset();
    if (mode === 'host') broadcast({ t: 'state', ...state() });
  });

  window.addEventListener('keydown', e => { if (GH.visible('brawl') && !GH.typing(e)) keys.add(e.key.toLowerCase()); });
  window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  GH.onHome(() => keys.clear());

  reset();
  requestAnimationFrame(loop);
})();
