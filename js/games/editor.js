/* Neon Chart Editor — live/FNF-style charting workflow */
(function () {
  'use strict';

  const ec = document.getElementById('editorCanvas');
  const ectx = ec.getContext('2d');
  const edBpmLabel = document.getElementById('edBpmLabel');
  const edCount = document.getElementById('edCount');
  const edTime = document.getElementById('edTime');
  const edStatus = document.getElementById('edStatus');
  const edAudioPlayer = document.getElementById('edAudioPlayer');
  const edWavFile = document.getElementById('edWavFile');
  const edLanes = document.querySelectorAll('#editor .edLane');

  let edNotes = [], edPlaying = false, edStartedAt = 0, edRAF = 0,
      edAudioUrl = null, edImportedAudio = false, edChartLength = 30, edBpm = 128;

  function edFormatTime(sec) {
    sec = Math.max(0, sec || 0);
    const m = Math.floor(sec / 60), ms = Math.floor((sec % 1) * 1000).toString().padStart(3, '0');
    return m + ':' + Math.floor(sec % 60).toString().padStart(2, '0') + '.' + ms;
  }
  function edCurrentTime() {
    if (!edPlaying) return edAudioPlayer && Number.isFinite(edAudioPlayer.currentTime) ? edAudioPlayer.currentTime : 0;
    return edImportedAudio ? edAudioPlayer.currentTime : Math.max(0, (performance.now() - edStartedAt) / 1000);
  }
  function edSetTime(sec) {
    sec = Math.max(0, Math.min(edChartLength, sec || 0));
    if (edImportedAudio && edAudioPlayer.src) edAudioPlayer.currentTime = sec;
    else if (!edPlaying) edStartedAt = performance.now() - sec * 1000;
    edRender();
  }
  function edAddNote(lane) {
    const t = Math.max(0, Math.min(edChartLength, edCurrentTime()));
    const nearby = edNotes.findIndex(n => n.lane === lane && Math.abs(n.time - t) < 0.07);
    if (nearby >= 0) {
      edNotes.splice(nearby, 1);
      edStatus.textContent = 'Removed note at ' + edFormatTime(t) + '.';
    } else {
      edNotes.push({ time: +t.toFixed(3), lane });
      edNotes.sort((a, b) => a.time - b.time);
      edStatus.textContent = 'Note added at ' + edFormatTime(t) + '.';
    }
    edRender();
  }
  function edRender() {
    const now = edCurrentTime();
    edTime.textContent = edFormatTime(now);
    edCount.textContent = edNotes.length;
    edBpmLabel.textContent = edBpm;
    ectx.clearRect(0, 0, 800, 420);
    ectx.fillStyle = '#090d1a';
    ectx.fillRect(0, 0, 800, 420);
    const left = 70, laneW = 165, hitY = 330;
    const colors = ['#60a5fa', '#34d399', '#fbbf24', '#f472b6'];
    const arrows = ['←', '↓', '↑', '→'];

    for (let i = 0; i < 4; i++) {
      ectx.fillStyle = 'rgba(255,255,255,.035)';
      ectx.fillRect(left + i * laneW, 0, laneW, 420);
      ectx.strokeStyle = 'rgba(255,255,255,.1)';
      ectx.strokeRect(left + i * laneW, 0, laneW, 420);
      ectx.fillStyle = '#d1d5db';
      ectx.font = 'bold 24px system-ui';
      ectx.textAlign = 'center';
      ectx.fillText(arrows[i], left + i * laneW + laneW / 2, 35);
    }

    ectx.strokeStyle = '#818cf8';
    ectx.lineWidth = 3;
    ectx.beginPath(); ectx.moveTo(left, hitY); ectx.lineTo(left + 4 * laneW, hitY); ectx.stroke();

    const windowSec = 4;
    for (const n of edNotes) {
      const dy = n.time - now;
      if (Math.abs(dy) > windowSec) continue;
      const y = hitY - dy * (hitY / windowSec);
      ectx.fillStyle = colors[n.lane];
      ectx.beginPath();
      ectx.roundRect(left + n.lane * laneW + 28, y - 14, laneW - 56, 28, 8);
      ectx.fill();
      ectx.fillStyle = '#111827';
      ectx.font = 'bold 20px system-ui';
      ectx.fillText(arrows[n.lane], left + n.lane * laneW + laneW / 2, y + 7);
    }

    ectx.fillStyle = '#fbbf24';
    ectx.beginPath(); ectx.arc(left + 2 * laneW, hitY, 7, 0, Math.PI * 2); ectx.fill();

    if (edPlaying) edRAF = requestAnimationFrame(edRender);
  }
  function edStop() {
    edPlaying = false;
    cancelAnimationFrame(edRAF);
    if (edImportedAudio && edAudioPlayer) edAudioPlayer.pause();
    edRender();
  }
  function edPlay() {
    if (!edImportedAudio) {
      edStatus.textContent = 'Load music first.';
      return;
    }
    if (edAudioPlayer.currentTime >= edChartLength - 0.01) edAudioPlayer.currentTime = 0;
    edPlaying = true;
    edAudioPlayer.play().catch(() => {
      edPlaying = false;
      edStatus.textContent = 'Press Play on the audio player first if your browser blocked playback.';
    });
    edStatus.textContent = 'Charting! Press A/S/W/D with the beat.';
    cancelAnimationFrame(edRAF);
    edRAF = requestAnimationFrame(edRender);
  }
  function edDownload(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function edSave() {
    const data = { name: 'Neon Chart', bpm: edBpm, length: edChartLength, notes: edNotes };
    edDownload(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), 'neon-chart.json');
    edStatus.textContent = 'Chart saved.';
  }
  function edLoadFile(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        edBpm = Math.max(40, Math.min(240, +d.bpm || 128));
        edChartLength = Math.max(4, Math.min(300, +d.length || 30));
        edNotes = Array.isArray(d.notes)
          ? d.notes.filter(n => n && n.lane >= 0 && n.lane < 4 && Number.isFinite(+n.time) && +n.time >= 0 && +n.time <= edChartLength)
              .map(n => ({ lane: +n.lane, time: +n.time })).sort((a, b) => a.time - b.time)
          : [];
        edRender();
        edStatus.textContent = 'Chart loaded.';
      } catch (err) {
        edStatus.textContent = 'That file is not a valid chart JSON.';
      }
    };
    r.readAsText(file);
  }
  function edWriteWav() {
    const sr = 44100, len = Math.max(4, Math.min(300, edChartLength)), frames = Math.ceil(len * sr);
    const buf = new ArrayBuffer(44 + frames * 2), v = new DataView(buf);
    const ws = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
    ws(0, 'RIFF'); v.setUint32(4, 36 + frames * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true);
    v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, frames * 2, true);
    const events = [];
    const beat = 60 / edBpm;
    for (let sec = 0; sec < len; sec += beat) events.push({ t: sec, f: Math.abs(Math.round(sec / beat)) % 4 === 0 ? 880 : 440 });
    for (const n of edNotes) events.push({ t: n.time, f: [330, 392, 494, 587][n.lane] });
    for (let i = 0; i < frames; i++) {
      const t = i / sr;
      let sample = 0;
      for (const e of events) {
        const d = t - e.t;
        if (d >= 0 && d < .055) sample += Math.sin(2 * Math.PI * e.f * d) * Math.exp(-d * 70) * .18;
      }
      sample = Math.max(-1, Math.min(1, sample));
      v.setInt16(44 + i * 2, sample * 32767, true);
    }
    edDownload(new Blob([buf], { type: 'audio/wav' }), 'neon-chart-click-track.wav');
    edStatus.textContent = 'WAV click track exported.';
  }
  async function edGetAudioType(file) {
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const s = (a, b) => String.fromCharCode(...bytes.slice(a, a + b));
    if (bytes.length >= 12 && s(0, 4) === 'RIFF' && s(8, 4) === 'WAVE') return 'audio/wav';
    if (bytes.length >= 3 && s(0, 3) === 'ID3') return 'audio/mpeg';
    if (bytes.length >= 2 && bytes[0] === 255 && (bytes[1] & 224) === 224) return 'audio/mpeg';
    return file.type || 'audio/*';
  }

  GH.onOpen('editor', edRender);
  GH.onHome(() => edStop());

  document.getElementById('edPlay').addEventListener('click', edPlay);
  document.getElementById('edStop').addEventListener('click', edStop);
  document.getElementById('edBack5').addEventListener('click', () => edSetTime(edCurrentTime() - 5));
  document.getElementById('edForward5').addEventListener('click', () => edSetTime(edCurrentTime() + 5));
  document.getElementById('edClear').addEventListener('click', () => { edNotes = []; edRender(); edStatus.textContent = 'All notes cleared.'; });
  document.getElementById('edSave').addEventListener('click', edSave);
  document.getElementById('edLoad').addEventListener('click', () => document.getElementById('edFile').click());
  document.getElementById('edFile').addEventListener('change', e => e.target.files[0] && edLoadFile(e.target.files[0]));
  document.getElementById('edWav').addEventListener('click', edWriteWav);
  document.getElementById('edImportWav').addEventListener('click', () => edWavFile.click());
  edLanes.forEach(b => b.addEventListener('pointerdown', () => edAddNote(Number(b.dataset.lane))));

  edWavFile.addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      edStop();
      if (edAudioUrl) URL.revokeObjectURL(edAudioUrl);
      const mime = await edGetAudioType(file);
      edAudioUrl = URL.createObjectURL(new Blob([await file.arrayBuffer()], { type: mime }));
      edAudioPlayer.src = edAudioUrl;
      edAudioPlayer.style.display = 'block';
      edImportedAudio = true;
      edAudioPlayer.onloadedmetadata = () => {
        if (!Number.isFinite(edAudioPlayer.duration) || edAudioPlayer.duration <= 0) {
          edImportedAudio = false;
          edStatus.textContent = 'The browser could not read that audio file.';
          return;
        }
        edChartLength = Math.max(4, Math.min(300, edAudioPlayer.duration));
        edAudioPlayer.currentTime = 0;
        edRender();
        edStatus.textContent = 'Loaded ' + file.name + ' — press Play to chart it.';
      };
      edAudioPlayer.onended = () => {
        edPlaying = false;
        edRender();
        edStatus.textContent = 'Song finished. Add or edit notes, then save the chart.';
      };
      edAudioPlayer.onerror = () => {
        edImportedAudio = false;
        edAudioPlayer.style.display = 'none';
        edStatus.textContent = 'That audio file could not be played by this browser.';
      };
      edAudioPlayer.load();
    } catch (err) {
      edImportedAudio = false;
      edStatus.textContent = 'Could not import that audio file.';
    }
    e.target.value = '';
  });

  window.addEventListener('keydown', e => {
    if (!GH.visible('editor') || GH.typing(e)) return;
    const map = { a: 0, s: 1, w: 2, d: 3 };
    const k = e.key.toLowerCase();
    if (map[k] !== undefined) {
      e.preventDefault();
      edAddNote(map[k]);
    }
  });

  ec.addEventListener('pointerdown', e => {
    if (!edImportedAudio) return;
    const r = ec.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const left = 70, laneW = 165, hitY = 330;
    if (x < left || x > left + laneW * 4) return;
    const lane = Math.max(0, Math.min(3, Math.floor((x - left) / laneW)));
    const now = edCurrentTime(), windowSec = 4;
    const approx = now - (hitY - y) * (windowSec / hitY);
    const idx = edNotes.findIndex(n => n.lane === lane && Math.abs(n.time - approx) < .12);
    if (idx >= 0) {
      edNotes.splice(idx, 1);
      edStatus.textContent = 'Note removed.';
      edRender();
    }
  });

  edRender();
})();
