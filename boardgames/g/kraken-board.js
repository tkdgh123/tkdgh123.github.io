// 안개 바다 항해: 판 그림(art/kraken/board-*.webp) 위에 얹는 SVG. 칸 강조, 화살표, 항적, 구역 띠, 배, 칸 말풍선.
// 좌표는 그림 픽셀(BOARD_ART)이고 viewBox가 그림 크기라 그림과 한 좌표계다. 칸(hex-*.webp), 메달(t-*.webp), 구역 인장(seal-*.webp)은 그림 파일을 얹고, 칸 위 투명 다각형은 누르는 자리와 표시 테두리다.
import { MAPS, BOARD_ART, ZONE_ANCHOR, ACT_KO } from "./kraken-data.js";
import { TOKEN_IMG, ART } from "./kraken-bits.js";

const SQ3 = Math.sqrt(3) / 2;
export const ARROW_KO = { R: "서쪽 빨강", Y: "북쪽 노랑", B: "동쪽 파랑" };
export const ARROW_KEYS = ["R", "Y", "B"];
const ZONE_BAND = { ZP: { ko: "해적 만", cls: "zp" }, ZS: { ko: "선원 항구", cls: "zs" }, ZC: { ko: "크라켄", cls: "zc" } };
const ZONE_WIN_KO = { ZP: "해적 승리", ZS: "선원 승리", ZC: "교단 승리" };
const SHIP_REL = { w: 3.1, lift: 1.6 };                 // 배 그림 너비와 바닥 높이(칸 반지름 R의 배수)
const MEDAL_REL = 0.62;                                 // 행동 메달 반지름(R의 배수)
const ARROW_SIZE = 0.34, ARROW_INSET = 0.1;             // 화살표 삼각형 크기와 변에서 안쪽으로 들어간 정도(칸 반지름 R 기준)
const BEND = 0.16;                                      // 항로가 굽는 정도(거리 대비)
const WAKE_STEP = 34;                                   // 항적 점 간격
const BUBBLE = { w: 700, line: 62, pad: 28, font: 46 };
const ZONE_BAND_SIZE = { w: 250, h: 60, gap: 104 };     // 구역 이름 띠: 인장 중심에서 아래로 gap
const SEAL = { ZP: "seal-pirate", ZS: "seal-sailor", ZC: "seal-kraken" }, SEAL_SIZE = 210;   // 구역 인장 그림(AI 그림이 들어오기 전엔 자리만 잡고 숨김)
const sealMissing = {};                                 // 아직 없는 인장 파일은 한 번만 물어보고 다시 요청하지 않는다
const probeSeal = z => { if (typeof Image === "undefined" || z in sealMissing) return; sealMissing[z] = false; const im = new Image(); im.onerror = () => { sealMissing[z] = true; }; im.src = `${ART}${SEAL[z]}.webp`; };
const HEX_FIT = 0.98, HEX_RATIO = 277 / 320;            // 칸 그림(hex-*.webp 320x277)이 이웃 칸과 딱 맞는 폭(2R 대비)과 높이비
const HEX_KIND = { ZP: "hex-pirate", ZS: "hex-sailor" };
const ARRIVE_RING_REL = 0.95;

export const placeXY = (map, id) => { const n = MAPS[map].nodes[id]; if (n) { const A = BOARD_ART[map]; return [A.ox + 1.5 * A.R * n.c, A.oy - SQ3 * A.R * n.r]; } return [ZONE_ANCHOR[id].x, ZONE_ANCHOR[id].y]; };
const cellXY = (map, c, r) => { const A = BOARD_ART[map]; return [A.ox + 1.5 * A.R * c, A.oy - SQ3 * A.R * r]; };
const hexPts = (x, y, R) => [[R, 0], [R / 2, SQ3 * R], [-R / 2, SQ3 * R], [-R, 0], [-R / 2, -SQ3 * R], [R / 2, -SQ3 * R]].map(([a, b]) => `${(x + a).toFixed(1)},${(y + b).toFixed(1)}`).join(" ");
const hash = s => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

