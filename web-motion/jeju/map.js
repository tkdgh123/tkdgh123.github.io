// 제주의 땅 높이와 위성사진을 불러와 그래픽카드에 올려요.
// 땅 높이는 AWS Terrain Tiles(z12), 위성사진은 EOX Sentinel-2 cloudless 2021, 밤 불빛은 NASA VIIRS Black Marble이에요.
import * as THREE from "three";

const ZOOM = 12, X0 = 3482, Y0 = 1642, COLS = 11, ROWS = 9, TILE = 256;
// 땅이 있는 조각(#)만 받아요
const LAND = ["....#######", "..#########", ".##########", ".#########.", ".########..", "..#........", "..#........", "...........", "..........."];
const W = COLS * TILE, H = ROWS * TILE;
const EARTH = 40075.016686;                                   // km
const N = 2 ** ZOOM;
const COS = Math.cos(33.38 * Math.PI / 180);                  // 섬 한가운데 위도에서 잰 축척
const PIXEL = EARTH / N / TILE * COS;                         // 높이 한 칸의 km
export const SIZE = [W * PIXEL, H * PIXEL];                   // 지도 전체 크기 km
const SHORE = 1.5;                                            // 이보다 낮으면(m) 바다로 봐요

const tileX = lon => (lon + 180) / 360 * N;
const tileY = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N;
const CENTER = [tileX(126.5292), tileY(33.3617)];             // 원점은 백록담
const TILE_KM = TILE * PIXEL;
export const place = (lon, lat) => [(tileX(lon) - CENTER[0]) * TILE_KM, (tileY(lat) - CENTER[1]) * TILE_KM];
export const ORIGIN = [(X0 - CENTER[0]) * TILE_KM, (Y0 - CENTER[1]) * TILE_KM];   // 지도 왼쪽 위

// 가까이 지나가는 네 곳은 10m 사진으로 따로 받아요: [경도, 위도, 한 변 km]
const CLOSE = [[126.925, 33.462, 11], [126.815, 33.468, 11], [126.531, 33.362, 9], [126.172, 33.312, 9]];
export const CLOSE_BOXES = CLOSE.map(([lon, lat, km]) => { const [x, z] = place(lon, lat); return new THREE.Vector4(x - km / 2, z - km / 2, km, km); });

const load = async url => {
  for (let tries = 0; ; tries++) {
    try {
      const res = await fetch(url, { referrerPolicy: "no-referrer" });
      if (!res.ok) throw new Error(res.status);
      return await createImageBitmap(await res.blob(), { colorSpaceConversion: "none" });
    } catch (e) { if (tries === 2) throw e; await new Promise(r => setTimeout(r, 700)); }
  }
};
const MERC = 20037508.342789244;
const toMerc = (x, z) => [((x / TILE_KM + CENTER[0]) / N * 2 - 1) * MERC, (1 - (z / TILE_KM + CENTER[1]) / N * 2) * MERC];
function photo(x, z, w, h, pw, ph) {
  const [west, north] = toMerc(x, z), [east, south] = toMerc(x + w, z + h);
  return load("https://tiles.maps.eox.at/wms?service=WMS&version=1.1.1&request=GetMap&layers=s2cloudless-2021_3857&styles=&srs=EPSG:3857"
    + `&bbox=${west},${south},${east},${north}&width=${pw}&height=${ph}&format=image/jpeg`);
}
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

function boxBlur(src, w, h, r) {
  const mid = new Float32Array(src.length), out = new Float32Array(src.length), k = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    let sum = src[y * w] * (r + 1);
    for (let x = 0; x < r; x++) sum += src[y * w + x];
    for (let x = 0; x < w; x++) { sum += src[y * w + Math.min(w - 1, x + r)]; mid[y * w + x] = sum * k; sum -= src[y * w + Math.max(0, x - r)]; }
  }
  for (let x = 0; x < w; x++) {
    let sum = mid[x] * (r + 1);
    for (let y = 0; y < r; y++) sum += mid[y * w + x];
    for (let y = 0; y < h; y++) { sum += mid[Math.min(h - 1, y + r) * w + x]; out[y * w + x] = sum * k; sum -= mid[Math.max(0, y - r) * w + x]; }
  }
  return out;
}

