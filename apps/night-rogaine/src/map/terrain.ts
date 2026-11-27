/**
 * Deterministic IOF-style terrain generator: seeded value noise + marching squares contours,
 * woodland tint patches, footpaths, and ponds on the 1200 x 900 m campus ground.
 * Shared identically by both Canvas and SVG renderers.
 */

export interface Segment2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ContourLevel {
  elevation: number;
  indexLine: boolean;
  segments: Segment2D[];
}

export interface TerrainMap {
  widthM: number;
  heightM: number;
  contours: ContourLevel[];
  woodlands: { cx: number; cy: number; rx: number; ry: number; rot: number }[];
  ponds: { cx: number; cy: number; rx: number; ry: number; rot: number }[];
  paths: [number, number][][];
}

function hash2D(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);

  const v00 = hash2D(ix, iy, seed);
  const v10 = hash2D(ix + 1, iy, seed);
  const v01 = hash2D(ix, iy + 1, seed);
  const v11 = hash2D(ix + 1, iy + 1, seed);

  const a = v00 + (v10 - v00) * fx;
  const b = v01 + (v11 - v01) * fx;
  return a + (b - a) * fy;
}

function fbm(x: number, y: number, seed: number): number {
  return (
    0.58 * valueNoise(x * 0.0032, y * 0.0032, seed) +
    0.28 * valueNoise(x * 0.0068, y * 0.0068, seed + 17) +
    0.14 * valueNoise(x * 0.014, y * 0.014, seed + 53)
  );
}

/** Marching squares isoline extraction for one elevation threshold. */
function marchingSquares(
  grid: Float32Array,
  cols: number,
  rows: number,
  cellW: number,
  cellH: number,
  threshold: number,
): Segment2D[] {
  const segs: Segment2D[] = [];
  const interp = (a: number, b: number) => {
    const denom = b - a;
    if (Math.abs(denom) < 1e-6) return 0.5;
    return Math.max(0, Math.min(1, (threshold - a) / denom));
  };

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const v0 = grid[r * cols + c]; // TL
      const v1 = grid[r * cols + (c + 1)]; // TR
      const v2 = grid[(r + 1) * cols + (c + 1)]; // BR
      const v3 = grid[(r + 1) * cols + c]; // BL

      const mask =
        (v0 >= threshold ? 8 : 0) |
        (v1 >= threshold ? 4 : 0) |
        (v2 >= threshold ? 2 : 0) |
        (v3 >= threshold ? 1 : 0);

      if (mask === 0 || mask === 15) continue;

      const x = c * cellW;
      const y = r * cellH;
      const top: [number, number] = [x + interp(v0, v1) * cellW, y];
      const right: [number, number] = [x + cellW, y + interp(v1, v2) * cellH];
      const bottom: [number, number] = [x + interp(v3, v2) * cellW, y + cellH];
      const left: [number, number] = [x, y + interp(v0, v3) * cellH];

      const push = (p: [number, number], q: [number, number]) => {
        segs.push({ x1: p[0], y1: p[1], x2: q[0], y2: q[1] });
      };

      switch (mask) {
        case 1:
        case 14:
          push(left, bottom);
          break;
        case 2:
        case 13:
          push(bottom, right);
          break;
        case 3:
        case 12:
          push(left, right);
          break;
        case 4:
        case 11:
          push(top, right);
          break;
        case 5:
          push(left, top);
          push(bottom, right);
          break;
        case 6:
        case 9:
          push(top, bottom);
          break;
        case 7:
        case 8:
          push(left, top);
          break;
        case 10:
          push(left, bottom);
          push(top, right);
          break;
      }
    }
  }
  return segs;
}

const terrainCache = new Map<string, TerrainMap>();

export function generateTerrain(widthM: number, heightM: number, seed = 706): TerrainMap {
  const key = `${widthM}x${heightM}:${seed}`;
  const cached = terrainCache.get(key);
  if (cached) return cached;

  const cols = 49;
  const rows = 37;
  const cellW = widthM / (cols - 1);
  const cellH = heightM / (rows - 1);
  const grid = new Float32Array(cols * rows);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      grid[r * cols + c] = fbm(c * cellW, r * cellH, seed);
    }
  }

  const levels = [0.34, 0.41, 0.48, 0.55, 0.62, 0.69];
  const contours: ContourLevel[] = levels.map((elevation, idx) => ({
    elevation,
    indexLine: idx % 2 === 1,
    segments: marchingSquares(grid, cols, rows, cellW, cellH, elevation),
  }));

  const woodlands = [
    { cx: 230, cy: 240, rx: 190, ry: 135, rot: -0.25 },
    { cx: 990, cy: 230, rx: 175, ry: 120, rot: 0.2 },
    { cx: 240, cy: 710, rx: 185, ry: 130, rot: 0.18 },
    { cx: 740, cy: 670, rx: 160, ry: 110, rot: -0.15 },
    { cx: 1030, cy: 730, rx: 145, ry: 115, rot: 0.3 },
  ];

  const ponds = [
    { cx: 910, cy: 560, rx: 86, ry: 54, rot: -0.22 },
    { cx: 485, cy: 765, rx: 64, ry: 34, rot: 0.14 },
  ];

  const paths: [number, number][][] = [
    [
      [90, 440],
      [280, 400],
      [450, 360],
      [600, 450],
      [820, 460],
      [1040, 420],
      [1150, 390],
    ],
    [
      [560, 80],
      [560, 210],
      [600, 450],
      [610, 510],
      [560, 670],
      [530, 860],
    ],
    [
      [160, 120],
      [280, 190],
      [440, 270],
      [560, 210],
      [720, 280],
      [880, 220],
      [1080, 150],
    ],
    [
      [210, 790],
      [260, 610],
      [410, 560],
      [610, 510],
      [740, 710],
      [960, 660],
      [1040, 780],
    ],
  ];

  const map: TerrainMap = { widthM, heightM, contours, woodlands, ponds, paths };
  terrainCache.set(key, map);
  return map;
}
