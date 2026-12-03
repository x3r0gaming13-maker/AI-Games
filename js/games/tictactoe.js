/* Tic-Tac-Toe — vs the CPU (minimax) or local 2-player */
(function () {
  'use strict';

  const boardEl = document.getElementById('tttBoard');
  const statusEl = document.getElementById('tttStatus');
  const scoreEl = document.getElementById('tttScore');
  const modeBtns = document.querySelectorAll('[data-ttt-mode]');

  const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  let board, current, over, mode = 'cpu', cells = [], score = { you: 0, cpu: 0, draws: 0 }, winCells = [];

  function winner(b) {
    for (const [a, c, d] of WIN_LINES) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    }
    return b.every(Boolean) ? 'draw' : null;
  }

  /* minimax — the CPU never loses */
  function minimax(b, isMax, ai, human) {
    const w = winner(b);
    if (w === ai) return 10;
    if (w === human) return -10;
    if (w === 'draw') return 0;
    let best = isMax ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = isMax ? ai : human;
      best = isMax ? Math.max(best, minimax(b, false, ai, human)) : Math.min(best, minimax(b, true, ai, human));
      b[i] = null;
    }
    return best;
  }

  function bestMove() {
    let move = -1, bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i]) continue;
      board[i] = 'O';
      const s = minimax(board, false, 'O', 'X');
      board[i] = null;
      // tiny randomness among equally-good moves so games feel less robotic
      if (s > bestScore || (s === bestScore && Math.random() < .4)) {
        bestScore = s;
        move = i;
      }
    }
    return move;
  }

  function render() {
    cells.forEach((cell, i) => {
      cell.textContent = board[i] || '';
      cell.className = 'ttt-cell' + (board[i] === 'X' ? ' x' : board[i] === 'O' ? ' o' : '') + (winCells.includes(i) ? ' win' : '');
      cell.disabled = over || board[i] !== null;
    });
    scoreEl.textContent = `You: ${score.you} • CPU: ${score.cpu} • Draws: ${score.draws}`;
  }

  function endRound(result) {
    over = true;
    if (result && result !== 'draw') {
      for (const [a, b, c] of WIN_LINES) {
        if (board[a] === result && board[b] === result && board[c] === result) {
          winCells = [a, b, c];
        }
      }
    }
    if (result === 'draw') {
      score.draws++;
      statusEl.textContent = mode === 'cpu' ? "It's a draw — the CPU is unbeatable!" : "It's a draw!";
    } else if (result === 'X') {
      score.you++;
      statusEl.textContent = mode === 'cpu' ? '🏆 You beat the CPU!' : '🏆 X wins!';
      if (mode === 'cpu') {
        const prev = GH.stat('tictactoe');
        GH.record('tictactoe', (prev ? prev.value : 0) + 1, { label: 'CPU wins' });
      }
    } else {
      score.cpu++;
      statusEl.textContent = mode === 'cpu' ? '🤖 CPU wins — better luck next time!' : '🏆 O wins!';
    }
    render();
  }

  function cpuTurn() {
    setTimeout(() => {
      if (over) return;
      const i = bestMove();
      if (i >= 0) {
        board[i] = 'O';
        const w = winner(board);
        if (w) { endRound(w); return; }
        current = 'X';
        statusEl.textContent = 'Your turn (X).';
        render();
      }
    }, 350);
  }

  function place(i) {
    if (over || board[i]) return;
    board[i] = current;
    const w = winner(board);
    if (w) { endRound(w); return; }
    if (mode === 'cpu') {
      current = 'O';
      statusEl.textContent = 'CPU is thinking…';
      render();
      cpuTurn();
    } else {
      current = current === 'X' ? 'O' : 'X';
      statusEl.textContent = current === 'X' ? "Player X's turn." : "Player O's turn.";
      render();
    }
  }

  function newGame() {
    board = Array(9).fill(null);
    over = false;
    winCells = [];
    current = 'X';
    statusEl.textContent = mode === 'cpu' ? 'Your turn (X) — good luck, it plays perfectly.' : "Player X's turn.";
    render();
  }

  cells = Array.from(boardEl.children);
  cells.forEach((cell, i) => cell.addEventListener('click', () => place(i)));

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.tttMode;
      modeBtns.forEach(b => b.classList.toggle('active', b === btn));
      score = { you: 0, cpu: 0, draws: 0 };
      newGame();
    });
  });

  document.getElementById('tttRestart').addEventListener('click', newGame);

  GH.onOpen('tictactoe', newGame);

  // default mode highlight
  modeBtns.forEach(b => b.classList.toggle('active', b.dataset.tttMode === mode));
  newGame();
})();
