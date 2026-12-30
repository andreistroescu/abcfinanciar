const EDGE = 8;
const TOUCH_MS = 2600;

export function initTooltips(selector, textFor) {
  const tip = document.createElement('div');
  tip.id = 'tip';
  tip.className = 'tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);

  let anchor = null;
  let timer = 0;

  function place() {
    const box = anchor.getBoundingClientRect();
    const size = tip.getBoundingClientRect();
    const left = Math.min(
      Math.max(EDGE, box.left + box.width / 2 - size.width / 2),
      window.innerWidth - size.width - EDGE,
    );
    const above = box.top - size.height - 10;
    tip.style.left = `${left}px`;
    tip.style.top = `${above >= EDGE ? above : box.bottom + 10}px`;
  }

  function hide() {
    clearTimeout(timer);
    tip.hidden = true;
    anchor?.removeAttribute('aria-describedby');
    anchor = null;
  }

  function show(el) {
    const text = textFor(el);
    if (!text) { hide(); return; }
    clearTimeout(timer);
    anchor?.removeAttribute('aria-describedby');
    anchor = el;
    tip.textContent = text;
    tip.hidden = false;
    anchor.setAttribute('aria-describedby', tip.id);
    place();
  }

  const match = event => event.target.closest?.(selector);

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const el = match(event);
    if (el) show(el);
  });
  document.addEventListener('pointerout', event => {
    if (event.pointerType === 'touch') return;
    if (match(event) === anchor && !anchor?.contains(event.relatedTarget)) hide();
  });
  document.addEventListener('focusin', event => {
    const el = match(event);
    if (el) show(el);
  });
  document.addEventListener('focusout', event => {
    if (match(event) === anchor) hide();
  });
  document.addEventListener('pointerup', event => {
    if (event.pointerType !== 'touch') return;
    const el = match(event);
    if (!el) return;
    show(el);
    timer = setTimeout(hide, TOUCH_MS);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') hide();
  });
  document.addEventListener('input', hide);
  window.addEventListener('scroll', hide, { passive: true });
}
