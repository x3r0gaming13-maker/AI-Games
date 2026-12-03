/* Neon Showdown — original four-lane rhythm battle */
(function () {
  'use strict';

  const rhythmCanvas = document.getElementById('rhythmCanvas');
  const rctx = rhythmCanvas.getContext('2d');
  const rhythmKeys = new Set();
  const rhythmButtons = document.querySelectorAll('#rhythm .rhythmKey');
  const rhythmScoreEl = document.getElementById('rhythmScore');
  const rhythmComboEl = document.getElementById('rhythmCombo');
  const rhythmAccuracyEl = document.getElementById('rhythmAccuracy');
  const rhythmMissesEl = document.getElementById('rhythmMisses');
  const rhythmStatus = document.getElementById('rhythmStatus');

  let rhythmRunning = false, rhythmStartTime = 0, rhythmNotes = [],
      rhythmHits = 0, rhythmMisses = 0, rhythmCombo = 0, rhythmScore = 0,
      rhythmJudged = 0, rhythmAnim = 0, rhythmAudio = null, rhythmLastBeat = -1;

  const rhythmBpm = 128, rhythmBeat = 60000 / rhythmBpm,
        rhythmSongLength = 36000, rhythmTravel = 1500;

  function makeRhythmChart() {
    const a = [];
    for (let i = 0; i < 72; i++) {
      const lane = (i * 7 + i * i) % 4;
      a.push({ t: 900 + i * rhythmBeat / 2, lane, hit: false, miss: false });
      if (i % 8 === 5) a.push({ t: 900 + i * rhythmBeat / 2 + rhythmBeat / 4, lane: (lane + 2) % 4, hit: false, miss: false });
    }
    return a.sort((a, b) => a.t - b.t);
  }

  function rhythmReset() {
    rhythmRunning = false;
    cancelAnimationFrame(rhythmAnim);
    rhythmNotes = makeRhythmChart();
    rhythmHits = 0; rhythmMisses = 0; rhythmCombo = 0; rhythmScore = 0; rhythmJudged = 0; rhythmLastBeat = -1;
    rhythmScoreEl.textContent = '0';
    rhythmComboEl.textContent = '0';
    rhythmAccuracyEl.textContent = '100%';
    rhythmMissesEl.textContent = '0';
    rhythmStatus.textContent = 'Press Start, then hit the notes when they reach the line.';
    rctx.clearRect(0, 0, 736, 480);
    rctx.fillStyle = '#090d1a';
    rctx.fillRect(0, 0, 736, 480);
    rctx.fillStyle = '#9ca3af';
    rctx.font = 'bold 22px system-ui';
    rctx.textAlign = 'center';
    rctx.fillText('NEON SHOWDOWN', 368, 100);
    rctx.font = '16px system-ui';
    rctx.fillText('Original rhythm challenge', 368, 130);
  }

  function rhythmPlaySound() {
    try {
      if (!rhythmAudio) rhythmAudio = new (window.AudioContext || window.webkitAudioContext)();
      const now = rhythmAudio.currentTime;
      const beat = Math.floor((performance.now() - rhythmStartTime) / rhythmBeat);
      if (beat !== rhythmLastBeat) {
        rhythmLastBeat = beat;
        const o = rhythmAudio.createOscillator(), g = rhythmAudio.createGain();
        o.type = 'square';
        o.frequency.value = beat % 4 === 0 ? 220 : 110;
        g.gain.setValueAtTime(.035, now);
        g.gain.exponentialRampToValueAtTime(.001, now + .07);
        o.connect(g); g.connect(rhythmAudio.destination);
        o.start(now); o.stop(now + .08);
      }
    } catch (e) {}
  }

  function rhythmJudge(lane) {
    if (!rhythmRunning) return;
    const elapsed = performance.now() - rhythmStartTime;
    let best = null, bestAbs = Infinity;
    for (const n of rhythmNotes) {
      if (!n.hit && !n.miss && n.lane === lane) {
        const d = Math.abs(n.t - elapsed);
        if (d < bestAbs) { best = n; bestAbs = d; }
      }
    }
    if (!best) return;
    if (bestAbs <= 150) {
      best.hit = true; rhythmHits++; rhythmJudged++; rhythmCombo++;
      const pts = bestAbs <= 55 ? 1000 : bestAbs <= 100 ? 650 : 300;
      rhythmScore += pts + rhythmCombo * 5;
      rhythmStatus.textContent = bestAbs <= 55 ? 'PERFECT!' : bestAbs <= 100 ? 'GOOD!' : 'OK!';
    } else if (bestAbs < 260) {
      best.miss = true; rhythmMisses++; rhythmJudged++; rhythmCombo = 0;
      rhythmStatus.textContent = 'MISS';
    } else return;
    updateRhythmHud();
  }

  function updateRhythmHud() {
    rhythmScoreEl.textContent = Math.floor(rhythmScore);
    rhythmComboEl.textContent = rhythmCombo;
    rhythmMissesEl.textContent = rhythmMisses;
    const acc = rhythmJudged ? Math.round(rhythmHits / rhythmJudged * 100) : 100;
    rhythmAccuracyEl.textContent = acc + '%';
  }

  function rhythmDraw(t) {
    if (!rhythmRunning) return;
    const elapsed = t - rhythmStartTime;
    if (elapsed > rhythmSongLength) {
      rhythmRunning = false;
      const score = Math.floor(rhythmScore);
      GH.record('rhythm', score, { label: 'Best score' });
      rhythmStatus.textContent = '🏆 Song complete! Score ' + score + ' • ' + rhythmAccuracyEl.textContent + ' accuracy';
      return;
    }
    rhythmPlaySound();
    rctx.clearRect(0, 0, 736, 480);
    rctx.fillStyle = '#090d1a';
    rctx.fillRect(0, 0, 736, 480);
    const laneW = 150, left = 68, hitY = 390;
    rctx.strokeStyle = 'rgba(255,255,255,.08)';
    rctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      rctx.beginPath(); rctx.moveTo(left + i * laneW, 0); rctx.lineTo(left + i * laneW, 480); rctx.stroke();
    }
    rctx.strokeStyle = '#818cf8';
    rctx.lineWidth = 3;
    rctx.beginPath(); rctx.moveTo(left, hitY); rctx.lineTo(left + 4 * laneW, hitY); rctx.stroke();
    const arrows = ['←', '↓', '↑', '→'];
    rctx.textAlign = 'center';
    rctx.font = 'bold 30px system-ui';
    for (let i = 0; i < 4; i++) {
      rctx.fillStyle = '#374151';
      rctx.fillRect(left + i * laneW + 10, hitY + 14, laneW - 20, 54);
      rctx.fillStyle = '#d1d5db';
      rctx.fillText(arrows[i], left + i * laneW + laneW / 2, hitY + 51);
    }
    for (const n of rhythmNotes) {
      if (!n.hit && !n.miss && elapsed - n.t > 170) {
        n.miss = true; rhythmMisses++; rhythmJudged++; rhythmCombo = 0;
      }
      if (n.hit || n.miss) continue;
      const y = hitY - (n.t - elapsed) / rhythmTravel * hitY;
      if (y < -30 || y > 480) continue;
      rctx.fillStyle = ['#60a5fa', '#34d399', '#fbbf24', '#f472b6'][n.lane];
      rctx.beginPath();
      rctx.roundRect(left + n.lane * laneW + 30, y - 14, laneW - 60, 28, 8);
      rctx.fill();
      rctx.fillStyle = '#111827';
      rctx.font = 'bold 22px system-ui';
      rctx.fillText(arrows[n.lane], left + n.lane * laneW + laneW / 2, y + 8);
    }
    updateRhythmHud();
    rhythmAnim = requestAnimationFrame(rhythmDraw);
  }

  function rhythmStartGame() {
    if (rhythmAudio && rhythmAudio.state === 'suspended') rhythmAudio.resume();
    rhythmNotes = makeRhythmChart();
    rhythmHits = 0; rhythmMisses = 0; rhythmCombo = 0; rhythmScore = 0; rhythmJudged = 0; rhythmLastBeat = -1;
    rhythmRunning = true;
    rhythmStartTime = performance.now() + 800;
    rhythmStatus.textContent = 'Get ready...';
    cancelAnimationFrame(rhythmAnim);
    rhythmAnim = requestAnimationFrame(rhythmDraw);
  }

  GH.onOpen('rhythm', rhythmReset);
  document.getElementById('rhythmStart').addEventListener('click', rhythmStartGame);

  window.addEventListener('keydown', e => {
    if (!GH.visible('rhythm') || GH.typing(e)) return;
    const k = e.key.toLowerCase();
    const map = { a: 0, s: 1, w: 2, d: 3, arrowleft: 0, arrowdown: 1, arrowup: 2, arrowright: 3 };
    if (map[k] !== undefined) {
      e.preventDefault();
      rhythmKeys.add(k);
      rhythmJudge(map[k]);
    }
  });
  window.addEventListener('keyup', e => rhythmKeys.delete(e.key.toLowerCase()));
  rhythmButtons.forEach(b => b.addEventListener('pointerdown', () => rhythmJudge(Number(b.dataset.lane))));

  rhythmReset();
})();
