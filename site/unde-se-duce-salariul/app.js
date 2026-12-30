import { parseAmount, formatWorkTime, count } from '../cata-viata-te-costa/calc.js';
import { initTooltips } from '../cata-viata-te-costa/tooltip.js';
import { revealOnScroll, followScroll, onceVisible } from '../cata-viata-te-costa/motion.js';
import { DAYS, HOURS, DEDUCTION_LIMIT, split, hoursPerPart } from './calc.js';

const PARTS = [
  { id: 'pension', label: 'pensii', tip: '25% din brut. o parte merge la Pilonul II' },
  { id: 'health', label: 'sănătate', tip: '10% din brut' },
  { id: 'tax', label: 'impozit', tip: '10% din ce rămâne după contribuții' },
  { id: 'employer', label: 'contribuția firmei', tip: '2,25%, peste brut. nu apare în salariul tău' },
  { id: 'vat', label: 'TVA', tip: 'plătit de tine, la casă' },
  { id: 'yours', label: 'pentru tine', tip: 'ce cumperi, fără TVA. plus ce pui deoparte' },
];
const HOURS_PER_DAY = HOURS / DAYS;
const CELL = 24;
const GAP = 3;

const $ = id => document.getElementById(id);
const salaryInput = $('salary');
const standardInput = $('standard');
const reducedInput = $('reduced');
const hero = $('hero');
const month = $('month');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const lei = n => count(Math.round(n), 'leu', 'lei');

let amounts = {};
let partHours = [];

function drawMonth(animate) {
  const step = CELL + GAP;
  const owners = PARTS.flatMap((part, i) => Array(partHours[i]).fill(part.id));
  month.setAttribute('viewBox', `0 0 ${DAYS * step - GAP} ${HOURS_PER_DAY * step - GAP}`);
  month.innerHTML = owners.map((id, i) => {
    const day = Math.floor(i / HOURS_PER_DAY);
    const x = day * step;
    const y = (i % HOURS_PER_DAY) * step;
    const delay = animate ? ` style="animation-delay:${day * 28}ms"` : '';
    return `<rect class="hour" data-part="${id}" x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="3"${delay}/>`;
  }).join('');
  month.classList.toggle('animate', animate && !reducedMotion.matches);
  month.setAttribute('aria-label', `O lună de 22 de zile: ${PARTS.map((p, i) => `${p.label}, ${count(partHours[i], 'oră', 'ore')}`).join('; ')}.`);
}

function writeHero(text, animate) {
  if (hero.textContent === text) return;
  hero.textContent = text;
  if (!animate || reducedMotion.matches) return;
  hero.classList.remove('writing');
  void hero.offsetWidth;
  hero.classList.add('writing');
}

function clear() {
  hero.textContent = '–';
  $('gross').textContent = '–';
  $('cost').textContent = '–';
  $('deduction-note').hidden = true;
  month.replaceChildren();
  month.removeAttribute('aria-label');
  $('parts').replaceChildren();
  for (const id of ['standard-money', 'reduced-money', 'rest', 'vat-note']) $(id).textContent = '';
}

function render({ animate = false } = {}) {
  const standard = Number(standardInput.value);
  const reduced = Number(reducedInput.value);
  $('standard-share').textContent = `${standard}%`;
  $('reduced-share').textContent = `${reduced}%`;
  standardInput.setAttribute('aria-valuetext', `${standard}% din salariu`);
  reducedInput.setAttribute('aria-valuetext', `${reduced}% din salariu`);

  const net = parseAmount(salaryInput.value);
  const valid = net > 0;
  $('pay-error').hidden = valid;
  $('pay-error').textContent = valid ? '' : 'Salariul, ca număr. De exemplu 5.688.';
  if (!valid) { clear(); return; }

  amounts = split({ net, standardShare: standard / 100, reducedShare: reduced / 100 });
  partHours = hoursPerPart(PARTS.map(p => amounts[p.id]));

  $('gross').textContent = lei(amounts.gross);
  $('cost').textContent = lei(amounts.cost);
  $('deduction-note').hidden = amounts.gross > DEDUCTION_LIMIT;
  $('flat-note').hidden = amounts.gross <= DEDUCTION_LIMIT;
  writeHero(formatWorkTime(amounts.hoursForTaxes, HOURS), animate);
  drawMonth(animate);
  $('parts').innerHTML = PARTS.map(p => `<li data-part="${p.id}"><span class="swatch" aria-hidden="true"></span><span class="part-label" tabindex="0" data-tip="${p.tip}">${p.label}</span><strong>${lei(amounts[p.id])}</strong></li>`).join('');

  $('standard-money').textContent = lei(net * standard / 100);
  $('reduced-money').textContent = lei(net * reduced / 100);
  const rest = 100 - standard - reduced;
  $('rest').textContent = rest === 0
    ? 'Nu mai rămâne nimic pentru chirie, rate sau economii.'
    : `Restul de ${rest}%: chirie, rate, economii. Aici nu punem TVA.`;
  $('vat-note').textContent = amounts.vat < 0.5
    ? 'fără TVA. deocamdată.'
    : `încă ${lei(amounts.vat)} pe lună, din banii care ți-au intrat deja pe card.`;
}

// The two shares can't pass the whole salary: moving one pushes the other back.
function keepWithinSalary(moved, other) {
  other.value = String(Math.min(Number(other.value), 100 - Number(moved.value)));
}

function tipFor(el) {
  if (!el.matches('.hour')) return el.dataset.tip;
  const i = PARTS.findIndex(p => p.id === el.dataset.part);
  return `${PARTS[i].label}: ${lei(amounts[PARTS[i].id])}, cam ${count(partHours[i], 'oră', 'ore')}`;
}

standardInput.addEventListener('input', () => { keepWithinSalary(standardInput, reducedInput); render(); });
reducedInput.addEventListener('input', () => { keepWithinSalary(reducedInput, standardInput); render(); });
salaryInput.addEventListener('input', () => render());
salaryInput.addEventListener('blur', () => {
  const value = parseAmount(salaryInput.value);
  if (value > 0) salaryInput.value = value.toLocaleString('ro-RO', { maximumFractionDigits: 2 });
});

render();
initTooltips('[data-tip], .hour', tipFor);
revealOnScroll();
followScroll();
onceVisible(month, () => render({ animate: true }));
