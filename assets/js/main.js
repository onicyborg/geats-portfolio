import { PROJECTS } from './projects-data.js';
import { getLanguage, setLanguage, t, translate } from './i18n.js';
import { initCursor, initMagnetic, splitLetters, splitWords, initRoleCycle, initReveals, initCounters, initTilt, initSpotlight, initClock, initSmoothScroll, reducedMotion } from './fx.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const copy = (key, tag = 'span', attrs = '') => `<${tag} data-i18n="${key}" ${attrs}>${escape(t(key))}</${tag}>`;
const tags = keys => keys.map(key => copy(key, 'li')).join('');
const tech = items => items.map(item => `<li>${escape(item)}</li>`).join('');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
const pad = n => String(n).padStart(2, '0');

/* =========================================================
   Content
   ========================================================= */
const LAYER_IDS = ['infra', 'data', 'backend', 'realtime', 'interface', 'quality'];
const STORY = ['interface', 'realtime', 'backend', 'data', 'infra', 'quality'];
const LAYER_TECH = {
  interface: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'shadcn/ui', 'Flutter'],
  realtime: ['Socket.IO', 'WebSocket', 'Redis'],
  backend: ['NestJS', 'Laravel', 'Express', 'Go (Gin)', 'FastAPI', 'Swagger/OpenAPI'],
  data: ['PostgreSQL', 'MySQL', 'Prisma', 'SQL Server', 'Redis'],
  infra: ['Docker', 'Nginx', 'GitHub Actions', 'Linux', 'Midtrans', 'Cloudflare R2'],
  quality: ['Automation', 'Regression', 'API Testing', 'Burp Suite', 'Jest', 'Pytest'],
};
$('#anatomy-panel').innerHTML = STORY.map((id, i) => `
  <article class="layer-card" data-layer="${id}">
    <p class="layer-index mono"><span>${copy('anatomy.layer')} ${pad(i + 1)} / 06</span><span class="layer-name">${copy(`layer.${id}.name`)}</span></p>
    ${copy(`layer.${id}.title`, 'h3')}
    ${copy(`layer.${id}.desc`, 'p')}
    <ul class="chips">${tech(LAYER_TECH[id])}</ul>
  </article>`).join('');
$('#anatomy-ticks').innerHTML = STORY.map((id, i) => `<li data-layer="${id}"><span class="tick-num">${pad(i + 1)}</span>${copy(`layer.${id}.name`)}</li>`).join('');
$('#callouts').innerHTML = LAYER_IDS.map(id => `<div class="callout" data-layer="${id}"><span class="callout-line"></span><span class="callout-label mono"><b>${pad(STORY.indexOf(id) + 1)}</b>${copy(`layer.${id}.name`)}</span></div>`).join('');

