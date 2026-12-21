/**
 * 海面：以相机为中心的“圆盘网格”——近处密、远处疏，
 * 一张几何就能同时满足近景细节与地平线，不需要远近两层拼。
 */
import * as THREE from '../vendor/three.module.min.js';
import { WORLD } from '../config.js';

const VERT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uOrigin;
  varying vec3 vWorld;
  varying vec3 vNormalW;

  float wave(vec2 p, float t) {
    return sin(p.x * 0.055 + t * 0.85) * 0.55
         + sin(p.y * 0.043 - t * 0.62) * 0.42
         + sin((p.x + p.y) * 0.021 + t * 0.33) * 0.30;
  }

  void main() {
    vec2 wxz = position.xz + uOrigin;
    float h = wave(wxz, uTime);
    float e = 2.0;
    float hx = wave(wxz + vec2(e, 0.0), uTime) - h;
    float hz = wave(wxz + vec2(0.0, e), uTime) - h;
    vec3 n = normalize(vec3(-hx / e, 1.0, -hz / e));

    vWorld = vec3(wxz.x, h, wxz.y);
    vNormalW = n;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vWorld;
  varying vec3 vNormalW;

  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyColor;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uGlow;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uNight;
  uniform vec4 uIslands[6];

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorld);
    vec3 n = normalize(vNormalW);
    float ripple = sin(vWorld.x * 1.7 + uTime * 1.6) * sin(vWorld.z * 1.9 - uTime * 1.2);
    n = normalize(n + vec3(ripple, 0.0, ripple) * 0.03);

    float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
    vec3 base = mix(uDeep, uShallow, 0.25 + fres * 0.75);

    vec3 refl = reflect(-uSunDir, n);
    float spec = pow(max(dot(refl, viewDir), 0.0), 260.0);
    base += uSunColor * spec * 3.2;
    float sheen = pow(max(dot(refl, viewDir), 0.0), 14.0);
    base += uSunColor * sheen * 0.14;

    // 岛岸：浅水提亮 + 一条柔和的浪沫
    float shore = 0.0;
    for (int i = 0; i < 6; i++) {
      vec4 isl = uIslands[i];
      if (isl.z <= 0.0) continue;
      float d = distance(vWorld.xz, isl.xy);
      shore = max(shore, smoothstep(isl.z + isl.w, isl.z - isl.w * 0.35, d));
    }
    float sparkle = pow(0.5 + 0.5 * sin(vWorld.x * 3.7 + uTime * 2.4) * sin(vWorld.z * 4.3 - uTime * 1.9), 26.0);
    base += uSunColor * sparkle * 0.5 * (1.0 - uNight * 0.7);

    float shoal = 0.5 + 0.5 * sin(vWorld.x * 0.021 + sin(vWorld.z * 0.017) * 2.0 + uTime * 0.15);
    base = mix(base, uShallow * 1.25, shoal * 0.22 + shore * 0.45);
    float foamNoise = 0.5 + 0.5 * sin(vWorld.x * 0.9 + vWorld.z * 1.15 + uTime * 2.2)
                            * sin(vWorld.z * 0.7 - uTime * 1.6);
    float foam = smoothstep(0.80, 0.99, shore) * smoothstep(0.4, 0.95, foamNoise);
    base += vec3(0.88, 0.95, 1.0) * foam * 0.22;

    base = mix(base, uSkyColor, 0.05 + min(fres, 0.55) * 0.30);
    base += uGlow * uNight * (0.16 + 0.2 * sin(vWorld.x * 0.02 + vWorld.z * 0.03 + uTime * 0.4));

    float dist = length(cameraPosition - vWorld);
    float fog = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
    base = mix(base, uFogColor, clamp(fog, 0.0, 1.0));

    gl_FragColor = vec4(base, 1.0);
  }
`;

/** 圆盘网格：半径按幂次分布，近处格子细、远处格子粗 */
function discGeometry(rings, sectors, maxRadius) {
  const positions = [];
  const indices = [];
  positions.push(0, 0, 0);
  for (let r = 1; r <= rings; r++) {
    const rad = maxRadius * Math.pow(r / rings, 2.1);
    for (let s = 0; s < sectors; s++) {
      const a = (s / sectors) * Math.PI * 2;
      positions.push(Math.cos(a) * rad, 0, Math.sin(a) * rad);
    }
  }
  for (let s = 0; s < sectors; s++) {
    indices.push(0, 1 + s, 1 + ((s + 1) % sectors));
  }
  for (let r = 1; r < rings; r++) {
    const base0 = 1 + (r - 1) * sectors;
    const base1 = 1 + r * sectors;
    for (let s = 0; s < sectors; s++) {
      const a = base0 + s;
      const b = base0 + ((s + 1) % sectors);
      const c = base1 + s;
      const d = base1 + ((s + 1) % sectors);
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createOcean(scene, islands, tier) {
  let rings = 48;
  let sectors = Math.max(48, Math.round(tier.seaSeg * 1.1));
  const maxRadius = WORLD.oceanSize * 0.62;
  const geo = discGeometry(rings, sectors, maxRadius);

  const islandData = [];
  for (let i = 0; i < 6; i++) {
    const isl = islands[i];
    islandData.push(new THREE.Vector4(
      isl ? isl.x : 0, isl ? isl.z : 0, isl ? isl.radius : -1, isl ? isl.radius * 0.3 : 0,
    ));
  }

  const uniforms = {
    uTime: { value: 0 },
    uOrigin: { value: new THREE.Vector2(0, 0) },
    uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.7) },
    uSunColor: { value: new THREE.Color(0xfff0cc) },
    uSkyColor: { value: new THREE.Color(0x9fc4dd) },
    uDeep: { value: new THREE.Color(0x0b2430) },
    uShallow: { value: new THREE.Color(0x1d5a63) },
    uGlow: { value: new THREE.Color(0x3fd0c0) },
    uFogColor: { value: new THREE.Color(0x9fb8c4) },
    uFogDensity: { value: WORLD.fogDensity },
    uNight: { value: 0 },
    uIslands: { value: islandData },
  };

  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms, vertexShader: VERT, fragmentShader: FRAG, fog: false,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  scene.add(mesh);

  let ringsNow = rings;
  let sectorsNow = sectors;

  function setSegments(seg) {
    const s = Math.max(40, Math.round(seg * 1.1));
    if (s === sectorsNow) return;
    sectorsNow = s;
    mesh.geometry.dispose();
    mesh.geometry = discGeometry(ringsNow, sectorsNow, maxRadius);
  }

  return {
    mesh,
    uniforms,
    setSegments,
    update({ time, cameraPos, sunDir, sunColor, skyColor, deep, shallow, glow, fogColor, night }) {
      uniforms.uTime.value = time;
      if (cameraPos) {
        // 网格跟着相机走，但吸附到 4m 网格，避免顶点在水面上滑动
        uniforms.uOrigin.value.set(Math.round(cameraPos.x / 4) * 4, Math.round(cameraPos.z / 4) * 4);
      }
      if (sunDir) uniforms.uSunDir.value.copy(sunDir);
      if (sunColor) uniforms.uSunColor.value.copy(sunColor);
      if (skyColor) uniforms.uSkyColor.value.copy(skyColor);
      if (deep) uniforms.uDeep.value.copy(deep);
      if (shallow) uniforms.uShallow.value.copy(shallow);
      if (glow) uniforms.uGlow.value.copy(glow);
      if (fogColor) uniforms.uFogColor.value.copy(fogColor);
      uniforms.uNight.value = night;
    },
  };
}
