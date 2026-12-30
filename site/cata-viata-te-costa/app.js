import {
  parseAmount, formatWorkTime, formatCalendarTime, workCost, savingsView, gridFor, count,
} from './calc.js';
import { initTooltips } from './tooltip.js';
import { revealOnScroll, followScroll, onceVisible } from './motion.js';

const EXAMPLES = [
  { label: 'Prânz în oraș', thing: 'prânz', price: 60, monthly: false },
  { label: 'Pantofi', thing: 'pantofi', price: 400, monthly: false },
  { label: 'Telefon de top', thing: 'telefon', price: 6000, monthly: false },
  { label: 'O vacanță', thing: 'vacanță', price: 5000, monthly: false },
  { label: 'Abonament streaming', thing: 'streaming', price: 60, monthly: true },
  { label: 'Cafea zilnică', thing: 'cafea', price: 350, monthly: true },
  { label: 'Chirie', thing: 'chirie', price: 2500, monthly: true },
  { label: 'Mașină', thing: 'mașină', price: 100000, monthly: false },
  { label: 'Apartament', thing: 'apartament', price: 450000, monthly: false },
];

const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const FIRST_HOUR = 9;
const FIRST_AGE = 25;

const CELL = { day: 44, year: 22, life: 13 };
const GAP = { day: 5, year: 3, life: 2 };
const YEAR_BREAK = 3;

const $ = id => document.getElementById(id);
const salaryInput = $('salary');
const hoursInput = $('hours');
const priceInput = $('price');
const savedInput = $('saved');
const chips = $('chips');
const grid = $('grid');
const hero = $('hero');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let filledCells = 0;
let secondsHere = 0;

const money = (n, digits = 0) => `${n.toLocaleString('ro-RO', { minimumFractionDigits: digits, maximumFractionDigits: digits })} lei`;
const plain = n => n.toLocaleString('ro-RO', { maximumFractionDigits: 2 });
const percent = n => `${(n * 100).toLocaleString('ro-RO', { maximumFractionDigits: n < 0.1 ? 1 : 0 })}%`;
const isMonthly = () => document.querySelector('input[name="cadence"]:checked').value === 'monthly';

function hourlyRate() {
  const salary = parseAmount(salaryInput.value);
  const hours = parseAmount(hoursInput.value);
  return salary > 0 && hours > 0 ? { rate: salary / hours, hours } : null;
}

function currentExample() {
  const price = parseAmount(priceInput.value);
  const monthly = isMonthly();
  return EXAMPLES.find(e => e.price === price && e.monthly === monthly) ?? null;
}

function showError(id, message) {
  const el = $(id);
  el.textContent = message ?? '';
  el.hidden = !message;
}

// The working-life grid fills year by year, so down each column instead of along each row.
function cellSlot(mode, index, cols, rows) {
  if (mode === 'life') return { col: Math.floor(index / rows), row: index % rows };
  return { col: index % cols, row: Math.floor(index / cols) };
}

function cellPosition(mode, index, cols, rows) {
  const size = CELL[mode];
  const gap = GAP[mode];
  const { col, row } = cellSlot(mode, index, cols, rows);
  // A little extra space after each decade makes the 40 years countable.
  const decades = mode === 'life' ? Math.floor(col / 10) : 0;
  return { x: col * (size + gap) + decades * YEAR_BREAK, y: row * (size + gap) };
}

function drawGrid(mode, cols, rows) {
  const size = CELL[mode];
  const last = cellPosition(mode, cols * rows - 1, cols, rows);
  grid.setAttribute('viewBox', `-3 -3 ${last.x + size + 6} ${last.y + size + 6}`);
  grid.dataset.mode = mode;
  let cells = '';
  for (let i = 0; i < cols * rows; i += 1) {
    const { x, y } = cellPosition(mode, i, cols, rows);
    const { col, row } = cellSlot(mode, i, cols, rows);
    cells += `<rect class="cell" data-i="${i}" data-col="${col}" data-row="${row}" x="${x}" y="${y}" width="${size}" height="${size}"/>`;
  }
  grid.innerHTML = `<g class="fills"></g><g class="cells">${cells}</g>`;
}

