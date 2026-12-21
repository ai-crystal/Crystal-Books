/**
 * 探索模式入口：把世界、玩家、HUD、昼夜与主循环装起来。
 * 这个文件只做装配与每帧调度，具体能力都在 world/ player/ ui/ 里。
 */
import * as THREE from './vendor/three.module.min.js';
import { ISLANDS, WORLD, BIOMES, QUALITY } from './config.js';
import { readData, countByCat } from './data.js';
import { Loop } from './core/loop.js';
import { Perf } from './core/perf.js';
import { createSky, sunDirection } from './world/sky.js';
import { createOcean } from './world/ocean.js';
import { createTerrain } from './world/terrain.js';
import { createFlora } from './world/flora.js';
import { createRelics } from './world/relics.js';
import { createRig } from './player/rig.js';
import { createInput } from './player/input.js';
import { createHud } from './ui/hud.js';
import { createPanel } from './ui/panel.js';
import { createIntro } from './ui/intro.js';
import { createMap } from './ui/map.js';

const app = document.getElementById('explore-app');
const canvas = document.getElementById('ex-canvas');
const params = new URLSearchParams(location.search);
const debugOn = params.has('debug');
const forcedQuality = (() => {
  const q = params.get('quality');
  if (q && QUALITY[q]) return q;
  if (params.has('lite')) return 'low';
  try {
    const saved = localStorage.getItem('cb-explore-quality');
    if (saved && QUALITY[saved]) return saved;
  } catch (e) {}
  return null;
})();

if (!canvas) throw new Error('缺少 #ex-canvas');

// ---------------------------------------------------------------- 渲染器
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    stencil: false,
  });
} catch (e) {
  app.classList.add('is-nogl');
  app.insertAdjacentHTML('beforeend',
    '<div class="ex-nogl"><h2>这台设备暂时跑不动 3D</h2>' +
    '<p>浏览器没有可用的 WebGL。可以先回书库，用列表方式读这些书。</p>' +
    '<a href="index.html">回到书库</a></div>');
  throw e;
}

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.setSize(window.innerWidth, window.innerHeight, false);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x8fa7b4, WORLD.fogDensity);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.15, 2600);

// ---------------------------------------------------------------- 世界
const data = readData();
const counts = countByCat(data.series);

const sky = createSky(scene);

const sun = new THREE.DirectionalLight(0xfff1d6, 1.1);
const hemi = new THREE.HemisphereLight(0xb6d2e2, 0x27402f, 0.85);
const ambient = new THREE.AmbientLight(0x2a3a48, 0.45);
scene.add(sun, hemi, ambient);

const perf = new Perf({
  renderer,
  forced: forcedQuality,
  onChange: (mode, tier) => {
    hud.setQualityLabel(tier.name);
    ocean.setSegments(tier.seaSeg);
    try { localStorage.setItem('cb-explore-quality', mode); } catch (e) {}
  },
});
perf.apply(forcedQuality || 'mid', { silent: true });

const terrain = createTerrain(scene, ISLANDS);
const ocean = createOcean(scene, ISLANDS, perf.tier);
const relics = createRelics(scene, { series: data.series, islands: ISLANDS, terrain, tier: perf.tier });
const flora = createFlora(scene, ISLANDS, perf.tier, relics.books);

// ---------------------------------------------------------------- 玩家
const rig = createRig(camera, {
  terrain,
  spawn: { x: 0, z: 1.5, yaw: 0 },
});

// ---------------------------------------------------------------- UI
const hud = createHud(app, {
  onMap: () => {
    if (map.isOpen) {
      map.close();
      input.requestLock();
    } else {
      document.exitPointerLock && document.exitPointerLock();
      map.open();
    }
  },
  onQuality: () => cycleQuality(),
  onFullscreen: () => toggleFullscreen(),
  onExit: () => { location.href = 'index.html'; },
});

const panel = createPanel(app, {
  onClose: () => { loop.setPaused(false); input.requestLock(); },
});

const map = createMap(app, {
  islands: ISLANDS,
  counts,
  onTeleport: (isl) => {
    const angle = Math.atan2(-isl.x, -isl.z);
    const x = isl.x + Math.sin(angle) * isl.radius * 0.72;
    const z = isl.z + Math.cos(angle) * isl.radius * 0.72;
    rig.teleport(x, z, Math.atan2(-(isl.x - x), -(isl.z - z)));
    hud.toast('抵达 ' + (isl.cat ? isl.name : '着陆点'));
  },
});