// 땅 높이가 오면 바로 돌려줘요. 첫 장면은 해 뜨기 전 윤곽이라 사진은 보는 동안 onPhoto로 이어서 채워요
export async function loadMap(renderer, onProgress, onPhoto) {
  const wanted = Array.from({ length: COLS * ROWS }, (_, i) => i).filter(i => LAND[Math.floor(i / COLS)][i % COLS] === "#");
  const total = wanted.length;
  let done = 0;
  const step = p => p.then(v => { onProgress(++done / total); return v; });

  const ground = canvas(W, H).getContext("2d", { willReadFrequently: true });
  const tiles = wanted.map(i => {
    const cx = i % COLS, cy = Math.floor(i / COLS);
    return step(load(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${X0 + cx}/${Y0 + cy}.png`)).then(img => ground.drawImage(img, cx * TILE, cy * TILE));
  });
  const whole = w => photo(ORIGIN[0], ORIGIN[1], SIZE[0], SIZE[1], w, Math.round(w * H / W));
  const rough = whole(1024);
  // 밤 불빛은 z8 타일 네 장이면 섬이 다 들어와요
  const nz = 2 ** (ZOOM - 8), nx = Math.floor(X0 / nz), ny = Math.floor(Y0 / nz);
  const nightCanvas = canvas(512, 512).getContext("2d");
  const night = Promise.all([0, 1, 2, 3].map(async i => {
    const img = await load(`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/8/${ny + (i >> 1)}/${nx + i % 2}.png`);
    nightCanvas.drawImage(img, i % 2 * 256, (i >> 1) * 256);
  }));

  await Promise.all(tiles);
  const px = ground.getImageData(0, 0, W, H).data;
  const meters = new Float32Array(W * H), land = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const m = Math.max(-5, px[i * 4] * 256 + px[i * 4 + 1] + px[i * 4 + 2] / 256 - 32768);
    meters[i] = m; land[i] = m > SHORE ? 1 : 0;
  }
  const edge = boxBlur(boxBlur(land, W, H, 1), W, H, 2);       // 해안선
  const shelf = boxBlur(boxBlur(land, W, H, 9), W, H, 14);     // 얕은 바다
  const half = new Uint16Array(W * H), km = new Float32Array(W * H), surface = new Uint8Array(W * H * 4);
  // 30m 자료는 봉우리와 분화구를 뭉개요. 둘레 평균과의 차이를 키워 되살려요
  const smooth = boxBlur(boxBlur(meters, W, H, 2), W, H, 2);
  for (let i = 0; i < W * H; i++) if (meters[i] > 12) meters[i] += (meters[i] - smooth[i]) * 0.7;
  for (let i = 0; i < W * H; i++) {
    const s = Math.min(1, Math.max(0, (edge[i] - 0.42) / 0.3));
    km[i] = Math.max(0, meters[i]) / 1000 * s * s * (3 - 2 * s);
    half[i] = THREE.DataUtils.toHalfFloat(km[i]);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, x0 = Math.max(0, x - 1), x1 = Math.min(W - 1, x + 1), y0 = Math.max(0, y - 1), y1 = Math.min(H - 1, y + 1);
    const dx = (km[y * W + x1] - km[y * W + x0]) / (2 * PIXEL), dz = (km[y1 * W + x] - km[y0 * W + x]) / (2 * PIXEL);
    surface[i * 4] = Math.max(0, Math.min(255, 127.5 - dx * 85));
    surface[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 - dz * 85));
    surface[i * 4 + 2] = edge[i] * 255;
    surface[i * 4 + 3] = shelf[i] * 255;
  }
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const finish = (t, srgb) => {
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.flipY = false; t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true; return t;
  };
  const height = finish(new THREE.DataTexture(half, W, H, THREE.RedFormat, THREE.HalfFloatType));
  height.anisotropy = 1;
  const surf = finish(new THREE.DataTexture(surface, W, H, THREE.RGBAFormat, THREE.UnsignedByteType));
  (async () => {
    onPhoto({ tSat: finish(new THREE.Texture(await rough), true) });
    night.then(() => onPhoto({ tNight: finish(new THREE.CanvasTexture(nightCanvas.canvas)) }), () => { });
    const atlas = canvas(2048, 2048), ag = atlas.getContext("2d");
    const [, ...close] = await Promise.all([
      whole(4096).then(img => onPhoto({ tSat: finish(new THREE.Texture(img), true) })),
      ...CLOSE_BOXES.map(b => photo(b.x, b.y, b.z, b.w, 1024, 1024)),
    ]);
    close.forEach((img, i) => ag.drawImage(img, i % 2 * 1024, (i >> 1) * 1024));
    onPhoto({ tNear: finish(new THREE.CanvasTexture(atlas), true) });
  })().catch(e => console.warn("위성사진을 다 받지 못했어요", e));
  const nk = TILE * nz * PIXEL;                               // z8 타일 한 장의 km
  const nightBox = new THREE.Vector4((nx * nz - CENTER[0]) * TILE_KM, (ny * nz - CENTER[1]) * TILE_KM, nk * 2, nk * 2);

  const heightAt = (x, z) => {
    const i = Math.round((x - ORIGIN[0]) / PIXEL), j = Math.round((z - ORIGIN[1]) / PIXEL);
    return i < 0 || j < 0 || i >= W || j >= H ? 0 : km[j * W + i];
  };
  return { height, surf, nightBox, heightAt };
}
