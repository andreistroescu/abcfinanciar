import { parseAmount, formatCalendarTime, count } from '../cata-viata-te-costa/calc.js';
import { initTooltips } from '../cata-viata-te-costa/tooltip.js';
import { revealOnScroll, followScroll, onceVisible } from '../cata-viata-te-costa/motion.js';
import { monthsBought, yearsPutAside, side, halfPlusOne, MAX_SHARE } from './calc.js';

const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const COLS = 12;
const LIFE_ROWS = 4;
const SIZE = 22;
const GAP = 3;
const LABEL = 26;
const BETWEEN = 22;

const $ = id => document.getElementById(id);
const salaryInput = $('salary');
const savedInput = $('saved');
const yearsInput = $('years');
const ledger = $('ledger');
const hero = $('hero');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// The +1 leu button pins the saving to half the salary plus a leu, until the slider moves.
let plusOne = false;
let lifeFilled = 0;

const money = (n, digits = 0) => `${n.toLocaleString('ro-RO', { minimumFractionDigits: digits, maximumFractionDigits: digits })} lei`;
const plain = n => n.toLocaleString('ro-RO', { maximumFractionDigits: 2 });

const workY = LABEL;
const lifeY = LABEL + SIZE + BETWEEN + LABEL;
const x = col => col * (SIZE + GAP);
const width = x(COLS - 1) + SIZE;

function drawLedger() {
  let work = '';
  for (let c = 0; c < COLS; c += 1) {
    work += `<rect class="cell work" data-kind="work" data-i="${c}" x="${x(c)}" y="${workY}" width="${SIZE}" height="${SIZE}"/>`;
  }
  let life = '';
  for (let i = 0; i < COLS * LIFE_ROWS; i += 1) {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    life += `<rect class="cell" data-kind="life" data-i="${i}" x="${x(c)}" y="${lifeY + r * (SIZE + GAP)}" width="${SIZE}" height="${SIZE}"/>`;
  }
  const height = lifeY + LIFE_ROWS * (SIZE + GAP);
  ledger.setAttribute('viewBox', `-3 -3 ${width + 6} ${height + 6}`);
  ledger.innerHTML = `
    <text class="row-label" x="0" y="${workY - 8}">un an de muncă</text>
    <text class="row-label" x="0" y="${lifeY - 8}">îți cumpără</text>
    <line class="even-line" x1="${width + 1.5}" x2="${width + 1.5}" y1="${workY - 4}" y2="${lifeY + SIZE + 4}"/>
    <g class="fills"></g>
    <g class="cells">${work}${life}</g>`;
}

function fillLedger(perMonth, animate) {
  const filled = Math.min(perMonth * COLS, COLS * LIFE_ROWS);
  const delay = i => (animate ? ` style="animation-delay:${Math.min(i * 12, 600)}ms"` : '');
  const shapes = [];
  for (let c = 0; c < COLS; c += 1) {
    shapes.push(`<rect class="fill" x="${x(c)}" y="${workY}" width="${SIZE}" height="${SIZE}"${delay(c)}/>`);
  }
  const whole = Math.floor(filled + 1e-9);
  const part = filled - whole;
  for (let i = 0; i < whole; i += 1) {
    const yy = lifeY + Math.floor(i / COLS) * (SIZE + GAP);
    shapes.push(`<rect class="fill life" x="${x(i % COLS)}" y="${yy}" width="${SIZE}" height="${SIZE}"${delay(COLS + i)}/>`);
  }
  if (part > 0.02 && whole < COLS * LIFE_ROWS) {
    const yy = lifeY + Math.floor(whole / COLS) * (SIZE + GAP);
    shapes.push(`<rect class="fill life" x="${x(whole % COLS)}" y="${yy}" width="${SIZE * part}" height="${SIZE}"${delay(COLS + whole)}/>`);
  }
  ledger.querySelector('.fills').innerHTML = shapes.join('');
  ledger.classList.toggle('animate', animate && !reducedMotion.matches);
  lifeFilled = filled;
  return filled;
}

function caption(months) {
  if (months < 1 / 30) return 'aproape nimic, încă';
  const life = formatCalendarTime(months);
  return `12 luni de muncă, ${life} de trai`;
}