function fillGrid({ mode, cols, rows, filled }, animate) {
  const size = CELL[mode];
  const whole = Math.floor(filled);
  const part = filled - whole;
  const shapes = [];
  const delay = i => (animate ? ` style="animation-delay:${Math.min(i * 5, 600)}ms"` : '');
  for (let i = 0; i < whole; i += 1) {
    const { x, y } = cellPosition(mode, i, cols, rows);
    shapes.push(`<rect class="fill" x="${x}" y="${y}" width="${size}" height="${size}"${delay(i)}/>`);
  }
  if (part > 0.02 && whole < cols * rows) {
    const { x, y } = cellPosition(mode, whole, cols, rows);
    shapes.push(`<rect class="fill" x="${x}" y="${y}" width="${size * part}" height="${size}"${delay(whole)}/>`);
  }
  grid.querySelector('.fills').innerHTML = shapes.join('');
  grid.classList.toggle('animate', animate && !reducedMotion.matches);
  filledCells = Math.ceil(filled);
}

function gridCaption({ mode, overflow }) {
  if (mode === 'day') return 'o zi de muncă';
  if (mode === 'year') return 'un an de muncă';
  return overflow ? '40 de ani de muncă nu ajung' : '40 de ani de muncă';
}

function gridDescription(layout, monthly) {
  const unit = { day: 'o oră', year: 'cam o zi', life: 'o lună' }[layout.mode];
  const period = monthly ? ' Socotit pe un an.' : '';
  return `${gridCaption(layout)}. Un pătrat e ${unit}. Sunt hașurate ${plain(layout.filled)} din ${count(layout.cols * layout.rows, 'pătrat', 'pătrate')}.${period}`;
}

function cellMoment(mode, col, row) {
  if (mode === 'day') return `${FIRST_HOUR + col}:00`;
  if (mode === 'year') return `${col + 1} ${MONTHS[row]}`;
  return `la ${FIRST_AGE + col} de ani, ${MONTHS[row]}`;
}

function tipFor(el) {
  if (el.matches('.chip')) {
    const pay = hourlyRate();
    if (!pay) return null;
    const example = EXAMPLES[Number(el.dataset.example)];
    const time = formatWorkTime(example.price / pay.rate, pay.hours);
    return example.monthly ? `${time} pe lună` : time;
  }
  if (el.matches('.cell')) {
    const moment = cellMoment(grid.dataset.mode, Number(el.dataset.col), Number(el.dataset.row));
    if (Number(el.dataset.i) >= filledCells) return `${moment} · încă a ta`;
    return `${moment} · pentru ${currentExample()?.thing ?? 'asta'}`;
  }
  return el.dataset.tip;
}

function clearResult() {
  hero.textContent = '–';
  $('hero-sub').textContent = '';
  $('grid-caption').textContent = '';
  $('to-save').textContent = '–';
  $('to-live').textContent = '–';
  $('saved-money').textContent = '';
  grid.querySelector('.fills')?.replaceChildren();
  filledCells = 0;
}

function writeHero(text, animate) {
  if (hero.textContent === text) return;
  hero.textContent = text;
  if (!animate || reducedMotion.matches) return;
  hero.classList.remove('writing');
  void hero.offsetWidth;
  hero.classList.add('writing');
}

