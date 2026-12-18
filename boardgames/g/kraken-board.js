// 안개 바다 항해: 판 그림(art/kraken/board-*.webp) 위에 얹는 SVG. 칸, 승리 구역 칸, 화살표, 항적, 배, 칸 말풍선.
// 좌표는 그림 픽셀(BOARD_ART)이고 viewBox가 그림 크기라 그림과 한 좌표계다. 칸(hex-*.webp), 메달(t-*.webp), 인장(seal-*.webp)은 그림 파일을 얹고,
// 칸 위 투명 다각형은 누르는 자리와 표시 테두리다. 원작 판처럼 승리 구역도 칸으로 그린다(해적 왼쪽 위, 선원 오른쪽 위, 크라켄 맨 위).
import { MAPS, BOARD_ART, ACT_KO, DIR, ZONE, zoneCells } from "./kraken-data.js";
import { TOKEN_IMG, ART } from "./kraken-bits.js";

const SQ3 = Math.sqrt(3) / 2;
export const ARROW_KO = { R: "서쪽 빨강", Y: "북쪽 노랑", B: "동쪽 파랑" };
export const ARROW_KEYS = ["R", "Y", "B"];
const ZONE_WIN_KO = { ZP: "해적 승리", ZS: "선원 승리", ZC: "교단 승리" };
const ZONE_ART = { ZP: "hex-pirate", ZS: "hex-sailor", ZC: "hex-sea" };
const SEAL = { ZP: "seal-pirate", ZS: "seal-sailor", ZC: "seal-kraken" };
const SHIP_REL = { w: 2.1, base: 0.35 };                // 배 그림 너비와 그림 밑변이 칸 중심 아래로 내려가는 정도(칸 반지름 R의 배수)
const MEDAL_REL = 0.6;                                  // 행동 메달 반지름(R의 배수)
const ARROW_SIZE = 0.3, ARROW_INSET = 0.1;              // 화살표 삼각형 크기와 변에서 안쪽으로 들어간 정도(칸 반지름 R 기준)
const BEND = 0.16;                                      // 항로가 굽는 정도(거리 대비)
const WAKE_STEP = 34;                                   // 항적 점 간격
const BUBBLE = { w: 700, line: 62, pad: 28, font: 46 };
const BANNER = { w: 3.7, h: 0.9, font: 0.58, seal: 1.2 };    // 승리 띠 크기와 글씨(R의 배수), 띠 끝 인장 지름
const KRAKEN_SEAL = 1.55;                               // 크라켄 칸 인장 지름(R의 배수)
const HEX_FIT = 0.98, HEX_RATIO = 277 / 320;            // 칸 그림(hex-*.webp 320x277)이 이웃 칸과 딱 맞는 폭(2R 대비)과 높이비
const ARRIVE_IN = 6;                                    // 갈 수 있는 칸 테두리가 칸 안쪽으로 들어간 정도(px)

const cellXY = (map, c, r) => { const A = BOARD_ART[map]; return [A.ox + 1.5 * A.R * c, A.oy - SQ3 * A.R * r]; };
// 구역 안에서 배가 닿는 칸: from 칸에서 그 구역으로 가는 화살표 방향의 칸. from을 모르면 구역 칸들의 가운데.
function zoneCell(map, z, from) {
  const n = MAPS[map].nodes[from];
  const k = n && ARROW_KEYS.find(key => n.p[key][0] === z);
  if (k) return [n.c + DIR[k][0], n.r + DIR[k][1]];
  const cells = [...zoneCells(MAPS[map])[z]].sort((a, b) => a[1] - b[1]);
  return cells[Math.floor(cells.length / 2)];
}
export const placeXY = (map, id, from) => { const n = MAPS[map].nodes[id]; return n ? cellXY(map, n.c, n.r) : cellXY(map, ...zoneCell(map, id, from)); };
const hexPts = (x, y, R) => [[R, 0], [R / 2, SQ3 * R], [-R / 2, SQ3 * R], [-R, 0], [-R / 2, -SQ3 * R], [R / 2, -SQ3 * R]].map(([a, b]) => `${(x + a).toFixed(1)},${(y + b).toFixed(1)}`).join(" ");
const hash = s => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

// 칸 a에서 b로 가는 굽은 항로(이차 곡선). 배와 항적이 같은 곡선을 쓴다.
export function curve(map, a, b) {
  const [x0, y0] = placeXY(map, a), [x1, y1] = placeXY(map, b, a);
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, side = (hash(a + b) % 2 ? 1 : -1) * BEND * d;
  const cx = (x0 + x1) / 2 - (dy / d) * side, cy = (y0 + y1) / 2 + (dx / d) * side;
  const at = t => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1];
  return { x0, y0, cx, cy, x1, y1, d, at, path: `M${x0.toFixed(1)} ${y0.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}` };
}

