import { parseAmount, formatWorkTime, formatCalendarTime, count } from '../cata-viata-te-costa/calc.js';
import { initTooltips } from '../cata-viata-te-costa/tooltip.js';
import { revealOnScroll, followScroll, onceVisible } from '../cata-viata-te-costa/motion.js';
import { HOURS_PER_MONTH, loan, schedule, monthsToGather, distance } from './calc.js';

const INFLATION = 0.0674;
const CONSUMER = '10,45';
const HOUSING = '6,35';
const TERMS = [6, 12, 18, 24, 36, 48, 60, 84, 120, 180, 240, 300, 360];
const EXAMPLES = [
  { label: 'telefon', amount: '5.000', dae: CONSUMER, months: 24 },
  { label: 'vacanță', amount: '10.000', dae: CONSUMER, months: 60 },
  { label: 'mașină', amount: '60.000', dae: CONSUMER, months: 60 },
  { label: 'casă', amount: '400.000', dae: HOUSING, months: 360 },
];
const MAX_DAE = 1000;
const WIDTH = 600;
const BAR_HEIGHT = 190;

const $ = id => document.getElementById(id);
const amountInput = $('amount');
const daeInput = $('dae');
const salaryInput = $('salary');
const termInput = $('term');
const hero = $('hero');
const chart = $('loan');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const plain = (n, digits = 2) => n.toLocaleString('ro-RO', { maximumFractionDigits: digits });
const lei = n => count(Math.round(n), 'leu', 'lei');

let periods = [];
let yearly = false;

function buildChips() {
  $('chips').innerHTML = EXAMPLES.map((e, i) => `<button type="button" class="chip" data-i="${i}" aria-pressed="false">${e.label}</button>`).join('');
  $('chips').addEventListener('click', event => {
    const chip = event.target.closest('.chip');
    if (!chip) return;
    const example = EXAMPLES[Number(chip.dataset.i)];
    amountInput.value = example.amount;
    daeInput.value = example.dae;
    termInput.value = String(TERMS.indexOf(example.months));
    render({ animate: true });
  });
}

function markChips(months) {
  document.querySelectorAll('.chip').forEach((chip, i) => {
    const e = EXAMPLES[i];
    const same = e.amount === amountInput.value && e.dae === daeInput.value && e.months === months;
    chip.setAttribute('aria-pressed', String(same));
  });
}

function drawBars(input, animate) {
  yearly = input.months > 60;
  periods = schedule(input, yearly ? 12 : 1);
  const step = WIDTH / periods.length;
  const width = Math.min(step * 0.78, 60);
  const tallest = periods[0].principal + periods[0].interest;
  const scale = BAR_HEIGHT / tallest;
  chart.setAttribute('viewBox', `0 0 ${WIDTH} ${BAR_HEIGHT + 4}`);
  chart.innerHTML = periods.map((p, i) => {
    const x = i * step + (step - width) / 2;
    const top = p.interest * scale;
    const rest = p.principal * scale;
    const delay = animate ? ` style="animation-delay:${Math.min(i * 12, 600)}ms"` : '';
    return `<g class="bar" data-i="${i}"${delay}>
      <rect class="hit" x="${i * step}" y="0" width="${step}" height="${BAR_HEIGHT}"/>
      <rect class="interest" x="${x}" y="0" width="${width}" height="${top}"/>
      <rect class="principal" x="${x}" y="${top}" width="${width}" height="${rest}"/>
    </g>`;
  }).join('');
  chart.classList.toggle('animate', animate && !reducedMotion.matches);
}

function drawScale(dae) {
  const max = Math.max(0.25, dae * 1.15);
  const x = v => 10 + (v / max) * (WIDTH - 20);
  const far = x(INFLATION + 0.07);
  const inflation = x(INFLATION);
  const you = x(dae);
  // The two labels sit on opposite sides of the line, so they can't collide.
  const anchor = v => (v < 80 ? 'start' : v > WIDTH - 80 ? 'end' : 'middle');
  $('scale').setAttribute('viewBox', `0 0 ${WIDTH} 108`);
  $('scale').innerHTML = `
    <rect class="scale-far" x="${far}" y="38" width="${WIDTH - 10 - far}" height="32" rx="4"/>
    <line class="scale-line" x1="10" x2="${WIDTH - 10}" y1="54" y2="54"/>
    <line class="scale-gap" x1="${inflation}" x2="${you}" y1="54" y2="54"/>
    <line class="scale-inflation" x1="${inflation}" x2="${inflation}" y1="36" y2="76"/>
    <circle class="scale-you" cx="${you}" cy="54" r="9"/>
    <text class="text-you" x="${you}" y="24" text-anchor="${anchor(you)}">creditul, ${plain(dae * 100)}%</text>
    <text class="text-inflation" x="${inflation}" y="98" text-anchor="${anchor(inflation)}">inflația, ${plain(INFLATION * 100)}%</text>`;
  $('scale').setAttribute('aria-label', `Creditul are DAE de ${plain(dae * 100)}%, iar inflația e de ${plain(INFLATION * 100)}%.`);
}

