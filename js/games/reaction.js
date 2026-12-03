/* Reaction Rush — wait for green, click fast */
(function () {
  'use strict';

  const reactionButton = document.getElementById('reactionButton');
  const reactionMessage = document.getElementById('reactionMessage');
  const reactionScore = document.getElementById('reactionScore');

  let reactionTimer = null, reactionStart = 0, reactionReady = false;
  let reactionBest = GH.legacy('reactionBest') || GH.stat('reaction')?.value || 0;

  function reactionReset() {
    clearTimeout(reactionTimer);
    reactionReady = false;
    reactionButton.textContent = 'START';
    reactionButton.style.background = '#6366f1';
    reactionMessage.textContent = 'Click Start, wait for GREEN, then click the big button!';
    reactionScore.textContent = 'Best: ' + (reactionBest ? reactionBest + ' ms' : '--');
  }

  reactionButton.addEventListener('click', () => {
    if (!reactionReady && reactionButton.textContent === 'START') {
      reactionButton.textContent = 'WAIT...';
      reactionButton.style.background = '#b91c1c';
      reactionMessage.textContent = 'Do NOT click yet!';
      reactionTimer = setTimeout(() => {
        reactionReady = true;
        reactionStart = performance.now();
        reactionButton.textContent = 'CLICK!';
        reactionButton.style.background = '#16a34a';
        reactionMessage.textContent = 'GO GO GO!';
      }, 700 + Math.random() * 2500);
    } else if (!reactionReady && reactionButton.textContent === 'WAIT...') {
      clearTimeout(reactionTimer);
      reactionButton.textContent = 'TOO EARLY!';
      reactionMessage.textContent = 'You clicked before green. Try again!';
      reactionButton.style.background = '#f59e0b';
      setTimeout(reactionReset, 900);
    } else if (reactionReady) {
      const ms = Math.round(performance.now() - reactionStart);
      reactionScore.textContent = ms + ' ms • Best: ' + (reactionBest ? reactionBest + ' ms' : '--');
      reactionMessage.textContent = ms < 250 ? '🔥 Lightning fast!' : ms < 400 ? '⚡ Nice reaction!' : '👍 Good run!';
      if (!reactionBest || ms < reactionBest) {
        reactionBest = ms;
        localStorage.setItem('reactionBest', ms);
        GH.record('reaction', ms, { label: 'Best', better: 'low' });
        reactionScore.textContent = ms + ' ms • NEW BEST!';
      }
      reactionReady = false;
      reactionButton.textContent = 'PLAY AGAIN';
      reactionButton.style.background = '#6366f1';
    } else {
      reactionReset();
    }
  });

  GH.onOpen('reaction', reactionReset);
  reactionReset();
})();
