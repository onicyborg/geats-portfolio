// Gaming laptop (Strix G16 style, no logos): assembles on load, scatters into its components while the hero
// scrolls away, and comes back together for the contact section.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const LIME = new THREE.Color('#c8ff4d');
const ICE = new THREE.Color('#7fe7ff');
const VIOLET = new THREE.Color('#8b7bff');
const BG = new THREE.Color('#05060a');

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const rand = (seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; })(20260517);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const W = 3.2, D = 2.2; // laptop footprint

/* ---------- materials ---------- */
function makeMaterials() {
  const std = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  return {
    alu: std(0x30333a, 0.55, 0.48),
    aluDark: std(0x1d2025, 0.5, 0.55),
    black: std(0x0d0e11, 0.2, 0.65),
    key: std(0xffffff, 0.15, 0.6),
    pcb: std(0x0f3a2b, 0.2, 0.55),
    pcbDark: std(0x0b2219, 0.2, 0.6),
    chip: std(0x111214, 0.35, 0.4),
    silver: std(0xb4b9c2, 0.9, 0.28),
    gold: std(0xc9a44a, 1, 0.3),
    copper: std(0xb36a3a, 1, 0.32),
    battery: std(0x15171c, 0.1, 0.85),
    bezel: std(0x06070a, 0.3, 0.3),
  };
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const redraw = () => { draw(canvas.getContext('2d'), width, height); texture.needsUpdate = true; };
  redraw();
  document.fonts?.ready.then(redraw);
  return texture;
}
const mono = (size, weight = 500) => `${weight} ${size}px "Geist Mono", ui-monospace, monospace`;

function labelPlane(lines, w, d, accent = '#c8ff4d') {
  const texture = canvasTexture(512, Math.round(512 * d / w), (ctx, cw, ch) => {
    ctx.fillStyle = '#16181d'; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, 10, ch);
    ctx.textBaseline = 'middle';
    lines.forEach((line, i) => { ctx.fillStyle = i ? '#8b919c' : '#e8ebef'; ctx.font = mono(i ? ch * 0.2 : ch * 0.26, i ? 400 : 600); ctx.fillText(line, 34, ch * (0.36 + i * 0.32)); });
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7, metalness: 0.1 }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

// The screen shows a code editor with a NestJS controller and a passing test run.
function drawScreen(ctx, w, h) {
  ctx.fillStyle = '#0c0f14'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#12161d'; ctx.fillRect(0, 0, w, 44);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(26 + i * 22, 22, 7, 0, Math.PI * 2); ctx.fill(); });
  ctx.globalAlpha = 1;
  ctx.font = mono(17); ctx.fillStyle = '#8b919c'; ctx.textBaseline = 'middle';
  ctx.fillText('projects.controller.ts — papanclip', w / 2 - 170, 22);
  // sidebar
  ctx.fillStyle = '#0f1218'; ctx.fillRect(0, 44, 190, h - 44);
  const tree = [['▾ src', '#d5d9df'], ['  ▸ auth', '#8b919c'], ['  ▾ projects', '#d5d9df'], ['    dto', '#8b919c'], ['    controller.ts', '#c8ff4d'], ['    service.ts', '#8b919c'], ['    service.spec.ts', '#8b919c'], ['  ▸ prisma', '#8b919c'], ['  ▸ realtime', '#8b919c'], ['  app.module.ts', '#8b919c']];
  ctx.font = mono(16, 400);
  tree.forEach(([t, c], i) => { if (c === '#c8ff4d') { ctx.fillStyle = 'rgba(200,255,77,.08)'; ctx.fillRect(0, 70 + i * 30 - 14, 190, 28); } ctx.fillStyle = c; ctx.fillText(t, 16, 70 + i * 30); });
  // code
  const K = '#c792ea', S = '#c8ff4d', T = '#7fe7ff', Dc = '#f5a524', P = '#d5d9df', C = '#5d6370', F = '#82aaff';
  const code = [
    [['import', K], [' { Controller, Get, Param, UseGuards } ', P], ['from', K], [" '@nestjs/common'", S], [';', P]],
    [['import', K], [' { ProjectsService } ', P], ['from', K], [" './projects.service'", S], [';', P]],
    [],
    [['@Controller', Dc], ['(', P], ["'projects'", S], [')', P]],
    [['@UseGuards', Dc], ['(JwtAuthGuard, RbacGuard)', P]],
    [['export class', K], [' ProjectsController', T], [' {', P]],
    [['  constructor', K], ['(', P], ['private readonly', K], [' service: ', P], ['ProjectsService', T], [') {}', P]],
    [],
    [['  @Get', Dc], ["(':id')", S]],
    [['  async', K], [' findOne', F], ['(', P], ['@Param', Dc], ["('id')", S], [' id: ', P], ['string', T], [') {', P]],
    [['    // tenant-aware lookup, indexed on (workspaceId, id)', C]],
    [['    return', K], [' this', K], ['.service.', P], ['findOne', F], ['(id);', P]],
    [['  }', P]],
    [['}', P]],
  ];
  ctx.font = mono(19, 400);
  code.forEach((tokens, i) => {
    const y = 76 + i * 29;
    ctx.fillStyle = '#3d424c'; ctx.fillText(String(i + 1).padStart(2, ' '), 210, y);
    let x = 252;
    tokens.forEach(([text, color]) => { ctx.fillStyle = color; ctx.fillText(text, x, y); x += ctx.measureText(text).width; });
  });
  ctx.fillStyle = '#c8ff4d'; ctx.fillRect(252 + ctx.measureText('    return this.service.findOne(id);').width + 4, 76 + 11 * 29 - 11, 10, 22);
  // terminal
  const ty = h - 150;
  ctx.fillStyle = '#080a0e'; ctx.fillRect(190, ty, w - 190, 150);
  ctx.fillStyle = '#1c2028'; ctx.fillRect(190, ty, w - 190, 1);
  ctx.font = mono(16, 400);
  [['$ npm run test', '#d5d9df'], ['PASS  src/projects/projects.service.spec.ts', '#7fe7ff'], ['PASS  src/auth/rbac.guard.spec.ts', '#7fe7ff'], ['Tests: 128 passed, 128 total  ✓', '#c8ff4d']]
    .forEach(([t, c], i) => { ctx.fillStyle = c; ctx.fillText(t, 210, ty + 26 + i * 30); });
}

/* ---------- component groups ---------- */
// Where a component drifts to: a point around the laptop's centre plus the extra tumble it picks up.
const S = (x, y, z, rx, ry, rz) => ({ position: V(x, y, z), turn: V(rx, ry, rz), phase: rand() * 6.28 });

class Layer {
  constructor(id, assembled, exploded) {
    this.id = id;
    this.group = new THREE.Group();
    this.a = assembled; this.e = exploded;
    this.ra = new THREE.Euler(); this.re = new THREE.Euler();
    this.parts = [];
    this.tickers = [];
    this.scatter = null; // whole-group scatter, for groups that travel as one piece
  }
  part(object, a, e, extra = {}) {
    object.position.copy(a);
    (extra.parent ?? this.group).add(object);
    this.parts.push({ object, a: a.clone(), e: e.clone(), ra: extra.ra ?? object.rotation.clone(), re: extra.re ?? object.rotation.clone(), delay: extra.delay ?? 0, scatter: extra.s ?? null });
    return object;
  }
  apply(k) {
    this.parts.forEach(p => {
      const t = easeInOut(clamp((k - p.delay) / (1 - p.delay)));
      p.object.position.lerpVectors(p.a, p.e, t);
      p.object.rotation.set(lerp(p.ra.x, p.re.x, t), lerp(p.ra.y, p.re.y, t), lerp(p.ra.z, p.re.z, t));
    });
  }
}
const mesh = (geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); return m; };
const flat = object => { object.rotation.x = -Math.PI / 2; return object; };
const box = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h / 2 - 1e-4));