const skills = [
  ['skills.core', ['NestJS', 'Laravel (PHP)', 'Express', 'Go (Gin)', 'Node.js', 'REST API', 'WebSocket', 'Redis']],
  ['skills.system', ['Next.js', 'React.js', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Flutter', 'Dart']],
  ['skills.database', ['PostgreSQL', 'MySQL', 'SQL Server', 'Prisma', 'Firebase', 'Swagger/OpenAPI', 'Postman']],
  ['skills.workflow', ['JWT', 'RBAC', 'OAuth2', 'Burp Suite', 'Automation Testing', 'Regression Testing', 'API Testing']],
  ['skills.special', ['Docker', 'GitHub Actions', 'Nginx', 'Apache', 'Linux Server Admin']],
  ['skills.mobileTitle', ['Git', 'DBeaver', 'Agile/Scrum', 'Code Review', 'System Design', 'Technical Documentation']],
];
$('#skills-grid').innerHTML = skills.map(([title, tools], i) => `<article class="skill-card reveal" style="--d:${i * 70}ms"><span class="skill-num mono">${pad(i + 1)}</span>${copy(title, 'h3')}<ul>${tech(tools)}</ul></article>`).join('');
const marqueeItems = (list) => list.map(item => `<span>${escape(item)}</span><i>✦</i>`).join('');
const allTools = ['NestJS', 'Laravel', 'Next.js', 'React', 'TypeScript', 'PostgreSQL', 'Prisma', 'Socket.IO', 'Docker', 'FastAPI'];
const allTools2 = ['Go', 'MySQL', 'Redis', 'Nginx', 'GitHub Actions', 'Swagger', 'Burp Suite', 'Flutter', 'Midtrans', 'Tailwind CSS'];
$('#marquee-a').innerHTML = marqueeItems(allTools).repeat(3);
$('#marquee-b').innerHTML = marqueeItems(allTools2).repeat(3);

$('#services-list').innerHTML = [
  ['Laravel', 'NestJS', 'Next.js', 'PostgreSQL', 'REST API'],
  ['NestJS', 'Laravel', 'Go', 'MySQL', 'PostgreSQL'],
  ['Flutter', 'Dart', 'tag.cross'],
  ['tag.bugFix', 'tag.integration', 'tag.architecture'],
].map((tools, i) => `<article class="service-row reveal"><span class="service-num mono">${['A', 'B', 'C', 'D'][i]}</span>${copy(`svc${i + 1}.title`, 'h3')}<div class="service-body">${copy(`svc${i + 1}.desc`, 'p')}<ul class="chips">${tools.map(tool => tool.startsWith('tag.') ? copy(tool, 'li') : `<li>${tool}</li>`).join('')}</ul></div><span class="service-arrow" aria-hidden="true">${arrow}</span></article>`).join('');

$('#timeline').innerHTML = [
  ['Papanclip', 'role.fullstack', 'exp.current', 'exp.team'],
  ['Altimeda Cipta Visitama', 'role.quality', 'exp.current'],
  ['exp.freelance', 'role.independent', 'exp.current'],
  ['Ismart Inter Global', 'role.quality', 'exp.past'],
  ['Ismart Inter Global', 'role.php', 'exp.past'],
  ['KAI DAOP 5 Purwokerto', 'role.intern', 'exp.internship'],
].map(([company, role, state, team], i) => `<article class="exp-item reveal ${state === 'exp.current' ? 'is-current' : ''}"><span class="exp-node" aria-hidden="true"></span><div class="exp-meta mono">${copy(`exp${i + 1}.period`)}${copy(state, 'span', 'class="exp-state"')}</div><div class="exp-body">${company.startsWith('exp.') ? copy(company, 'h3') : `<h3>${company}</h3>`}<p class="exp-role">${escape(t(role))}${team ? ` · ${escape(t(team))}` : ''}</p>${copy(`exp${i + 1}.desc`, 'p', 'class="exp-desc"')}</div></article>`).join('');
// Role lines combine two keys, so they are refreshed on language change.
function refreshRoles() {
  $$('.exp-role').forEach((el, i) => {
    const map = [['role.fullstack', 'exp.team'], ['role.quality'], ['role.independent'], ['role.quality'], ['role.php'], ['role.intern']][i];
    el.textContent = map.map(key => t(key)).join(' · ');
  });
}

$('#projects-track').innerHTML = PROJECTS.map((project, i) => `
  <button type="button" class="project-card" data-project="${project.slug}" aria-haspopup="dialog" data-cursor="open" style="--i:${i}">
    <span class="project-media"><img src="${project.screenshots[0]}" alt="" loading="lazy" width="1600" height="1000"><span class="project-scan" aria-hidden="true"></span></span>
    <span class="project-info">
      <span class="project-top mono"><span>${project.number}</span>${copy(project.role)}</span>
      <span class="project-name">${escape(project.title)}</span>
      <span class="project-summary" data-i18n="${project.summary}">${escape(t(project.summary))}</span>
      <span class="project-tech">${(project.previewTech ?? project.tech).slice(0, 5).map(tool => `<span>${escape(tool)}</span>`).join('')}</span>
      <span class="project-open mono">${copy('projects.explore')}${arrow}</span>
    </span>
  </button>`).join('');
$('#projects-total').textContent = pad(PROJECTS.length);

/* =========================================================
   Navigation & language
   ========================================================= */
const menu = $('.menu-toggle');
const navigation = $('#navigation');
function closeMenu() { menu.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); }
menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(open)); document.body.classList.toggle('menu-open', open); });
navigation.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); } });
matchMedia('(min-width: 1025px)').addEventListener('change', closeMenu);
$$('[data-lang]').forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.lang)));

