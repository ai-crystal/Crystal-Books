/**
 * 岛屿地形：噪声高度场 → 低模网格 + 顶点色分层（沙/土/岩）。
 * 同时导出 islandHeight()，玩家走位、书本落位、植被摆放都用同一个函数，
 * 保证“看起来站得住”和“实际站得住”是同一套数据。
 */
import * as THREE from '../vendor/three.module.min.js';
import { BIOMES } from '../config.js';
import { fbm, smoothstep, clamp } from '../core/noise.js';

const BATHY = -11;

export function islandHeight(isl, x, z) {
  const dx = x - isl.x;
  const dz = z - isl.z;
  const d = Math.hypot(dx, dz);
  const u = d / isl.radius;
  if (u > 1.45) return BATHY;

  // 岛体：圆顶一直撑到 u≈0.96，再陡落入水；噪声在边缘自动收敛，不会在岸上戳出尖峰
  const rough = isl.rough != null ? isl.rough : 0.5;
  const amp = Math.min(isl.height * rough, isl.radius * 0.16);
  const seed = isl.seed || 7;

  const core = Math.max(0, 1 - Math.pow(Math.min(u, 2.0) / 0.84, 2.0));
  const n = (fbm(dx * 0.032 + 13.7, dz * 0.032 - 5.1, 4, seed) - 0.5) * 2;
  const ridge = Math.pow(Math.abs(fbm(dx * 0.011 - 3.3, dz * 0.011 + 8.9, 3, seed + 19) - 0.5) * 2, 1.5);
  const ridge2 = Math.pow(Math.abs(fbm(dx * 0.036 + 21.1, dz * 0.036 - 14.7, 3, seed + 41) - 0.5) * 2, 1.15);

  let h = isl.height * Math.pow(core, 1.15) + (n * amp + ridge * amp * 0.8 + ridge2 * amp * 0.55) * core;
  h += 1.1 * core;
  h -= Math.max(0, u - 0.84) * ((isl.height + 5) / 0.13);
  return Math.max(h, BATHY);
}

/** 坡度（0 平地，1 垂直），用来区分岩石与草皮，也用来禁止把书放在悬崖上 */
export function slopeAt(isl, x, z) {
  const e = 1.4;
  const h = islandHeight(isl, x, z);
  const hx = islandHeight(isl, x + e, z);
  const hz = islandHeight(isl, x, z + e);
  const g = Math.hypot((hx - h) / e, (hz - h) / e);
  return clamp(g, 0, 1.6);
}

/** 以岛心为原点的圆盘网格：中心密、边缘疏，边缘自然落到水下 */
function islandDisc(maxRadius, rings, sectors) {
  const positions = [0, 0, 0];
  for (let r = 1; r <= rings; r++) {
    const rad = maxRadius * Math.pow(r / rings, 1.7);
    for (let s2 = 0; s2 < sectors; s2++) {
      const a = (s2 / sectors) * Math.PI * 2;
      positions.push(Math.cos(a) * rad, 0, Math.sin(a) * rad);
    }
  }
  const indices = [];
  for (let s2 = 0; s2 < sectors; s2++) {
    indices.push(0, 1 + s2, 1 + ((s2 + 1) % sectors));
  }
  for (let r = 1; r < rings; r++) {
    const b0 = 1 + (r - 1) * sectors;
    const b1 = 1 + r * sectors;
    for (let s2 = 0; s2 < sectors; s2++) {
      const a = b0 + s2;
      const b = b0 + ((s2 + 1) % sectors);
      const c = b1 + s2;
      const d = b1 + ((s2 + 1) % sectors);
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

function colorFor(isl, x, z, h, slope, palette, rand) {
  const sand = new THREE.Color(palette.sand);
  const ground = new THREE.Color(palette.ground[0]).lerp(new THREE.Color(palette.ground[1]), rand() * 0.85);
  const rock = new THREE.Color(palette.rock);

  const shore = smoothstep(1.9, 0.4, h);            // 低处偏沙
  const steep = smoothstep(0.42, 1.0, slope);       // 陡处偏岩
  const c = ground.clone().lerp(sand, shore * 0.8).lerp(rock, steep * 0.85);
  // 微小的明暗扰动，避免大面积纯色
  const tint = 0.92 + rand() * 0.16;
  c.multiplyScalar(tint);
  return c;
}

export function createTerrain(scene, islands) {
  const group = new THREE.Group();
  group.name = 'islands';
  scene.add(group);

  const meshes = [];

  for (const isl of islands) {
    isl.seed = isl.seed || Math.round((Math.abs(isl.x) + Math.abs(isl.z) + isl.radius) * 7 + 11);
    const palette = BIOMES[isl.biome];
    const rings = isl.radius > 50 ? 72 : isl.radius > 30 ? 60 : 44;
    const sectors = isl.radius > 50 ? 140 : isl.radius > 30 ? 116 : 88;
    const maxRadius = isl.radius * 1.42;
    const geo = islandDisc(maxRadius, rings, sectors);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    let seedR = (isl.seed % 997) / 997;
    const rand = () => {
      seedR = (seedR * 9301 + 49297) % 233280;
      return seedR / 233280;
    };

    for (let i = 0; i < pos.count; i++) {
      // 顶点保持“岛屿本地坐标”，高度按世界坐标取样；网格再整体平移到岛上
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const wx = lx + isl.x;
      const wz = lz + isl.z;
      const h = islandHeight(isl, wx, wz);
      pos.setY(i, h);
      const c = colorFor(isl, wx, wz, h, slopeAt(isl, wx, wz), palette, rand);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: false,
      roughness: 0.94,
      metalness: 0.02,
      emissive: new THREE.Color(palette.glow),
      emissiveIntensity: 0.035,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(isl.x, 0, isl.z);
    mesh.name = 'island-' + isl.id;
    group.add(mesh);
    meshes.push({ mesh, island: isl });
  }

  return {
    group,
    meshes,
    heightAt(x, z) {
      let best = BATHY;
      for (const isl of islands) {
        const d = Math.hypot(x - isl.x, z - isl.z);
        if (d > isl.radius * 1.45) continue;
        const h = islandHeight(isl, x, z);
        if (h > best) best = h;
      }
      return best;
    },
    /** 返回脚下所属的岛（用于判断当前在哪个群系） */
    islandAt(x, z) {
      let found = null;
      let bestD = Infinity;
      for (const isl of islands) {
        const d = Math.hypot(x - isl.x, z - isl.z);
        if (d < isl.radius * 1.15 && d < bestD) {
          bestD = d;
          found = isl;
        }
      }
      return found;
    },
  };
}
