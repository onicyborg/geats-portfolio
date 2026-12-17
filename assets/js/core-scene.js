// "System Core": a six-layer machine that assembles on load and explodes on scroll.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const LAYER_IDS = ['infra', 'data', 'backend', 'realtime', 'interface', 'quality']; // bottom to top
export const STORY = ['interface', 'realtime', 'backend', 'data', 'infra', 'quality']; // narrative order

const LIME = new THREE.Color('#c8ff4d');
const VIOLET = new THREE.Color('#8b7bff');
const ICE = new THREE.Color('#7fe7ff');
const BG = new THREE.Color('#05060a');
const LAYER_COLOR = { infra: ICE, data: VIOLET, backend: LIME, realtime: ICE, interface: LIME, quality: VIOLET };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const rand = (seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; })(20260517);

const ASSEMBLED_GAP = 0.42;
const EXPLODED_GAP = 1.16;

/* ---------- materials ---------- */
// Colors above 1.0 (toneMapped: false) are what the bloom pass picks up.
function glowMaterial(color, kind = 'mesh', { gain = 1, ...options } = {}) {
  const Material = kind === 'line' ? THREE.LineBasicMaterial : THREE.MeshBasicMaterial;
  const material = new Material({ color: color.clone().multiplyScalar(gain), transparent: true, toneMapped: false, depthWrite: kind !== 'line', ...options });
  material.userData.base = color.clone();
  material.userData.gain = gain;
  return material;
}

/* ---------- layer construction ---------- */
class Layer {
  constructor(id, index, mats) {
    this.id = id; this.index = index; this.mats = mats;
    this.color = LAYER_COLOR[id];
    this.group = new THREE.Group();
    this.inner = new THREE.Group();
    this.group.add(this.inner);
    this.parts = [];
    this.glows = [];
    this.focus = 0;
    this.tickers = [];
    this.flip = index % 2 ? 1 : -1;
  }
  glow(material) { this.glows.push(material); return material; }
  part(object, assembled, exploded, extra = {}) {
    object.position.copy(assembled);
    this.inner.add(object);
    this.parts.push({ object, a: assembled.clone(), e: exploded.clone(), ra: extra.ra ?? new THREE.Euler(), re: extra.re ?? new THREE.Euler(), sa: extra.sa ?? 1, se: extra.se ?? 1, delay: extra.delay ?? 0 });
    return object;
  }
  edges(geometry, color = this.color, gain = 1.4) {
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 20), this.glow(glowMaterial(color, 'line', { gain })));
    return lines;
  }
  plate(w = 2.5, h = 0.1, d = 2.5, material = this.mats.metal) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.045), material);
    mesh.add(this.edges(new THREE.BoxGeometry(w * 1.002, h * 1.02, d * 1.002)));
    this.inner.add(mesh);
    return mesh;
  }
}

function buildInfra(layer) {
  layer.plate();
  const blade = new RoundedBoxGeometry(0.24, 0.18, 1.7, 2, 0.03);
  const led = new THREE.BoxGeometry(0.12, 0.03, 0.02);
  for (let i = 0; i < 7; i++) {
    const x = -0.9 + i * 0.3;
    const mesh = new THREE.Mesh(blade, layer.mats.metalLight);
    mesh.add(layer.edges(new THREE.BoxGeometry(0.242, 0.182, 1.702), ICE, 0.9));
    const light = new THREE.Mesh(led, layer.glow(glowMaterial(i % 3 === 0 ? LIME : ICE, 'mesh', { gain: 3 })));
    light.position.set(0, 0.03, 0.86);
    mesh.add(light);
    layer.part(mesh, new THREE.Vector3(x, 0.14, 0), new THREE.Vector3(x * 1.38, 0.24 + (i % 2) * 0.32, (i % 2 ? -0.2 : 0.2)), { delay: i * 0.03 });
  }
}

