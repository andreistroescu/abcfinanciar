import { count } from '../cata-viata-te-costa/calc.js';
import { initTooltips } from '../cata-viata-te-costa/tooltip.js';
import { revealOnScroll, followScroll, onceVisible } from '../cata-viata-te-costa/motion.js';
import {
  priceLevels, purchasingPowerLeft, groupRatio, officialShares, personalInflation, officialInflation, perYear,
} from './calc.js';
import DATA from './data.js';

const LAST = 2025;
const FIRST_BASKET = 2001;

// Made-up baskets, in percent of spending, so the difference shows. The method note says so.
const PRESETS = [
  { label: 'Coșul mediu', shares: null },
  { label: 'Pensionar la bloc', shares: { food: 40, energy: 12, rent: 0, upkeep: 8, car: 2, transit: 2, health: 14, vice: 4, clothes: 3, home: 4, phone: 4, leisure: 3, eatout: 1, school: 0, other: 3 } },
  { label: 'Tânăr în chirie', shares: { food: 18, energy: 4, rent: 30, upkeep: 3, car: 0, transit: 4, health: 2, vice: 4, clothes: 6, home: 3, phone: 4, leisure: 8, eatout: 10, school: 2, other: 2 } },
  { label: 'Cu mașina', shares: { food: 22, energy: 6, rent: 0, upkeep: 3, car: 25, transit: 0, health: 6, vice: 6, clothes: 6, home: 7, phone: 4, leisure: 6, eatout: 5, school: 1, other: 3 } },
];

const $ = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const levels = priceLevels(DATA.cpi);
const base = officialShares(DATA.groups);
const shares = Object.fromEntries(DATA.groups.map(g => [g.id, base[g.id] * 100]));

const pct = (x, sign = true) => {
  const value = x * 100;
  const digits = Math.abs(value) < 10 ? 1 : 0;
  const text = Math.abs(value).toLocaleString('ro-RO', { maximumFractionDigits: digits, minimumFractionDigits: digits });
  if (!sign) return `${text}%`;
  return `${value < 0 ? '−' : '+'}${text}%`;
};

// Lei with as much precision as the number needs: 60 de lei, 2,3 lei, 0,0041 lei.
function lei(n) {
  if (n >= 10) return count(Math.round(n), 'leu', 'lei');
  const text = n.toLocaleString('ro-RO', { maximumSignificantDigits: 2 });
  return `${text} ${text === '1' ? 'leu' : 'lei'}`;
}

/* Under the mattress */

const fromInput = $('from-year');
const curve = $('curve');
const CURVE = { w: 320, h: 130, pad: 6 };

function drawBill(left) {
  const h = 150;
  const top = h * (1 - left);
  const gone = 1 - left;
  // What melted drips off the bottom edge: longer drips the more is gone.
  const drips = [48, 110, 175, 240, 290].map((x, i) => {
    const len = (8 + ((i * 37) % 17)) * (0.4 + gone);
    return `M ${x - 7} ${h - 1} Q ${x - 5} ${h + len} ${x} ${h + len + 4} Q ${x + 5} ${h + len} ${x + 7} ${h - 1} Z`;
  }).join(" ");
  const wave = `M -4 ${top} ${Array.from({ length: 9 }, (_, i) => `Q ${i * 37 + 14} ${top + (i % 2 ? 4 : -4)} ${(i + 1) * 37 - 4} ${top}`).join(" ")} L 330 ${top} L 330 ${h + 4} L -4 ${h + 4} Z`;
  $("bill").innerHTML = `
    <defs><clipPath id="bill-clip"><rect x="1" y="1" width="318" height="148" rx="6"/></clipPath></defs>
    <rect class="bill-gone" x="1" y="1" width="318" height="148" rx="6"/>
    <path class="drips" d="${drips}"/>
    <g clip-path="url(#bill-clip)"><path class="bill-left" d="${wave}"/></g>
    <rect class="bill-edge" x="1" y="1" width="318" height="148" rx="6"/>
    <text class="bill-face" x="22" y="58">100</text>
    <text class="bill-small" x="298" y="134" text-anchor="end">lei</text>`;
  $("bill").setAttribute("aria-label", `O bancnotă de 100 de lei din care a mai rămas ${pct(left, false)}.`);
}