/* =========================================================
   Project dialog (kept from the previous version)
   ========================================================= */
const dialog = $('#project-dialog');
const lightbox = $('#lightbox');
let activeProject = 0, projectTrigger = null, galleryVersion = 0, closeTimer, imageTrigger, returnHash = '#projects';
let lenis = null;

function lockScroll() {
  const locked = dialog.open || lightbox.open;
  document.body.classList.toggle('scroll-locked', locked);
  if (lenis) locked ? lenis.stop() : lenis.start();
}
function screenshotLabel(project, i) { return project.screenshotAlts ? t(project.screenshotAlts[i]) : t('projects.screenshot', { title: project.title, number: pad(i + 1) }); }
function loadGallery(project) {
  const version = ++galleryVersion;
  $$('.screenshot-slot').forEach((slot, i) => {
    const image = new Image(1600, 1000);
    image.loading = 'lazy'; image.decoding = 'async'; image.alt = screenshotLabel(project, i);
    image.onload = () => {
      if (version !== galleryVersion || !slot.isConnected) return;
      if (image.naturalWidth <= 1) { slot.querySelector('small').textContent = t('projects.empty'); image.remove(); return; }
      slot.querySelector('.slot-placeholder').hidden = true;
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'screenshot-button';
      button.setAttribute('aria-label', t('projects.enlarge', { title: project.title, number: pad(i + 1) }));
      button.append(image); slot.append(button);
      button.addEventListener('click', () => {
        imageTrigger = button;
        $('#lightbox-image').src = image.src; $('#lightbox-image').alt = image.alt;
        $('#lightbox-title').textContent = image.alt;
        lightbox.showModal(); lockScroll(); $('#close-lightbox').focus();
      });
    };
    image.onerror = () => { if (version === galleryVersion && slot.isConnected) { slot.querySelector('small').textContent = t('projects.imageError'); image.remove(); } };
    image.style.cssText = 'position:absolute;inset:0;opacity:0;pointer-events:none';
    slot.append(image);
    image.addEventListener('load', () => { image.removeAttribute('style'); }, { once: true });
    image.src = project.screenshots[i];
  });
}
function renderProject() {
  const project = PROJECTS[activeProject];
  const actions = [['live', 'projects.live'], ['repo', 'projects.repo']]
    .filter(([key]) => project.links[key])
    .map(([key, label]) => `<a class="button ${key === 'live' ? 'primary' : 'ghost'}" href="${escape(project.links[key])}" target="_blank" rel="noopener noreferrer">${escape(t(label))}</a>`);
  const hasPrivateAccess = !project.links.live || !project.links.repo;
  const privateNotice = hasPrivateAccess ? copy(project.links.live ? 'projects.privateSource' : 'projects.private', 'p', 'class="project-private"') : '';
  if (hasPrivateAccess) {
    const subject = encodeURIComponent(t('projects.contactSubject', { title: project.title }));
    actions.push(`<a class="button ghost" href="mailto:akhmadfauzy40@gmail.com?subject=${subject}">${escape(t('projects.contact'))}</a>`);
  }
  $('#project-number').textContent = `${t('projects.label')} / ${project.number}`;
  $('#project-position').textContent = `${activeProject + 1} / ${PROJECTS.length}`;
  const context = project.problem || project.contribution
    ? `<div class="project-context">${project.problem ? `<div>${copy('projects.problem', 'h3')}${copy(project.problem, 'p')}</div>` : ''}${project.contribution ? `<div>${copy('projects.contribution', 'h3')}${copy(project.contribution, 'p')}</div>` : ''}</div>`
    : '';
  const stack = project.techGroups
    ? `<div class="tech-groups">${project.techGroups.map(group => `<section class="tech-group">${copy(group.label, 'h4')}<p>${escape(group.items.join(', '))}</p></section>`).join('')}</div>`
    : `<ul class="chips">${tech(project.tech)}</ul>`;
  $('#project-content').innerHTML = `<div class="modal-hero"><img src="${project.screenshots[0]}" alt="" width="1600" height="1000"></div><h2 id="project-title" tabindex="-1">${escape(project.title)}</h2>${copy(project.summary, 'p', 'class="modal-summary"')}${context}<div class="modal-details"><div>${copy('projects.features', 'h3')}<ul class="features-list">${tags(project.features)}</ul></div><div>${copy('projects.stack', 'h3')}${stack}${project.role ? `<div class="project-role">${copy('projects.role', 'h3')}${copy(project.role, 'p')}</div>` : ''}</div></div>${copy('projects.gallery', 'h3', 'class="gallery-heading"')}<div class="gallery">${project.screenshots.map((path, i) => `<div class="screenshot-slot"><div class="slot-placeholder"><span class="mono">${escape(t('projects.slot', { number: pad(i + 1) }))}</span><small>${escape(t('projects.loading'))}</small></div></div>`).join('')}</div>${privateNotice}<div class="modal-actions">${actions.join('')}</div>`;
  loadGallery(project);
}
function openProject(index, trigger, updateHistory = true) {
  clearTimeout(closeTimer); dialog.classList.remove('closing');
  activeProject = index;
  if (!dialog.open) { projectTrigger = trigger || document.querySelector(`[data-project="${PROJECTS[index].slug}"]`); returnHash = location.hash.startsWith('#project=') ? '#projects' : location.hash; }
  renderProject();
  if (!dialog.open) dialog.showModal();
  lockScroll(); dialog.scrollTop = 0; $('#project-title').focus({ preventScroll: true });
  if (updateHistory) history.pushState({ portfolioProject: true, returnHash }, '', `#project=${PROJECTS[index].slug}`);
}
function finishClose() {
  dialog.classList.remove('closing');
  if (lightbox.open) lightbox.close();
  dialog.close(); lockScroll(); galleryVersion++;
  projectTrigger?.focus({ preventScroll: true });
}
function closeProject(updateHistory = true) {
  if (!dialog.open || dialog.classList.contains('closing')) return;
  if (updateHistory) {
    if (history.state?.portfolioProject) history.back();
    else history.replaceState(null, '', `${location.pathname}${location.search}${returnHash || '#projects'}`);
  }
  if (reducedMotion.matches) finishClose();
  else { dialog.classList.add('closing'); closeTimer = setTimeout(finishClose, 220); }
}
function syncHash() {
  const slug = location.hash.startsWith('#project=') ? location.hash.slice(9) : '';
  const index = PROJECTS.findIndex(project => project.slug === slug);
  if (index >= 0) { if (!dialog.open || activeProject !== index || dialog.classList.contains('closing')) openProject(index, null, false); }
  else closeProject(false);
}
$('#projects-track').addEventListener('click', event => { const button = event.target.closest('[data-project]'); if (button) openProject(PROJECTS.findIndex(project => project.slug === button.dataset.project), button); });
$('[data-close-project]').addEventListener('click', () => closeProject());
dialog.addEventListener('cancel', event => { event.preventDefault(); closeProject(); });
function backdropClose(element, action) {
  let beganOutside = false;
  const outside = event => { const r = element.getBoundingClientRect(); return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom; };
  element.addEventListener('pointerdown', event => { beganOutside = event.target === element && outside(event); });
  element.addEventListener('click', event => { if (beganOutside && event.target === element && outside(event)) action(); beganOutside = false; });
}
backdropClose(dialog, () => closeProject());
function closeLightbox() { lightbox.close(); lockScroll(); imageTrigger?.focus(); }
$('#close-lightbox').addEventListener('click', closeLightbox);
lightbox.addEventListener('cancel', event => { event.preventDefault(); closeLightbox(); });
backdropClose(lightbox, closeLightbox);
for (const modal of [dialog, lightbox]) {
  modal.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const focusables = [...modal.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')].filter(el => el.getClientRects().length);
    const first = focusables[0], last = focusables.at(-1);
    if (event.shiftKey && (document.activeElement === first || !focusables.includes(document.activeElement))) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
}
function navigateProject(direction) {
  activeProject = (activeProject + direction + PROJECTS.length) % PROJECTS.length;
  history.replaceState(history.state, '', `#project=${PROJECTS[activeProject].slug}`);
  renderProject(); dialog.scrollTop = 0; $('#project-title').focus({ preventScroll: true });
}
$('#previous-project').addEventListener('click', () => navigateProject(-1));
$('#next-project').addEventListener('click', () => navigateProject(1));
window.addEventListener('hashchange', syncHash);

/* =========================================================
   Scroll orchestration
   ========================================================= */
const sections = { hero: $('#hero'), anatomy: $('#anatomy'), about: $('#about'), projects: $('#projects'), experience: $('#experience'), contact: $('#contact') };
const callouts = $$('.callout');
const layerCards = $$('.layer-card');
const layerTicks = $$('#anatomy-ticks li');
const projectsTrack = $('#projects-track');
const projectCards = $$('.project-card');
const wideLayout = matchMedia('(min-width: 1025px)');
let scene = null, viewportH = innerHeight, projectsDistance = 0, currentLayer = null, lastProjectIndex = -1;

function progressThrough(element) {
  const r = element.getBoundingClientRect();
  const total = r.height - viewportH;
  return total > 0 ? clamp(-r.top / total) : clamp(-r.top / r.height);
}
function layoutProjects() {
  viewportH = innerHeight;
  if (wideLayout.matches && !reducedMotion.matches) {
    projectsDistance = Math.max(0, projectsTrack.scrollWidth - innerWidth);
    sections.projects.style.height = `${projectsDistance + viewportH}px`;
    sections.projects.classList.add('is-pinned');
  } else {
    projectsDistance = 0;
    sections.projects.style.height = '';
    sections.projects.classList.remove('is-pinned');
    projectsTrack.style.transform = '';
    projectCards.forEach(card => card.style.removeProperty('transform'));
  }
}
function setActiveLayer(id) {
  if (id === currentLayer) return;
  currentLayer = id;
  layerCards.forEach(card => card.classList.toggle('is-active', card.dataset.layer === id));
  layerTicks.forEach(tick => tick.classList.toggle('is-active', tick.dataset.layer === id));
  callouts.forEach(callout => callout.classList.toggle('is-active', callout.dataset.layer === id));
  $('#layer-readout').textContent = `LAYER ${id ? pad(STORY.indexOf(id) + 1) : '--'}/06`;
}

function onScroll() {
  const hero = clamp(-sections.hero.getBoundingClientRect().top / sections.hero.offsetHeight);
  const anatomy = progressThrough(sections.anatomy);
  const anatomyRect = sections.anatomy.getBoundingClientRect();
  const after = clamp((viewportH - anatomyRect.bottom) / viewportH);
  const contactRect = sections.contact.getBoundingClientRect();
  const contact = clamp((viewportH * 0.75 - contactRect.top) / (viewportH * 0.6));
  scene?.setScroll({ hero, anatomy, after, contact });
  document.body.classList.toggle('in-anatomy', anatomy > 0.0 && anatomy < 1 && anatomyRect.top <= 0);
  document.body.classList.toggle('is-scrolled', scrollY > 40);

  const active = anatomy > 0.19 && anatomy < 0.9 ? STORY[Math.min(5, Math.floor(((anatomy - 0.19) / 0.71) * 6))] : null;
  setActiveLayer(active);
  sections.anatomy.style.setProperty('--a', anatomy.toFixed(4));

  // Horizontal projects
  if (projectsDistance > 0) {
    const p = progressThrough(sections.projects);
    projectsTrack.style.transform = `translate3d(${-p * projectsDistance}px, 0, 0)`;
    $('#projects-progress').style.transform = `scaleX(${p})`;
    const center = innerWidth / 2;
    let closest = 0, best = Infinity;
    projectCards.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      const offset = (r.left + r.width / 2 - center) / innerWidth; // -1..1
      if (Math.abs(offset) < best) { best = Math.abs(offset); closest = i; }
      card.style.setProperty('--offset', clamp(offset, -1.2, 1.2).toFixed(4));
      card.style.setProperty('--abs', Math.min(1.2, Math.abs(offset)).toFixed(4));
    });
    if (closest !== lastProjectIndex) { lastProjectIndex = closest; $('#projects-current').textContent = pad(closest + 1); }
  }
  // Experience rail
  const expRect = $('#timeline').getBoundingClientRect();
  $('#timeline-fill').style.transform = `scaleY(${clamp((viewportH * 0.6 - expRect.top) / expRect.height)})`;
}

