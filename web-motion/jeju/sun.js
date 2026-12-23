// 제주에서 본 해, 달, 별의 자리. 각도는 라디안, 방향은 x 동쪽, y 위, z 남쪽이에요.
const RAD = Math.PI / 180;
const LAT = 33.38 * RAD, LON = 126.55 * RAD;
const TILT = 23.4397 * RAD;
const DAY = 86400000;
const KST = 9 * 3600000;

// 오늘 제주 날짜의 0시부터 hour시간 지난 때를 J2000부터 센 날수로
const midnight = Math.floor((Date.now() + KST) / DAY) * DAY - KST;
const j2000 = hour => (midnight + hour * 3600000) / DAY - 10957.5;
const sidereal = d => 280.16 * RAD + 360.9856235 * RAD * d + LON;

function toLocal(d, ra, dec) {
  const H = sidereal(d) - ra;
  const up = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H);
  const east = -Math.cos(dec) * Math.sin(H);
  const north = Math.sin(dec) * Math.cos(LAT) - Math.cos(dec) * Math.cos(H) * Math.sin(LAT);
  return [east, up, -north];
}
function fromEcliptic(d, lon, lat) {
  const ra = Math.atan2(Math.sin(lon) * Math.cos(TILT) - Math.tan(lat) * Math.sin(TILT), Math.cos(lon));
  const dec = Math.asin(Math.sin(lat) * Math.cos(TILT) + Math.cos(lat) * Math.sin(TILT) * Math.sin(lon));
  return toLocal(d, ra, dec);
}
export function sunDirection(hour) {
  const d = j2000(hour), M = (357.5291 + 0.98560028 * d) * RAD;
  const center = (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) * RAD;
  return fromEcliptic(d, M + center + 102.9372 * RAD + Math.PI, 0);
}
export function moonDirection(hour) {
  const d = j2000(hour), M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD;
  return fromEcliptic(d, (218.316 + 13.176396 * d) * RAD + 6.289 * RAD * Math.sin(M), 5.128 * RAD * Math.sin(F));
}
// 별 좌표(적도 좌표)를 제주 하늘로 돌리는 3x3 행렬, 열 우선
export function starMatrix(hour) {
  const t = sidereal(j2000(hour)), c = Math.cos(t), s = Math.sin(t), cl = Math.cos(LAT), sl = Math.sin(LAT);
  return [-s, cl * c, sl * c, c, cl * s, sl * s, 0, sl, -cl];
}
export const altitude = hour => Math.asin(sunDirection(hour)[1]) / RAD;

// 해가 지평선(대기 굴절 포함 -0.833도)을 지나는 때
function crossing(from, to) {
  const rising = altitude(to) > altitude(from);
  for (let i = 0; i < 40; i++) {
    const mid = (from + to) / 2;
    if ((altitude(mid) > -0.833) === rising) to = mid; else from = mid;
  }
  return from;
}
export const sunrise = crossing(3, 12), sunset = crossing(13, 22);
export const nowHour = () => (Date.now() - midnight) / 3600000;
export function clock(hour) {
  const m = Math.floor(((hour % 24) + 24) % 24 * 60 + 0.001);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}