// 칸 a에서 b로 가는 굽은 항로(이차 곡선). 배와 항적이 같은 곡선을 쓴다.
export function curve(map, a, b) {
  const [x0, y0] = placeXY(map, a), [x1, y1] = placeXY(map, b);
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
  const A = BOARD_ART[map], s = ARROW_SPOT[k], R = A.R, ix = (1 - ARROW_INSET) , cx = x + s.dx * R * ix, cy = y + s.dy * R * ix;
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

// 판 SVG 전체. ui = { node: 눌러 말풍선을 연 칸 id, pick: 눌러 고를 수 있는지 }
export function boardSvg(v, ui = {}) {
  const map = v.map, M = MAPS[map], A = BOARD_ART[map], cur = M.nodes[v.ship];
  const nodes = Object.entries(M.nodes);
  const hexArt = nodes.map(([id, n]) => {
    const [x, y] = placeXY(map, id), w = 2 * A.R * HEX_FIT, h = w * HEX_RATIO;
    const out = ARROW_KEYS.map(k => n.p[k][0]).find(t => HEX_KIND[t]);
    return `<image class="hxa" href="${ART}${HEX_KIND[out] || "hex-sea"}.webp" x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`;
  }).join("");
  const seals = Object.keys(SEAL).filter(z => { probeSeal(z); return !sealMissing[z]; }).map(z => { const { x, y } = ZONE_ANCHOR[z]; return `<image class="seal" href="${ART}${SEAL[z]}.webp" x="${x - SEAL_SIZE / 2}" y="${y - SEAL_SIZE / 2}" width="${SEAL_SIZE}" height="${SEAL_SIZE}"/>`; }).join("");
  const hexes = nodes.map(([id, n]) => { const [x, y] = placeXY(map, id); return `<polygon class="hx${id === v.ship ? " here" : ""}" data-node="${id}" points="${hexPts(x, y, A.R - 2)}"/>`; }).join("");
  const medals = nodes.filter(([, n]) => n.act).map(([id, n]) => { const [x, y] = placeXY(map, id), r = A.R * MEDAL_REL; return `<image class="medal" href="${ART}${TOKEN_IMG[n.act]}.webp" x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}"/>`; }).join("");
  const arrows = nodes.map(([id, n]) => { const [x, y] = placeXY(map, id), now = id === v.ship; return `<g class="ars${now ? " now" : ""}" data-at="${id}">${ARROW_KEYS.map(k => arrowAt(map, x, y, k, now ? "on" : "")).join("")}</g>`; }).join("");
  // 지금 갈 수 있는 칸(배가 선 칸의 세 도착지)
  const dests = !cur ? "" : ARROW_KEYS.map(k => {
    const [to] = cur.p[k], [x, y] = placeXY(map, to);
    return M.nodes[to] ? `<polygon class="dst dst-${k}" points="${hexPts(x, y, A.R - 6)}"/>` : `<circle class="dst dst-${k}" cx="${x}" cy="${y}" r="${A.R * ARRIVE_RING_REL}"/>`;
  }).join("");
  const bands = Object.entries(ZONE_BAND).map(([z, b]) => { const { x, y } = ZONE_ANCHOR[z], { w, h, gap } = ZONE_BAND_SIZE; return `<g class="zb ${b.cls}" data-zone="${z}"><rect x="${x - w / 2}" y="${y + gap - h / 2}" width="${w}" height="${h}" rx="12"/><text x="${x}" y="${y + gap + 14}">${b.ko}</text></g>`; }).join("");
  // 항적: 지나온 칸 사이를 같은 곡선 위의 점으로
  const wake = [];
  for (let i = 1; i < v.trail.length; i++) {
    const c = curve(map, v.trail[i - 1], v.trail[i]), nDots = Math.max(3, Math.round(c.d / WAKE_STEP));
    for (let k = 1; k < nDots; k++) { const [px, py] = c.at(k / nDots); wake.push(`<circle class="wk${i === v.trail.length - 1 ? " last" : ""}" data-t="${(k / nDots).toFixed(2)}" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="9"/>`); }
  }
  const [sx, sy] = placeXY(map, v.ship);
  const sw = A.R * SHIP_REL.w, ship = `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)})"><g class="krk-ship"><g class="bob"><image href="${ART}ship.webp" x="${-sw / 2}" y="${-A.R * SHIP_REL.lift - sw * .62}" width="${sw}" height="${sw}"/></g></g></g>`;
  const win = v.win ? `<g class="winart" clip-path="url(#krk-winclip)"><image href="art/kraken/win-${v.win}.webp" x="0" y="0" width="${A.w}" height="${A.w * 9 / 16}" preserveAspectRatio="xMidYMid slice"/></g>` : "";
  return `<svg class="krk-map" viewBox="0 0 ${A.w} ${A.h}" preserveAspectRatio="${v.win ? "xMidYMid meet" : "xMidYMax slice"}" role="img" aria-label="항로 지도">
    <defs><clipPath id="krk-winclip"><rect x="0" y="0" width="${A.w}" height="${A.h * .44}"/></clipPath></defs>
    <image href="${A.src}" x="0" y="0" width="${A.w}" height="${A.h}"/>
    ${win}${seals}${hexArt}${hexes}${medals}${dests}${wake.join("")}${arrows}${bands}${ship}
    <g class="fxg"></g>${ui.node ? bubble(map, v, ui.node) : ""}
  </svg>`;
}
