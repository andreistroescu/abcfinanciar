import { parseAmount, count } from '../cata-viata-te-costa/calc.js';
import { initTooltips } from '../cata-viata-te-costa/tooltip.js';
import { revealOnScroll, followScroll } from '../cata-viata-te-costa/motion.js';
import { GROUPS, normalize, compare, biggestSurprise, verdict } from './calc.js';

const $ = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const feel = Object.fromEntries(GROUPS.map(g => [g.id, 20]));
const real = Object.fromEntries(GROUPS.map(g => [g.id, 0]));
// The bars start out equal, so there is nothing to compare until one of them moves.
let felt = false;

const pct = x => `${Math.round(x * 100)}%`;
const lei = n => count(Math.round(n), 'leu', 'lei');

function buildFeel() {
  $('feel').innerHTML = GROUPS.map(g => `
    <label class="feel-row" data-group="${g.id}">
      <span class="swatch" aria-hidden="true"></span>
      <span class="feel-label">${g.label}</span>
      <input type="range" min="0" max="100" step="1" value="${feel[g.id]}" id="feel-${g.id}" aria-label="${g.label}, cât simți că cheltui">
    </label>`).join('');
  for (const g of GROUPS) {
    $(`feel-${g.id}`).addEventListener('input', event => {
      feel[g.id] = Number(event.target.value);
      felt = true;
      render({ animate: true });
    });
  }
}

function buildReal() {
  $('real').innerHTML = GROUPS.map(g => `
    <label class="field" data-group="${g.id}">
      <span><span class="swatch" aria-hidden="true"></span>${g.label}</span>
      <span class="entry"><input id="real-${g.id}" inputmode="decimal" autocomplete="off" placeholder="0"><span class="unit">lei</span></span>
    </label>`).join('');
  for (const g of GROUPS) {
    const input = $(`real-${g.id}`);
    input.addEventListener('input', () => {
      const value = parseAmount(input.value);
      real[g.id] = value > 0 ? value : 0;
      render({ animate: true });
    });
    input.addEventListener('blur', () => {
      const value = parseAmount(input.value);
      if (value > 0) input.value = value.toLocaleString('ro-RO', { maximumFractionDigits: 2 });
    });
  }
}

// A stacked bar. Shares can be shown as tooltips, or hidden for the no-numbers step.
function drawStack(el, shares, { withNumbers }) {
  el.innerHTML = GROUPS.filter(g => shares[g.id] > 0).map(g => {
    const tip = withNumbers ? ` data-tip="${g.label}: ${pct(shares[g.id])}"` : ` data-tip="${g.label}"`;
    return `<span class="piece" data-group="${g.id}" style="flex-grow:${shares[g.id]}"${tip}></span>`;
  }).join('');
}

let lastSurprise = '';

function render({ animate = false } = {}) {
  const feelShares = normalize(feel);
  drawStack($('feel-stack'), feelShares, { withNumbers: false });

  const total = Object.values(real).reduce((a, b) => a + b, 0);
  $('real-total').textContent = total > 0 ? lei(total) : '–';
  const box = $('compare-box');
  const ready = total > 0 && felt;
  box.classList.toggle('ready', ready);
  if (!ready) {
    $('surprise').textContent = '–';
    $('surprise-sub').textContent = total > 0 ? 'acum trage de bare, la pasul 2' : 'începe cu cifrele, la pasul 1';
    $('feel-stack-2').replaceChildren();
    $('real-stack').replaceChildren();
    $('gaps').replaceChildren();
    lastSurprise = '';
    return;
  }

  const realShares = normalize(real);
  drawStack($('feel-stack-2'), feelShares, { withNumbers: true });
  drawStack($('real-stack'), realShares, { withNumbers: true });

  const rows = compare(feelShares, realShares);
  const top = biggestSurprise(rows);
  const label = GROUPS.find(g => g.id === top.id).label;
  const hero = $('surprise');
  const heroText = Math.abs(top.gap) < 0.03 ? 'niciuna' : label;
  if (heroText !== lastSurprise) {
    hero.textContent = heroText;
    if (animate && !reducedMotion.matches) {
      hero.classList.remove('writing');
      void hero.offsetWidth;
      hero.classList.add('writing');
    }
    lastSurprise = heroText;
  }
  $('surprise-sub').textContent = heroText === 'niciuna'
    ? 'te cunoști bine. sau ai trișat.'
    : `${verdict(top)} decât credeai: ${pct(top.real)} din cheltuieli, nu ${pct(top.feel)}.`;

  $('gaps').innerHTML = rows.map(row => {
    const g = GROUPS.find(x => x.id === row.id);
    const loud = Math.abs(row.gap) >= 0.03 ? ' class="loud"' : '';
    return `<li${loud} data-group="${row.id}"><span class="swatch" aria-hidden="true"></span><span>${g.label}</span><span class="gap-text">${verdict(row)}</span></li>`;
  }).join('');
}

buildFeel();
buildReal();
render();
initTooltips('[data-tip]', el => el.dataset.tip);
revealOnScroll();
followScroll();
