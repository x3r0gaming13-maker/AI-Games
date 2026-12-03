/* Mini Pong — first to 7 vs the computer */
(function () {
  'use strict';

  const pongCanvas = document.getElementById('pongCanvas');
  const pctx = pongCanvas.getContext('2d');
  const pongKeys = new Set();

  let pongState, pongRunning = false, pongLast = 0, pongAnim = 0;

  function pongReset() {
    pongState = {
      py: pongCanvas.height / 2,
      cy: pongCanvas.height / 2,
      ballX: pongCanvas.width / 2,
      ballY: pongCanvas.height / 2,
      vx: 300 * (Math.random() < .5 ? 1 : -1),
      vy: 150 * (Math.random() - .5),
      you: 0,
      cpu: 0
    };
    document.getElementById('pongYou').textContent = '0';
    document.getElementById('pongCpu').textContent = '0';
  }

  function pongServe(dir) {
    pongState.ballX = pongCanvas.width / 2;
    pongState.ballY = pongCanvas.height / 2;
    pongState.vx = 300 * dir;
    pongState.vy = 170 * (Math.random() - .5);
  }

  function pongLoop(t) {
    if (!pongRunning) return;
    const dt = Math.min(.033, (t - pongLast) / 1000);
    pongLast = t;
    if (pongKeys.has('w') || pongKeys.has('arrowup')) pongState.py -= 330 * dt;
    if (pongKeys.has('s') || pongKeys.has('arrowdown')) pongState.py += 330 * dt;
    pongState.py = Math.max(35, Math.min(pongCanvas.height - 35, pongState.py));
    pongState.cy += (pongState.ballY - pongState.cy) * Math.min(1, 2.7 * dt);
    pongState.cy = Math.max(35, Math.min(pongCanvas.height - 35, pongState.cy));
    pongState.ballX += pongState.vx * dt;
    pongState.ballY += pongState.vy * dt;
    if (pongState.ballY < 8 || pongState.ballY > pongCanvas.height - 8) pongState.vy *= -1;
    if (pongState.ballX < 35 && Math.abs(pongState.ballY - pongState.py) < 55) {
      pongState.ballX = 35;
      pongState.vx = Math.abs(pongState.vx) * 1.04;
      pongState.vy += (pongState.ballY - pongState.py) * 2;
    }
    if (pongState.ballX > pongCanvas.width - 35 && Math.abs(pongState.ballY - pongState.cy) < 55) {
      pongState.ballX = pongCanvas.width - 35;
      pongState.vx = -Math.abs(pongState.vx) * 1.04;
      pongState.vy += (pongState.ballY - pongState.cy) * 2;
    }
    if (pongState.ballX < -10) {
      pongState.cpu++;
      document.getElementById('pongCpu').textContent = pongState.cpu;
      pongServe(1);
    }
    if (pongState.ballX > pongCanvas.width + 10) {
      pongState.you++;
      document.getElementById('pongYou').textContent = pongState.you;
      pongServe(-1);
    }
    if (pongState.you >= 7 || pongState.cpu >= 7) {
      pongRunning = false;
      const youWon = pongState.you >= 7;
      document.getElementById('pongStatus').textContent = youWon
        ? '🏆 You win! Press Start for a rematch.'
        : '🤖 CPU wins! Press Start for a rematch.';
      if (youWon) {
        const prev = GH.stat('pong');
        GH.record('pong', (prev ? prev.value : 0) + 1, { label: 'Career wins' });
      }
      return;
    }

    pctx.clearRect(0, 0, pongCanvas.width, pongCanvas.height);
    pctx.fillStyle = '#0b1020';
    pctx.fillRect(0, 0, pongCanvas.width, pongCanvas.height);
    pctx.setLineDash([8, 12]);
    pctx.strokeStyle = '#374151';
    pctx.beginPath();
    pctx.moveTo(pongCanvas.width / 2, 0);
    pctx.lineTo(pongCanvas.width / 2, pongCanvas.height);
    pctx.stroke();
    pctx.setLineDash([]);
    pctx.fillStyle = '#4d8cff';
    pctx.fillRect(20, pongState.py - 55, 12, 110);
    pctx.fillStyle = '#d85b5b';
    pctx.fillRect(pongCanvas.width - 32, pongState.cy - 55, 12, 110);
    pctx.fillStyle = '#fff';
    pctx.beginPath();
    pctx.arc(pongState.ballX, pongState.ballY, 8, 0, Math.PI * 2);
    pctx.fill();
    pongAnim = requestAnimationFrame(pongLoop);
  }

  window.addEventListener('keydown', e => { if (GH.visible('pong') && !GH.typing(e)) pongKeys.add(e.key.toLowerCase()); });
  window.addEventListener('keyup', e => pongKeys.delete(e.key.toLowerCase()));
  GH.onHome(() => pongKeys.clear());

  GH.onOpen('pong', () => {
    pongReset();
    pongRunning = false;
    cancelAnimationFrame(pongAnim);
    document.getElementById('pongStatus').textContent = 'Press Start to play.';
  });

  document.getElementById('pongStart').addEventListener('click', () => {
    pongReset();
    pongRunning = true;
    document.getElementById('pongStatus').textContent = 'First to 7!';
    pongLast = performance.now();
    cancelAnimationFrame(pongAnim);
    pongAnim = requestAnimationFrame(pongLoop);
  });

  pongReset();
})();
