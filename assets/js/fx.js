// Interaction layer: cursor, magnetic elements, text effects, reveals, tilt, counters.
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

/* ---------- 3D tilt + spotlight ---------- */
export function initTilt(root = document) {
  if (!finePointer.matches || reducedMotion.matches) return;
  root.querySelectorAll('[data-tilt]').forEach(element => {
    element.addEventListener('pointermove', event => {
      const r = element.getBoundingClientRect();
      const px = (event.clientX - r.left) / r.width, py = (event.clientY - r.top) / r.height;
      element.style.setProperty('--rx', `${(0.5 - py) * 14}deg`);
      element.style.setProperty('--ry', `${(px - 0.5) * 18}deg`);
      element.style.setProperty('--gx', `${px * 100}%`);
      element.style.setProperty('--gy', `${py * 100}%`);
      element.classList.add('is-tilting');
    });
    element.addEventListener('pointerleave', () => { element.classList.remove('is-tilting'); element.style.setProperty('--rx', '0deg'); element.style.setProperty('--ry', '0deg'); });
  });
}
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
