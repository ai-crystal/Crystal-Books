/**
 * 植被与地标：每个群系一组实例化几何 + 一层发光粒子。
 * 全部 InstancedMesh / Points，一岛最多 3 个 draw call。
 */
import * as THREE from '../vendor/three.module.min.js';
import { BIOMES } from '../config.js';
import { islandHeight, slopeAt } from './terrain.js';
import { mulberry32, clamp, fbm } from '../core/noise.js';
import { radialTexture } from '../core/assets.js';

/** 在岛上撒点：避开悬崖与水下，返回 {x, y, z, r, a} */
function scatter(isl, count, rand, minU = 0.22, maxU = 0.94, books = []) {
  const out = [];
  const near = books.filter((b) => b.island === isl);
  let guard = 0;
  while (out.length < count && guard++ < count * 30) {
    const a = rand() * Math.PI * 2;
    const r = isl.radius * (minU + Math.sqrt(rand()) * (maxU - minU));
    const x = isl.x + Math.cos(a) * r;
    const z = isl.z + Math.sin(a) * r;
    const h = islandHeight(isl, x, z);
    if (h < 0.9) continue;
    if (slopeAt(isl, x, z) > 0.85) continue;
    // 成簇生长：噪声低的地方留空，让岛上有林间空地
    const density = fbm(x * 0.045 + 5.1, z * 0.045 - 2.7, 3, (isl.seed || 3) + 13);
    if (density < 0.42) continue;
    // 给书本留出空地，别让树干贴在光茧旁边
    if (near.some((b) => Math.hypot(b.x - x, b.z - z) < 6.2)) continue;
    out.push({ x, y: h, z, r, a });
  }
  return out;
}

function instanced(geo, mat, items, place) {
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const e = new THREE.Euler();
  items.forEach((it, i) => {
    const t = place(it, i);
    p.set(it.x, it.y + (t.dy || 0), it.z);
    e.set(t.rx || 0, t.ry || 0, t.rz || 0);
    q.setFromEuler(e);
    s.set(t.sx || 1, t.sy || 1, t.sz || 1);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function glowPoints(points, color, size, opacity) {
  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(points.length * 3);
  points.forEach((p, i) => {
    arr[i * 3] = p.x;
    arr[i * 3 + 1] = p.y + (p.dy || 0.8);
    arr[i * 3 + 2] = p.z;
  });
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size,
    map: radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 64),
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    fog: true,
  });
  return new THREE.Points(geo, mat);
}

