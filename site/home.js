// The front page: one salary, followed through all seven pages with their own maths.
import { parseAmount, formatWorkTime, formatCalendarTime, count, workCost } from './cata-viata-te-costa/calc.js';
import { initTooltips } from './cata-viata-te-costa/tooltip.js';
import { revealOnScroll, followScroll } from './cata-viata-te-costa/motion.js';
import { DAYS, HOURS, split } from './unde-se-duce-salariul/calc.js';
import { HOURS_PER_MONTH, loan } from './cat-costa-banii/calc.js';
import { plan } from './imi-permit/calc.js';
import { halfPlusOne } from './50-plus-1-leu/calc.js';
import { priceLevels, purchasingPowerLeft } from './cum-se-topesc-banii/calc.js';
import DATA from './cum-se-topesc-banii/data.js';

// The starting examples of the other pages. Change them together.
const VAT_SHARES = { standardShare: 0.35, reducedShare: 0.3 };
const PHONE = 6000;
const TV = 3000;
const LOAN = { amount: 10000, dae: 0.1045, months: 60 };
const KEPT_SINCE = 2015;

const $ = id => document.getElementById(id);
const salaryInput = $('salary');
const lei = n => count(Math.round(n), 'leu', 'lei');

const levels = priceLevels(DATA.cpi);
const lastYear = Math.max(...Object.keys(DATA.cpi).map(Number));

function linesFor(salary) {
  const taxHours = split({ net: salary, ...VAT_SHARES }).hoursForTaxes;
  const phone = workCost({ salary, hoursPerMonth: HOURS_PER_MONTH, price: PHONE, monthly: false });
  const tv = plan({ free: salary * 0.1, share: 1, price: TV, upkeep: 0 });
  const interest = loan(LOAN).interest / (salary / HOURS_PER_MONTH);
  const kept = salary * purchasingPowerLeft(levels, KEPT_SINCE, lastYear);
  return {
    pay: `din ${count(DAYS, 'zi', 'zile')} de muncă, pentru taxe: ${formatWorkTime(taxHours, HOURS)}`,
    life: `un telefon de ${lei(PHONE)}: ${formatWorkTime(phone.hours, HOURS_PER_MONTH)} de muncă`,
    afford: `cu 10% din salariu pe lună, un televizor de ${lei(TV)}: ${tv.months === 1 ? 'luna asta' : `în ${formatCalendarTime(tv.months)}`}`,
    loan: `${lei(LOAN.amount)} pe ${count(LOAN.months / 12, 'an', 'ani')}: ${formatWorkTime(interest, HOURS_PER_MONTH)} de muncă, doar pentru dobândă`,
    half: `jumătate din salariu și încă un leu: ${lei(halfPlusOne(salary))} pe lună`,
    melt: `${lei(salary)} sub saltea din ${KEPT_SINCE}: azi cumpără cât ${lei(kept)}`,
  };
}

function render() {
  const salary = parseAmount(salaryInput.value);
  const ok = salary > 0;
  $('pay-error').textContent = ok ? '' : 'Salariul, ca număr. De exemplu 5.688.';
  $('pay-error').hidden = ok;
  const lines = ok ? linesFor(salary) : {};
  for (const el of document.querySelectorAll('[data-line]')) el.textContent = lines[el.dataset.line] ?? '';
}

salaryInput.addEventListener('input', render);
salaryInput.addEventListener('blur', () => {
  const value = parseAmount(salaryInput.value);
  if (value > 0) salaryInput.value = value.toLocaleString('ro-RO', { maximumFractionDigits: 2 });
});

render();
initTooltips('[data-tip]', el => el.dataset.tip);
revealOnScroll();
followScroll();