function buildData(layer) {
  layer.plate();
  const disk = new THREE.CylinderGeometry(0.66, 0.66, 0.07, 64);
  for (let i = 0; i < 3; i++) {
    const mesh = new THREE.Mesh(disk, layer.mats.metalLight);
    mesh.add(layer.edges(new THREE.CylinderGeometry(0.662, 0.662, 0.072, 64), VIOLET, 1.8));
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.665, 0.008, 6, 96), layer.glow(glowMaterial(i === 1 ? LIME : VIOLET, 'mesh', { gain: 2.4 })));
    band.rotation.x = Math.PI / 2;
    mesh.add(band);
    layer.part(mesh, new THREE.Vector3(0, 0.1 + i * 0.075, 0), new THREE.Vector3(0, 0.25 + i * 0.42, 0), { re: new THREE.Euler(0, i * 0.6, 0), delay: i * 0.05 });
  }
  const small = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 32);
  [[-0.88, -0.88], [0.88, -0.88], [-0.88, 0.88], [0.88, 0.88]].forEach(([x, z], i) => {
    const mesh = new THREE.Mesh(small, layer.mats.metalLight);
    mesh.add(layer.edges(new THREE.CylinderGeometry(0.172, 0.172, 0.122, 32), i % 2 ? ICE : VIOLET, 1.4));
    layer.part(mesh, new THREE.Vector3(x, 0.11, z), new THREE.Vector3(x * 1.35, 0.3, z * 1.35), { delay: 0.1 + i * 0.02 });
  });
}

function buildBackend(layer) {
  layer.plate();
  const cpu = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.12, 0.78, 2, 0.03), layer.mats.metalLight);
  cpu.add(layer.edges(new THREE.BoxGeometry(0.782, 0.122, 0.782), LIME, 2.2));
  const die = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), layer.glow(glowMaterial(LIME, 'mesh', { gain: 1.6, opacity: 0.9 })));
  die.rotation.x = -Math.PI / 2; die.position.y = 0.062;
  cpu.add(die);
  layer.part(cpu, new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(0, 0.62, 0), { re: new THREE.Euler(0, Math.PI / 4, 0) });
  const chip = new RoundedBoxGeometry(0.34, 0.08, 0.34, 2, 0.02);
  const chipEdges = new THREE.BoxGeometry(0.342, 0.082, 0.342);
  let n = 0;
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 4; iz++) {
    if ((ix === 1 || ix === 2) && (iz === 1 || iz === 2)) continue;
    const x = -0.81 + ix * 0.54, z = -0.81 + iz * 0.54;
    const mesh = new THREE.Mesh(chip, layer.mats.metalLight);
    mesh.add(layer.edges(chipEdges, n % 4 === 0 ? ICE : LIME, 1));
    layer.part(mesh, new THREE.Vector3(x, 0.1, z), new THREE.Vector3(x * 1.32, 0.2 + rand() * 0.45, z * 1.32), { re: new THREE.Euler(0, (rand() - 0.5) * 0.8, 0), delay: rand() * 0.12 });
    n++;
  }
}

function buildRealtime(layer) {
  const ringPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.06, 96, 1, true), layer.mats.metal);
  layer.inner.add(ringPlate);
  ringPlate.add(layer.edges(new THREE.CylinderGeometry(1.25, 1.25, 0.06, 96), ICE, 1.2));
  const orbit = new THREE.Group();
  const torus = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.018, 8, 160), layer.glow(glowMaterial(ICE, 'mesh', { gain: 2.6 })));
  torus.rotation.x = Math.PI / 2;
  orbit.add(torus);
  const nodeGeometry = new THREE.SphereGeometry(0.055, 16, 16);
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const node = new THREE.Mesh(nodeGeometry, layer.glow(glowMaterial(i % 3 ? ICE : LIME, 'mesh', { gain: 3 })));
    node.position.set(Math.cos(angle) * 0.92, 0, Math.sin(angle) * 0.92);
    orbit.add(node);
  }
  const hub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), layer.mats.metalLight);
  hub.add(layer.edges(new THREE.IcosahedronGeometry(0.202, 0), LIME, 2.2));
  layer.part(orbit, new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(0, 0.15, 0), { re: new THREE.Euler(0.35, 0, 0.18), se: 1.18 });
  layer.part(hub, new THREE.Vector3(0, 0.08, 0), new THREE.Vector3(0, 0.5, 0), { se: 1.4 });
  layer.tickers.push((time, dt) => { orbit.children.forEach((child, i) => { if (i) child.position.y = Math.sin(time * 2 + i) * 0.03; }); orbit.rotateY(dt * 0.6); hub.rotation.y += dt * 0.8; hub.rotation.x += dt * 0.3; });
}