function drawCurve(from) {
  const years = [];
  for (let y = from; y <= LAST; y += 1) years.push(y);
  const { w, h, pad } = CURVE;
  const xOf = i => pad + (i / (years.length - 1)) * (w - 2 * pad);
  const yOf = v => pad + (1 - v) * (h - 2 * pad);
  const values = years.map(y => purchasingPowerLeft(levels, from, y));
  const d = values.map((v, i) => `${i ? 'L' : 'M'} ${xOf(i).toFixed(1)} ${yOf(v).toFixed(1)}`).join(' ');
  const dots = values.map((v, i) => `<circle class="year-dot" cx="${xOf(i)}" cy="${yOf(v)}" r="${years.length > 20 ? 4 : 6}" data-year="${years[i]}" data-left="${v}"/>`).join('');
  curve.setAttribute('viewBox', `0 0 ${w} ${h + 22}`);
  curve.innerHTML = `
    <line class="axis" x1="${pad}" x2="${w - pad}" y1="${yOf(0)}" y2="${yOf(0)}"/>
    <path class="melt-line" pathLength="1" d="${d}"/>
    <g class="dots">${dots}</g>
    <text class="axis-label" x="${pad}" y="${yOf(1) - 0}" dy="-2">100</text>
    <text class="end-label" x="${w - pad}" y="${yOf(values.at(-1))}" dy="-10" text-anchor="end">${lei(100 * values.at(-1))}</text>
    <text class="axis-label" x="${pad}" y="${h + 18}">${from}</text>
    <text class="axis-label" x="${w - pad}" y="${h + 18}" text-anchor="end">${LAST}</text>`;
  curve.setAttribute('aria-label', `Puterea de cumpărare a celor 100 de lei, an de an, de la ${from} la ${LAST}.`);
}

function renderMattress({ animate = false } = {}) {
  const from = Number(fromInput.value);
  const left = purchasingPowerLeft(levels, from, LAST);
  $('from-label').textContent = String(from);
  $('old-lei').hidden = from >= 2005;
  const hero = $('left-hero');
  const text = lei(100 * left);
  if (hero.textContent !== text) {
    hero.textContent = text;
    if (animate && !reducedMotion.matches) {
      hero.classList.remove('writing');
      void hero.offsetWidth;
      hero.classList.add('writing');
    }
  }
  const gone = 1 - left;
  $('left-sub').textContent = gone > 0.99
    ? `de atunci. Aproape tot s-a topit.`
    : `de atunci. S-au topit ${lei(100 * gone)}.`;
  drawBill(left);
  drawCurve(from);
  curve.classList.toggle('animate', animate && !reducedMotion.matches);
  const years = LAST - from;
  $('curve-caption').textContent = `${count(years, 'an', 'ani')}, în medie ${pct(perYear(1 / left - 1, years))} pe an`;
}

/* Your own inflation */

const fromSelect = $('basket-from');
const basketEl = $('basket');
const presetsEl = $('presets');

for (let y = FIRST_BASKET; y < LAST; y += 1) {
  const option = document.createElement('option');
  option.value = String(y);
  option.textContent = String(y);
  fromSelect.append(option);
}
fromSelect.value = '2020';