let ticking = false;
function requestScroll() { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); } }
addEventListener('scroll', requestScroll, { passive: true });
addEventListener('resize', () => { layoutProjects(); requestScroll(); });

function onSceneFrame({ anchors, explode }) {
  $('#explode-readout').textContent = `EXPLODE ${String(Math.round(explode * 100)).padStart(3, '0')}%`;
  const show = explode > 0.55;
  anchors.forEach((anchor, i) => {
    const el = callouts[i];
    el.style.transform = `translate3d(${anchor.x.toFixed(1)}px, ${anchor.y.toFixed(1)}px, 0)`;
    el.classList.toggle('is-visible', show && anchor.visible);
  });
}

/* =========================================================
   Boot: loader + scene
   ========================================================= */
function webglAvailable() {
  try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
async function startScene() {
  const lowPower = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  if (lowPower || !webglAvailable()) throw new Error('webgl-unavailable');
  const { createCoreScene } = await import('./core-scene.js');
  return createCoreScene({
    canvas: $('#webgl'), onFrame: onSceneFrame, mobile: innerWidth < 800, reducedMotion: reducedMotion.matches,
    onFail: () => { scene = null; document.documentElement.classList.add('no-webgl'); },
  });
}

function runLoader(ready) {
  const countEl = $('#loader-count'), barEl = $('#loader-bar');
  let shown = 0, target = 8, done = false;
  const started = performance.now();
  return new Promise(resolve => {
    // Background tabs throttle requestAnimationFrame, so a timer guarantees the loader always lifts.
    ready.finally(() => { done = true; setTimeout(resolve, 1400); });
    (function frame(now) {
      const elapsed = now - started;
      target = done ? 100 : Math.min(92, 8 + elapsed / 30);
      shown += (target - shown) * (done ? 0.14 : 0.06);
      if (done && shown > 99.4) shown = 100;
      countEl.textContent = String(Math.floor(shown)).padStart(3, '0');
      barEl.style.transform = `scaleX(${shown / 100})`;
      if (shown >= 100 && elapsed > 900) { resolve(); return; }
      requestAnimationFrame(frame);
    })(started);
  });
}

async function boot() {
  setLanguage(getLanguage());
  splitLetters(); splitWords(); refreshRoles();
  layoutProjects();
  syncHash();

  const timeout = new Promise(resolve => setTimeout(resolve, 7000));
  const scenePromise = startScene().then(controller => { scene = controller; if (location.search.includes('debug')) window.__scene = controller; }).catch(() => { document.documentElement.classList.add('no-webgl'); });
  const fonts = document.fonts?.ready ?? Promise.resolve();
  const ready = Promise.race([Promise.all([scenePromise, fonts]), timeout]);
  if (reducedMotion.matches) await ready; else await runLoader(ready);

  document.body.classList.remove('is-loading');
  document.body.classList.add('is-ready');
  scene?.replayIntro();
  layoutProjects();
  onScroll();

  initReveals(); initCounters(); initCursor(); initMagnetic(); initTilt(); initSpotlight('.skill-card, .service-row');
  initClock($('#local-time'));
  initRoleCycle($('#role-cycle'), ['role.fullstack', 'role.backend', 'role.qa']);
  lenis = await initSmoothScroll();
  if (lenis) {
    if (location.search.includes('debug')) window.__lenis = lenis;
    lenis.on('scroll', requestScroll);
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || link.hash.length < 2 || link.hash.startsWith('#project=')) return;
      const target = document.querySelector(link.hash);
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.6 });
      history.replaceState(history.state, '', link.hash);
      if (target.tabIndex < 0 && target.id === 'main') target.focus({ preventScroll: true });
    });
  }
}

document.addEventListener('languagechange', () => {
  splitWords(); splitLetters(); refreshRoles();
  if (dialog.open) renderProject();
  layoutProjects(); requestScroll();
});
// Sections highlight the matching nav link.
const sectionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) navigation.querySelectorAll('a').forEach(a => { if (a.hash === `#${entry.target.id}`) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main > section[id]').forEach(section => sectionObserver.observe(section));

boot();
