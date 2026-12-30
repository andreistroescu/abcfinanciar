import { parseAmount, formatCalendarTime, count } from '../cata-viata-te-costa/calc.js';
import { initTooltips } from '../cata-viata-te-costa/tooltip.js';
import { revealOnScroll, followScroll, onceVisible } from '../cata-viata-te-costa/motion.js';
import { freeMoney, plan, instalments } from './calc.js';

const EXAMPLES = [
  { label: 'ghete', price: '500', upkeep: '0' },
  { label: 'televizor', price: '3.000', upkeep: '0' },
  { label: 'mașină', price: '40.000', upkeep: '900' },
  { label: 'un hobby', price: '1.500', upkeep: '200' },
];
const TERMS = [3, 6, 10, 12, 18, 24, 36, 48, 60];
const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const YEAR = 12;
const MAX_YEARS = 10;
const CELL = 44;
const GAP = 6;

const $ = id => document.getElementById(id);
const moneyInputs = ['salary', 'fixed', 'saved', 'price', 'upkeep'].map($);
const [salaryInput, fixedInput, savedInput, priceInput, upkeepInput] = moneyInputs;
const shareInput = $('share');
const termInput = $('term');
const hero = $('hero');
const chart = $('months');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const lei = n => count(Math.round(n), 'leu', 'lei');
const percent = n => `${Math.round(n * 100)}%`;
// An empty box means zero where zero makes sense.
const optional = input => (input.value.trim() === '' ? 0 : parseAmount(input.value));

let current = null;

function buildChips() {
  $('chips').innerHTML = EXAMPLES.map((e, i) => `<button type="button" class="chip" data-i="${i}" aria-pressed="false">${e.label}</button>`).join('');
  $('chips').addEventListener('click', event => {
    const chip = event.target.closest('.chip');
    if (!chip) return;
    const example = EXAMPLES[Number(chip.dataset.i)];
    priceInput.value = example.price;
    upkeepInput.value = example.upkeep;
    render({ animate: true });
  });
}

function markChips() {
  document.querySelectorAll('.chip').forEach((chip, i) => {
    const { price, upkeep } = EXAMPLES[i];
    chip.setAttribute('aria-pressed', String(price === priceInput.value && upkeep === upkeepInput.value));
  });
}

function showError(id, message) {
  $(id).textContent = message;
  $(id).hidden = message === '';
}

function monthName(ahead) {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth() + ahead, 1);
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function drawStrip({ salary, fixed, saved, free }) {
  const parts = { fixed, saved, free: Math.max(free, 0) };
  for (const [part, amount] of Object.entries(parts)) {
    $(`strip-${part}`).style.flexGrow = String(amount);
    $(`amount-${part}`).textContent = lei(amount);
  }
  $('strip').setAttribute('aria-label', `Din ${lei(salary)}: ${lei(fixed)} obligatorii, ${lei(saved)} puși deoparte, ${lei(parts.free)} liberi.`);
  if (free > 0) $('free-note').textContent = `${percent(free / salary)} din salariu. ăștia sunt pentru ce vrei tu.`;
  else if (free === 0) $('free-note').textContent = 'nu rămâne nimic liber.';
  else $('free-note').textContent = `nu ajung. minus ${lei(-free)} pe lună. întâi asta.`;
}

function drawMonths({ months }, animate) {
  const rows = Math.min(Math.ceil(months / YEAR), MAX_YEARS);
  const step = CELL + GAP;
  chart.setAttribute('viewBox', `-2 -2 ${YEAR * step - GAP + 4} ${rows * step - GAP + 4}`);
  chart.innerHTML = Array.from({ length: rows * YEAR }, (_, i) => {
    let kind = '';
    if (i < months - 1) kind = ' waiting';
    else if (i === months - 1) kind = ' bought';
    const delay = animate ? ` style="animation-delay:${Math.min(i * 14, 600)}ms"` : '';
    return `<rect class="month${kind}" data-i="${i}" x="${(i % YEAR) * step}" y="${Math.floor(i / YEAR) * step}" width="${CELL}" height="${CELL}" rx="4"${delay}/>`;
  }).join('');
  chart.classList.toggle('animate', animate && !reducedMotion.matches);
}

function writeHero(text, animate) {
  if (hero.textContent === text) return;
  hero.textContent = text;
  if (!animate || reducedMotion.matches) return;
  hero.classList.remove('writing');
  void hero.offsetWidth;
  hero.classList.add('writing');
}

function heroSub({ verdict, put, months, after }, { free, upkeep }) {
  if (verdict === 'nothing') return 'nu ai bani liberi. orice cumperi acum iese din altceva.';
  const when = months === 1 ? 'luna asta' : `în ${formatCalendarTime(months)}`;
  if (verdict === 'upkeep') return `banii de cumpărat îi ai ${when}. dar apoi costă ${lei(upkeep)} pe lună, iar tu ai liberi ${lei(free)}.`;
  const start = verdict === 'now' ? `pui ${lei(put)}. ajung.` : `pui ${lei(put)} pe lună.`;
  if (upkeep === 0) return `${start} apoi banii sunt iar liberi.`;
  return `${start} apoi costă ${lei(upkeep)} pe lună și îți lasă ${lei(after)}.`;
}