function cable(from, to, material, radius = 0.008) {
  const dir = to.clone().sub(from);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), 6), material);
  m.position.copy(from).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  return m;
}

// Gaming laptop in the style of a 16" Strix-class machine: thick gunmetal chassis, rear exhaust bumper,
// wraparound RGB light bar, full keyboard with numpad and highlighted WASD, two fans and a CPU + GPU board.
// No manufacturer logos or names are drawn.
const CASE_H = 0.1, DECK_H = 0.045, FLOOR = CASE_H, INNER = 0.025; // internals sit inside the case

// One slowly cycling hue shared by the light bar and the keyboard backlight.
const rgb = { phase: 0, color: new THREE.Color() };
const tickRgb = dt => { rgb.phase = (rgb.phase + dt * 0.035) % 1; rgb.color.setHSL(rgb.phase, 0.85, 0.55); };

function slats(group, material, count, { x0, x1, y, z, w, h, d, axis = 'x' }) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const p = lerp(x0, x1, t);
    group.add(axis === 'x' ? mesh(new THREE.BoxGeometry(w, h, d), material, p, y, z) : mesh(new THREE.BoxGeometry(w, h, d), material, z, y, p));
  }
}

function buildQuality(m) { // chassis: bottom case, rear exhaust bumper, light bar, feet
  const L = new Layer('quality', V(0, 0, 0), V(0, -1.6, 0.08));
  L.scatter = S(-3.3, -1.5, -1.6, 0.55, 0.5, -0.3);
  L.group.add(mesh(box(W, CASE_H, D, 0.04), m.alu, 0, CASE_H / 2, 0));
  // Rear bumper with large exhaust grilles behind the hinge.
  L.group.add(mesh(box(2.7, 0.085, 0.16, 0.02), m.aluDark, 0, 0.05, -D / 2 - 0.07));
  slats(L.group, m.black, 26, { x0: -1.25, x1: -0.18, y: 0.05, z: -D / 2 - 0.152, w: 0.018, h: 0.06, d: 0.01 });
  slats(L.group, m.black, 26, { x0: 0.18, x1: 1.25, y: 0.05, z: -D / 2 - 0.152, w: 0.018, h: 0.06, d: 0.01 });
  // Side intake vents near the back.
  [-1, 1].forEach(side => slats(L.group, m.black, 12, { x0: -0.95, x1: -0.35, y: 0.055, z: side * (W / 2 + 0.002), w: 0.01, h: 0.045, d: 0.022, axis: 'z' }));
  // Wraparound light bar along the front edge and front corners.
  const bar = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  L.group.add(mesh(new THREE.BoxGeometry(W - 0.16, 0.014, 0.012), bar, 0, 0.026, D / 2 + 0.002));
  [-1, 1].forEach(side => L.group.add(mesh(new THREE.BoxGeometry(0.012, 0.014, 0.5), bar, side * (W / 2 + 0.002), 0.026, D / 2 - 0.3)));
  // Rubber feet: long strips front and back.
  L.group.add(mesh(box(2.6, 0.02, 0.06, 0.01), m.black, 0, -0.008, D / 2 - 0.16));
  L.group.add(mesh(box(2.6, 0.02, 0.06, 0.01), m.black, 0, -0.008, -D / 2 + 0.14));
  L.tickers.push((time, dt) => { tickRgb(dt); bar.color.copy(rgb.color).multiplyScalar(0.75); });
  return L;
}