function tipFor(el) {
  if (el.matches('.cell')) {
    const i = Number(el.dataset.i);
    if (el.dataset.kind === 'work') return `${MONTHS[i]} · muncești`;
    const month = `luna ${i + 1}`;
    return i < Math.ceil(lifeFilled - 0.02) ? `${month} · trăiești din ce ai pus deoparte` : `${month} · încă nu`;
  }
  return el.dataset.tip;
}

function savedAmount(salary) {
  if (plusOne) return halfPlusOne(salary);
  return salary * Number(savedInput.value) / 100;
}

function writeHero(text, animate) {
  if (hero.textContent === text) return;
  hero.textContent = text;
  if (!animate || reducedMotion.matches) return;
  hero.classList.remove('writing');
  void hero.offsetWidth;
  hero.classList.add('writing');
}

function note(salary, saved) {
  if (plusOne) return 'un leu peste jumătate. ai trecut de prag.';
  if (saved === 0) return 'nimic deoparte, nimic înapoi';
  const where = side({ salary, saved });
  if (where === 'even') return 'o lună de muncă, o lună de trai';
  if (where === 'ahead') return 'de aici, cumperi mai mult timp decât vinzi';
  return 'încă vinzi mai mult timp decât cumperi înapoi';
}

function render({ animate = false } = {}) {
  const salary = parseAmount(salaryInput.value);
  const ok = salary > 0;
  $('pay-error').textContent = ok ? '' : 'Salariul, ca număr. De exemplu 5.688.';
  $('pay-error').hidden = ok;

  const years = Number(yearsInput.value);
  $('years-label').textContent = count(years, 'an', 'ani');
  $('plus-one').setAttribute('aria-pressed', String(plusOne));

  if (!ok) {
    hero.textContent = '–';
    $('saved-money').textContent = '';
    $('saved-share').textContent = `${savedInput.value}%`;
    $('saved-note').textContent = '';
    $('put-aside').textContent = '–';
    $('put-aside-note').textContent = '';
    $('ledger-caption').textContent = '';
    ledger.querySelector('.fills')?.replaceChildren();
    return;
  }

  const saved = savedAmount(salary);
  $('saved-share').textContent = plusOne ? '50% + 1 leu' : `${savedInput.value}%`;
  $('saved-money').textContent = `${money(saved, plusOne ? 2 : 0)} pe lună`;
  $('saved-note').textContent = note(salary, saved);

  const perMonth = monthsBought({ salary, saved });
  writeHero(saved === 0 ? 'nimic' : formatCalendarTime(perMonth), animate);
  const filled = fillLedger(perMonth, animate);
  ledger.setAttribute('aria-label', `Un an de muncă: 12 pătrate. Dedesubt, ${plain(filled)} pătrate de trai cumpărate cu ce ai pus deoparte.`);
  $('ledger-caption').textContent = caption(perMonth * 12);
  ledger.classList.toggle('past-half', side({ salary, saved }) !== 'behind');

  const aside = yearsPutAside({ salary, saved, years });
  $('put-aside').textContent = saved === 0 ? 'nimic' : formatCalendarTime(aside * 12);
  const diff = aside - years;
  $('put-aside-note').textContent = Math.abs(diff) < 1 / 360
    ? 'la egalitate'
    : diff > 0 ? `cu ${formatCalendarTime(diff * 12)} mai mult` : `cu ${formatCalendarTime(-diff * 12)} mai puțin`;
}

$('saved').max = String(MAX_SHARE * 100);

$('plus-one').addEventListener('click', () => {
  plusOne = true;
  savedInput.value = '50';
  render({ animate: true });
});

savedInput.addEventListener('input', () => {
  plusOne = false;
  render();
});

yearsInput.addEventListener('input', () => render());

salaryInput.addEventListener('input', () => render());
salaryInput.addEventListener('blur', () => {
  const value = parseAmount(salaryInput.value);
  if (value > 0) salaryInput.value = plain(value);
});

drawLedger();
render();
initTooltips('[data-tip], .cell', tipFor);
revealOnScroll();
followScroll();
onceVisible(ledger, () => render({ animate: true }));