const intro = createIntro(app, {
  isTouch: matchMedia('(pointer: coarse)').matches,
  onEnter: () => {
    entered = true;
    document.body.classList.add('is-exploring');
    input.requestLock();
  },
});

let entered = false;
const input = createInput({
  canvas,
  app,
  onInteract: () => interact(),
  onToggleMap: () => {
    if (map.isOpen) {
      map.close();
      input.requestLock();
    } else {
      document.exitPointerLock && document.exitPointerLock();
      map.open();
    }
  },
  onEscape: () => {
    if (panel.isOpen) panel.close();
    else if (map.isOpen) map.close();
  },
});

function interact() {
  if (map.isOpen) { map.close(); return; }
  if (panel.isOpen) { panel.close(); return; }
  if (!entered) { intro.enter(); return; }
  const target = relics.target;
  if (target) {
    document.exitPointerLock && document.exitPointerLock();
    panel.open(target);
    loop.setPaused(true);
  }
}

function cycleQuality() {
  const order = ['high', 'mid', 'low'];
  const next = order[(order.indexOf(perf.mode) + 1) % order.length];
  perf.apply(next, { silent: false });
  hud.toast('画质：' + QUALITY[next].name);
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
}

// ---------------------------------------------------------------- 昼夜
const DAY_LABELS = [
  [0.00, '正午'], [0.10, '午后'], [0.19, '黄昏'], [0.27, '入夜'],
  [0.42, '夜半'], [0.55, '拂晓'], [0.64, '清晨'], [0.76, '上午'], [0.90, '近午'],
];

const tmpColor = new THREE.Color();
const fogColor = new THREE.Color();
const deep = new THREE.Color();
const shallow = new THREE.Color();
const glow = new THREE.Color();
const sunCol = new THREE.Color();
const hemiSky = new THREE.Color();
const hemiGround = new THREE.Color();
const startPhase = Number.parseFloat(params.get('t') || '');
let phase = Number.isFinite(startPhase) ? ((startPhase % 1) + 1) % 1 : 0.12;
let nightFactor = 0;
let clockLabel = '';

function updateDayNight(dt) {
  phase = (phase + dt / WORLD.dayLength) % 1;
  const sunY = Math.cos(phase * Math.PI * 2);           // 1=正午, -1=夜半
  const day = THREE.MathUtils.clamp((sunY + 0.18) / 0.55, 0, 1);
  nightFactor = 1 - day;

  // 太阳颜色：低角度偏橙，高处偏暖白
  const warm = THREE.MathUtils.clamp(1 - Math.abs(sunY) * 1.4, 0, 1);
  sunCol.setHex(0xfff3d8).lerp(tmpColor.setHex(0xff8a4a), warm * 0.85);
  sun.color.copy(sunCol);
  sun.intensity = 0.16 + day * 1.35;
  sunDirection(sunY, sun.position).multiplyScalar(420);
  sun.position.y = Math.max(sun.position.y, -40);

  hemiSky.setHex(0x9fc0d6).lerp(tmpColor.setHex(0x0b1220), nightFactor);
  hemiGround.setHex(0x24382c).lerp(tmpColor.setHex(0x05090c), nightFactor);
  hemi.color.copy(hemiSky);
  hemi.groundColor.copy(hemiGround);
  hemi.intensity = 0.32 + day * 0.72;

  ambient.intensity = 0.26 + nightFactor * 0.12;

  // 天空/雾/海面同一条地平线色，保证远处不出现色带
  const horizonDay = 0xcfe0e6;
  const horizonNight = 0x0d1622;
  const horizonDusk = 0xc4643f;
  fogColor.setHex(horizonDay).lerp(tmpColor.setHex(horizonNight), nightFactor);
  const dusk = THREE.MathUtils.clamp(1 - Math.abs(sunY) * 2.6, 0, 1);
  fogColor.lerp(tmpColor.setHex(horizonDusk), dusk * 0.35);
  scene.fog.color.copy(fogColor);
  renderer.setClearColor(fogColor, 1);

  deep.setHex(0x082430).lerp(tmpColor.setHex(0x03070d), nightFactor);
  shallow.setHex(0x1a6b74).lerp(tmpColor.setHex(0x0a2530), nightFactor);
  glow.setHex(0x4fe0c8).lerp(tmpColor.setHex(0x2aa0c8), nightFactor * 0.5);

  ocean.update({
    time: clockTime,
    cameraPos: camera.position,
    sunDir: sun.position.clone().normalize(),
    sunColor: sunCol,
    skyColor: hemiSky,
    deep,
    shallow,
    glow,
    fogColor,
    night: nightFactor,
  });

  sky.update(clockTime, sunY);

  flora.setNight(nightFactor);

  // 时间标签
  for (let i = DAY_LABELS.length - 1; i >= 0; i--) {
    if (phase >= DAY_LABELS[i][0]) {
      clockLabel = DAY_LABELS[i][1];
      break;
    }
  }
}