function makeFan(m, L) {
  const fan = new THREE.Group();
  fan.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 40, 1, true), m.black, 0, 0.03, 0));
  fan.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.006, 40), m.aluDark, 0, 0.003, 0));
  const rotor = new THREE.Group();
  rotor.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.045, 20), m.black, 0, 0, 0));
  for (let i = 0; i < 13; i++) {
    const blade = mesh(new THREE.BoxGeometry(0.17, 0.035, 0.01), m.aluDark, 0.16, 0, 0);
    blade.rotation.x = 0.5;
    const holder = new THREE.Group(); holder.rotation.y = (i / 13) * Math.PI * 2;
    holder.add(blade); rotor.add(holder);
  }
  rotor.position.y = 0.032;
  fan.add(rotor);
  L.tickers.push((time, dt, ex) => { rotor.rotation.y += dt * (1.5 + ex * 5); });
  return fan;
}

function buildInfra(m) { // battery + two fans
  const L = new Layer('infra', V(0, INNER, 0), V(0, -0.9, 0.14));
  const battery = new THREE.Group();
  battery.add(mesh(box(2.6, 0.045, 0.82, 0.015), m.battery, 0, 0.0225, 0));
  for (let i = -1; i <= 1; i++) battery.add(mesh(new THREE.BoxGeometry(0.005, 0.046, 0.76), m.black, i * 0.87, 0.023, 0));
  const label = labelPlane(['LI-ION POLYMER', '15.48V · 90Wh'], 1.1, 0.26);
  label.position.set(-0.55, 0.0462, 0.05);
  battery.add(label);
  L.part(battery, V(0, 0, 0.6), V(0, 0, 0.76), { s: S(0.9, -2.5, 0.8, 0.7, -0.5, 0.25) });
  L.part(makeFan(m, L), V(-1.18, 0.004, -0.66), V(-1.55, 0.32, -0.75), { s: S(-5.3, 0.3, 0.6, 1.0, 0.2, 0.6) });
  L.part(makeFan(m, L), V(1.18, 0.004, -0.66), V(1.55, 0.32, -0.75), { s: S(5.2, 2.3, 0.2, 0.9, -0.4, -0.5) });
  return L;
}