function render({ animate = false } = {}) {
  const salary = parseAmount(salaryInput.value);
  const hoursPerMonth = parseAmount(hoursInput.value);
  const price = parseAmount(priceInput.value);
  const monthly = isMonthly();

  const payOk = salary > 0 && hoursPerMonth > 0 && hoursPerMonth <= 744;
  const priceOk = price > 0;
  if (!(salary > 0)) showError('pay-error', 'Salariul, ca număr. De exemplu 5.688.');
  else if (!(hoursPerMonth > 0 && hoursPerMonth <= 744)) showError('pay-error', 'Orele, ca număr. De exemplu 175.');
  else showError('pay-error');
  showError('price-error', priceOk ? null : 'Prețul, ca număr. De exemplu 6.000.');

  $('rate').textContent = payOk ? money(salary / hoursPerMonth, 2) : '–';
  const savedShare = Number(savedInput.value) / 100;
  $('saved-share').textContent = `${savedInput.value}%`;
  let savedNote = '';
  if (savedShare > 0.5) savedNote = 'aici începi să-ți cumperi viața înapoi';
  else if (savedShare === 0.5) savedNote = 'un an de muncă, un an de viață';
  $('saved-note').textContent = savedNote;
  if (!payOk || !priceOk) {
    clearResult();
    return;
  }

  const cost = workCost({ salary, hoursPerMonth, price, monthly });
  const sub = $('hero-sub');
  $('result-label').textContent = monthly ? 'te costă, lunar' : 'te costă';
  writeHero(formatWorkTime(cost.hours, hoursPerMonth), animate);
  delete sub.dataset.tip;
  sub.removeAttribute('tabindex');
  if (monthly) {
    const over = price >= salary ? ' Mai mult decât salariul.' : '';
    sub.textContent = `${percent(cost.shareOfSalary)} din salariu.${over} Pe an: ${formatWorkTime(cost.hoursPerYear, hoursPerMonth)}.`;
    sub.dataset.tip = `în 10 ani: ${formatWorkTime(cost.hoursOverTenYears, hoursPerMonth)}`;
    sub.tabIndex = 0;
  } else if (cost.hours >= 8) {
    sub.textContent = count(Math.round(cost.hours), 'oră', 'ore');
  } else {
    sub.textContent = `la ${money(cost.rate, 2)} ora`;
  }

  const layout = gridFor(cost.hoursPerYear, hoursPerMonth);
  if (grid.dataset.mode !== layout.mode) drawGrid(layout.mode, layout.cols, layout.rows);
  fillGrid(layout, animate);
  grid.setAttribute('aria-label', gridDescription(layout, monthly));
  $('grid-caption').textContent = gridCaption(layout);

  const view = savingsView({ salary, price, monthly, savedShare });
  $('saved-money').textContent = `${money(view.savedPerMonth)} pe lună`;
  $('save-label').textContent = monthly ? 'în 10 ani dai' : 'strângi suma în';
  $('to-save').textContent = monthly ? money(cost.total) : formatCalendarTime(view.monthsToSave);
  $('to-live').textContent = formatCalendarTime(view.monthsOfLife);
}

function markChip() {
  const active = currentExample();
  [...chips.children].forEach((button, index) => {
    button.setAttribute('aria-pressed', String(EXAMPLES[index] === active));
  });
}

function tickSpent() {
  if (!document.hasFocus()) return;
  secondsHere += 1;
  const pay = hourlyRate();
  const spent = $('spent');
  if (!pay) return;
  spent.textContent = money(secondsHere * pay.rate / 3600, 2);
  const minutes = Math.floor(secondsHere / 60);
  const seconds = secondsHere % 60;
  const inSeconds = count(seconds, 'secundă', 'secunde');
  spent.dataset.tip = minutes > 0 ? `${count(minutes, 'minut', 'minute')} și ${inSeconds}` : inSeconds;
}

EXAMPLES.forEach((example, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'chip';
  button.textContent = example.label;
  button.dataset.example = index;
  button.addEventListener('click', () => {
    priceInput.value = example.price.toLocaleString('ro-RO');
    document.querySelector(`input[name="cadence"][value="${example.monthly ? 'monthly' : 'once'}"]`).checked = true;
    markChip();
    render({ animate: true });
  });
  chips.append(button);
});

for (const input of [salaryInput, hoursInput, priceInput]) {
  input.addEventListener('input', () => {
    markChip();
    render();
  });
  input.addEventListener('blur', () => {
    const value = parseAmount(input.value);
    if (value > 0) input.value = plain(value);
  });
}

for (const radio of document.querySelectorAll('input[name="cadence"]')) {
  radio.addEventListener('change', () => {
    markChip();
    render({ animate: true });
  });
}

savedInput.addEventListener('input', () => render());

markChip();
render();
setInterval(tickSpent, 1000);
initTooltips('[data-tip], .chip, .cell', tipFor);
revealOnScroll();
followScroll();
onceVisible($('grid'), () => render({ animate: true }));
