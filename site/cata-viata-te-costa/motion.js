const TILT_DISTANCE = 600;

export function revealOnScroll() {
  const pending = document.querySelectorAll('[data-reveal]');
  if (!document.documentElement.classList.contains('motion')) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  pending.forEach(el => observer.observe(el));
}

// The frame slips further as you scroll, and the notebook's red margin grows with the page.
export function followScroll() {
  if (!document.documentElement.classList.contains('motion')) return;
  const root = document.documentElement;
  let queued = false;
  function update() {
    queued = false;
    const y = window.scrollY;
    const room = root.scrollHeight - window.innerHeight;
    root.style.setProperty('--scroll', Math.min(y / TILT_DISTANCE, 1).toFixed(3));
    root.style.setProperty('--progress', (room > 0 ? Math.min(y / room, 1) : 0).toFixed(3));
  }
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
}

export function onceVisible(el, run) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    run();
  }, { threshold: 0.3 });
  observer.observe(el);
}