function buildBackend(m) { // logic board with CPU, GPU and VRAM, plus the shared heat pipes
  const L = new Layer('backend', V(0, INNER, 0), V(0, -0.25, 0));
  const board = new THREE.Group();
  board.add(mesh(box(1.8, 0.018, 0.95, 0.006), m.pcb, 0, 0.009, 0));
  [[-0.72, 0.16, 0.12, 0.3], [0.62, 0.12, 0.14, 0.32], [-0.3, 0.1, 0.1, 0.36], [0.76, 0.1, 0.16, -0.36]]
    .forEach(([x, w, d, z]) => board.add(mesh(box(w, 0.012, d, 0.004), m.chip, x, 0.024, z)));
  for (let i = 0; i < 10; i++) board.add(mesh(new THREE.BoxGeometry(0.03, 0.01, 0.015), m.gold, -0.75 + i * 0.165, 0.022, 0.44));
  L.part(board, V(0, 0, -0.56), V(0, 0, -0.56), { s: S(-0.7, 2.5, -0.4, 0.95, 0.35, 0.2) });
  const chip = (label, accent, x, vram) => {
    const g = new THREE.Group();
    g.add(mesh(box(0.34, 0.012, 0.34, 0.004), m.pcbDark, 0, 0.006, 0));
    g.add(mesh(box(0.22, 0.014, 0.22, 0.004), m.chip, 0, 0.019, 0));
    const tag = labelPlane([label], 0.2, 0.06, accent);
    tag.position.set(0, 0.0265, 0.065); g.add(tag);
    if (vram) [[-0.25, -0.1], [-0.25, 0.1], [0.25, -0.1], [0.25, 0.1]].forEach(([dx, dz]) => g.add(mesh(box(0.1, 0.01, 0.1, 0.003), m.chip, dx, 0.005, dz)));
    return g;
  };
  L.part(chip('13th Gen HX', '#7fe7ff', -0.42, false), V(-0.42, 0.018, -0.78), V(-0.42, 0.32, -0.78), { delay: 0.05, s: S(-1.5, 0.35, 2.4, 0.9, 0.5, -0.4) });
  L.part(chip('RTX 4050', '#c8ff4d', 0.3, true), V(0.3, 0.018, -0.78), V(0.3, 0.32, -0.78), { delay: 0.08, s: S(1.0, -0.5, 2.6, 0.8, -0.6, 0.35) });
  const cooler = new THREE.Group();
  cooler.add(mesh(box(0.3, 0.02, 0.3, 0.006), m.copper, -0.42, 0, 0));
  cooler.add(mesh(box(0.3, 0.02, 0.3, 0.006), m.copper, 0.3, 0, 0));
  [-0.09, 0, 0.09].forEach(z => {
    const pipe = mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.5, 10), m.copper, 0, 0.02, z);
    pipe.rotation.z = Math.PI / 2;
    cooler.add(pipe);
  });
  [-1, 1].forEach(side => slats(cooler, m.copper, 14, { x0: side * 0.95, x1: side * 1.42, y: 0.03, z: -0.27, w: 0.008, h: 0.06, d: 0.12 }));
  L.part(cooler, V(0, 0.045, -0.78), V(0, 0.62, -0.78), { delay: 0.1, s: S(1.9, 3.0, -1.6, 0.5, 0.3, -0.35) });
  return L;
}

function buildData(m) { // two SO-DIMM sticks + M.2 SSD
  const L = new Layer('data', V(0, INNER + 0.02, 0), V(0, 0.45, 0.12));
  const ram = (z, i) => {
    const stick = new THREE.Group();
    stick.add(mesh(box(0.95, 0.012, 0.18, 0.004), m.pcb, 0, 0, 0));
    for (let c = 0; c < 4; c++) stick.add(mesh(box(0.16, 0.01, 0.1, 0.003), m.chip, -0.33 + c * 0.22, 0.011, -0.01));
    stick.add(mesh(new THREE.BoxGeometry(0.9, 0.004, 0.025), m.gold, 0, 0.004, 0.08));
    const label = labelPlane(['DDR5 8GB', '4800 MT/s'], 0.34, 0.08, '#7fe7ff');
    label.position.set(0.24, 0.0175, 0.04); label.scale.setScalar(0.85);
    stick.add(label);
    L.part(stick, V(-0.05, 0, z), V(-0.05 + i * 0.12, 0.12 + i * 0.32, z + 0.08 + i * 0.1), { delay: i * 0.08, s: i ? S(4.3, -2.2, 1.0, 0.9, 0.7, 0.4) : S(-3.9, 2.8, 0.8, 0.8, -0.6, 0.5) });
  };
  ram(-0.42, 0); ram(-0.2, 1);
  const ssd = new THREE.Group();
  ssd.add(mesh(box(0.66, 0.01, 0.17, 0.003), m.pcbDark, 0, 0, 0));
  [[-0.2, 0.14], [0.02, 0.18], [0.23, 0.18]].forEach(([x, w]) => ssd.add(mesh(box(w, 0.01, 0.12, 0.003), m.chip, x, 0.01, 0)));
  ssd.add(mesh(new THREE.BoxGeometry(0.03, 0.004, 0.14), m.gold, -0.32, 0.004, 0));
  const ssdLabel = labelPlane(['NVMe 512GB'], 0.34, 0.09, '#8b7bff');
  ssdLabel.position.set(0.12, 0.0165, 0);
  ssd.add(ssdLabel);
  ssd.rotation.y = Math.PI / 2;
  L.part(ssd, V(0.72, 0, -0.36), V(0.95, 0.24, -0.25), { delay: 0.05, s: S(2.6, -2.9, 1.4, 0.9, 0.4, -0.5) });
  return L;
}

function buildRealtime(m) { // Wi-Fi card + antenna leads to the hinge
  const L = new Layer('realtime', V(0, INNER + 0.02, 0), V(0, 1.0, -0.2));
  const card = new THREE.Group();
  card.add(mesh(box(0.22, 0.01, 0.26, 0.003), m.pcbDark, 0, 0, 0));
  card.add(mesh(box(0.17, 0.012, 0.17, 0.003), m.silver, 0, 0.011, -0.02));
  card.add(mesh(new THREE.BoxGeometry(0.17, 0.004, 0.03), m.gold, 0, 0.004, 0.12));
  [-0.05, 0.05].forEach(x => card.add(mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 12), m.gold, x, 0.02, -0.1)));
  L.part(card, V(-0.72, 0, -0.3), V(-0.8, 0.2, -0.3), { re: new THREE.Euler(0.15, 0.4, 0), s: S(-1.9, -2.7, 1.7, 0.8, 0.6, 0.5) });
  // The antenna leads only make sense while the card sits in the laptop.
  L.cables = [cable(V(-0.77, 0.02, -0.41), V(-1.45, 0.05, -1.04), m.black), cable(V(-0.67, 0.02, -0.41), V(1.45, 0.05, -1.04), m.black, 0.006)];
  L.group.add(...L.cables);
  return L;
}

