/* Deltatale — the GameHub archives (ARG-style exhibit) */
(function () {
  'use strict';

  const grid = document.getElementById('deltataleGrid');
  const modal = document.getElementById('deltataleModal');
  const content = document.getElementById('deltataleContent');

  const entries = [
    ['🧀', 'The Cheese', 'Origin: UNKNOWN',
      'Nobody knows where it came from. x3r0 insists it is important.',
      'The Cheese is now considered a recurring GameHub historical artifact.'],
    ['🩹', 'The Rubber Band Incident', 'Classification: MUSICAL',
      'A rubber band was involved. Somehow, this became an advertising campaign.',
      'Official conclusion: it was, in fact, a rubber band.'],
    ['🐍', 'The Forbidden Game', 'Status: DECLASSIFIED',
      'The archive contains exactly one classified game. Its name is Snake. It has been declassified and is now playable in the Arcade section.',
      'Official conclusion: it was, in fact, a snake game. We regret the confusion.'],
    ['🤖', 'The AI Incident', 'Details: UNAVAILABLE',
      'Records indicate that the AI was involved in something. The records then disappeared.',
      'The AI has declined to comment.'],
    ['💻', 'The First Game', 'Historical significance: QUESTIONABLE',
      'The first GameHub game launched. Nobody agrees on what the first game actually was.',
      'It probably had bugs.'],
    ['👤', 'The x3r0 Files', 'Access: DENIED',
      'Founder records are heavily redacted. Several pages simply say “trust me.”',
      'Further investigation is discouraged.'],
  ];

  const X3R0_DOC = 'https://docs.google.com/document/d/1cfUB72_gEzLKiObPKwtop4gMhm4QQk7op5zf4cphxDQ/edit?usp=sharing';

  function openEntry(i) {
    const e = entries[i];
    if (i === 2) {
      content.innerHTML =
        '<div style="font-size:60px;text-align:center">🐍</div>' +
        '<div style="font-size:12px;letter-spacing:.08em;opacity:.55">ARCHIVE ENTRY #003</div>' +
        '<h2>✅ DECLASSIFIED</h2>' +
        '<p>This document was previously classified. It has been reviewed and released.</p>' +
        '<p><b>Contents:</b> A snake. That is the document.</p>' +
        '<hr><p><b>Official record:</b> ' + e[4] + '</p>' +
        '<p style="text-align:center"><button id="dtPlaySnake" style="font-size:16px;padding:12px 22px">▶ Play Snake now</button></p>';
      document.getElementById('dtPlaySnake').onclick = () => {
        modal.classList.remove('open');
        GH.go('snake');
      };
    } else {
      content.innerHTML =
        '<div style="font-size:60px;text-align:center">' + e[0] + '</div>' +
        '<div style="font-size:12px;letter-spacing:.08em;opacity:.55">ARCHIVE ENTRY #' + String(i + 1).padStart(3, '0') + '</div>' +
        '<h2>' + e[1] + '</h2>' +
        '<p>' + e[3] + '</p>' +
        '<hr><p><b>Official record:</b> ' + e[4] + '</p>';
    }
    modal.classList.add('open');
  }

  entries.forEach((e, i) => {
    let c;
    if (i === 5) {
      c = document.createElement('a');
      c.className = 'dt-card';
      c.href = X3R0_DOC;
      c.target = '_blank';
      c.rel = 'noopener noreferrer';
      c.setAttribute('aria-label', 'Open The x3r0 Files Google Doc');
    } else {
      c = document.createElement('article');
      c.className = 'dt-card' + (i === 2 ? ' danger' : '');
      c.onclick = () => openEntry(i);
    }
    c.innerHTML =
      '<div class="dt-icon">' + e[0] + '</div>' +
      '<div class="dt-tag">' + e[2] + '</div>' +
      '<h2>' + e[1] + '</h2>' +
      '<p>' + e[3] + '</p>';
    grid.appendChild(c);
  });

  document.getElementById('deltataleClose').addEventListener('click', () => modal.classList.remove('open'));
  modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
  GH.onHome(() => modal.classList.remove('open'));
})();
