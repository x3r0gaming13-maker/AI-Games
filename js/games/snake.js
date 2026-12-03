/* Snake — the declassified forbidden game */
(function () {
  'use strict';

  const cv = document.getElementById('snakeCanvas');
  const ctx = cv.getContext('2d');
  const scoreEl = document.getElementById('snakeScore');
  const bestEl = document.getElementById('snakeBest');
  const lenEl = document.getElementById('snakeLen');
  const statusEl = document.getElementById('snakeStatus');
  const startBtn = document.getElementById('snakeStart');

  const COLS = 20, ROWS = 20, CELL = cv.width / COLS;
  const DIRS = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };

  let snake, dir, nextDir, food, score, running = false, paused = false,
      tickMs = 140, lastTick = 0, anim = 0, dead = false;

  let best = GH.stat('snake') ? GH.stat('snake').value : (GH.legacy('snakeBest') || 0);
  bestEl.textContent = best;

  function placeFood() {
    while (true) {
      const f = {
        x: Math.floor(Math.random() * COLS),
        y: Math.floor(Math.random() * ROWS)
      };
      if (!snake.some(s => s.x === f.x && s.y === f.y)) return f;
    }
  }

  function reset() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dir = DIRS.right;
    nextDir = dir;
    food = placeFood();
    score = 0;
    tickMs = 140;
    dead = false;
    paused = false;
    running = false;
    scoreEl.textContent = '0';
    lenEl.textContent = snake.length;
    statusEl.textContent = 'Press Start — eat the orbs, don\'t bite yourself or the walls.';
    draw();
  }

  function step() {
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const willEat = head.x === food.x && head.y === food.y;
    // tail vacates its cell this tick unless we're growing
    const body = willEat ? snake : snake.slice(0, -1);

    if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS ||
        body.some(s => s.x === head.x && s.y === head.y)) {
      gameOver();
      return;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      score += 10;
      scoreEl.textContent = score;
      food = placeFood();
      tickMs = Math.max(60, tickMs - 3);
      if (score > best) {
        best = score;
        bestEl.textContent = best;
        GH.record('snake', score, { label: 'Best score' });
      }
    } else {
      snake.pop();
    }

    lenEl.textContent = snake.length;
  }

  function gameOver() {
    running = false;
    dead = true;
    statusEl.textContent = '💀 Game over! Score ' + score + (score >= best && score > 0 ? ' — NEW BEST!' : '') + '. Press Start to play again.';
    startBtn.textContent = 'Play Again';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#0b1020';
    ctx.fillRect(0, 0, cv.width, cv.height);

    ctx.strokeStyle = 'rgba(255,255,255,.05)';
    ctx.lineWidth = 1;
    for (let i = 1; i < COLS; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, cv.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(cv.width, i * CELL); ctx.stroke();
    }

    // food
    const fx = food.x * CELL + CELL / 2, fy = food.y * CELL + CELL / 2;
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(fx, fy, CELL * .32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(251,113,133,.35)';
    ctx.beginPath();
    ctx.arc(fx - 3, fy - 3, CELL * .14, 0, Math.PI * 2);
    ctx.fill();

    // snake
    snake.forEach((s, i) => {
      const t = i / snake.length;
      const g = Math.round(120 + (1 - t) * 80);
      ctx.fillStyle = i === 0 ? '#4ade80' : 'hsl(152,' + (70 - t * 25) + '%, ' + (45 - t * 15) + '%)';
      const pad = i === 0 ? 1.5 : 2.5;
      ctx.fillRect(s.x * CELL + pad, s.y * CELL + pad, CELL - pad * 2, CELL - pad * 2);
      if (i === 0) {
        // eyes
        const ex = dir.x, ey = dir.y;
        const cx = s.x * CELL + CELL / 2, cy = s.y * CELL + CELL / 2;
        ctx.fillStyle = '#052e16';
        const eo = CELL * .18;
        ctx.beginPath();
        ctx.arc(cx + ex * eo - ey * eo, cy + ey * eo + ex * eo, 2.4, 0, 7);
        ctx.arc(cx + ex * eo + ey * eo, cy + ey * eo - ex * eo, 2.4, 0, 7);
        ctx.fill();
      }
    });

    if (paused && running) {
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 34px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', cv.width / 2, cv.height / 2);
    }
  }

  function loop(t) {
    if (running && !paused) {
      if (t - lastTick >= tickMs) {
        lastTick = t;
        step();
      }
      draw();
      anim = requestAnimationFrame(loop);
    } else {
      anim = 0;
    }
  }

  function start() {
    if (running) { paused = !paused; if (paused) cancelAnimationFrame(anim); else { lastTick = performance.now(); anim = requestAnimationFrame(loop); } statusEl.textContent = paused ? 'Paused — press Space or Start to resume.' : 'SURVIVE!'; return; }
    reset();
    running = true;
    dead = false;
    startBtn.textContent = 'Pause';
    statusEl.textContent = 'SURVIVE!';
    lastTick = performance.now();
    cancelAnimationFrame(anim);
    anim = requestAnimationFrame(loop);
  }

  function setDir(name) {
    const nd = DIRS[name];
    if (!nd) return;
    // no 180° turns
    if (nd.x === -dir.x && nd.y === -dir.y) return;
    nextDir = nd;
  }

  const KEYMAP = {
    arrowup: 'up', w: 'up',
    arrowdown: 'down', s: 'down',
    arrowleft: 'left', a: 'left',
    arrowright: 'right', d: 'right'
  };

  window.addEventListener('keydown', e => {
    if (!GH.visible('snake') || GH.typing(e)) return;
    const k = e.key.toLowerCase();
    if (KEYMAP[k]) {
      e.preventDefault();
      setDir(KEYMAP[k]);
    } else if (k === ' ' || k === 'p') {
      e.preventDefault();
      if (running || dead) start();
    }
  });

  // swipe controls for touch
  let touchStart = null;
  cv.addEventListener('touchstart', e => {
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  cv.addEventListener('touchend', e => {
    if (!touchStart) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 'right' : 'left');
    else setDir(dy > 0 ? 'down' : 'up');
    touchStart = null;
  }, { passive: true });

  // on-screen d-pad
  document.querySelectorAll('[data-snake-dir]').forEach(b => {
    b.addEventListener('click', () => setDir(b.dataset.snakeDir));
  });

  startBtn.addEventListener('click', start);

  GH.onOpen('snake', () => {
    running = false;
    paused = false;
    cancelAnimationFrame(anim);
    anim = 0;
    reset();
    startBtn.textContent = 'Start';
  });

  reset();
})();