// Horizontal hue gradient that shows through the gaps between keycaps.
function backlightTexture() {
  const texture = canvasTexture(256, 4, (ctx, w, h) => {
    for (let x = 0; x < w; x++) { ctx.fillStyle = `hsl(${(x / w) * 360}, 85%, 55%)`; ctx.fillRect(x, 0, 1, h); }
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function buildDeck(m) { // top case, keyboard with numpad, trackpad (unlabelled)
  const L = new Layer('deck', V(0, FLOOR + DECK_H / 2 + 0.002, 0), V(0, 1.65, 0.35));
  const top = DECK_H / 2;
  L.scatter = S(3.4, 1.35, -1.4, 0.75, -0.45, 0.3);
  L.group.add(mesh(box(W, DECK_H, D, 0.035), m.alu, 0, 0, 0));
  const glow = backlightTexture();
  const well = new THREE.MeshBasicMaterial({ map: glow, color: 0x555555, toneMapped: false });
  const wellBase = well.color.clone();
  L.group.add(flat(mesh(new THREE.PlaneGeometry(3.0, 1.06), well, 0, top + 0.0008, -0.44)));

  // Layout in key units: main block is 15u wide, a 0.5u gap, then a 4u numpad.
  const u = 0.152, x0 = -1.49, zTop = -0.93, pitch = 0.152;
  const keys = [];
  const add = (x, z, w, d = 1, accent = false) => keys.push({ x: x0 + x * u + (w * u) / 2, z: zTop + z * pitch + (d * pitch) / 2, w: w * u - 0.026, d: d * pitch - 0.026, accent, lift: 0.18 + rand() * 0.3, delay: rand() * 0.25, fly: V((rand() - 0.5) * 7, 0.4 + rand() * 3.4, (rand() - 0.5) * 5), spin: V((rand() - 0.5) * 7, (rand() - 0.5) * 7, (rand() - 0.5) * 7) });
  const row = (z, widths, start = 0, d = 1) => { let x = start; widths.forEach(w => { add(x, z, w, d); x += w; }); };
  row(0, Array(18).fill(19.5 / 18), 0, 0.62);                                   // function row
  row(0.7, [...Array(13).fill(1), 2]);                                          // numbers + backspace
  row(1.7, [1.5, ...Array(12).fill(1), 1.5]);                                   // tab row
  row(2.7, [1.75, ...Array(11).fill(1), 2.25]);                                 // caps row
  row(3.7, [2.25, ...Array(10).fill(1), 2.75]);                                 // shift row
  row(4.7, [1, 1, 1, 1.25, 5.25, 1.25, 1.25]);                                  // space row
  add(12, 4.7, 1); add(13, 4.7, 1, 0.5); add(13, 5.2, 1, 0.5); add(14, 4.7, 1); // arrows
  const n = 15.5;                                                               // numpad
  [0.7, 1.7, 2.7, 3.7].forEach((z, r) => [0, 1, 2].forEach(c => add(n + c, z, 1)));
  add(n + 3, 0.7, 1); add(n + 3, 1.7, 1, 2); add(n + 3, 3.7, 1, 2); add(n, 4.7, 2); add(n + 2, 4.7, 1);
  // WASD: W is the 3rd key of the tab row, A/S/D the 2nd-4th keys of the caps row.
  const wasd = [[1.7, 2], [2.7, 1.75], [2.7, 2.75], [2.7, 3.75]].map(([z, x]) => [zTop + z * pitch + pitch / 2, x0 + x * u + u / 2]);
  keys.forEach(key => { key.accent = wasd.some(([z, x]) => Math.abs(key.z - z) < 0.01 && Math.abs(key.x - x) < 0.01); });

  const geometry = new RoundedBoxGeometry(1, 0.026, 1, 2, 0.008);
  const instanced = new THREE.InstancedMesh(geometry, m.key, keys.length);
  const dark = new THREE.Color(0x121418), clear = new THREE.Color(0x5b6170);
  keys.forEach((key, i) => instanced.setColorAt(i, key.accent ? clear : dark));
  instanced.frustumCulled = false; // flying keys leave the geometry's original bounds
  L.group.add(instanced);
  // Large trackpad centred under the main block.
  L.group.add(mesh(box(1.3, 0.006, 0.66, 0.004), m.aluDark, x0 + 7.5 * u, top + 0.002, 0.58));

  const matrix = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), euler = new THREE.Euler(), scale = new THREE.Vector3();
  let lastK = -1;
  L.setKeys = (k, scatter = 0) => {
    if (Math.abs(k + scatter * 2 - lastK) < 1e-4) return;
    lastK = k + scatter * 2;
    keys.forEach((key, i) => {
      const t = easeInOut(clamp((k - key.delay) / (1 - key.delay)));
      pos.set(key.x, top + 0.014 + key.lift * t, key.z).addScaledVector(key.fly, scatter);
      quat.setFromEuler(euler.set(key.spin.x * scatter, key.spin.y * scatter, key.spin.z * scatter)); scale.set(key.w, 1, key.d);
      matrix.compose(pos, quat, scale); instanced.setMatrixAt(i, matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
  };
  L.setKeys(0);
  // Full glow only shows through the key gaps; once the keys lift, the bare well dims so it is not glaring.
  L.tickers.push((time, dt, ex) => { glow.offset.x = -rgb.phase; well.color.copy(wellBase).multiplyScalar(lerp(1, 0.35, clamp(ex * 1.5))); });
  return L;
}

// Lid back: brushed gunmetal with a diagonal slash pattern across one corner.
function lidTexture() {
  return canvasTexture(1024, 680, (ctx, w, h) => {
    ctx.fillStyle = '#2b2e35'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) { ctx.fillStyle = `rgba(255,255,255,${0.012 + (y % 9 === 0 ? 0.01 : 0)})`; ctx.fillRect(0, y, w, 1); }
    ctx.save();
    ctx.beginPath(); ctx.moveTo(w * 0.52, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h * 0.62); ctx.closePath(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 3;
    for (let i = -h; i < w; i += 16) { ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(200,255,77,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(w * 0.52, 0); ctx.lineTo(w, h * 0.62); ctx.stroke();
  });
}

function buildInterface(m) { // lid: 16:10 display panel + back cover
  const L = new Layer('interface', V(0, FLOOR + DECK_H + 0.02, -1.06), V(0, 0.78, -1.55));
  L.ra.set(-0.3, 0, 0); L.re.set(-0.12, 0, 0);
  [-1, 1].forEach(side => {
    const hinge = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 16), m.aluDark, side * 0.95, 0, 0);
    hinge.rotation.z = Math.PI / 2;
    L.group.add(hinge);
  });
  const back = new THREE.Group();
  back.add(mesh(box(W, 2.1, 0.04, 0.03), m.alu, 0, 1.05, -0.02));
  const skin = mesh(new THREE.PlaneGeometry(W - 0.06, 2.04), new THREE.MeshStandardMaterial({ map: lidTexture(), metalness: 0.55, roughness: 0.5 }), 0, 1.05, -0.0405);
  skin.rotation.y = Math.PI;
  back.add(skin);
  L.part(back, V(0, 0, 0), V(0, 0, -0.4), { s: S(-3.3, 1.35, -2.2, -0.25, 2.5, 0.25) });
  const display = new THREE.Group();
  display.add(mesh(box(W - 0.02, 2.08, 0.014, 0.006), m.bezel, 0, 1.05, 0.007));
  const screenTexture = canvasTexture(1024, 640, drawScreen);
  display.add(mesh(new THREE.PlaneGeometry(3.06, 1.9), new THREE.MeshBasicMaterial({ map: screenTexture, color: 0xb8bdc6, toneMapped: false }), 0, 1.06, 0.0145));
  const lens = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 12), m.chip, 0, 2.05, 0.0145);
  lens.rotation.x = Math.PI / 2;
  display.add(lens);
  L.part(display, V(0, 0, 0), V(0, 0.04, 0.5), { s: S(3.7, -1.75, -0.6, -0.35, -0.55, -0.22) });
  return L;
}

/* ---------- atmosphere ---------- */
function makeStars(count, pixelRatio) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3), scales = new Float32Array(count), phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = 10 + Math.pow(rand(), 0.6) * 34, theta = rand() * Math.PI * 2, phi = Math.acos(2 * rand() - 1);
    positions.set([r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.7, r * Math.sin(phi) * Math.sin(theta)], i * 3);
    scales[i] = 0.4 + rand() * 1.4; phases[i] = rand() * 6.28;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixel: { value: pixelRatio } },
    vertexShader: `attribute float aScale; attribute float aPhase; uniform float uTime; uniform float uPixel; varying float vAlpha;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float tw = 0.55 + 0.45 * sin(uTime * 1.2 + aPhase); gl_PointSize = aScale * uPixel * (2.0 + tw) * (20.0 / -mv.z); vAlpha = tw; }`,
    fragmentShader: `varying float vAlpha; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.85, 0.9, 1.0), smoothstep(0.5, 0.0, d) * vAlpha * 0.5); }`,
  });
  return new THREE.Points(geometry, material);
}