function scaleNote(dae) {
  const { points, side } = distance({ dae, inflation: INFLATION });
  const gap = `${plain(Math.abs(points), 1)} puncte`;
  if (side === 'below') return `cu ${gap} sub inflație. dai înapoi bani care valorează mai puțin.`;
  if (side === 'near') return `cu ${gap} peste. aproape de inflație.`;
  if (side === 'above') return `cu ${gap} peste inflație. nici aproape, nici departe.`;
  return `cu ${gap} peste inflație. aici banii sunt scumpi.`;
}

function writeHero(text, animate) {
  if (hero.textContent === text) return;
  hero.textContent = text;
  if (!animate || reducedMotion.matches) return;
  hero.classList.remove('writing');
  void hero.offsetWidth;
  hero.classList.add('writing');
}

function problem({ amount, dae, salary }) {
  if (!(amount > 0)) return 'Suma, ca număr. De exemplu 10.000.';
  if (!(dae >= 0 && dae <= MAX_DAE / 100)) return `DAE, ca procent, până la ${plain(MAX_DAE)}. De exemplu 10,45.`;
  if (!(salary > 0)) return 'Salariul, ca număr. De exemplu 5.688.';
  return '';
}

function render({ animate = false } = {}) {
  const months = TERMS[Number(termInput.value)];
  const term = formatCalendarTime(months);
  $('term-label').textContent = term;
  termInput.setAttribute('aria-valuetext', term);
  markChips(months);

  const input = {
    amount: parseAmount(amountInput.value),
    dae: parseAmount(daeInput.value.replace('%', '')) / 100,
    months,
  };
  const salary = parseAmount(salaryInput.value);
  const error = problem({ ...input, salary });
  $('loan-error').textContent = error;
  $('loan-error').hidden = error === '';
  if (error) {
    hero.textContent = '–';
    for (const id of ['hero-sub', 'loan-caption', 'scale-note']) $(id).textContent = '';
    for (const id of ['payment', 'with-loan', 'without-loan']) $(id).textContent = '–';
    chart.replaceChildren();
    chart.removeAttribute('aria-label');
    $('scale').replaceChildren();
    $('scale').removeAttribute('aria-label');
    return;
  }

  const { payment, interest, total } = loan(input);
  const free = interest < 0.5;
  writeHero(free ? 'deloc' : formatWorkTime(interest / (salary / HOURS_PER_MONTH), HOURS_PER_MONTH), animate);
  $('hero-sub').textContent = free
    ? 'fără dobândă, dai înapoi exact cât ai luat.'
    : `iei ${lei(input.amount)}, dai înapoi ${lei(total)}. dobânda: ${lei(interest)}.`;

  drawBars(input, animate);
  chart.setAttribute('aria-label', `Rate de ${lei(payment)} pe lună, timp de ${term}. Din ${lei(total)}, ${lei(interest)} sunt dobândă.`);
  $('loan-caption').textContent = free ? '' : `${yearly ? 'o bară, un an' : 'o bară, o lună'}. la început plătești cea mai multă dobândă.`;

  drawScale(input.dae);
  $('scale-note').textContent = scaleNote(input.dae);

  $('payment').textContent = lei(payment);
  $('with-loan').textContent = term;
  $('without-loan').textContent = formatCalendarTime(monthsToGather({ amount: input.amount, payment }));
}

function tipFor(el) {
  if (!el.matches('.bar')) return el.dataset.tip;
  const i = Number(el.dataset.i);
  const p = periods[i];
  return `${yearly ? 'anul' : 'luna'} ${i + 1}: ${lei(p.principal + p.interest)}, din care ${lei(p.interest)} dobândă`;
}

termInput.addEventListener('input', () => render());
for (const input of [amountInput, daeInput, salaryInput]) {
  input.addEventListener('input', () => render());
  input.addEventListener('blur', () => {
    const value = parseAmount(input.value.replace('%', ''));
    if (value >= 0) input.value = plain(value);
    render();
  });
}

buildChips();
render();
initTooltips('[data-tip], .bar', tipFor);
revealOnScroll();
followScroll();
onceVisible(chart, () => render({ animate: true }));
