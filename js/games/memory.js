/* Memory Match — flip cards, find all pairs */
(function () {
  'use strict';

  const memoryBoard = document.getElementById('memoryBoard');
  const memoryMoves = document.getElementById('memoryMoves');
  const memoryPairs = document.getElementById('memoryPairs');
  const memoryStatus = document.getElementById('memoryStatus');

  let memoryDeck = [], memoryOpen = [], memoryBusy = false,
      memoryMoveCount = 0, memoryPairCount = 0;

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderMemory() {
    memoryBoard.innerHTML = '';
    memoryDeck.forEach(card => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mem-card' +
        (card.found ? ' found' : '') +
        (!card.found && memoryOpen.includes(card.i) ? ' open' : '');
      b.textContent = (card.found || memoryOpen.includes(card.i)) ? card.v : '?';
      b.onclick = () => flipMemory(card.i);
      memoryBoard.appendChild(b);
    });
    memoryMoves.textContent = memoryMoveCount;
    memoryPairs.textContent = memoryPairCount;
  }

  function memoryReset() {
    memoryDeck = shuffle(['🍎', '🍎', '🚀', '🚀', '👾', '👾', '🐧', '🐧', '⚽', '⚽', '🎮', '🎮', '🌟', '🌟', '🍕', '🍕']
      .map((v, i) => ({ v, i, found: false })));
    memoryOpen = [];
    memoryBusy = false;
    memoryMoveCount = 0;
    memoryPairCount = 0;
    memoryStatus.textContent = 'Find all the matching pairs!';
    renderMemory();
  }

  function flipMemory(i) {
    if (memoryBusy || memoryDeck[i].found || memoryOpen.includes(i)) return;
    memoryOpen.push(i);
    renderMemory();
    if (memoryOpen.length === 2) {
      memoryMoveCount++;
      const [a, b] = memoryOpen;
      if (memoryDeck[a].v === memoryDeck[b].v) {
        memoryDeck[a].found = memoryDeck[b].found = true;
        memoryOpen = [];
        memoryPairCount++;
        memoryStatus.textContent = '✨ Match!';
        renderMemory();
        if (memoryPairCount === 8) {
          memoryStatus.textContent = '🏆 You found every pair!';
          GH.record('memory', memoryMoveCount, { label: 'Best', better: 'low' });
        }
      } else {
        memoryBusy = true;
        setTimeout(() => {
          memoryOpen = [];
          memoryBusy = false;
          memoryStatus.textContent = 'Keep going!';
          renderMemory();
        }, 650);
      }
    }
  }

  document.getElementById('memoryRestart').addEventListener('click', memoryReset);
  GH.onOpen('memory', memoryReset);
  memoryReset();
})();