function buildInterface(layer) {
  const glassSlab = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.06, 2.5, 2, 0.03), layer.mats.glass);
  glassSlab.add(layer.edges(new THREE.BoxGeometry(2.502, 0.062, 2.502), LIME, 1.4));
  layer.inner.add(glassSlab);
  const ui = [
    // [w, d, x, z, color, liftExploded]
    [2.2, 0.22, 0, -0.98, ICE, 0.95], [0.5, 1.6, -0.84, 0.17, LIME, 0.55],
    [0.68, 0.62, -0.1, -0.38, LIME, 0.8], [0.68, 0.62, 0.68, -0.38, VIOLET, 0.65],
    [1.46, 0.36, 0.29, 0.28, ICE, 0.45], [0.42, 0.36, -0.22, 0.82, LIME, 0.7], [0.92, 0.36, 0.55, 0.82, VIOLET, 0.35],
  ];
  ui.forEach(([w, d, x, z, color, lift], i) => {
    const panel = new THREE.Group();
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, d), layer.glow(glowMaterial(color, 'mesh', { gain: 0.32, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })));
    fill.rotation.x = -Math.PI / 2;
    panel.add(fill);
    const outline = layer.edges(new THREE.BoxGeometry(w, 0.001, d), color, 2.2);
    panel.add(outline);
    layer.part(panel, new THREE.Vector3(x, 0.05, z), new THREE.Vector3(x * 1.12, 0.12 + lift, z * 1.12), { delay: i * 0.035 });
  });
}

function buildQuality(layer) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 12, 120), layer.mats.metalLight);
  ring.rotation.x = Math.PI / 2;
  layer.inner.add(ring);
  ring.add(layer.edges(new THREE.TorusGeometry(1.2, 0.05, 4, 60), VIOLET, 1.1));
  const dome = new THREE.Group();
  const shell = layer.edges(new THREE.IcosahedronGeometry(1.0, 1), VIOLET, 2);
  shell.scale.set(1, 0.55, 1);
  dome.add(shell);
  const inner = layer.edges(new THREE.OctahedronGeometry(0.42, 0), LIME, 2.6);
  dome.add(inner);
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 24), layer.glow(glowMaterial(LIME, 'mesh', { gain: 3.2 })));
  dome.add(heart);
  layer.part(dome, new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(0, 0.55, 0), { se: 1.25, re: new THREE.Euler(0, Math.PI / 5, 0) });
  layer.tickers.push((time, dt) => { shell.rotation.y += dt * 0.15; inner.rotation.y -= dt * 0.7; inner.rotation.x += dt * 0.35; heart.scale.setScalar(1 + Math.sin(time * 3) * 0.12); });
}

const BUILDERS = { infra: buildInfra, data: buildData, backend: buildBackend, realtime: buildRealtime, interface: buildInterface, quality: buildQuality };