function buildBasket() {
  basketEl.innerHTML = DATA.groups.map(g => `
    <div class="row" data-group="${g.id}">
      <label for="share-${g.id}">${g.label}</label>
      <span class="share" id="share-text-${g.id}"></span>
      <input type="range" id="share-${g.id}" min="0" max="60" step="0.1" value="${shares[g.id].toFixed(1)}">
      <span class="rise" tabindex="0" id="rise-${g.id}"><span class="rise-bar" id="rise-bar-${g.id}"></span><span class="rise-text" id="rise-text-${g.id}"></span></span>
    </div>`).join('');
  for (const g of DATA.groups) {
    $(`share-${g.id}`).addEventListener('input', event => {
      shares[g.id] = Number(event.target.value);
      markPreset(null);
      renderBasket();
    });
  }
}

function markPreset(active) {
  [...presetsEl.children].forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
}

PRESETS.forEach((preset, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'chip';
  button.textContent = preset.label;
  button.addEventListener('click', () => {
    for (const g of DATA.groups) {
      shares[g.id] = preset.shares ? preset.shares[g.id] : base[g.id] * 100;
      $(`share-${g.id}`).value = String(shares[g.id]);
    }
    markPreset(index);
    renderBasket({ animate: true });
  });
  presetsEl.append(button);
});

function renderBasket({ animate = false } = {}) {
  const from = Number(fromSelect.value);
  const total = Object.values(shares).reduce((a, b) => a + b, 0);
  const rises = DATA.groups.map(g => groupRatio(g, from, LAST) - 1);
  const top = Math.max(...rises.map(Math.abs));
  DATA.groups.forEach((g, i) => {
    const share = total > 0 ? shares[g.id] / total : 0;
    $(`share-text-${g.id}`).textContent = pct(share, false);
    $(`rise-text-${g.id}`).textContent = pct(rises[i]);
    const bar = $(`rise-bar-${g.id}`);
    bar.style.width = `${(Math.abs(rises[i]) / top) * 100}%`;
    bar.classList.toggle('down', rises[i] < 0);
    $(`rise-${g.id}`).dataset.tip = `${g.label}: ${pct(rises[i])} din ${from} până în ${LAST}`;
    basketEl.querySelector(`[data-group="${g.id}"]`).classList.toggle('empty', share === 0);
  });

  const years = LAST - from;
  const official = officialInflation(DATA.official, from, LAST);
  const yours = personalInflation({ groups: DATA.groups, official: DATA.official, shares, from, to: LAST });
  $('official').textContent = pct(official);
  $('official-year').textContent = `${pct(perYear(official, years))} pe an`;
  if (Number.isNaN(yours)) {
    $('yours').textContent = '–';
    $('yours-year').textContent = '';
    $('verdict-note').textContent = 'pune ceva în coș';
    return;
  }
  const yoursEl = $('yours');
  const text = pct(yours);
  if (yoursEl.textContent !== text && animate && !reducedMotion.matches) {
    yoursEl.classList.remove('writing');
    void yoursEl.offsetWidth;
    yoursEl.classList.add('writing');
  }
  yoursEl.textContent = text;
  $('yours-year').textContent = `${pct(perYear(yours, years))} pe an`;
  const gap = (1 + yours) / (1 + official) - 1;
  let note = 'cam cât media';
  if (gap > 0.005) note = `ție ți s-au scumpit lucrurile mai tare decât spune cifra oficială`;
  else if (gap < -0.005) note = `ție ți s-au scumpit lucrurile mai puțin decât media`;
  $('verdict-note').textContent = note;
}

fromInput.addEventListener('input', () => renderMattress());
fromSelect.addEventListener('change', () => renderBasket({ animate: true }));

$('sources').textContent = `Surse: ${DATA.cpiSource}; ${DATA.hicpSource}.`;

buildBasket();
markPreset(0);
renderMattress();
renderBasket();
initTooltips('[data-tip], .year-dot', el => {
  if (el.matches('.year-dot')) return `în ${el.dataset.year}: ${lei(100 * Number(el.dataset.left))}`;
  return el.dataset.tip;
});
revealOnScroll();
followScroll();
onceVisible($('curve'), () => renderMattress({ animate: true }));
