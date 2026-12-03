/* 2D Battle Royale — loot, fight bots, survive the storm */
(function () {
  'use strict';

  const battle = document.getElementById('battle');
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');

  const W = c.width;
  const H = c.height;

  const hpEl = document.getElementById('hp');
  const ammoEl = document.getElementById('ammo');
  const enEl = document.getElementById('enemies');
  const killsEl = document.getElementById('kills');
  const stormEl = document.getElementById('storm');
  const status = document.getElementById('status');

  let keys = new Set();

  let mouse = {
    x: W / 2,
    y: H / 2,
    down: false
  };

  let player;
  let bots;
  let bullets;
  let loot;
  let particles;

  let kills;
  let ammo;

  let stormRadius;
  let stormTimer;
  let fireCooldown;

  let gameOver;
  let last = 0;

  const rand = (a, b) => Math.random() * (b - a) + a;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function reset() {
    player = {
      x: W / 2,
      y: H / 2,
      r: 13,
      hp: 100,
      speed: 190,
      angle: 0
    };

    bots = [];
    bullets = [];
    loot = [];
    particles = [];

    kills = 0;
    ammo = 30;

    stormRadius = 215;
    stormTimer = 0;
    fireCooldown = 0;

    gameOver = false;

    status.textContent = 'Drop in! Find loot and survive the storm.';

    for (let i = 0; i < 12; i++) {
      let x, y;
      do {
        x = rand(35, W - 35);
        y = rand(35, H - 35);
      } while (Math.hypot(x - W / 2, y - H / 2) < 100);

      bots.push({
        x, y,
        r: 11,
        hp: 50,
        speed: rand(35, 65),
        cool: rand(.2, 1.5),
        angle: 0
      });
    }

    for (let i = 0; i < 9; i++) {
      loot.push({
        x: rand(30, W - 30),
        y: rand(30, H - 30),
        type: Math.random() < .55 ? 'ammo' : 'med'
      });
    }

    updateHud();
  }

  function updateHud() {
    hpEl.textContent = Math.max(0, Math.ceil(player.hp));
    ammoEl.textContent = ammo;
    enEl.textContent = bots.length;
    killsEl.textContent = kills;
    stormEl.textContent = Math.max(0, Math.round(stormRadius / 215 * 100)) + '%';
  }

  function shoot(owner, x, y) {
    if (owner === 'player' && ammo <= 0) return;
    if (owner === 'player') ammo--;

    const src = owner === 'player' ? player : { x, y };
    const a = owner === 'player'
      ? player.angle
      : Math.atan2(player.y - y, player.x - x);

    bullets.push({
      x: src.x + Math.cos(a) * 15,
      y: src.y + Math.sin(a) * 15,
      vx: Math.cos(a) * 500,
      vy: Math.sin(a) * 500,
      life: 1.1,
      owner,
      dmg: owner === 'player' ? 25 : 10
    });
  }

  function explode(x, y) {
    for (let i = 0; i < 8; i++) {
      particles.push({
        x, y,
        vx: rand(-80, 80),
        vy: rand(-80, 80),
        life: .35
      });
    }
  }

  function recordResult() {
    if (kills > 0) {
      const prev = GH.stat('battle');
      if (!prev || kills > prev.value) {
        GH.record('battle', kills, { label: 'Best eliminations' });
      }
    }
  }

  function update(dt) {
    if (battle.classList.contains('hidden') || gameOver) return;

    stormTimer += dt;
    fireCooldown = Math.max(0, fireCooldown - dt);

    if (stormTimer > 12) {
      stormRadius = Math.max(70, stormRadius - dt * 2.5);
    }

    let dx = 0;
    let dy = 0;

    if (keys.has('w') || keys.has('arrowup')) dy--;
    if (keys.has('s') || keys.has('arrowdown')) dy++;
    if (keys.has('a') || keys.has('arrowleft')) dx--;
    if (keys.has('d') || keys.has('arrowright')) dx++;

    const m = Math.hypot(dx, dy) || 1;

    player.x += dx / m * player.speed * dt;
    player.y += dy / m * player.speed * dt;

    player.x = Math.max(15, Math.min(W - 15, player.x));
    player.y = Math.max(15, Math.min(H - 15, player.y));

    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    if (mouse.down && fireCooldown <= 0) {
      shoot('player');
      fireCooldown = .13;
    }

    if (Math.hypot(player.x - W / 2, player.y - H / 2) > stormRadius) {
      player.hp -= dt * 5;
    }

    for (const b of bots) {
      b.cool -= dt;

      const a = Math.atan2(player.y - b.y, player.x - b.x);
      b.angle = a;

      const d = dist(b, player);

      if (d > 145) {
        b.x += Math.cos(a) * b.speed * dt;
        b.y += Math.sin(a) * b.speed * dt;
      }

      if (d < 270 && b.cool <= 0) {
        shoot('bot', b.x, b.y);
        b.cool = rand(.9, 1.8);
      }

      if (Math.hypot(b.x - W / 2, b.y - H / 2) > stormRadius) {
        b.hp -= dt * 4;
      }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (b.life <= 0 || b.x < 0 || b.x > W || b.y < 0 || b.y > H) {
        bullets.splice(i, 1);
        continue;
      }

      if (b.owner === 'player') {
        for (let j = bots.length - 1; j >= 0; j--) {
          if (dist(b, bots[j]) < bots[j].r + 4) {
            bots[j].hp -= b.dmg;
            explode(b.x, b.y);
            bullets.splice(i, 1);

            if (bots[j].hp <= 0) {
              loot.push({
                x: bots[j].x,
                y: bots[j].y,
                type: Math.random() < .5 ? 'ammo' : 'med'
              });
              bots.splice(j, 1);
              kills++;
            }
            break;
          }
        }
      } else if (dist(b, player) < player.r + 4) {
        player.hp -= b.dmg;
        explode(b.x, b.y);
        bullets.splice(i, 1);
      }
    }

    for (let i = loot.length - 1; i >= 0; i--) {
      if (dist(player, loot[i]) < 24) {
        if (loot[i].type === 'ammo') {
          ammo = Math.min(60, ammo + 12);
        } else {
          player.hp = Math.min(100, player.hp + 25);
        }
        loot.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    if (player.hp <= 0) {
      gameOver = true;
      recordResult();
      status.textContent = '💀 You were eliminated. Press Restart to drop again.';
    } else if (!bots.length) {
      gameOver = true;
      recordResult();
      status.textContent = '🏆 Victory! You cleared the island.';
    }

    updateHud();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#315b35';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    for (let x = 0; x < W; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    ctx.save();
    ctx.fillStyle = 'rgba(90,40,120,.28)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, stormRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(210,120,255,.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, stormRadius, 0, Math.PI * 2);
    ctx.stroke();

    for (const l of loot) {
      ctx.fillStyle = l.type === 'ammo' ? '#f5c542' : '#43d17a';
      ctx.fillRect(l.x - 7, l.y - 7, 14, 14);
      ctx.fillStyle = '#111';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(l.type === 'ammo' ? 'A' : '+', l.x, l.y + 4);
    }

    for (const b of bots) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.fillStyle = '#d85b5b';
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.fillRect(5, -3, 14, 6);
      ctx.restore();

      ctx.fillStyle = '#222';
      ctx.fillRect(b.x - 12, b.y - 17, 24, 3);
      ctx.fillStyle = '#6ee16e';
      ctx.fillRect(b.x - 12, b.y - 17, 24 * Math.max(0, b.hp / 50), 3);
    }

    for (const b of bullets) {
      ctx.fillStyle = b.owner === 'player' ? '#ffe36b' : '#ff8b8b';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.fillStyle = '#4d8cff';
    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#202b44';
    ctx.fillRect(7, -4, 18, 8);
    ctx.restore();

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / .35);
      ctx.fillStyle = '#ffd36b';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 32px system-ui';
      ctx.fillText(!bots.length ? 'VICTORY' : 'ELIMINATED', W / 2, H / 2);
      ctx.font = '16px system-ui';
      ctx.fillText('Press Restart to play again', W / 2, H / 2 + 32);
    }
  }

  window.addEventListener('keydown', e => {
    if (!GH.visible('battle') || GH.typing(e)) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'r'].includes(k)) {
      e.preventDefault();
    }
    keys.add(k);
    if (k === 'r' && ammo < 30) ammo = 30;
  });

  window.addEventListener('keyup', e => {
    keys.delete(e.key.toLowerCase());
  });
  GH.onHome(() => keys.clear());

  c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * W / r.width;
    mouse.y = (e.clientY - r.top) * H / r.height;
  });

  c.addEventListener('pointerdown', e => {
    mouse.down = true;
    c.setPointerCapture(e.pointerId);
  });

  c.addEventListener('pointerup', () => { mouse.down = false; });
  c.addEventListener('pointercancel', () => { mouse.down = false; });

  document.getElementById('restart').addEventListener('click', reset);

  GH.onOpen('battle', reset);

  reset();

  function loop(t) {
    const dt = Math.min(.033, (t - last) / 1000 || 0);
    last = t;
    if (!battle.classList.contains('hidden')) {
      update(dt);
      draw();
    }
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
