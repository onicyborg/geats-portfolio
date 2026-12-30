// Interaction layer: cursor, magnetic elements, text effects, reveals, portrait reveal, counters.
import { t } from './i18n.js';

const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- custom cursor ---------- */
export function initCursor() {
  if (!finePointer.matches || reducedMotion.matches) return;
  const cursor = document.querySelector('.cursor');
  const dot = cursor.querySelector('.cursor-dot');
  const ring = cursor.querySelector('.cursor-ring');
  const label = cursor.querySelector('.cursor-label');
  document.documentElement.classList.add('has-cursor');
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
  addEventListener('pointermove', event => { x = event.clientX; y = event.clientY; cursor.classList.add('is-visible'); }, { passive: true });
  document.addEventListener('pointerleave', () => cursor.classList.remove('is-visible'));
  document.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  document.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
  document.addEventListener('pointerover', event => {
    const target = event.target.closest('a, button, [data-cursor], [role="button"], input, label');
    cursor.classList.toggle('is-hover', Boolean(target));
    const kind = target?.closest('[data-cursor]')?.dataset.cursor;
    label.textContent = kind ? t(`cursor.${kind}`) : '';
    cursor.classList.toggle('has-label', Boolean(kind));
  });
  (function tick() {
    rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(tick);
  })();
}

/* ---------- magnetic hover ---------- */
export function initMagnetic(root = document) {
  if (!finePointer.matches || reducedMotion.matches) return;
  root.querySelectorAll('[data-magnetic]').forEach(element => {
    if (element.dataset.magneticBound) return;
    element.dataset.magneticBound = '1';
    const strength = Number(element.dataset.magnetic) || 0.32;
    element.addEventListener('pointermove', event => {
      const r = element.getBoundingClientRect();
      const dx = event.clientX - (r.left + r.width / 2), dy = event.clientY - (r.top + r.height / 2);
      element.style.transform = `translate3d(${dx * strength}px, ${dy * strength}px, 0)`;
    });
    element.addEventListener('pointerleave', () => { element.style.transform = ''; });
  });
}

/* ---------- text splitting ---------- */
export function splitLetters(root = document) {
  root.querySelectorAll('[data-split]').forEach(element => {
    const text = element.textContent;
    element.setAttribute('aria-label', text);
    element.innerHTML = [...text].map((char, i) => `<span class="char" aria-hidden="true" style="--i:${i}">${char === ' ' ? '&nbsp;' : char}</span>`).join('');
  });
}
export function splitWords(root = document) {
  root.querySelectorAll('.reveal-words').forEach(element => {
    const text = element.textContent.trim();
    element.setAttribute('aria-label', text);
    element.innerHTML = text.split(/\s+/).map((word, i) => `<span class="word" aria-hidden="true"><span style="--i:${i}">${word}</span></span>`).join(' ');
  });
}

/* ---------- scramble text ---------- */
const GLYPHS = '!<>-_\\/[]{}=+*^?#ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
export function scramble(element, next, duration = 700) {
  if (reducedMotion.matches) { element.textContent = next; return; }
  const from = element.textContent;
  const length = Math.max(from.length, next.length);
  const start = performance.now();
  cancelAnimationFrame(element._scramble);
  (function frame(now) {
    const p = clamp((now - start) / duration, 0, 1);
    let out = '';
    for (let i = 0; i < length; i++) {
      const settle = i / length * 0.6 + 0.4;
      if (p >= settle) out += next[i] ?? '';
      else if (p > settle - 0.45) out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      else out += from[i] ?? '';
    }
    element.textContent = out;
    if (p < 1) element._scramble = requestAnimationFrame(frame);
  })(start);
}
export function initRoleCycle(element, keys) {
  let index = 0;
  setInterval(() => {
    if (document.hidden) return;
    index = (index + 1) % keys.length;
    element.dataset.i18n = keys[index];
    scramble(element, t(keys[index]));
  }, 2800);
}
export function initHoverScramble(root = document) {
  if (!finePointer.matches) return;
  root.querySelectorAll('[data-scramble]').forEach(element => {
    element.addEventListener('pointerenter', () => scramble(element, element.textContent, 500));
  });
}