/* ---------- atmosphere ---------- */
function makeStars(count, pixelRatio) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3), scales = new Float32Array(count), phases = new Float32Array(count), colors = new Float32Array(count * 3);
  const palette = [new THREE.Color('#ffffff'), ICE, LIME, VIOLET];
  for (let i = 0; i < count; i++) {
    const r = 9 + Math.pow(rand(), 0.6) * 34, theta = rand() * Math.PI * 2, phi = Math.acos(2 * rand() - 1);
    positions.set([r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.7, r * Math.sin(phi) * Math.sin(theta)], i * 3);
    scales[i] = 0.4 + rand() * 1.6; phases[i] = rand() * 6.28;
    const c = palette[rand() < 0.78 ? 0 : 1 + Math.floor(rand() * 3)];
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixel: { value: pixelRatio }, uOpacity: { value: 1 } },
    vertexShader: `attribute float aScale; attribute float aPhase; attribute vec3 aColor; uniform float uTime; uniform float uPixel; varying float vAlpha; varying vec3 vColor;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float tw = 0.55 + 0.45 * sin(uTime * 1.4 + aPhase); gl_PointSize = aScale * uPixel * (2.0 + tw) * (22.0 / -mv.z); vAlpha = tw; vColor = aColor; }`,
    fragmentShader: `uniform float uOpacity; varying float vAlpha; varying vec3 vColor; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vColor, a * vAlpha * uOpacity); }`,
  });
  return new THREE.Points(geometry, material);
}