// 도착지 이름: 승리 구역, 행동 칸, 빈 칸
export function destKo(map, to, line) {
  const M = MAPS[map], n = M.nodes[to];
  const base = ZONE_WIN_KO[to] || (n?.act ? `${ACT_KO[n.act]} 칸` : "빈 칸");
  return base + (line ? ", 보급선을 넘어요" : "");
}

// 보급선을 넘는 화살표가 지나는 변의 가운데 점들(긴 항해에서 배가 넘을 때 빛이 지나가는 길)
export function supplyLine(map) {
  const M = MAPS[map], pts = [];
  for (const n of Object.values(M.nodes)) for (const k of ARROW_KEYS) {
    const [to, sup] = n.p[k]; if (!sup) continue;
    const [x0, y0] = cellXY(map, n.c, n.r), tn = M.nodes[to];
    const [x1, y1] = tn ? cellXY(map, tn.c, tn.r) : [x0 + 1, y0 - 1];
    pts.push([(x0 + x1) / 2, (y0 + y1) / 2]);
  }
  return pts.sort((a, b) => a[0] - b[0]);
}

const tri = (x, y, ang, s) => {
  const a = ang * Math.PI / 180, p = [[s, 0], [-s * .6, s * .62], [-s * .6, -s * .62]];
  return p.map(([u, w]) => `${(x + u * Math.cos(a) - w * Math.sin(a)).toFixed(1)},${(y + u * Math.sin(a) + w * Math.cos(a)).toFixed(1)}`).join(" ");
};
// 칸의 위쪽 세 변에 R, Y, B 삼각형. 방향은 이웃 칸 쪽(바깥).
const ARROW_SPOT = { R: { dx: -.75, dy: -.433, ang: -150 }, Y: { dx: 0, dy: -.866, ang: -90 }, B: { dx: .75, dy: -.433, ang: -30 } };
const arrowAt = (map, x, y, k, cls) => {
  const A = BOARD_ART[map], s = ARROW_SPOT[k], R = A.R, ix = 1 - ARROW_INSET, cx = x + s.dx * R * ix, cy = y + s.dy * R * ix;
  return `<polygon class="ar ar-${k} ${cls}" data-ar="${k}" points="${tri(cx, cy, s.ang, R * ARROW_SIZE)}"/>`;
};

function bubble(map, v, id) {
  const M = MAPS[map], n = M.nodes[id]; if (!n) return "";
  const [x, y] = placeXY(map, id), A = BOARD_ART[map];
  const rows = ARROW_KEYS.map(k => { const [to, sup] = n.p[k]; return [k, `${ARROW_KO[k]}: ${destKo(map, to, sup)}`]; });
  const here = n.act ? [["act", `이 칸: ${ACT_KO[n.act]}`]] : [];
  const lines = [...here, ...rows];
  const h = lines.length * BUBBLE.line + BUBBLE.pad * 2, w = BUBBLE.w;
  const bx = Math.min(A.w - w - 24, Math.max(24, x - w / 2)), by = Math.max(24, y - A.R - h - 34);
  const tx = Math.min(bx + w - 40, Math.max(bx + 40, x));
  return `<g class="bub" data-bub="${id}"><rect class="bub-box" x="${bx}" y="${by}" width="${w}" height="${h}" rx="22"/><polygon class="bub-tail" points="${tx - 22},${by + h - 1} ${tx + 22},${by + h - 1} ${x},${y - A.R * .7}"/>${lines.map(([k, t], i) => `<text class="bub-t bub-${k}" x="${bx + BUBBLE.pad}" y="${by + BUBBLE.pad + BUBBLE.font + i * BUBBLE.line - 6}">${t}</text>`).join("")}</g>`;
}

const hexImg = (name, x, y, R) => { const w = 2 * R * HEX_FIT, h = w * HEX_RATIO; return `<image class="hxa" href="${ART}${name}.webp" x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`; };
const sealImg = (z, x, y, d) => `<image class="seal" href="${ART}${SEAL[z]}.webp" x="${(x - d / 2).toFixed(1)}" y="${(y - d / 2).toFixed(1)}" width="${d.toFixed(1)}" height="${d.toFixed(1)}"/>`;

