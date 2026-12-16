import { routeNames } from './routes.js';

export const playLink = 'https://vladasanadev.github.io/dont-spill/';
export const litres = (n) =>
  n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
export const tokens = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const cash = (n) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });
export function duration(seconds) {
  if (seconds == null) return '—';
  const tenths = Math.round(Math.max(0, seconds) * 10);
  return (
    Math.floor(tenths / 600) +
    ':' +
    (Math.floor(tenths / 10) % 60).toString().padStart(2, '0') +
    '.' +
    (tenths % 10)
  );
}
export function headline(ratio) {
  if (ratio >= 0.97) return 'Watertight.';
  if (ratio >= 0.8) return 'Steady hands.';
  if (ratio >= 0.5) return 'Made the drop.';
  return 'Paid by the drop.';
}
export function shareText(r) {
  const route = routeNames[r.route].toLowerCase();
  const time = r.seconds == null ? '' : ` in ${duration(r.seconds)}`;
  return `I kept ${Math.round(r.ratio * 100)}% on the ${route} in Spill the water. ` +
    `${litres(r.delivered)} L to ${r.lab}${time}. I earned ${tokens(r.tokens)} tokens. ` +
    `Fictional shareholders pocketed ${cash(r.windfall)}. Beat my run?`;
}
export function description(r) {
  return (
    r.player +
    ' delivered ' +
    litres(r.delivered) +
    ' of ' +
    litres(r.scooped) +
    ' liters to ' +
    r.lab +
    ' via ' +
    routeNames[r.route] +
    '. ' +
    Math.round(r.ratio * 100) +
    '% retained. Time ' +
    duration(r.seconds) +
    '. Paid ' +
    tokens(r.tokens) +
    ' game tokens. Fictional shareholder windfall ' +
    cash(r.windfall) +
    '.'
  );
}

export function drawCard(canvas, r) {
  const size = 1080;
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  const ink = '#173d40',
    paper = '#fff8e6',
    mint = '#a9ebd4',
    yellow = '#ffcf66',
    faded = '#49706b';
  const mono = 'ui-monospace, Menlo, monospace',
    sans = 'system-ui, sans-serif';
  function label(value, x, y, px, color = ink, weight = 750, max = 840, font = sans, align = 'left') {
    c.font = weight + ' ' + px + 'px ' + font;
    c.fillStyle = color;
    c.textAlign = align;
    while (c.measureText(value).width > max && px > 12) c.font = weight + ' ' + --px + 'px ' + font;
    c.fillText(value, x, y);
  }
  function rule(y) {
    c.save();
    c.strokeStyle = '#9ab1a1';
    c.lineWidth = 2;
    c.setLineDash([8, 8]);
    c.beginPath();
    c.moveTo(99, y);
    c.lineTo(981, y);
    c.stroke();
    c.restore();
  }
  const bg = c.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#235b56');
  bg.addColorStop(1, '#0c2930');
  c.fillStyle = bg;
  c.fillRect(0, 0, size, size);
  c.fillStyle = paper;
  c.beginPath();
  c.moveTo(55, 38);
  c.lineTo(1025, 38);
  c.lineTo(1025, 1008);
  for (let i = 0; i < 32; i++) {
    const x = 1025 - i * 30.3125;
    c.lineTo(x - 15.16, 1024);
    c.lineTo(x - 30.3125, 1008);
  }
  c.closePath();
  c.fill();
  // Ink header and a clipped corner read like a physical pay stub in a square social preview.
  c.fillStyle = ink;
  c.fillRect(55, 38, 970, 112);
  c.fillStyle = yellow;
  c.beginPath();
  c.moveTo(126, 63);
  c.bezierCurveTo(123, 78, 100, 91, 100, 105);
  c.bezierCurveTo(100, 132, 143, 132, 143, 105);
  c.bezierCurveTo(143, 89, 130, 75, 126, 63);
  c.fill();
  label('SPILL THE WATER', 165, 111, 38, paper, 850, 530);
  label('DELIVERY ' + String(r.trip).padStart(3, '0'), 974, 105, 23, mint, 750, 270, mono, 'right');
  label(
    r.isBest ? 'PERSONAL BEST' : r.first ? 'FIRST FINISH' : 'DELIVERY RECEIPT',
    101,
    209,
    23,
    faded,
    800,
    620,
    mono,
  );
  label(headline(r.ratio), 96, 303, 80, ink, 900, 880);
  label(r.player + '  /  ' + r.lab, 101, 350, 30, faded, 700, 860);
  rule(385);
  label('WATER RETAINED', 100, 437, 23, faded, 800, 560, mono);
  label(Math.round(r.ratio * 100) + '%', 94, 561, 128, ink, 900, 420);
  const gaugeX = 543,
    gaugeY = 473,
    gaugeW = 416;
  c.fillStyle = '#d9e4d5';
  c.fillRect(gaugeX, gaugeY, gaugeW, 36);
  c.fillStyle = '#167e71';
  c.fillRect(gaugeX, gaugeY, gaugeW * r.ratio, 36);
  for (let i = 1; i < 10; i++) {
    c.fillStyle = paper;
    c.fillRect(gaugeX + (gaugeW * i) / 10, gaugeY, 3, 36);
  }
  label(litres(r.delivered) + ' / ' + litres(r.scooped) + ' L', gaugeX, 554, 29, ink, 750, 418, mono);
  rule(603);
  label('ROUTE', 101, 654, 21, faded, 800, 500, mono);
  label('CARRY TIME', 744, 654, 21, faded, 800, 232, mono);
  label(routeNames[r.route], 100, 708, 42, ink, 800, 605);
  label(duration(r.seconds), 744, 708, 42, ink, 800, 235, mono);
  rule(743);
  label('YOUR PAY', 101, 795, 21, faded, 800, 370, mono);
  label(tokens(r.tokens) + ' tokens', 101, 854, 46, ink, 850, 370);
  c.fillStyle = yellow;
  c.fillRect(505, 768, 471, 102);
  label('SHAREHOLDER WINDFALL · FICTIONAL', 520, 799, 17, ink, 800, 440, mono);
  label(cash(r.windfall), 520, 851, 45, ink, 850, 434);
  rule(903);
  label('Think you can carry more?', 101, 960, 35, ink, 800, 560);
  label('vladasanadev.github.io/dont-spill', 976, 960, 18, faded, 700, 370, mono, 'right');
}
