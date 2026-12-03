/* 2D Battle Royale Online — up to 10 players over PeerJS */
(function () {
  'use strict';

  const sec = document.getElementById('br10');
  const c = document.getElementById('br10Canvas');
  const x = c.getContext('2d');
  const status = document.getElementById('br10Status');
  const countEl = document.getElementById('br10Count');
  const hpEl = document.getElementById('br10HP');
  const ammoEl = document.getElementById('br10Ammo');
  const killsEl = document.getElementById('br10Kills');
  const stormEl = document.getElementById('br10Storm');

  const W = c.width, H = c.height;
  const C = ['#38bdf8', '#fb7185', '#facc15', '#a78bfa', '#4ade80', '#fb923c', '#22d3ee', '#e879f9', '#a3e635', '#f87171'];

  let mode = 'none', peer = null, conn = null, conns = {}, slot = -1,
      room = '', running = false, last = 0, sendT = 0, stateT = 0,
      keys = new Set(), mouse = { x: 450, y: 280 }, shoot = false, reload = false,
      kills = 0, world = { w: 1800, h: 1200, storm: 900 },
      players = [], bullets = [], loot = [], particles = [];

  function mk(id) {
    return {
      id,
      x: 180 + (id % 5) * 350, y: 180 + Math.floor(id / 5) * 500,
      vx: 0, vy: 0, hp: 100, ammo: 30, alive: 1, kills: 0,
      inv: 0, angle: 0, shootCd: 0
    };
  }

  function resetWorld() {
    players = Array.from({ length: 10 }, (_, i) => mk(i));
    bullets = []; particles = []; loot = [];
    kills = 0;
    world.storm = 900;
    running = false;
    syncHud();
  }

  function syncHud() {
    const me = players[slot];
    hpEl.textContent = me ? Math.max(0, Math.ceil(me.hp)) : 100;
    ammoEl.textContent = me ? me.ammo : 30;
    killsEl.textContent = me ? me.kills : kills;
    stormEl.textContent = Math.round(Math.max(0, world.storm / 9)) + '%';
    countEl.textContent = players.filter(p => p.alive).length + '/10';
  }

  function input() {
    return {
      l: keys.has('a') || keys.has('arrowleft'),
      r: keys.has('d') || keys.has('arrowright'),
      u: keys.has('w') || keys.has('arrowup'),
      d: keys.has('s') || keys.has('arrowdown'),
      shoot, reload,
      angle: Math.atan2(mouse.y - H / 2, mouse.x - W / 2)
    };
  }

  function broadcast(m) {
    Object.values(conns).forEach(cn => {
      if (cn && cn.open) { try { cn.send(m); } catch (e) {} }
    });
  }

  function closeNet() {
    if (peer) { try { peer.destroy(); } catch (e) {} peer = null; }
    conn = null;
    conns = {};
    slot = -1;
  }

  function state() { return { players, bullets, world, loot, running }; }
  function load(m) {
    if (m.players) players = m.players;
    if (m.bullets) bullets = m.bullets;
    if (m.world) world = m.world;
    if (m.loot) loot = m.loot;
    running = !!m.running;
    syncHud();
  }

  function recordWin(winnerId) {
    if (mode !== 'host' || winnerId !== 0) return;
    const prev = GH.stat('br10');
    GH.record('br10', (prev ? prev.value : 0) + 1, { label: 'Battles won' });
  }

  function host() {
    if (!window.Peer) { status.textContent = 'Online networking failed to load.'; return; }
    closeNet();
    mode = 'host';
    room = Math.random().toString(36).slice(2, 8).toUpperCase();
    peer = new Peer('br10-' + room, { debug: 0 });
    peer.on('open', () => {
      status.textContent = 'ROOM ' + room + ' — waiting for players. Share the code!';
      slot = 0;
      resetWorld();
    });
    peer.on('connection', cn => {
      const used = [0, ...Object.keys(conns).map(Number)];
      const s = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(i => !used.includes(i));
      if (s === undefined) { cn.on('open', () => cn.close()); return; }
      conns[s] = cn;
      cn.on('open', () => {
        cn.send({ t: 'assign', slot: s });
        cn.send({ t: 'state', ...state() });
        status.textContent = 'Room ' + room + ' — ' + (Object.keys(conns).length + 1) + '/10 connected.';
      });
      cn.on('data', m => {
        if (m.t === 'input') players[s].input = m.input;
        if (m.t === 'ping') cn.send({ t: 'pong' });
      });
      cn.on('close', () => { delete conns[s]; if (players[s]) players[s].alive = 0; });
    });
    peer.on('error', e => {
      const t = e.type || 'connection failed';
      status.textContent = t === 'unavailable-id'
        ? 'That room code is already in use. Create the room again for a new code.'
        : 'Room error: ' + t;
    });
  }

  function join() {
    if (!window.Peer) { status.textContent = 'Online networking failed to load.'; return; }
    const code = document.getElementById('br10Room').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) { status.textContent = 'Enter a 6-character room code.'; return; }
    closeNet();
    mode = 'client';
    room = code;
    peer = new Peer({ debug: 0 });
    peer.on('open', () => {
      status.textContent = 'Connecting to room ' + code + '…';
      conn = peer.connect('br10-' + code, { reliable: true });
      const joinTimeout = setTimeout(() => {
        if (!conn || !conn.open) {
          status.textContent = 'Connection timed out. Check the room code and try again.';
          try { peer.destroy(); } catch (e) {}
        }
      }, 10000);
      conn.on('open', () => {
        clearTimeout(joinTimeout);
        status.textContent = 'Connected to room ' + room + '. Waiting for the host.';
      });
      conn.on('data', m => {
        if (m.t === 'assign') {
          slot = m.slot;
          status.textContent = 'Joined room ' + room + ' as Player ' + (slot + 1) + '. Waiting for the host.';
        } else if (m.t === 'state') load(m);
      });
      conn.on('close', () => status.textContent = 'Disconnected from host.');
      conn.on('error', () => status.textContent = 'Could not connect to the room.');
    });
    peer.on('error', e => {
      const t = e.type || 'unknown error';
      status.textContent = t === 'peer-unavailable'
        ? 'Room not found or the host is offline.'
        : 'Could not join room: ' + t;
    });
  }

  function start() {
    if (mode !== 'host') { status.textContent = 'Only the room host can start the battle.'; return; }
    if (Object.keys(conns).length < 1) { status.textContent = 'Wait for at least one other player to join.'; return; }
    resetWorld();
    players.forEach(p => {
      p.x = 160 + Math.random() * 1480;
      p.y = 120 + Math.random() * 960;
      p.alive = 1;
    });
    running = true;
    status.textContent = 'BATTLE STARTED!';
    broadcast({ t: 'state', ...state() });
  }

  function shootBullet(p) {
    if (p.shootCd > 0 || p.ammo <= 0 || !p.alive) return;
    const a = p.angle;
    p.ammo--;
    p.shootCd = .16;
    bullets.push({
      x: p.x + Math.cos(a) * 24, y: p.y + Math.sin(a) * 24,
      vx: Math.cos(a) * 720, vy: Math.sin(a) * 720,
      owner: p.id, life: 1.2
    });
  }

  function update(dt) {
    if (!running) return;
    for (const p of players) {
      if (!p.alive) continue;
      const q = p.input || {};
      let dx = (q.r ? 1 : 0) - (q.l ? 1 : 0),
          dy = (q.d ? 1 : 0) - (q.u ? 1 : 0),
          m = Math.hypot(dx, dy) || 1;
      if (dx || dy) { p.x += dx / m * 230 * dt; p.y += dy / m * 230 * dt; }
      p.x = Math.max(25, Math.min(world.w - 25, p.x));
      p.y = Math.max(25, Math.min(world.h - 25, p.y));
      p.inv = Math.max(0, p.inv - dt);
      p.shootCd = Math.max(0, p.shootCd - dt);
      if (q.reload) p.ammo = 30;
      if (q.shoot) shootBullet(p);
      if (Math.hypot(p.x - world.w / 2, p.y - world.h / 2) > world.storm) {
        p.hp -= 12 * dt;
        if (p.hp <= 0) p.alive = 0;
      }
    }
    world.storm = Math.max(170, world.storm - 7 * dt);
    for (const b of bullets) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const p of players) {
        if (p.alive && p.id !== b.owner && Math.hypot(p.x - b.x, p.y - b.y) < 18) {
          p.hp -= 25;
          b.life = 0;
          if (p.hp <= 0) {
            p.alive = 0;
            const owner = players[b.owner];
            if (owner) owner.kills++;
          }
        }
      }
    }
    bullets = bullets.filter(b => b.life > 0 && b.x > 0 && b.y > 0 && b.x < world.w && b.y < world.h);
    const alive = players.filter(p => p.alive);
    if (alive.length <= 1) {
      running = false;
      status.textContent = alive[0] ? 'PLAYER ' + (alive[0].id + 1) + ' WINS!' : 'NO SURVIVORS!';
      recordWin(alive[0] ? alive[0].id : -1);
    }
  }

  function draw() {
    x.clearRect(0, 0, W, H);
    const meP = players[slot] || { x: 900, y: 600 };
    const camX = Math.max(0, Math.min(world.w - W, meP.x - W / 2));
    const camY = Math.max(0, Math.min(world.h - H, meP.y - H / 2));
    x.fillStyle = '#25352b';
    x.fillRect(0, 0, W, H);
    for (let yy = Math.floor(camY / 40) * 40; yy < camY + H + 40; yy += 40) {
      for (let xx = Math.floor(camX / 40) * 40; xx < camX + W + 40; xx += 40) {
        x.strokeStyle = 'rgba(255,255,255,.035)';
        x.strokeRect(xx - camX, yy - camY, 40, 40);
      }
    }
    x.fillStyle = 'rgba(99,102,241,.16)';
    x.fillRect(0, 0, W, H);
    const sx = world.w / 2 - camX, sy = world.h / 2 - camY;
    x.save();
    x.beginPath();
    x.rect(0, 0, W, H);
    x.arc(sx, sy, world.storm, 0, Math.PI * 2, true);
    x.clip('evenodd');
    x.fillStyle = 'rgba(120,30,170,.28)';
    x.fillRect(0, 0, W, H);
    x.restore();
    for (const l of loot) {
      x.fillStyle = l.type === 'ammo' ? '#facc15' : '#4ade80';
      x.fillRect(l.x - camX - 8, l.y - camY - 8, 16, 16);
    }
    for (const b of bullets) {
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(b.x - camX, b.y - camY, 4, 0, 7);
      x.fill();
    }
    for (const p of players) {
      if (!p.alive) continue;
      x.save();
      x.translate(p.x - camX, p.y - camY);
      x.rotate(p.angle || 0);
      x.fillStyle = C[p.id];
      x.fillRect(-14, -14, 28, 28);
      x.fillStyle = '#e5e7eb';
      x.fillRect(7, -4, 22, 8);
      x.restore();
      x.fillStyle = '#fff';
      x.font = 'bold 11px Arial';
      x.textAlign = 'center';
      x.fillText('P' + (p.id + 1), p.x - camX, p.y - camY - 22);
      x.fillStyle = '#111';
      x.fillRect(p.x - camX - 18, p.y - camY - 18, 36, 4);
      x.fillStyle = '#22c55e';
      x.fillRect(p.x - camX - 18, p.y - camY - 18, 36 * Math.max(0, p.hp / 100), 4);
    }
    x.fillStyle = 'rgba(0,0,0,.58)';
    x.fillRect(10, 10, 330, 38);
    x.fillStyle = '#fff';
    x.font = 'bold 14px Arial';
    x.textAlign = 'left';
    x.fillText('SURVIVORS: ' + players.filter(p => p.alive).length + ' / 10', 20, 34);
    if (!running) {
      x.fillStyle = 'rgba(0,0,0,.5)';
      x.fillRect(0, 0, W, H);
      x.fillStyle = '#fff';
      x.textAlign = 'center';
      x.font = 'bold 32px Arial';
      x.fillText('2D BATTLE ROYALE', W / 2, 220);
      x.font = '16px Arial';
      x.fillText(mode === 'host' ? 'Press Start Battle when players are ready.' : mode === 'client' ? 'Waiting for the host to start...' : 'Create or join a room.', W / 2, 252);
    }
  }

  function loop(t) {
    const dt = Math.min(.033, (t - last) / 1000 || 0);
    last = t;
    if (mode === 'host') {
      update(dt);
      stateT += dt;
      if (stateT > .05) { stateT = 0; broadcast({ t: 'state', ...state() }); }
    }
    if (mode === 'client') {
      sendT += dt;
      if (sendT > .04) {
        sendT = 0;
        if (conn && conn.open && slot >= 0) conn.send({ t: 'input', input: input() });
      }
    }
    syncHud();
    draw();
    requestAnimationFrame(loop);
  }

  GH.onOpen('br10', () => {
    closeNet();
    mode = 'none';
    resetWorld();
    status.textContent = 'Create a room or enter a 6-character room code. Online multiplayer only.';
  });
  GH.onHome(() => { running = false; closeNet(); keys.clear(); shoot = false; reload = false; });

  document.getElementById('br10Host').addEventListener('click', host);
  document.getElementById('br10Join').addEventListener('click', join);
  document.getElementById('br10Start').addEventListener('click', start);

  window.addEventListener('keydown', e => {
    if (!GH.visible('br10') || GH.typing(e)) return;
    keys.add(e.key.toLowerCase());
    if (e.key.toLowerCase() === 'r') reload = true;
  });
  window.addEventListener('keyup', e => {
    keys.delete(e.key.toLowerCase());
    if (e.key.toLowerCase() === 'r') reload = false;
  });

  c.addEventListener('mousemove', e => {
    const r = c.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * W / r.width;
    mouse.y = (e.clientY - r.top) * H / r.height;
  });
  c.addEventListener('mousedown', () => shoot = true);
  window.addEventListener('mouseup', () => shoot = false);

  resetWorld();
  requestAnimationFrame(loop);
})();