// 승리 구역 칸: 해적과 선원은 해안을 따라 비스듬히 놓인 칸 줄에 띠와 인장, 크라켄은 맨 위 칸 하나에 큰 인장
function zones(map) {
  const A = BOARD_ART[map], R = A.R, cells = zoneCells(MAPS[map]);
  let art = "", top = "";
  for (const z of [ZONE.P, ZONE.S, ZONE.C]) {
    const pts = cells[z].map(([c, r]) => cellXY(map, c, r));
    art += pts.map(([x, y]) => hexImg(ZONE_ART[z], x, y, R) + `<polygon class="zc zc-${z}" points="${hexPts(x, y, R - 3)}"/>`).join("");
    if (z === ZONE.C) {
      const [x, y] = pts[0];
      top += sealImg(z, x, y, R * KRAKEN_SEAL) + banner("zb-c", ZONE_WIN_KO[z], x, y - R * 1.15, 0, R, 3);
      continue;
    }
    // 띠는 칸 줄의 가운데에 칸 줄 기울기대로, 인장은 바깥쪽 끝 칸 위에
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const outer = pts.reduce((a, p) => (Math.abs(p[0] - A.ox) > Math.abs(a[0] - A.ox) ? p : a));
    const ang = z === ZONE.P ? -30 : 30;
    top += banner(z === ZONE.P ? "zb-p" : "zb-s", ZONE_WIN_KO[z], mx, my, ang, R, BANNER.w) + sealImg(z, outer[0], outer[1], R * BANNER.seal);
  }
  return { art, top };
}
function banner(cls, text, x, y, ang, R, wRel) {
  const w = R * wRel, h = R * BANNER.h;
  return `<g class="zb ${cls}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang})"><rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h * .22).toFixed(1)}"/><text y="${(R * BANNER.font * .36).toFixed(1)}" font-size="${(R * BANNER.font).toFixed(1)}">${text}</text></g>`;
}

// 판 SVG 전체. ui = { node: 눌러 말풍선을 연 칸 id }
export function boardSvg(v, ui = {}) {
  const map = v.map, M = MAPS[map], A = BOARD_ART[map], cur = M.nodes[v.ship];
  const nodes = Object.entries(M.nodes);
  const hexArt = nodes.map(([id]) => { const [x, y] = placeXY(map, id); return hexImg("hex-sea", x, y, A.R); }).join("");
  const zn = zones(map);
  const hexes = nodes.map(([id]) => { const [x, y] = placeXY(map, id); return `<polygon class="hx${id === v.ship ? " here" : ""}" data-node="${id}" points="${hexPts(x, y, A.R - 2)}"/>`; }).join("");
  const medals = nodes.filter(([, n]) => n.act).map(([id, n]) => { const [x, y] = placeXY(map, id), r = A.R * MEDAL_REL; return `<image class="medal" href="${ART}${TOKEN_IMG[n.act]}.webp" x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}"/>`; }).join("");
  const arrows = nodes.map(([id, n]) => { const [x, y] = placeXY(map, id), now = id === v.ship; return `<g class="ars${now ? " now" : ""}" data-at="${id}">${ARROW_KEYS.map(k => arrowAt(map, x, y, k, now ? "on" : "")).join("")}</g>`; }).join("");
  // 지금 갈 수 있는 칸(배가 선 칸의 세 도착지). 승리 구역이면 그 방향의 구역 칸.
  const dests = !cur ? "" : ARROW_KEYS.map(k => { const [x, y] = M.nodes[cur.p[k][0]] ? placeXY(map, cur.p[k][0]) : cellXY(map, cur.c + DIR[k][0], cur.r + DIR[k][1]); return `<polygon class="dst dst-${k}" points="${hexPts(x, y, A.R - ARRIVE_IN)}"/>`; }).join("");
  // 항적: 지나온 칸 사이를 같은 곡선 위의 점으로
  const wake = [];
  for (let i = 1; i < v.trail.length; i++) {
    const c = curve(map, v.trail[i - 1], v.trail[i]), nDots = Math.max(3, Math.round(c.d / WAKE_STEP));
    for (let k = 1; k < nDots; k++) { const [px, py] = c.at(k / nDots); wake.push(`<circle class="wk${i === v.trail.length - 1 ? " last" : ""}" data-t="${(k / nDots).toFixed(2)}" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="9"/>`); }
  }
  const [sx, sy] = placeXY(map, v.ship, v.trail[v.trail.length - 2]);
  const sw = A.R * SHIP_REL.w, ship = `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)})"><g class="krk-ship"><g class="bob"><image href="${ART}ship.webp" x="${-sw / 2}" y="${A.R * SHIP_REL.base - sw}" width="${sw}" height="${sw}"/></g></g></g>`;
  const win = v.win ? `<g class="winart" clip-path="url(#krk-winclip)"><image href="art/kraken/win-${v.win}.webp" x="0" y="0" width="${A.w}" height="${A.w * 9 / 16}" preserveAspectRatio="xMidYMid slice"/></g>` : "";
  return `<svg class="krk-map" viewBox="0 0 ${A.w} ${A.h}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="항로 지도">
    <defs><clipPath id="krk-winclip"><rect x="0" y="0" width="${A.w}" height="${A.h * .36}"/></clipPath></defs>
    <image href="${A.src}" x="0" y="0" width="${A.w}" height="${A.h}"/>
    ${zn.art}${hexArt}${hexes}${medals}${dests}${wake.join("")}${arrows}${zn.top}${win}${ship}
    <g class="fxg"></g>${ui.node ? bubble(map, v, ui.node) : ""}
  </svg>`;
}
