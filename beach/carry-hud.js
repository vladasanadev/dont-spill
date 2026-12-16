export function carryStatus(hud) {
  const strip = document.createElement('div');
  strip.className = 'carry-status';
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', 'Delivery status');

  const water = document.createElement('span');
  water.className = 'carry-water';
  water.setAttribute('aria-label', 'Water carried');
  const volume = document.createElement('span');
  water.append(volume);

  const balance = document.createElement('span');
  balance.className = 'carry-balance';
  const amount = document.createElement('b');
  amount.textContent = '0';
  balance.append(amount, ' tokens');
  strip.append(water, balance);
  hud.root.append(strip);
  return { volume, amount, balance };
}