function makeFloor() {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, extensions: { derivatives: true },
    uniforms: { uColor: { value: ICE.clone() }, uOpacity: { value: 0.5 } },
    vertexShader: `varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec3 vWorld;
      void main(){ vec2 p = vWorld.xz * 1.1; vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p); float line = 1.0 - min(min(g.x, g.y), 1.0);
        float fade = smoothstep(13.0, 1.0, length(vWorld.xz)); gl_FragColor = vec4(uColor, line * 0.2 * fade * uOpacity); }`,
  });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), material);
  floorMesh.rotation.x = -Math.PI / 2;
  return floorMesh;
}

/* ---------- main factory ---------- */
export async function createCoreScene({ canvas, onFail, mobile = false, reducedMotion = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance' });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  scene.background = BG;
  scene.fog = new THREE.FogExp2(BG, 0.03);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environment = envTexture;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

  const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(VIOLET, 0.6); rim.position.set(-5, 2, -4); scene.add(rim);
  const fill = new THREE.DirectionalLight(LIME, 0.18); fill.position.set(4, -1, 3); scene.add(fill);

  const m = makeMaterials();
  const root = new THREE.Group();   // page placement + scale
  const core = new THREE.Group();   // rotation
  const model = new THREE.Group();  // laptop, recentred on its visual middle
  model.position.set(0, -0.85, 0.25);
  core.add(model); root.add(core); scene.add(root);

  const layers = [buildQuality(m), buildInfra(m), buildBackend(m), buildData(m), buildRealtime(m), buildInterface(m)];
  const deck = buildDeck(m);
  [...layers, deck].forEach(layer => {
    layer.group.position.copy(layer.a);
    layer.group.rotation.copy(layer.ra);
    model.add(layer.group);
  });
  const pieces = [...layers, deck].flatMap(layer => [
    ...(layer.scatter ? [{ object: layer.group, scatter: layer.scatter, parent: null }] : []),
    ...layer.parts.filter(p => p.scatter).map(p => ({ object: p.object, scatter: p.scatter, parent: layer.group })),
  ]);

  const stars = makeStars(mobile ? 240 : 520, pixelRatio);
  scene.add(stars);
  const floor = makeFloor();
  floor.position.y = -2.7;
  scene.add(floor);

  const scroll = { hero: 0, after: 0, contact: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const view = { away: 0, explode: 0, scatter: 0, dist: 10.6, azimuth: 0.62, elevation: 0.3, intro: reducedMotion ? 1 : 0 };
  const rootTarget = new THREE.Vector3();
  let skip = 0, width = 1, height = 1, isMobile = mobile, running = true, frame = 0, last = performance.now(), time = 0, disposed = false;

  function resize() {
    width = window.innerWidth; height = document.documentElement.clientHeight || window.innerHeight;
    isMobile = width < 800;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  const onPointer = event => { pointer.x = (event.clientX / width) * 2 - 1; pointer.y = (event.clientY / height) * 2 - 1; };
  window.addEventListener('pointermove', onPointer, { passive: true });
  const onVisibility = () => { running = !document.hidden; if (running) { last = performance.now(); loop(); } };
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); dispose(); onFail?.(); });

  const tmp = new THREE.Vector3(), center = V(0, 0.85, -0.25); // laptop centre in model space

  function computeTargets() {
    const h = scroll.hero, whole = 1 - scroll.contact;
    const explode = smooth(0.02, 0.4, h) * whole;
    const scatter = reducedMotion ? 0 : smooth(0.12, 0.95, h) * whole;
    const away = smooth(0, 0.6, scroll.after) * whole; // clear the stage before the About text settles

    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * view.dist;
    const halfW = halfH * camera.aspect;
    // The laptop starts beside the headline and drifts to the middle as it comes apart.
    const centred = smooth(0, 0.6, h);
    rootTarget.set(isMobile ? 0 : halfW * lerp(0.4, 0, centred), isMobile ? halfH * lerp(0.42, 0, centred) : -0.05, 0);
    rootTarget.lerp(tmp.set(isMobile ? 0 : halfW * 0.5, isMobile ? -halfH * 0.3 : -0.2, isMobile ? -2 : -1.5), scroll.contact);

    const dist = lerp(10.6, 13, explode) * (isMobile ? 1.55 : 1);
    const azimuth = lerp(0.62, 0.12, smooth(0, 0.9, h) * whole) + pointer.sx * 0.12;
    const elevation = lerp(0.3, 0.2, scatter) - pointer.sy * 0.05;
    return { explode, scatter, dist, azimuth, elevation, away };
  }

  // Moves each component from its place in the laptop towards its own spot around the screen.
  function scatterPieces(amount) {
    if (amount <= 0) return;
    const reach = 1 + view.away * 2.2, sx = isMobile ? 0.42 : 1, sy = isMobile ? 1.5 : 1;
    pieces.forEach(({ object, scatter: { position, turn, phase }, parent }) => {
      const drift = Math.sin(time * 0.5 + phase);
      tmp.set(position.x * sx, position.y * sy + drift * 0.12, position.z).multiplyScalar(reach).add(center);
      if (parent) tmp.sub(parent.position);
      object.position.lerp(tmp, amount);
      object.rotation.x += (turn.x + drift * 0.1) * amount;
      object.rotation.y += (turn.y + Math.cos(time * 0.4 + phase) * 0.14) * amount;
      object.rotation.z += turn.z * amount;
    });
  }

  function update(dt) {
    time += dt;
    pointer.sx = damp(pointer.sx, pointer.x, 3, dt);
    pointer.sy = damp(pointer.sy, pointer.y, 3, dt);
    if (view.intro < 1) view.intro = Math.min(1, view.intro + dt / 2.2);
    const intro = easeInOut(view.intro);
    const target = computeTargets();
    view.explode = damp(view.explode, target.explode, 5, dt);
    view.dist = damp(view.dist, target.dist, 3.2, dt);
    view.azimuth = damp(view.azimuth, target.azimuth, 3, dt);
    view.elevation = damp(view.elevation, target.elevation, 3, dt);
    view.scatter = damp(view.scatter, target.scatter, 5, dt);
    view.away = damp(view.away, target.away, 6, dt);
    const ex = clamp(view.explode + (1 - intro), 0, 1);
    const scatter = Math.max(view.scatter, 1 - intro); // on load the parts fly in from their scattered spots

    root.position.x = damp(root.position.x, rootTarget.x, 3.2, dt);
    root.position.y = damp(root.position.y, rootTarget.y, 3.2, dt);
    root.position.z = damp(root.position.z, rootTarget.z, 2.6, dt);
    root.scale.setScalar((isMobile ? 0.78 : 1) * lerp(0.7, 1, intro) * lerp(1, 0.85, view.away));
    root.visible = view.away < 0.92;
    const sway = reducedMotion ? 0 : Math.sin(time * 0.3) * 0.08 * (1 - clamp(view.explode * 2));
    core.rotation.y = sway + pointer.sx * 0.1 + (1 - intro) * 0.9;
    core.rotation.x = damp(core.rotation.x, pointer.sy * 0.05, 3, dt);

    [...layers, deck].forEach((layer, i) => {
      const k = easeInOut(clamp(ex * 1.1 - i * 0.02));
      layer.group.position.lerpVectors(layer.a, layer.e, k * 0.45);
      layer.group.rotation.set(lerp(layer.ra.x, layer.re.x, k), 0, 0);
      layer.apply(k);
      if (layer.setKeys) layer.setKeys(clamp(k * 1.1 - 0.1), scatter);
      layer.cables?.forEach(lead => lead.scale.setScalar(Math.max(0.001, 1 - ex * 4)));
      layer.tickers.forEach(fn => fn(time, reducedMotion ? 0 : dt, view.explode));
    });
    scatterPieces(scatter);

    stars.rotation.y = time * 0.008 + pointer.sx * 0.04;
    stars.material.uniforms.uTime.value = time;
    floor.material.uniforms.uOpacity.value = 0.5 * (1 - view.away * 0.7);
    floor.position.x = root.position.x;

    const lookAt = tmp.set(0, 0, 0);
    camera.position.set(
      Math.sin(view.azimuth) * Math.cos(view.elevation) * view.dist,
      lookAt.y + Math.sin(view.elevation) * view.dist,
      Math.cos(view.azimuth) * Math.cos(view.elevation) * view.dist,
    );
    camera.lookAt(lookAt);
    camera.updateMatrixWorld();
  }

  // Lower the pixel ratio when sustained frame times are slow.
  let slowFrames = 0, sampled = 0, currentRatio = pixelRatio;
  function adaptQuality(dt) {
    if (document.hidden || currentRatio <= 1) return;
    sampled++; if (dt > 1 / 40) slowFrames++;
    if (sampled < 90) return;
    if (slowFrames / sampled > 0.5) { currentRatio = Math.max(1, currentRatio - 0.25); renderer.setPixelRatio(currentRatio); resize(); }
    sampled = 0; slowFrames = 0;
  }

  function loop() {
    if (!running || disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    adaptQuality(dt);
    update(dt);
    // While the laptop is hidden only the starfield moves, so a third of the frames is enough.
    if (root.visible || (skip = (skip + 1) % 3) === 0) renderer.render(scene, camera);
    frame = requestAnimationFrame(loop);
  }

  update(0.016);
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  loop();

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointer);
    document.removeEventListener('visibilitychange', onVisibility);
    scene.traverse(object => {
      object.geometry?.dispose();
      const material = object.material;
      (Array.isArray(material) ? material : material ? [material] : []).forEach(mat => { mat.map?.dispose(); mat.dispose(); });
    });
    envTexture.dispose(); pmrem.dispose(); renderer.dispose();
  }

  return {
    setScroll(next) { Object.assign(scroll, next); },
    replayIntro() { if (!reducedMotion) view.intro = 0; },
    // Debug helper: advances and renders frames synchronously.
    bench(frames = 30) {
      const start = performance.now();
      for (let i = 0; i < frames; i++) { update(1 / 60); renderer.render(scene, camera); }
      return (performance.now() - start) / frames;
    },
    dispose,
  };
}
