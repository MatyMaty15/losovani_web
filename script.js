const canvas = document.getElementById('wheel');
const ctx = canvas.getContext('2d');
const namesEl = document.getElementById('names');
const spinBtn = document.getElementById('spin');
const resultEl = document.getElementById('result');
const removeEl = document.getElementById('removeWinner');

const CX = 300, CY = 300;
const TAU = Math.PI * 2;
const COLORS = { red: '#c0121f', black: '#161616', green: '#0a7a3b' };

let slots = [];
let wheelAngle = 0;          // otočení kola
let ballAngle = 0;           // úhel kuličky
let ballR = 240;             // vzdálenost kuličky od středu
let spinning = false;

function getNames() {
  return namesEl.value.split('\n').map(s => s.trim()).filter(Boolean);
}

function buildSlots() {
  const names = getNames();
  // políčko 0 je zelené, ostatní se střídá červená a černá
  slots = [{ name: '0', color: 'green' }];
  names.forEach((n, i) => {
    slots.push({ name: n, color: i % 2 === 0 ? 'red' : 'black', nameIndex: i });
  });
}

function shorten(text, max) {
  while (ctx.measureText(text).width > max && text.length > 1) text = text.slice(0, -1);
  return text;
}

function draw() {
  ctx.clearRect(0, 0, 600, 600);
  const n = slots.length;
  const sa = TAU / n;
  const off = -Math.PI / 2; // 0 = nahoře

  // vnější dřevěný / zlatý okraj
  let g = ctx.createRadialGradient(CX, CY, 230, CX, CY, 292);
  g.addColorStop(0, '#5a3511');
  g.addColorStop(0.6, '#8b5a2b');
  g.addColorStop(1, '#3b2209');
  ctx.beginPath(); ctx.arc(CX, CY, 292, 0, TAU); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#d4af37'; ctx.stroke();

  // dráha kuličky
  ctx.beginPath(); ctx.arc(CX, CY, 256, 0, TAU);
  ctx.fillStyle = '#1c1c1c'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#d4af37'; ctx.stroke();

  // výseče
  for (let i = 0; i < n; i++) {
    const a0 = off + wheelAngle + i * sa;
    const a1 = a0 + sa;
    ctx.beginPath();
    ctx.moveTo(CX, CY);
    ctx.arc(CX, CY, 225, a0, a1);
    ctx.closePath();
    ctx.fillStyle = COLORS[slots[i].color];
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#d4af37'; ctx.stroke();

    // text
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(a0 + sa / 2);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const fs = Math.max(9, Math.min(22, sa * 150 * 0.6));
    ctx.font = `bold ${fs}px Arial`;
    ctx.fillText(shorten(slots[i].name, 110), 212, 0);
    ctx.restore();
  }

  // střed
  g = ctx.createRadialGradient(CX - 10, CY - 10, 5, CX, CY, 90);
  g.addColorStop(0, '#f5d76e');
  g.addColorStop(1, '#8a6a10');
  ctx.beginPath(); ctx.arc(CX, CY, 85, 0, TAU);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#3b2209'; ctx.stroke();

  // kulička
  const ba = off + ballAngle;
  const bx = CX + ballR * Math.cos(ba);
  const by = CY + ballR * Math.sin(ba);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.7)';
  ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  const bg = ctx.createRadialGradient(bx - 3, by - 3, 1, bx, by, 11);
  bg.addColorStop(0, '#fff');
  bg.addColorStop(1, '#bbb');
  ctx.beginPath(); ctx.arc(bx, by, 11, 0, TAU);
  ctx.fillStyle = bg; ctx.fill();
  ctx.restore();
}

function spin() {
  if (spinning) return;
  buildSlots();
  if (getNames().length < 1) {
    resultEl.textContent = 'Napiš aspoň jedno jméno!';
    return;
  }

  spinning = true;
  spinBtn.disabled = true;
  resultEl.textContent = '…';

  const n = slots.length;
  const sa = TAU / n;
  const winner = Math.floor(Math.random() * n);

  const dur = 7000;
  const w0 = wheelAngle;
  const wheelTotal = TAU * (3 + Math.random() * 2);       // kolo se točí po směru
  const wheelEnd = w0 + wheelTotal;

  const b0 = ballAngle;
  const target = wheelEnd + (winner + 0.5) * sa;           // střed vítězné výseče
  const mod = x => ((x % TAU) + TAU) % TAU;
  const ballTotal = mod(b0 - target) + TAU * 6;            // kulička jede proti směru

  const start = performance.now();

  function frame(now) {
    const p = Math.min(1, (now - start) / dur);
    const ew = 1 - Math.pow(1 - p, 3);
    const eb = 1 - Math.pow(1 - p, 2.2);

    wheelAngle = w0 + wheelTotal * ew;
    ballAngle = b0 - ballTotal * eb;

    // kulička padá do kapsy a trochu poskočí
    if (p < 0.7) {
      ballR = 240;
    } else {
      const q = (p - 0.7) / 0.3;
      ballR = 205 + 35 * Math.pow(1 - q, 2) + Math.sin(q * Math.PI * 5) * (1 - q) * 7;
    }

    draw();

    if (p < 1) {
      requestAnimationFrame(frame);
    } else {
      wheelAngle = wheelEnd % TAU;
      ballAngle = mod(target);
      ballR = 205;
      draw();
      finish(winner);
    }
  }
  requestAnimationFrame(frame);
}

function finish(winner) {
  const s = slots[winner];
  if (s.color === 'green') {
    resultEl.innerHTML = '🟢 Zelená nula!<br><small>Nikdo – zkus to znovu</small>';
  } else {
    resultEl.textContent = '🏆 ' + s.name;
    if (removeEl.checked) {
      const names = getNames();
      names.splice(s.nameIndex, 1);
      namesEl.value = names.join('\n');
      buildSlots();
      wheelAngle = 0; ballAngle = 0; ballR = 240;
      setTimeout(draw, 1500);
    }
  }
  spinning = false;
  spinBtn.disabled = false;
}

namesEl.addEventListener('input', () => {
  if (spinning) return;
  buildSlots();
  ballR = 240;
  draw();
});
spinBtn.addEventListener('click', spin);

buildSlots();
draw();