function clearWant() {
  current = null;
  hero.textContent = '–';
  $('hero-sub').textContent = '';
  $('months-caption').textContent = '';
  chart.replaceChildren();
  chart.removeAttribute('viewBox');
  chart.removeAttribute('aria-label');
  $('payment').textContent = '–';
  $('left').textContent = '–';
  $('term-note').textContent = '';
}

function clearFree() {
  for (const part of ['fixed', 'saved', 'free']) {
    $(`strip-${part}`).style.flexGrow = '0';
    $(`amount-${part}`).textContent = '–';
  }
  $('strip').removeAttribute('aria-label');
  $('free-note').textContent = '';
}

function render({ animate = false } = {}) {
  markChips();
  const share = Number(shareInput.value) / 100;
  const term = TERMS[Number(termInput.value)];
  const termText = formatCalendarTime(term);
  $('share-label').textContent = percent(share);
  $('term-label').textContent = termText;
  termInput.setAttribute('aria-valuetext', termText);

  const salary = parseAmount(salaryInput.value);
  const fixed = optional(fixedInput);
  const saved = optional(savedInput);
  const price = parseAmount(priceInput.value);
  const upkeep = optional(upkeepInput);

  let payError = '';
  if (!(salary > 0)) payError = 'Salariul, ca număr. De exemplu 5.688.';
  else if (!(fixed >= 0)) payError = 'Cheltuielile, ca număr. De exemplu 3.500.';
  else if (!(saved >= 0)) payError = 'Cât pui deoparte, ca număr. De exemplu 1.000.';
  let priceError = '';
  if (!(price > 0)) priceError = 'Prețul, ca număr. De exemplu 3.000.';
  else if (!(upkeep >= 0)) priceError = 'Costul lunar, ca număr. Sau 0.';
  showError('pay-error', payError);
  showError('price-error', priceError);

  const free = freeMoney({ salary, fixed, saved });
  if (payError) clearFree();
  else drawStrip({ salary, fixed, saved, free });
  $('share-money').textContent = payError || free <= 0 ? '' : `${lei(free * share)} pe lună`;
  if (payError || priceError) {
    clearWant();
    return;
  }

  const result = plan({ free, share, price, upkeep });
  const { verdict, months } = result;
  let answer = 'nu încă';
  if (verdict === 'now') answer = 'luna asta';
  if (verdict === 'later') answer = `în ${formatCalendarTime(months)}`;
  writeHero(answer, animate);
  $('hero-sub').textContent = heroSub(result, { free, upkeep });

  if (verdict === 'nothing') {
    current = null;
    chart.replaceChildren();
    chart.removeAttribute('viewBox');
    chart.removeAttribute('aria-label');
    $('months-caption').textContent = '';
  } else {
    current = { ...result, upkeep };
    drawMonths(result, animate);
    const tooLong = months > YEAR * MAX_YEARS;
    const wait = months === 1 ? 'Strângi suma luna asta.' : `Strângi suma în ${count(months, 'lună', 'luni')}.`;
    chart.setAttribute('aria-label', wait);
    $('months-caption').textContent = tooLong ? '10 ani nu ajung' : `un pătrat, o lună. gata în ${monthName(months - 1)}.`;
  }

  const { payment, left } = instalments({ price, months: term, free, upkeep });
  $('payment').textContent = lei(payment);
  $('left').textContent = left > 0 ? lei(left) : 'nimic';
  if (left < -0.5) $('term-note').textContent = `rata nu încape. minus ${lei(-left)} în fiecare lună.`;
  else $('term-note').textContent = 'ai acum ce vrei. și mai puțini bani liberi, până la ultima rată.';
}

function tipFor(el) {
  if (!el.matches('.month')) return el.dataset.tip;
  if (!current) return null;
  const i = Number(el.dataset.i);
  const month = monthName(i);
  if (i >= current.months) return current.upkeep > 0 ? `${month}: costă ${lei(current.upkeep)}` : `${month}: banii sunt iar liberi`;
  if (i === current.months - 1) return `${month}: ai toți banii`;
  return `${month}: ai strâns ${lei(current.put * (i + 1))}`;
}

shareInput.addEventListener('input', () => render());
termInput.addEventListener('input', () => render());
for (const input of moneyInputs) {
  input.addEventListener('input', () => render());
  input.addEventListener('blur', () => {
    const value = parseAmount(input.value);
    if (value >= 0) input.value = value.toLocaleString('ro-RO', { maximumFractionDigits: 2 });
    render();
  });
}

buildChips();
render();
initTooltips('[data-tip], .month', tipFor);
revealOnScroll();
followScroll();
onceVisible(chart, () => render({ animate: true }));
