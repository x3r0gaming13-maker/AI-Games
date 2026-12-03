/* Clicker Simulator — incremental clicker with autosave */
(function () {
  'use strict';

  const clickerCoinsEl = document.getElementById('clickerCoins');
  const clickerPowerEl = document.getElementById('clickerPower');
  const clickerAutoEl = document.getElementById('clickerAuto');
  const clickerTotalEl = document.getElementById('clickerTotal');
  const clickerStatus = document.getElementById('clickerStatus');
  const powerUpgrade = document.getElementById('clickerUpgradePower');
  const autoUpgrade = document.getElementById('clickerUpgradeAuto');
  const multiplierUpgrade = document.getElementById('clickerUpgradeMultiplier');
  const clickerButton = document.getElementById('clickerButton');

  let clickerData = { coins: 0, power: 1, auto: 0, total: 0, powerCost: 25, autoCost: 50, multiplierCost: 250 };
  try {
    const saved = JSON.parse(localStorage.getItem('gamehubClicker'));
    if (saved) clickerData = { ...clickerData, ...saved };
  } catch (e) {}

  function saveClicker() {
    localStorage.setItem('gamehubClicker', JSON.stringify(clickerData));
  }
  function formatCoins(n) {
    if (n >= 1000000000) return (n / 1000000000).toFixed(1) + 'B';
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return Math.floor(n).toString();
  }
  function updateClicker() {
    clickerCoinsEl.textContent = formatCoins(clickerData.coins);
    clickerPowerEl.textContent = clickerData.power;
    clickerAutoEl.textContent = clickerData.auto;
    clickerTotalEl.textContent = clickerData.total;
    powerUpgrade.textContent = 'Upgrade • ' + formatCoins(clickerData.powerCost) + ' coins';
    autoUpgrade.textContent = 'Buy • ' + formatCoins(clickerData.autoCost) + ' coins';
    multiplierUpgrade.textContent = 'Buy • ' + formatCoins(clickerData.multiplierCost) + ' coins';
    powerUpgrade.disabled = clickerData.coins < clickerData.powerCost;
    autoUpgrade.disabled = clickerData.coins < clickerData.autoCost;
    multiplierUpgrade.disabled = clickerData.coins < clickerData.multiplierCost;
  }

  GH.onOpen('clicker', updateClicker);

  clickerButton.addEventListener('click', () => {
    clickerData.coins += clickerData.power;
    clickerData.total++;
    clickerStatus.textContent = '+' + clickerData.power + ' coins! Keep going!';
    clickerButton.style.transform = 'translateY(8px) scale(.97)';
    setTimeout(() => { clickerButton.style.transform = ''; }, 80);
    saveClicker(); updateClicker();
  });

  powerUpgrade.addEventListener('click', () => {
    if (clickerData.coins < clickerData.powerCost) return;
    clickerData.coins -= clickerData.powerCost;
    clickerData.power++;
    clickerData.powerCost = Math.ceil(clickerData.powerCost * 1.65);
    clickerStatus.textContent = '💪 Click power upgraded!';
    saveClicker(); updateClicker();
  });

  autoUpgrade.addEventListener('click', () => {
    if (clickerData.coins < clickerData.autoCost) return;
    clickerData.coins -= clickerData.autoCost;
    clickerData.auto++;
    clickerData.autoCost = Math.ceil(clickerData.autoCost * 1.8);
    clickerStatus.textContent = '🤖 Auto clicker activated!';
    saveClicker(); updateClicker();
  });

  multiplierUpgrade.addEventListener('click', () => {
    if (clickerData.coins < clickerData.multiplierCost) return;
    clickerData.coins -= clickerData.multiplierCost;
    clickerData.power *= 2;
    clickerData.multiplierCost = Math.ceil(clickerData.multiplierCost * 2.5);
    clickerStatus.textContent = '🚀 Super Click doubled your power!';
    saveClicker(); updateClicker();
  });

  setInterval(() => {
    if (clickerData.auto > 0) {
      clickerData.coins += clickerData.auto;
      saveClicker(); updateClicker();
    }
  }, 1000);

  updateClicker();
})();
