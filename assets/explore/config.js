/**
 * 星骸群岛 · 全局配置
 * 只放数据与常量：改色、改岛、改画质都从这里下手，不要写逻辑。
 */

// 三档画质。perf.js 会在这三档之间自适应，也可用 ?quality=high|mid|low 锁定。
export const QUALITY = {
  high: { name: '高', pixelRatio: 1.6, seaSeg: 120, particleScale: 1.0, relicShell: 1, aurora: 1, beams: 1, maxBooksDetailed: 8 },
  mid: { name: '中', pixelRatio: 1.25, seaSeg: 80, particleScale: 0.6, relicShell: 1, aurora: 1, beams: 1, maxBooksDetailed: 6 },
  low: { name: '低', pixelRatio: 1.0, seaSeg: 40, particleScale: 0.3, relicShell: 0, aurora: 0, beams: 0, maxBooksDetailed: 4 },
};

// 世界常量
export const WORLD = {
  seaLevel: 0,
  oceanSize: 4000,
  fogDensity: 0.00125,
  eyeHeight: 1.72,
  walkSpeed: 6.4,
  runSpeed: 11.2,
  jumpSpeed: 6.2,
  gravity: 19.6,
  interactRange: 7.2,
  interactCone: 0.62,   // cos 值越大越窄（0.62 ≈ 51.7°）
  dayLength: 480,       // 秒／一昼夜
  spawn: [0, 0],
};

/**
 * 五座岛 + 一座落脚小岛。
 * radius 同时决定岛的大小与书的位置分布；height 是主峰高度。
 */
export const ISLANDS = [
  {
    id: 'spawn', name: '着陆点', biome: 'spawn', cat: null,
    x: 0, z: 0, radius: 23, height: 5.2, rough: 0.16, books: 0,
  },
  {
    id: 'ai', name: '翡翠深渊', biome: 'jungle', cat: 'ai',
    x: -10, z: -158, radius: 62, height: 15, books: 53,
  },
  {
    id: 'software', name: '锈红荒原', biome: 'wasteland', cat: 'software',
    x: 168, z: -46, radius: 54, height: 11, books: 44,
  },
  {
    id: 'hardware', name: '幽沼', biome: 'swamp', cat: 'hardware',
    x: 112, z: 132, radius: 38, height: 5.5, books: 16,
  },
  {
    id: 'frontier', name: '晶簇高地', biome: 'crystal', cat: 'frontier',
    x: -122, z: 128, radius: 44, height: 17, books: 17,
  },
  {
    id: 'culture', name: '余烬环礁', biome: 'ember', cat: 'culture',
    x: -172, z: -44, radius: 24, height: 7.5, books: 1,
  },
];

/**
 * 生物群系色板。day/night 两套，由 sky.js 按太阳高度插值。
 * ground/rock 给地形顶点色，flora 给植被，glow 给夜间自发光，fog 给雾。
 */
export const BIOMES = {
  spawn: {
    ground: [0x6b7c86, 0x4b585f], rock: 0x5c6870, sand: 0x85929a,
    flora: 0x4a5b64, glow: 0xbfe8ff, fog: [0x1b2833, 0x0b1117],
  },
  jungle: {
    ground: [0x4e7c56, 0x33593d], rock: 0x4a6350, sand: 0x74805e,
    flora: 0x2f5f3f, glow: 0x74ffc0, fog: [0x183626, 0x081410],
  },
  wasteland: {
    ground: [0x9a5f42, 0x6d3f2c], rock: 0x5e463b, sand: 0xa8805e,
    flora: 0x6b4632, glow: 0xff9a55, fog: [0x4a2a20, 0x180c09],
  },
  swamp: {
    ground: [0x415847, 0x2a3c31], rock: 0x3a463d, sand: 0x53614c,
    flora: 0x2b3a30, glow: 0x9dffb4, fog: [0x1c2b25, 0x080f0c],
  },
  crystal: {
    ground: [0x42597c, 0x2b3a56], rock: 0x3a4a6c, sand: 0x5f7292,
    flora: 0x33456b, glow: 0x9fd8ff, fog: [0x1b2540, 0x0a0e1c],
  },
  ember: {
    ground: [0x4d3a37, 0x302326], rock: 0x3f3033, sand: 0x5c443c,
    flora: 0x3a2c2c, glow: 0xff7145, fog: [0x33201b, 0x120a08],
  },
};

// 天空四段色板：按太阳高度 e（-1..1）插值。数值是 sRGB 十六进制。
export const SKY = {
  night:    { top: 0x05070f, mid: 0x0b1020, hor: 0x141a28, sun: 0x2a3a66 },
  dawn:     { top: 0x2c3a63, mid: 0x6d5a7c, hor: 0xd98b5f, sun: 0xffb066 },
  day:      { top: 0x3d78b8, mid: 0x88b6d8, hor: 0xcfe0e6, sun: 0xfff2cc },
  dusk:     { top: 0x232a52, mid: 0x6a4a6a, hor: 0xc4643f, sun: 0xff7a3c },
  auroraColor: 0x58ffd2,
};

export function islandById(id) {
  return ISLANDS.find((i) => i.id === id) || null;
}

export function qualityTier(mode) {
  return QUALITY[mode] || QUALITY.mid;
}