function makeFloor() {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    extensions: { derivatives: true },
    uniforms: { uTime: { value: 0 }, uColor: { value: ICE.clone() }, uAccent: { value: LIME.clone() }, uOpacity: { value: 1 } },
    vertexShader: `varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; uniform vec3 uAccent; uniform float uOpacity; varying vec3 vWorld;
      void main(){ vec2 p = vWorld.xz * 0.9; vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p); float line = 1.0 - min(min(g.x, g.y), 1.0);
        float d = length(vWorld.xz); float fade = smoothstep(16.0, 1.5, d);
        float wave = smoothstep(0.92, 1.0, 1.0 - abs(fract(d * 0.12 - uTime * 0.12) - 0.5) * 2.0);
        vec3 col = mix(uColor, uAccent, wave); gl_FragColor = vec4(col, (line * 0.22 + line * wave * 0.9) * fade * uOpacity); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), material);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function makeSpineFlow(count) {
  const geometry = new THREE.BufferGeometry();
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) seeds.set([rand(), (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.12], i * 3);
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uHeight: { value: 1 }, uOpacity: { value: 0 }, uPixel: { value: 1 }, uColor: { value: LIME.clone().multiplyScalar(1.6) } },
    vertexShader: `uniform float uTime; uniform float uHeight; uniform float uPixel; varying float vFade;
      void main(){ float t = fract(position.x + uTime * 0.18); vec3 p = vec3(position.y, (t - 0.5) * uHeight, position.z); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; vFade = sin(t * 3.14159); gl_PointSize = uPixel * 26.0 / -mv.z; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vFade; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vFade * uOpacity); }`,
  });
  return new THREE.Points(geometry, material);
}

/* ---------- main factory ---------- */
export async function createCoreScene({ canvas, onFrame, onFail, mobile = false, reducedMotion = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance' });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, mobile ? 1.3 : 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  scene.background = BG;
  scene.fog = new THREE.FogExp2(BG, 0.034);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  const mats = {
    metal: new THREE.MeshPhysicalMaterial({ color: 0x0b0d12, metalness: 0.88, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.25, envMapIntensity: 0.75 }),
    metalLight: new THREE.MeshPhysicalMaterial({ color: 0x1b1f29, metalness: 0.9, roughness: 0.34, envMapIntensity: 0.9 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xbfd0ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false, envMapIntensity: 1.4 }),
  };

  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(4, 7, 6); scene.add(key);
  const rimLime = new THREE.PointLight(LIME, 18, 20, 2); rimLime.position.set(-4, 1, -3); scene.add(rimLime);
  const rimViolet = new THREE.PointLight(VIOLET, 22, 22, 2); rimViolet.position.set(4, -2, -4); scene.add(rimViolet);

  // Core
  const root = new THREE.Group();   // position / scale in the page
  const core = new THREE.Group();   // rotation
  root.add(core); scene.add(root);
  const layers = LAYER_IDS.map((id, index) => {
    const layer = new Layer(id, index, mats);
    BUILDERS[id](layer);
    core.add(layer.group);
    return layer;
  });
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 12), glowMaterial(LIME, 'mesh', { gain: 1.5 }));
  core.add(spine);
  const flow = makeSpineFlow(mobile ? 90 : 180);
  flow.material.uniforms.uPixel.value = pixelRatio;
  core.add(flow);
  const beams = new THREE.Group();
  const beamMaterial = glowMaterial(ICE, 'line', { gain: 1.2 });
  [[-1.25, -1.25], [1.25, -1.25], [-1.25, 1.25], [1.25, 1.25]].forEach(([x, z]) => {
    const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, -0.5, z), new THREE.Vector3(x, 0.5, z)]);
    beams.add(new THREE.Line(geometry, beamMaterial));
  });
  core.add(beams);
  const scanner = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.006, 6, 180), glowMaterial(LIME, 'mesh', { gain: 2.8 }));
  scanner.rotation.x = Math.PI / 2;
  core.add(scanner);

  const stars = makeStars(mobile ? 700 : 1700, pixelRatio);
  scene.add(stars);
  const floor = makeFloor();
  floor.position.y = -4.6;
  scene.add(floor);

  // Postprocessing
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), mobile ? 0.7 : 0.95, 0.55, 0.62);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // State
  const scroll = { hero: 0, anatomy: 0, after: 0, contact: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const view = { away: 0, explode: 0, dist: 10, azimuth: 0.5, elevation: 0.2, lookY: 0, spin: 0, rx: 0, intro: reducedMotion ? 1 : 0 };
  const rootTarget = new THREE.Vector3();
  let width = 1, height = 1, isMobile = mobile, activeId = null, running = true, frame = 0, last = performance.now(), time = 0, disposed = false;

  function resize() {
    width = window.innerWidth; height = document.documentElement.clientHeight || window.innerHeight;
    isMobile = width < 800;
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    bloom.resolution.set(width * 0.5, height * 0.5);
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

  const tmp = new THREE.Vector3(), right = new THREE.Vector3(), anchors = LAYER_IDS.map(id => ({ id, x: 0, y: 0, visible: false }));

  function computeTargets() {
    const a = scroll.anatomy;
    const heroTease = scroll.hero * 0.16 * (1 - smooth(0.85, 1, a));
    let explode = Math.max(heroTease, easeInOut(smooth(0.02, 0.17, a)) * (1 - smooth(0.9, 0.995, a)));
    explode *= 1 - scroll.contact;
    activeId = a > 0.19 && a < 0.9 ? STORY[Math.min(5, Math.floor(((a - 0.19) / 0.71) * 6))] : null;

    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * view.dist;
    const halfW = halfH * camera.aspect;
    const inAnatomy = smooth(0, 0.08, a);
    const heroX = isMobile ? 0 : halfW * 0.5;
    const heroY = isMobile ? halfH * 0.28 : -0.1;
    const anatomyX = isMobile ? 0 : halfW * 0.16;
    const anatomyY = isMobile ? halfH * 0.16 : -0.45;
    rootTarget.set(lerp(heroX, anatomyX, inAnatomy), lerp(heroY, anatomyY, inAnatomy), 0);
    // Recede into the fog between anatomy and contact, then return for the finale.
    const away = scroll.after * (1 - scroll.contact);
    rootTarget.lerp(tmp.set(isMobile ? 0 : halfW * 0.55, -0.4, -12), away);
    rootTarget.lerp(tmp.set(isMobile ? 0 : halfW * 0.62, isMobile ? -halfH * 0.3 : -0.3, isMobile ? -2 : -3), scroll.contact);

    let dist = lerp(10.4, 17.2, explode) - (activeId ? 0.8 : 0);
    if (isMobile) dist *= 1.45;
    const azimuth = 0.62 - a * 0.95 + pointer.sx * 0.14;
    const elevation = 0.2 + explode * 0.06 - pointer.sy * 0.07;
    const activeIndex = activeId ? LAYER_IDS.indexOf(activeId) : -1;
    const lookY = activeIndex >= 0 ? (activeIndex - 2.5) * EXPLODED_GAP * 0.32 * explode : 0;
    const spinRate = reducedMotion ? 0 : 0.22 * (1 - smooth(0, 0.12, a) * (1 - smooth(0.88, 1, a))) + scroll.contact * 0.1;
    return { explode, dist, azimuth, elevation, lookY, spinRate, away };
  }

  function update(dt) {
    time += dt;
    pointer.sx = damp(pointer.sx, pointer.x, 3, dt);
    pointer.sy = damp(pointer.sy, pointer.y, 3, dt);
    if (view.intro < 1) view.intro = Math.min(1, view.intro + dt / 2.4);
    const intro = easeInOut(view.intro);
    const target = computeTargets();
    view.explode = damp(view.explode, target.explode, 5, dt);
    view.dist = damp(view.dist, target.dist, 3.2, dt);
    view.azimuth = damp(view.azimuth, target.azimuth, 3, dt);
    view.elevation = damp(view.elevation, target.elevation, 3, dt);
    view.lookY = damp(view.lookY, target.lookY, 3, dt);
    view.spin += dt * target.spinRate;
    const ex = view.explode + (1 - intro) * 1.8; // intro: parts fly in from far away

    root.position.x = damp(root.position.x, rootTarget.x, 3.2, dt);
    root.position.y = damp(root.position.y, rootTarget.y, 3.2, dt);
    root.position.z = damp(root.position.z, rootTarget.z, 2.6, dt);
    // Between the anatomy and contact sections the core implodes to a point and hides behind the copy.
    view.away = damp(view.away, target.away, 4, dt);
    const scale = (isMobile ? 0.82 : 1) * lerp(0.55, 1, intro) * lerp(1, 0.02, smooth(0, 0.85, view.away));
    root.scale.setScalar(scale);
    root.visible = view.away < 0.9;
    core.rotation.y = view.spin + (1 - intro) * 2.4 + pointer.sx * 0.18;
    core.rotation.x = damp(core.rotation.x, pointer.sy * 0.08, 3, dt);
    core.rotation.z = Math.sin(time * 0.35) * 0.02;

    layers.forEach((layer, i) => {
      const local = easeInOut(clamp(ex * 1.15 - i * 0.025));
      const gapY = lerp((i - 2.5) * ASSEMBLED_GAP, (i - 2.5) * EXPLODED_GAP, local);
      const extra = Math.max(0, ex - 1) * (i - 2.5) * 0.9; // overshoot during intro
      layer.group.position.set(layer.flip * 0.16 * local, gapY + extra, -layer.flip * 0.12 * local);
      layer.group.rotation.set(layer.flip * 0.05 * local, layer.flip * 0.2 * local, 0);
      layer.focus = damp(layer.focus, activeId === layer.id ? 1 : 0, 6, dt);
      layer.group.scale.setScalar(1 + layer.focus * 0.06);
      layer.parts.forEach(part => {
        const k = easeInOut(clamp((Math.min(ex, 1.4) - part.delay) / (1 - part.delay)));
        part.object.position.lerpVectors(part.a, part.e, k);
        part.object.rotation.set(lerp(part.ra.x, part.re.x, k), lerp(part.ra.y, part.re.y, k), lerp(part.ra.z, part.re.z, k));
        part.object.scale.setScalar(lerp(part.sa, part.se, k));
      });
      const dim = activeId ? lerp(0.3, 1.5, layer.focus) : 1;
      layer.glows.forEach(material => { material.color.copy(material.userData.base).multiplyScalar(material.userData.gain * dim); });
      layer.tickers.forEach(fn => fn(time, reducedMotion ? 0 : dt));
    });

    const span = lerp(ASSEMBLED_GAP, EXPLODED_GAP, clamp(view.explode)) * 5 + 0.6;
    spine.scale.y = span; spine.material.opacity = clamp(view.explode * 1.4);
    flow.material.uniforms.uHeight.value = span; flow.material.uniforms.uOpacity.value = clamp(view.explode * 1.6);
    beams.scale.y = span; beamMaterial.opacity = clamp(view.explode * 1.2 - 0.2) * 0.55;
    const activeLayer = layers.find(layer => layer.id === activeId);
    scanner.material.opacity = activeLayer ? clamp(activeLayer.focus) * (0.6 + Math.sin(time * 4) * 0.25) : damp(scanner.material.opacity, 0, 6, dt);
    if (activeLayer) { scanner.position.y = activeLayer.group.position.y; scanner.scale.setScalar(1 + ((time * 0.6) % 1) * 0.08); }

    stars.rotation.y = time * 0.01 + pointer.sx * 0.05;
    stars.rotation.x = pointer.sy * 0.03;
    stars.material.uniforms.uTime.value = time;
    flow.material.uniforms.uTime.value = time;
    floor.material.uniforms.uTime.value = time;
    floor.material.uniforms.uOpacity.value = 1 - scroll.after * (1 - scroll.contact) * 0.7;
    floor.position.x = root.position.x;

    const lookAt = tmp.set(root.position.x * 0.0, view.lookY + root.position.y * 0.0, 0);
    camera.position.set(
      lookAt.x + Math.sin(view.azimuth) * Math.cos(view.elevation) * view.dist,
      lookAt.y + Math.sin(view.elevation) * view.dist,
      lookAt.z + Math.cos(view.azimuth) * Math.cos(view.elevation) * view.dist,
    );
    camera.lookAt(lookAt);
    camera.updateMatrixWorld();

    // Screen anchors for HTML callouts: a point to the right of each layer, in screen space.
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    layers.forEach((layer, i) => {
      layer.group.getWorldPosition(tmp);
      tmp.addScaledVector(right, 1.6 * root.scale.x);
      tmp.project(camera);
      anchors[i].x = (tmp.x * 0.5 + 0.5) * width;
      anchors[i].y = (-tmp.y * 0.5 + 0.5) * height;
      anchors[i].visible = tmp.z < 1;
    });
    onFrame?.({ anchors, explode: view.explode, active: activeId });
  }

  // Lower the pixel ratio when sustained frame times are slow (e.g. integrated GPU on a retina screen).
  let slowFrames = 0, sampled = 0, currentRatio = pixelRatio;
  function adaptQuality(dt) {
    if (document.hidden || currentRatio <= 1) return;
    sampled++; if (dt > 1 / 40) slowFrames++;
    if (sampled < 90) return;
    if (slowFrames / sampled > 0.5) { currentRatio = Math.max(1, currentRatio - 0.25); renderer.setPixelRatio(currentRatio); composer.setPixelRatio?.(currentRatio); resize(); }
    sampled = 0; slowFrames = 0;
  }

  function loop() {
    if (!running || disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    adaptQuality(dt);
    update(dt);
    composer.render();
    frame = requestAnimationFrame(loop);
  }

  // Compile shaders before the loader lifts, so the first frames are smooth.
  update(0.016);
  renderer.compile(scene, camera);
  composer.render();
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
      (Array.isArray(material) ? material : material ? [material] : []).forEach(m => m.dispose());
    });
    envTexture.dispose(); pmrem.dispose(); composer.dispose?.(); renderer.dispose();
  }

  return {
    setScroll(next) { Object.assign(scroll, next); },
    replayIntro() { if (!reducedMotion) view.intro = 0; },
    // Debug helper: average milliseconds for a synchronous frame (CPU + GPU).
    bench(frames = 30) {
      const gl = renderer.getContext(); const start = performance.now();
      for (let i = 0; i < frames; i++) { update(1 / 60); composer.render(); }
      gl.finish(); return (performance.now() - start) / frames;
    },
    dispose,
  };
}