export function createFlora(scene, islands, tier, books = []) {
  const group = new THREE.Group();
  group.name = 'flora';
  scene.add(group);

  const glows = [];
  const details = [];

  for (const isl of islands) {
    const palette = BIOMES[isl.biome];
    const rand = mulberry32(isl.seed * 31 + 7);
    const count = Math.round(isl.radius * 1.35);
    const spots = scatter(isl, count, rand, 0.22, 0.94, books);
    const matFlat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette.flora).offsetHSL(0, 0.04, 0.12),
      flatShading: true,
      roughness: 0.9,
      metalness: 0.04,
      emissive: new THREE.Color(palette.glow),
      emissiveIntensity: 0.05,
    });

    if (isl.biome === 'jungle') {
      // 藤柱：上细下粗的高柱，微微倾斜
      const geo = new THREE.CylinderGeometry(0.22, 0.72, 1, 10, 1, false);
      geo.translate(0, 0.5, 0);
      spots.forEach((sp) => { sp.hgt = 5 + rand() * 8; });
      const mesh = instanced(geo, matFlat, spots, (it) => ({
        sy: it.hgt,
        sx: 0.8 + rand() * 0.45,
        sz: 0.8 + rand() * 0.45,
        rz: (rand() - 0.5) * 0.14,
        rx: (rand() - 0.5) * 0.14,
        ry: rand() * Math.PI,
      }));
      group.add(mesh);
      details.push(mesh);
      // 树冠：几团低模球，让丛林在远处也有体积
      const canopyGeo = new THREE.IcosahedronGeometry(1, 0);
      const canopyMat = new THREE.MeshStandardMaterial({
        color: 0x3f7049, flatShading: true, roughness: 0.95,
        emissive: new THREE.Color(palette.glow), emissiveIntensity: 0.03,
      });
      const canopies = instanced(canopyGeo, canopyMat, spots, (it) => ({
        sx: 1.9 + rand() * 2.2,
        sy: 1.3 + rand() * 1.6,
        sz: 1.9 + rand() * 2.2,
        dy: it.hgt * (0.86 + rand() * 0.12),
        ry: rand() * Math.PI,
      }));
      group.add(canopies);
      details.push(canopies);
      const spores = spots.slice(0, Math.round(spots.length * 2.4 * tier.particleScale));
      glows.push(glowPoints(
        spores.map((p) => ({ ...p, dy: 1.6 + rand() * 9 })),
        palette.glow, 1.1, 0.5,
      ));
    } else if (isl.biome === 'wasteland') {
      // 断裂巨构：倾斜的厚板
      const geo = new THREE.BoxGeometry(1, 1, 0.26);
      geo.translate(0, 0.5, 0);
      const mesh = instanced(geo, matFlat, spots, () => ({
        sy: 7 + rand() * 13,
        sx: 1.3 + rand() * 2.1,
        sz: 1,
        rz: (rand() - 0.5) * 0.55,
        rx: (rand() - 0.5) * 0.28,
        ry: rand() * Math.PI,
      }));
      group.add(mesh);
      details.push(mesh);
      // 塌陷的矮块，压出层次
      const blocks = scatter(isl, Math.round(spots.length * 1.1 * tier.particleScale), rand, 0.2, 0.96, books);
      const cube = new THREE.BoxGeometry(1, 1, 1);
      cube.translate(0, 0.4, 0);
      const blockMesh = instanced(cube, matFlat, blocks, () => ({
        sx: 2 + rand() * 5,
        sy: 0.8 + rand() * 2.6,
        sz: 2 + rand() * 5,
        ry: rand() * Math.PI,
        rz: (rand() - 0.5) * 0.12,
      }));
      group.add(blockMesh);
      details.push(blockMesh);
      glows.push(glowPoints(
        blocks.slice(0, Math.round(blocks.length * 0.7 * tier.particleScale)),
        palette.glow, 0.9, 0.35,
      ));
    } else if (isl.biome === 'swamp') {
      // 枯木：细高树干 + 斜枝
      const trunk = new THREE.CylinderGeometry(0.12, 0.42, 1, 8, 1, true);
      trunk.translate(0, 0.5, 0);
      spots.forEach((sp) => { sp.hgt = 4 + rand() * 7; });
      const mesh = instanced(trunk, matFlat, spots, (it) => ({
        sy: it.hgt,
        rz: (rand() - 0.5) * 0.3,
        ry: rand() * Math.PI,
      }));
      group.add(mesh);
      details.push(mesh);
      const branchGeo = new THREE.CylinderGeometry(0.05, 0.16, 1, 4, 1, true);
      branchGeo.translate(0, 0.5, 0);
      const branches = [];
      spots.forEach((p) => {
        const n = 2 + Math.floor(rand() * 3);
        for (let i = 0; i < n; i++) {
          branches.push({ ...p, dy: p.hgt * (0.42 + rand() * 0.42), rot: rand() * Math.PI * 2, tilt: 0.7 + rand() * 0.7 });
        }
      });
      const bmesh = instanced(branchGeo, matFlat, branches, (it) => ({
        sy: 2.4 + rand() * 3.6,
        ry: it.rot,
        rz: it.tilt,
      }));
      group.add(bmesh);
      details.push(bmesh);
      glows.push(glowPoints(
        spots.slice(0, Math.round(spots.length * 1.6 * tier.particleScale)),
        palette.glow, 1.0, 0.4,
      ));
    } else if (isl.biome === 'crystal') {
      // 晶簇：五棱锥，成组向上
      const geo = new THREE.ConeGeometry(1, 1, 5, 1, false);
      geo.translate(0, 0.5, 0);
      const mesh = instanced(geo, new THREE.MeshStandardMaterial({
        color: palette.flora,
        flatShading: true,
        roughness: 0.25,
        metalness: 0.55,
        emissive: new THREE.Color(palette.glow),
        emissiveIntensity: 0.12,
      }), spots, () => ({
        sy: 3 + rand() * 9,
        sx: 0.4 + rand() * 0.9,
        sz: 0.5 + rand() * 1.1,
        rz: (rand() - 0.5) * 0.3,
        ry: rand() * Math.PI,
      }));
      group.add(mesh);
      details.push(mesh);
      glows.push(glowPoints(
        spots.slice(0, Math.round(spots.length * 1.8 * tier.particleScale)),
        palette.glow, 1.2, 0.55,
      ));
    } else if (isl.biome === 'ember') {
      // 火山岩 + 一座书龛灯塔
      const rock = new THREE.IcosahedronGeometry(1, 0);
      const mesh = instanced(rock, matFlat, spots, () => ({
        sx: 1.4 + rand() * 3,
        sy: 1 + rand() * 2.2,
        sz: 1.4 + rand() * 3,
        rx: rand() * Math.PI,
        ry: rand() * Math.PI,
        dy: -0.2,
      }));
      group.add(mesh);
      details.push(mesh);
      glows.push(glowPoints(
        spots.map((p) => ({ ...p, dy: 0.6 + rand() * 3 })),
        palette.glow, 0.85, 0.5,
      ));
      // 书龛：一根细塔 + 顶端发光球，作为这座小岛的地标
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 1.5, 17, 7, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x2a2224, flatShading: true, roughness: 0.8 }),
      );
      const th = islandHeight(isl, isl.x, isl.z);
      tower.position.set(isl.x, th + 8.5, isl.z);
      group.add(tower);
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 16, 12),
        new THREE.MeshBasicMaterial({ color: palette.glow, transparent: true, opacity: 0.75 }),
      );
      orb.position.set(isl.x, th + 18.4, isl.z);
      group.add(orb);
      glows.push(glowPoints([{ x: isl.x, y: th + 18.4, z: isl.z }], palette.glow, 7, 0.5));
    } else if (isl.biome === 'spawn') {
      // 着陆点：一块碑 + 一圈灯
      const stone = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 4.6, 0.5),
        new THREE.MeshStandardMaterial({
          color: 0x6b7d88, flatShading: true, roughness: 0.55,
          emissive: new THREE.Color(palette.glow), emissiveIntensity: 0.06,
        }),
      );
      const bx = isl.x - isl.radius * 0.52;
      const bz = isl.z - isl.radius * 0.42;
      const h = islandHeight(isl, bx, bz);
      stone.position.set(bx, h + 2.2, bz);
      stone.rotation.y = 0.4;
      group.add(stone);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(2.2, 0.05, 6, 44),
        new THREE.MeshBasicMaterial({ color: palette.glow, transparent: true, opacity: 0.7 }),
      );
      halo.position.set(bx, h + 0.9, bz);
      halo.rotation.x = Math.PI / 2;
      group.add(halo);
      details.push(halo);
      // 礁石与小石子，给近景一点细节
      const pebbleGeo = new THREE.IcosahedronGeometry(1, 0);
      const pebbles = instanced(pebbleGeo, matFlat, spots.slice(0, 18), () => ({
        sx: 0.28 + rand() * 0.5,
        sy: 0.16 + rand() * 0.32,
        sz: 0.28 + rand() * 0.5,
        rx: rand() * Math.PI,
        ry: rand() * Math.PI,
        dy: -0.15,
      }));
      group.add(pebbles);
      details.push(pebbles);
      glows.push(glowPoints(spots.slice(0, 18), palette.glow, 0.8, 0.4));
    }

    spots.length = 0;
  }

  glows.forEach((g) => group.add(g));

  return {
    group,
    /** 夜间把发光粒子与晶体的自发光推上去 */
    setNight(night) {
      glows.forEach((g) => {
        g.material.opacity = clamp(0.28 + night * 0.55, 0, 1);
        g.material.size = g.material.size * 0.0 + (0.85 + night * 0.5);
      });
      details.forEach((m) => {
        const mat = m.material;
        if (mat && mat.emissive) mat.emissiveIntensity = 0.06 + night * 0.3;
      });
    },
    update(time) {
      // 灯环缓慢旋转
      details.forEach((m, i) => {
        if (m.geometry && m.geometry.type === 'TorusGeometry') {
          m.rotation.z = time * 0.25;
        }
      });
    },
  };
}
