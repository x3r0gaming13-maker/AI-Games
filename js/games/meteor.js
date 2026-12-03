/* Meteor Dodge — survive the falling meteors */
(function () {
  'use strict';

  const meteorCanvas = document.getElementById('meteorCanvas');
  const mctx = meteorCanvas.getContext('2d');
  const meteorKeys = new Set();

  let meteorPlayer, meteors, meteorRunning = false, meteorScoreValue = 0,
      meteorLast = 0, meteorSpawn = 0, meteorAnim = 0;

  let meteorBestValue = GH.legacy('meteorBest') || GH.stat('meteor')?.value || 0;
  document.getElementById('meteorBest').textContent = meteorBestValue;

  window.addEventListener('keydown', e => { if (GH.visible('meteor') && !GH.typing(e)) meteorKeys.add(e.key.toLowerCase()); });
  window.addEventListener('keyup', e => meteorKeys.delete(e.key.toLowerCase()));
  GH.onHome(() => meteorKeys.clear());

  function meteorStartGame() {
    meteorPlayer = { x: meteorCanvas.width / 2, y: meteorCanvas.height - 42, w: 34, h: 18 };
    meteors = [];
    meteorScoreValue = 0;
    meteorSpawn = 0;
    meteorRunning = true;
    meteorLast = performance.now();
    document.getElementById('meteorStatus').textContent = 'SURVIVE!';
    cancelAnimationFrame(meteorAnim);
    meteorLoop(meteorLast);
  }

  function meteorLoop(t) {
    if (!meteorRunning) return;
    const dt = Math.min(.035, (t - meteorLast) / 1000);
    meteorLast = t;
    meteorSpawn -= dt;
    const speed = 150 + Math.min(260, meteorScoreValue * 1.8);
    if (meteorSpawn <= 0) {
      meteors.push({
        x: 20 + Math.random() * (meteorCanvas.width - 40),
        y: -20,
        r: 10 + Math.random() * 13,
        v: speed * (.7 + Math.random() * .7)
      });
      meteorSpawn = Math.max(.18, .62 - meteorScoreValue / 180);
    }
    if (meteorKeys.has('a') || meteorKeys.has('arrowleft')) meteorPlayer.x -= 300 * dt;
    if (meteorKeys.has('d') || meteorKeys.has('arrowright')) meteorPlayer.x += 300 * dt;
    meteorPlayer.x = Math.max(20, Math.min(meteorCanvas.width - 20, meteorPlayer.x));
    meteors.forEach(m => m.y += m.v * dt);
    meteorScoreValue += dt * 10;

    for (const m of meteors) {
      if (Math.abs(m.x - meteorPlayer.x) < m.r + 18 && Math.abs(m.y - meteorPlayer.y) < m.r + 13) {
        meteorRunning = false;
        const sc = Math.floor(meteorScoreValue);
        if (sc > meteorBestValue) {
          meteorBestValue = sc;
          localStorage.setItem('meteorBest', sc);
          GH.record('meteor', sc, { label: 'Best score' });
          document.getElementById('meteorBest').textContent = sc;
        }
        document.getElementById('meteorScore').textContent = sc;
        document.getElementById('meteorStatus').textContent = '💥 Meteor hit! Press Start to try again.';
        return;
      }
    }

    meteors = meteors.filter(m => m.y < meteorCanvas.height + 30);
    document.getElementById('meteorScore').textContent = Math.floor(meteorScoreValue);

    mctx.clearRect(0, 0, meteorCanvas.width, meteorCanvas.height);
    mctx.fillStyle = '#0b1020';
    mctx.fillRect(0, 0, meteorCanvas.width, meteorCanvas.height);
    mctx.fillStyle = '#fff';
    for (let i = 0; i < 35; i++) {
      const x = (i * 83) % meteorCanvas.width;
      const y = (i * 47 + Math.floor(t / 80)) % meteorCanvas.height;
      mctx.fillRect(x, y, 2, 2);
    }
    mctx.fillStyle = '#4d8cff';
    mctx.fillRect(meteorPlayer.x - 17, meteorPlayer.y - 9, 34, 18);
    mctx.fillStyle = '#ff7b45';
    meteors.forEach(m => {
      mctx.beginPath();
      mctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      mctx.fill();
    });
    meteorAnim = requestAnimationFrame(meteorLoop);
  }

  GH.onOpen('meteor', () => {
    meteorRunning = false;
    document.getElementById('meteorScore').textContent = '0';
    document.getElementById('meteorStatus').textContent = 'Press Start to begin.';
  });
  document.getElementById('meteorStart').addEventListener('click', meteorStartGame);
})();