/* ---------- reveals ---------- */
export function initReveals() {
  const targets = document.querySelectorAll('.reveal, .reveal-words');
  if (reducedMotion.matches) { targets.forEach(el => el.classList.add('is-in')); return; }
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    observer.unobserve(entry.target);
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  targets.forEach(el => observer.observe(el));
}

/* ---------- counters ---------- */
export function initCounters() {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    observer.unobserve(entry.target);
    const el = entry.target, end = Number(el.dataset.count), decimals = Number(el.dataset.decimals || 0);
    if (reducedMotion.matches) { el.textContent = end.toFixed(decimals); return; }
    const start = performance.now(), duration = 1600;
    (function frame(now) {
      const p = clamp((now - start) / duration, 0, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = (end * e).toFixed(decimals);
      if (p < 1) requestAnimationFrame(frame);
    })(start);
  }), { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach(el => observer.observe(el));
}

/* ---------- henshin: a soft blob around the pointer reveals the suit under the portrait ---------- */
export function initHenshin(element) {
  if (!element) return;
  const lags = [20, 9, 5]; // follow speed of each blob, per second
  const trail = lags.map(() => ({ x: 0, y: 0 }));
  const pointer = { x: 0, y: 0 };
  let radius = 0, hovering = false, full = false, running = false, last = 0;
  const place = event => {
    const r = element.getBoundingClientRect();
    // Keyboard clicks have no position, so the change starts from the belt.
    const fromKeyboard = event.type === 'click' && event.detail === 0;
    pointer.x = fromKeyboard ? r.width / 2 : event.clientX - r.left;
    pointer.y = fromKeyboard ? r.height * 0.44 : event.clientY - r.top;
    if (radius < 1) trail.forEach(point => Object.assign(point, pointer));
  };
  const ease = (speed, dt) => (reducedMotion.matches ? 1 : 1 - Math.exp(-speed * dt));
  const frame = now => {
    // A frame's timestamp can be older than the pointer event that woke it, so dt is kept from going negative:
    // a negative radius is invalid CSS and would drop the mask, flashing the whole suit.
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000); last = now;
    const target = full ? element.offsetHeight * 1.7 : hovering ? element.offsetWidth * 0.42 : 0;
    radius += (target - radius) * ease(full ? 4 : 7, dt);
    trail.forEach((point, i) => {
      const step = ease(lags[i], dt);
      point.x += (pointer.x - point.x) * step; point.y += (pointer.y - point.y) * step;
      element.style.setProperty(`--x${i}`, `${point.x.toFixed(1)}px`); element.style.setProperty(`--y${i}`, `${point.y.toFixed(1)}px`);
    });
    if (!target && radius < 0.5) radius = 0;
    element.style.setProperty('--r', `${Math.max(0, radius).toFixed(1)}px`);
    const moving = trail.some(point => Math.hypot(pointer.x - point.x, pointer.y - point.y) > 0.3);
    running = moving || Math.abs(target - radius) > 0.5;
    if (running) requestAnimationFrame(frame);
  };
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  element.addEventListener('pointerenter', event => { if (event.pointerType === 'touch') return; place(event); hovering = true; wake(); });
  element.addEventListener('pointermove', event => { if (event.pointerType === 'touch') return; place(event); wake(); });
  element.addEventListener('pointerleave', () => { hovering = false; wake(); });
  element.addEventListener('click', event => { place(event); full = !full; element.setAttribute('aria-pressed', String(full)); wake(); });
}

/* ---------- spotlight ---------- */
export function initSpotlight(selector) {
  if (!finePointer.matches) return;
  document.querySelectorAll(selector).forEach(element => {
    element.addEventListener('pointermove', event => {
      const r = element.getBoundingClientRect();
      element.style.setProperty('--mx', `${event.clientX - r.left}px`);
      element.style.setProperty('--my', `${event.clientY - r.top}px`);
    });
  });
}

/* ---------- local clock ---------- */
export function initClock(element) {
  const format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Jakarta' });
  const tick = () => { element.textContent = `${format.format(new Date())} WIB`; };
  tick(); setInterval(tick, 1000);
}

/* ---------- smooth scroll ---------- */
export async function initSmoothScroll() {
  if (reducedMotion.matches || !finePointer.matches || location.search.includes('nolenis')) return null;
  try {
    const { default: Lenis } = await import('https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.mjs');
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true });
    (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(performance.now());
    return lenis;
  } catch { return null; }
}
