/**
 * 书本遗物：光茧 + 双层光环 + 悬浮书本 + 落地假投影 + 书名浮层。
 * 131 本书全部用 InstancedMesh 表达：整场景只剩 5 个 draw call。
 */
import * as THREE from '../vendor/three.module.min.js';
import { BIOMES } from '../config.js';
import { islandHeight, slopeAt } from './terrain.js';
import { mulberry32, clamp } from '../core/noise.js';
import { radialTexture, labelTexture } from '../core/assets.js';

const SHELL_VERT = /* glsl */ `
  attribute float aPhase;
  uniform float uTime;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vPhase;
  void main() {
    vec3 p = position * (1.0 + sin(uTime * 1.5 + aPhase * 6.2831) * 0.035);
    vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    vPhase = aPhase;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const SHELL_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vPhase;
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uNight;
  void main() {
    vec3 v = normalize(cameraPosition - vWorld);
    float fres = pow(1.0 - abs(dot(normalize(vN), v)), 2.2);
    float bands = 0.5 + 0.5 * sin(vWorld.y * 5.0 - uTime * 1.7 + vPhase * 6.2831);
    float alpha = (fres * 0.55 + 0.05) * (0.70 + 0.30 * bands);
    alpha *= 0.42 + 0.58 * uNight;
    vec3 col = uColor * (0.85 + 0.55 * bands) + vec3(0.16) * fres;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * 黄金角螺旋铺点：先按理想间距撒，放不下就逐级放宽坡度与间距，
 * 保证每本书都能落在岛上（大岛密、小岛疏）。
 */
function layoutBooks(isl, count, rand) {
  const out = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const passes = [
    { minDist: 6.4, slope: 0.55, minH: 1.4 },
    { minDist: 5.2, slope: 0.8, minH: 1.1 },
    { minDist: 4.2, slope: 1.05, minH: 0.9 },
    { minDist: 3.2, slope: 1.4, minH: 0.6 },
  ];

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const baseU = 0.14 + Math.sqrt(t) * 0.8;
    const baseA = i * golden;
    let placed = null;

    for (const pass of passes) {
      for (let attempt = 0; attempt < 20 && !placed; attempt++) {
        const u = clamp(baseU + (rand() - 0.5) * 0.14, 0.1, 0.96);
        const a = baseA + (rand() - 0.5) * 0.5 + attempt * 0.42;
        const r = isl.radius * u;
        const x = isl.x + Math.cos(a) * r;
        const z = isl.z + Math.sin(a) * r;
        if (islandHeight(isl, x, z) < pass.minH) continue;
        if (slopeAt(isl, x, z) > pass.slope) continue;
        if (out.some((o) => Math.hypot(o.x - x, o.z - z) < pass.minDist)) continue;
        placed = { x, y: islandHeight(isl, x, z) + 2.25, z, phase: rand() };
      }
      if (placed) break;
    }
    if (!placed) {
      // 兜底：环形扫描，只避开已占位，不再挑坡度
      for (let ring = 0; ring < 6 && !placed; ring++) {
        const rad = isl.radius * (0.3 + ring * 0.11);
        for (let k = 0; k < 24 && !placed; k++) {
          const a = baseA + k * (Math.PI * 2 / 24);
          const x = isl.x + Math.cos(a) * rad;
          const z = isl.z + Math.sin(a) * rad;
          if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 2.8)) continue;
          placed = { x, y: Math.max(islandHeight(isl, x, z), 1.2) + 2.25, z, phase: rand() };
        }
      }
    }
    if (placed) out.push(placed);
  }
  return out;
}

export function createRelics(scene, { series, islands, terrain, tier }) {
  const group = new THREE.Group();
  group.name = 'relics';
  scene.add(group);

  const books = [];
  const byIsland = new Map(islands.map((i) => [i.cat, i]));

  for (const s of series) {
    const isl = byIsland.get(s.cat);
    if (!isl || !s.books || !s.books.length) continue;
    const rand = mulberry32((isl.seed || 3) * 17 + 5);
    const spots = layoutBooks(isl, s.books.length, rand);
    const accent = new THREE.Color(s.theme || '#c9a227');
    s.books.forEach((b, i) => {
      const spot = spots[i];
      if (!spot) return;
      books.push({
        index: books.length,
        title: b.t, one: b.o || '', chapters: b.c || 0, url: b.u || '',
        series: s.name, cat: s.cat, accent,
        x: spot.x, y: spot.y, z: spot.z, phase: spot.phase,
        island: isl,
      });
    });
  }

  const n = books.length;
  const geoBook = new THREE.BoxGeometry(0.92, 0.2, 1.26);
  const geoPages = new THREE.BoxGeometry(0.86, 0.13, 1.18);
  const geoShell = new THREE.SphereGeometry(1.05, 20, 14);
  const geoRing = new THREE.TorusGeometry(1.32, 0.012, 5, 40);


  const matBook = new THREE.MeshStandardMaterial({
    flatShading: true, roughness: 0.62, metalness: 0.16, emissive: 0xffffff, emissiveIntensity: 0.05,
  });
  const matShell = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uNight: { value: 0.5 },
      uColor: { value: new THREE.Color(0xffe0a0) },
    },
    vertexShader: SHELL_VERT,
    fragmentShader: SHELL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  const matRing = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const bookMesh = new THREE.InstancedMesh(geoBook, matBook, n);
  const matPages = new THREE.MeshStandardMaterial({ color: 0xf1e8d2, roughness: 0.85, metalness: 0.02 });
  const pagesMesh = new THREE.InstancedMesh(geoPages, matPages, n);
  const shellMesh = new THREE.InstancedMesh(geoShell, matShell, n);
  // 光环只给“当前最近的那本书”，远处不画细环，避免地平线上出现碎线
  const ringA = new THREE.InstancedMesh(geoRing, matRing, 1);
  const ringB = new THREE.InstancedMesh(geoRing, matRing, 1);
  ringA.count = 1;
  ringB.count = 1;
  const shadows = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2.8, 2.8),
    new THREE.MeshBasicMaterial({
      map: radialTexture('rgba(0,0,0,0.55)', 'rgba(0,0,0,0)'),
      transparent: true,
      depthWrite: false,
      fog: true,
    }),
    n,
  );

  const phaseAttr = new Float32Array(n);
  const colors = new Float32Array(n * 3);
  bookMesh.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);

  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const sVec = new THREE.Vector3(1, 1, 1);
  const m = new THREE.Matrix4();

  books.forEach((b, i) => {
    phaseAttr[i] = b.phase;
    colors[i * 3] = b.accent.r;
    colors[i * 3 + 1] = b.accent.g;
    colors[i * 3 + 2] = b.accent.b;

    // 书本：略微倾斜，像被托在掌心
    e.set(0.12, b.phase * Math.PI * 2, -0.16);
    q.setFromEuler(e);
    m.compose(p.set(b.x, b.y, b.z), q, sVec.set(1, 1, 1));
    bookMesh.setMatrixAt(i, m);
    m.compose(p.set(b.x, b.y + 0.035, b.z), q, sVec.set(1, 1, 1));
    pagesMesh.setMatrixAt(i, m);

    m.compose(p.set(b.x, b.y, b.z), new THREE.Quaternion(), sVec.set(1, 1, 1));
    shellMesh.setMatrixAt(i, m);


    // 落地投影
    q.setFromEuler(e.set(-Math.PI / 2, 0, 0));
    const groundY = terrain.heightAt(b.x, b.z) + 0.08;
    m.compose(p.set(b.x, groundY, b.z), q, sVec.set(1, 1, 1));
    shadows.setMatrixAt(i, m);
  });

  geoShell.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phaseAttr, 1));
  bookMesh.instanceColor.needsUpdate = true;
  [bookMesh, pagesMesh, shellMesh, ringA, ringB, shadows].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  });
  shadows.renderOrder = -0.5;

  // 书名浮层：场景里只存在一个，跟着当前焦点书走
  const labelCanvasRefs = { key: null };
  const labelSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    opacity: 0,
  }));
  labelSprite.scale.set(6.4, 3.2, 1);
  labelSprite.center.set(0.5, 0);
  labelSprite.renderOrder = 10;
  group.add(labelSprite);

  const target = { index: -1, book: null };
  const tmpV = new THREE.Vector3();
  const camDir = new THREE.Vector3();

  function hideLabel() {
    if (target.index !== -1) {
      labelSprite.material.opacity = 0;
      labelCanvasRefs.key = null;
    }
    target.index = -1;
    target.book = null;
  }

  function setLabel(book) {
    const key = book.title + '|' + book.one;
    if (labelCanvasRefs.key !== key) {
      labelSprite.material.map = labelTexture({
        title: book.title,
        sub: book.one,
        accent: '#' + book.accent.getHexString(),
      });
      labelSprite.material.needsUpdate = true;
      labelCanvasRefs.key = key;
    }
    labelSprite.position.set(book.x, book.y + 2.5, book.z);
    labelSprite.material.opacity = 1;
  }

  return {
    group,
    books,
    count: n,
    meshes: { bookMesh, pagesMesh, shellMesh, ringA, ringB, shadows },

    /** 视线里最近、且在交互距离内的那本 */
    findTarget(camera, range, coneCos) {
      camera.getWorldDirection(camDir);
      let best = null;
      let bestScore = -1;
      for (const b of books) {
        tmpV.set(b.x, b.y, b.z).sub(camera.position);
        const dist = tmpV.length();
        if (dist > range) continue;
        const cos = tmpV.normalize().dot(camDir);
        if (cos < coneCos) continue;
        const score = cos * 2 - dist / range;
        if (score > bestScore) {
          bestScore = score;
          best = b;
        }
      }
      return best;
    },

    setTarget(book) {
      if (!book) {
        hideLabel();
        return;
      }
      if (target.index === book.index) return;
      target.index = book.index;
      target.book = book;
      setLabel(book);
    },

    get target() {
      return target.book;
    },

    update(time, night, cameraPos) {
      if (target.index === -1) {
        const hide = new THREE.Matrix4().makeScale(0.0001, 0.0001, 0.0001);
        ringA.setMatrixAt(0, hide);
        ringB.setMatrixAt(0, hide);
        ringA.instanceMatrix.needsUpdate = true;
        ringB.instanceMatrix.needsUpdate = true;
      }
      matShell.uniforms.uTime.value = time;
      matShell.uniforms.uNight.value = night;
      matRing.opacity = 0.14 + night * 0.3;
      matRing.color.copy(matRing.color);

      const t = time;
      for (let i = 0; i < n; i++) {
        const b = books[i];
        const near = cameraPos ? Math.abs(cameraPos.x - b.x) < 70 && Math.abs(cameraPos.z - b.z) < 70 : false;
        if (!near && i !== target.index) continue;

        const bob = Math.sin(t * 0.85 + b.phase * 6.2831) * 0.14;
        const spin = t * 0.22 + b.phase * 6.2831;
        const focused = i === target.index;
        const grow = focused ? 1.28 : 1;

        e.set(0.12, spin, -0.16);
        q.setFromEuler(e);
        m.compose(p.set(b.x, b.y + bob, b.z), q,
          sVec.set(grow, grow, grow));
        bookMesh.setMatrixAt(i, m);
        m.compose(p.set(b.x, b.y + bob + 0.035, b.z), q, sVec.set(grow, grow, grow));
        pagesMesh.setMatrixAt(i, m);

        m.compose(p.set(b.x, b.y + bob, b.z), new THREE.Quaternion(),
          sVec.set(grow, grow, grow));
        shellMesh.setMatrixAt(i, m);

        bookMesh.instanceMatrix.needsUpdate = true;
        pagesMesh.instanceMatrix.needsUpdate = true;
        shellMesh.instanceMatrix.needsUpdate = true;

        if (focused) {
          q.setFromEuler(e.set(t * 0.5, 0.4, 0.36));
          m.compose(p.set(b.x, b.y + bob, b.z), q, sVec.set(1.12, 1.12, 1.12));
          ringA.setMatrixAt(0, m);
          q.setFromEuler(e.set(-t * 0.36, 0, -0.55));
          m.compose(p.set(b.x, b.y + bob, b.z), q, sVec.set(0.96, 0.96, 0.96));
          ringB.setMatrixAt(0, m);
          ringA.instanceMatrix.needsUpdate = true;
          ringB.instanceMatrix.needsUpdate = true;
        }
      }
    },

    /** 当前聚焦的书在屏幕上的位置（给 HUD 提示用） */
    screenPos(camera, out = { x: 0, y: 0 }) {
      const b = target.book;
      if (!b) return null;
      tmpV.set(b.x, b.y + 1.6, b.z).project(camera);
      out.x = (tmpV.x * 0.5 + 0.5) * 100;
      out.y = (-tmpV.y * 0.5 + 0.5) * 100;
      return out;
    },
  };
}