// ---------------------------------------------------------------- 循环
let clockTime = 0;
let idleTimer = 0;
let frameCount = 0;
const promptState = { text: '' };

const loop = new Loop({
  targetFps: 60,
  update(dt) {
    clockTime += dt;
    updateDayNight(dt);

    const look = input.consumeLook();
    if (look.dx || look.dy) rig.look(look.dx, look.dy);
    input.update();
    rig.update(dt, input.state);

    relics.update(clockTime, nightFactor, camera.position);
    flora.update(clockTime);

    // 静止 5 秒降频到 30fps（人没动就不必满帧烧电）
    const moving = Math.hypot(rig.state.vel.x, rig.state.vel.z) > 0.4 || Math.abs(rig.state.vel.y) > 0.6;
    idleTimer = moving ? 0 : idleTimer + dt;
    loop.setIdle(idleTimer > 5);

    // 交互目标：3 帧一次即可
    if (frameCount % 3 === 0) {
      const target = entered && !panel.isOpen && !map.isOpen
        ? relics.findTarget(camera, WORLD.interactRange, WORLD.interactCone)
        : null;
      relics.setTarget(target);
      const text = target ? (input.state.isTouch ? '轻点打开《' + target.title + '》' : '按 E 打开《' + target.title + '》') : '';
      if (text !== promptState.text) {
        promptState.text = text;
        hud.setPrompt(text);
      }
      hud.setPlace(placeName(), placeSub());
    }

    hud.setClock(phase, clockLabel);
  },
  render() {
    renderer.render(scene, camera);
    if (debugOn && frameCount % 20 === 0) {
      const info = renderer.info.render;
      hud.setDebug(`fps ${(1000 / loop.frameMs).toFixed(0)} · call ${info.calls} · tri ${(info.triangles / 1000).toFixed(0)}k · dpr ${renderer.getPixelRatio().toFixed(2)}`);
      window.__explore.stats = {
        fps: 1000 / loop.frameMs,
        calls: info.calls,
        triangles: info.triangles,
        dpr: renderer.getPixelRatio(),
      };
    }
    frameCount++;
  },
});

function placeName() {
  const isl = terrain.islandAt(rig.state.pos.x, rig.state.pos.z);
  if (isl) return isl.cat ? isl.name : '着陆点';
  return '星骸海';
}

function placeSub() {
  const isl = terrain.islandAt(rig.state.pos.x, rig.state.pos.z);
  if (!isl) return 'OPEN SEA';
  const map = { jungle: 'JUNGLE', wasteland: 'WASTELAND', swamp: 'SWAMP', crystal: 'CRYSTAL', ember: 'EMBER', spawn: 'LANDING' };
  return map[isl.biome] || 'ISLAND';
}

// ---------------------------------------------------------------- 事件
function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.fov = input.state.isTouch && h > w ? 78 : 70;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, perf.tier.pixelRatio));
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', onResize);
document.addEventListener('visibilitychange', () => {
  loop.setPaused(document.hidden || panel.isOpen);
  if (!document.hidden) loop.start();
});

// ---------------------------------------------------------------- 启动
hud.setQualityLabel(perf.tier.name);
hud.setCrosshair(true);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, perf.tier.pixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight, false);
onResize();
loop.start();
updateDayNight(0);
hud.setClock(phase, clockLabel);

window.__THREE__ = THREE;
window.__explore = {
  ready: true,
  scene,
  camera,
  renderer,
  sky,
  ocean,
  terrain,
  flora,
  books: relics.books,
  counts,
  islands: ISLANDS,
  rig,
  teleport: (x, z, yaw) => rig.teleport(x, z, yaw),
  setQuality: (mode) => perf.apply(mode, { silent: false }),
  start: () => intro.enter(),
  stats: { fps: 60, calls: 0, triangles: 0, dpr: 1 },
};

// 自动化验收用：?debug 时把关键信息挂到 DOM 上
if (debugOn) document.documentElement.setAttribute('data-explore-ready', '1');
