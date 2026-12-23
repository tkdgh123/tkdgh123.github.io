// 여행 길. 스크롤 위치(0~1)마다 시각, 카메라 자리, 바라보는 곳, 구름을 정해요. 값을 바꾸면 바로 반영돼요.
import { place } from "./map.js";
import { sunDirection, sunrise, sunset } from "./sun.js";

const ILCHULBONG = [126.9417, 33.4588], CHAGWIDO = [126.1487, 33.3105], SUMMIT = [126.5315, 33.3610];
const at = ([lon, lat], alt) => { const [x, z] = place(lon, lat); return [x, alt, z]; };
// 물건 뒤로 해가 오도록 해 반대쪽 km 떨어진 자리. side는 옆으로 비켜서는 거리예요
function against(target, hour, km, alt, side = 0) {
  const s = sunDirection(hour), l = Math.hypot(s[0], s[2]), dx = s[0] / l, dz = s[2] / l, [x, z] = place(...target);
  return [x - dx * km - dz * side, alt, z - dz * km + dx * side];
}
export const ROUTE = [
  { p: 0.00, hour: sunrise - 0.30, cam: against(ILCHULBONG, sunrise, 3.9, 0.21, 0.5), look: at(ILCHULBONG, 0.24), fov: 40, cover: 0.16, sea: 0, cirrus: 0.80 },
  { p: 0.15, hour: sunrise + 0.16, cam: against(ILCHULBONG, sunrise, 2.5, 0.27, 0.3), look: at(ILCHULBONG, 0.14), fov: 40, cover: 0.16, sea: 0, cirrus: 0.80 },
  { p: 0.24, hour: sunrise + 0.62, cam: at([126.905, 33.492], 0.85), look: at([126.835, 33.462], 0.25), fov: 44, cover: 0.24, sea: 0.1, cirrus: 0.6 },
  { p: 0.33, hour: sunrise + 1.15, cam: at([126.862, 33.478], 0.95), look: at([126.790, 33.452], 0.30), fov: 46, cover: 0.34, sea: 0.3, cirrus: 0.5 },
  { p: 0.49, hour: 10.6, cam: at([126.625, 33.432], 2.55), look: at(SUMMIT, 1.62), fov: 42, cover: 0.42, sea: 1, cirrus: 0.4 },
  { p: 0.60, hour: 11.4, cam: at([126.5475, 33.3720], 2.38), look: at([126.5330, 33.3615], 1.80), fov: 46, cover: 0.42, sea: 1, cirrus: 0.4 },
  { p: 0.75, hour: sunset - 1.1, cam: at([126.385, 33.270], 1.15), look: at([126.290, 33.232], 0.25), fov: 46, cover: 0.36, sea: 0.4, cirrus: 0.7 },
  { p: 0.80, hour: sunset - 0.6, cam: at([126.262, 33.236], 0.85), look: at([126.165, 33.296], 0.12), fov: 44, cover: 0.24, sea: 0.1, cirrus: 0.8 },
  { p: 0.86, hour: sunset - 0.20, cam: against(CHAGWIDO, sunset, 2.7, 0.20, -0.25), look: at(CHAGWIDO, 0.16), fov: 40, cover: 0.12, sea: 0, cirrus: 0.85 },
  { p: 0.92, hour: sunset + 0.24, cam: against(CHAGWIDO, sunset, 3.3, 0.40, -0.5), look: at(CHAGWIDO, 0.36), fov: 42, cover: 0.12, sea: 0, cirrus: 0.80 },
  { p: 0.96, hour: 18.7, cam: at([126.255, 33.440], 1.25), look: at([126.420, 33.440], 0.9), fov: 50, cover: 0.12, sea: 0.1, cirrus: 0.3 },
  { p: 1.00, hour: 20.4, cam: at([126.405, 33.535], 1.55), look: at([126.548, 33.428], 4.1), fov: 60, cover: 0.10, sea: 0.12, cirrus: 0 },
];
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
// 자리는 앞뒤 점까지 보는 곡선(Catmull-Rom)으로 이어 꺾이지 않게 해요
function curve(a, b, c, d, t) {
  return a.map((_, k) => { const m1 = (c[k] - a[k]) / 2, m2 = (d[k] - b[k]) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * m2; });
}
export function along(p) {
  let i = 0; while (i < ROUTE.length - 2 && p > ROUTE[i + 1].p) i++;
  const b = ROUTE[i], c = ROUTE[i + 1], a = ROUTE[Math.max(0, i - 1)], d = ROUTE[Math.min(ROUTE.length - 1, i + 2)];
  const t = Math.min(1, Math.max(0, (p - b.p) / (c.p - b.p))), e = ease(t), out = { cam: curve(a.cam, b.cam, c.cam, d.cam, e), look: curve(a.look, b.look, c.look, d.look, e) };
  for (const k of ["hour", "fov", "cover", "sea", "cirrus"]) out[k] = mix(b[k], c[k], k === "hour" ? t : e);
  return out;
}
