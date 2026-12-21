/**
 * 天空穹顶：四段色板插值 + 太阳/月亮 + 星野 + 极光 + 薄云。
 * 一个球、一个 shader，太阳高度 uSunY 由 main.js 每帧写入。
 */
import * as THREE from '../vendor/three.module.min.js';
import { SKY } from '../config.js';

const VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_Position.z = gl_Position.w; // 永远在最远处
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vDir;

  uniform float uTime;
  uniform float uSunY;        // -1..1
  uniform vec3 uNightTop, uNightMid, uNightHor, uNightSun;
  uniform vec3 uDawnTop, uDawnMid, uDawnHor, uDawnSun;
  uniform vec3 uDayTop, uDayMid, uDayHor, uDaySun;
  uniform vec3 uDuskTop, uDuskMid, uDuskHor, uDuskSun;
  uniform vec3 uAurora;
  uniform float uAuroraAmount;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.07; a *= 0.5; }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    float up = clamp(d.y, -1.0, 1.0);

    // 四段：夜 → 拂晓 → 白天 → 黄昏，用太阳高度与“上/下”两侧权重插值
    float dayAmt = smoothstep(-0.12, 0.22, uSunY);
    float duskAmt = 1.0 - abs(smoothstep(-0.05, 0.35, abs(uSunY)));
    vec3 top = mix(uNightTop, mix(uDawnTop, uDayTop, smoothstep(0.05, 0.55, uSunY)), dayAmt);
    vec3 mid = mix(uNightMid, mix(uDawnMid, uDayMid, smoothstep(0.05, 0.55, uSunY)), dayAmt);
    vec3 hor = mix(uNightHor, mix(uDawnHor, uDayHor, smoothstep(0.02, 0.45, uSunY)), dayAmt);
    top = mix(top, uDuskTop, duskAmt * 0.55);
    mid = mix(mid, uDuskMid, duskAmt * 0.65);
    hor = mix(hor, uDuskHor, duskAmt * 0.8);

    float t = clamp(up * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(hor, mid, smoothstep(0.5, 0.72, t));
    col = mix(col, top, smoothstep(0.68, 1.0, t));

    // 太阳与光晕
    vec3 sunDir = normalize(vec3(0.38, uSunY, 0.86));
    float sunDot = max(dot(d, sunDir), 0.0);
    vec3 sunCol = mix(uNightSun, uDaySun, dayAmt);
    col += sunCol * pow(sunDot, 900.0) * 2.4;
    col += sunCol * pow(sunDot, 26.0) * 0.30;
    // 地平线附近的太阳染色
    col += sunCol * pow(sunDot, 5.0) * 0.10 * (1.0 - smoothstep(0.1, 0.5, up));

    // 月亮（与太阳反向）
    vec3 moonDir = normalize(vec3(-0.42, -uSunY * 0.92, -0.72));
    float moonDot = max(dot(d, moonDir), 0.0);
    float nightAmt = 1.0 - dayAmt;
    col += vec3(0.72, 0.80, 0.95) * pow(moonDot, 2200.0) * 1.8 * nightAmt;
    col += vec3(0.42, 0.55, 0.80) * pow(moonDot, 40.0) * 0.16 * nightAmt;

    // 地平线以下：交给海雾，避免星星“掉进海里”
    float below = smoothstep(0.06, -0.06, up);

    // 星野
    if (nightAmt > 0.01 && below < 0.98) {
      vec2 sp = d.xz / max(0.12, d.y + 0.45) * 3.2;
      float stars = 0.0;
      for (int i = 0; i < 3; i++) {
        float sc = 1.0 + float(i) * 1.9;
        float s = hash(floor(sp * 42.0 * sc));
        stars += step(0.9955, s) * (0.55 + 0.45 * hash(floor(sp * 8.0) + float(i)));
      }
      float twinkle = 0.75 + 0.25 * sin(uTime * 1.7 + sp.x * 12.0);
      col += vec3(0.85, 0.92, 1.0) * stars * twinkle * nightAmt * 0.9 * (1.0 - below);

      // 极光：两条带，噪声明暗，只在夜里
      float band = sin(d.x * 3.1 + uTime * 0.05) * 0.5 + 0.5;
      float band2 = sin(d.x * 1.7 - d.z * 2.2 + uTime * 0.03) * 0.5 + 0.5;
      float auroraMask = smoothstep(0.12, 0.55, d.y) * smoothstep(0.95, 0.35, d.y);
      float auroraN = fbm(vec2(d.x * 3.0 + uTime * 0.06, d.z * 2.0 - uTime * 0.04));
      col += uAurora * auroraMask * (band * 0.55 + band2 * 0.35) * auroraN
             * nightAmt * uAuroraAmount * 0.85 * (1.0 - below);
    }

    // 异星巨行星：固定在天空一角的球面斑，带晨昏线与大气辉光
    vec3 planetDir = normalize(vec3(-0.62, 0.34, -0.46));
    float pd = dot(d, planetDir);
    float planetDisc = smoothstep(0.9865, 0.9885, pd);
    float planetLimb = pow(max(pd, 0.0), 220.0) * 0.35;
    float terminator = smoothstep(-0.35, 0.55, dot(d, sunDir) * 0.6 + 0.35);
    vec3 planetBase = mix(vec3(0.30, 0.40, 0.58), vec3(0.86, 0.70, 0.48), dayAmt * 0.55);
    col += planetBase * planetDisc * (0.35 + 0.65 * terminator) * (1.0 - below);
    col += mix(vec3(0.35, 0.55, 0.85), vec3(0.95, 0.80, 0.55), dayAmt)
           * planetLimb * (0.6 + 0.4 * nightAmt) * (1.0 - below);

    // 高空薄云：白天可见，夜里只剩一点轮廓
    if (up > 0.02) {
      vec2 cp = d.xz / (up + 0.22) * 1.6 + vec2(uTime * 0.004, uTime * 0.002);
      float cl = fbm(cp * 1.5);
      float cloud = smoothstep(0.56, 0.86, cl) * smoothstep(0.0, 0.35, up);
      vec3 cloudCol = mix(vec3(0.06, 0.09, 0.14), vec3(0.92, 0.94, 0.96), dayAmt);
      col = mix(col, cloudCol, cloud * (0.28 + 0.26 * dayAmt));
    }

    col = mix(col, hor * 0.85, below * 0.92);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createSky(scene) {
  const uniforms = {
    uTime: { value: 0 },
    uSunY: { value: 0.4 },
    uNightTop: { value: new THREE.Color(SKY.night.top) },
    uNightMid: { value: new THREE.Color(SKY.night.mid) },
    uNightHor: { value: new THREE.Color(SKY.night.hor) },
    uNightSun: { value: new THREE.Color(SKY.night.sun) },
    uDawnTop: { value: new THREE.Color(SKY.dawn.top) },
    uDawnMid: { value: new THREE.Color(SKY.dawn.mid) },
    uDawnHor: { value: new THREE.Color(SKY.dawn.hor) },
    uDawnSun: { value: new THREE.Color(SKY.dawn.sun) },
    uDayTop: { value: new THREE.Color(SKY.day.top) },
    uDayMid: { value: new THREE.Color(SKY.day.mid) },
    uDayHor: { value: new THREE.Color(SKY.day.hor) },
    uDaySun: { value: new THREE.Color(SKY.day.sun) },
    uDuskTop: { value: new THREE.Color(SKY.dusk.top) },
    uDuskMid: { value: new THREE.Color(SKY.dusk.mid) },
    uDuskHor: { value: new THREE.Color(SKY.dusk.hor) },
    uDuskSun: { value: new THREE.Color(SKY.dusk.sun) },
    uAurora: { value: new THREE.Color(SKY.auroraColor) },
    uAuroraAmount: { value: 1 },
  };

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1800, 40, 24),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  scene.add(mesh);

  return {
    mesh,
    uniforms,
    update(time, sunY) {
      uniforms.uTime.value = time;
      uniforms.uSunY.value = sunY;
    },
    setAurora(amount) {
      uniforms.uAuroraAmount.value = amount;
    },
  };
}

/** 太阳/月亮的方向（与 shader 内保持一致），供灯光与海面使用 */
export function sunDirection(sunY, out = new THREE.Vector3()) {
  return out.set(0.38, sunY, 0.86).normalize();
}
