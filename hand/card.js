// 인스타 스토리 크기(1080×1920) 결과지 그림. 글은 화면의 결과지에서 그대로 읽어 온다.
const W = 1080, H = 1920, M = 84;
const INK = "#17181a", SUB = "#6b6f76", RULE = "#c9cdd3", RED = "#c8261d", PAPER = "#ffffff";
const FONT = '"IBM Plex Sans KR", "Malgun Gothic", sans-serif';

function wrap(ctx, text, maxW) {
  const out = [];
  let line = "";
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW && line) {
      // 낱말 중간에서 끊지 않게 마지막 빈칸에서 나눈다
      const sp = line.lastIndexOf(" ");
      if (sp > 0 && ch !== " ") { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch; }
      else { out.push(line); line = ch === " " ? "" : ch; }
    } else line += ch;
  }
  if (line) out.push(line);
  return out;
}

export async function drawCard(paper) {
  await document.fonts.ready;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const c = cv.getContext("2d");
  const q = s => paper.querySelector(s);
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  c.textBaseline = "top";
  let y = 96;

  // 머리
  c.fillStyle = SUB; c.font = `500 32px ${FONT}`;
  c.fillText(q(".form-no").textContent, M, y);
  c.textAlign = "right"; c.fillText(q(".date").textContent, W - M, y); c.textAlign = "left";
  y += 62;
  c.fillStyle = INK; c.fillRect(M, y, W - 2 * M, 4);
  y += 52;

  // 판정
  c.fillStyle = SUB; c.font = `500 32px ${FONT}`; c.fillText(q(".verdict-label").textContent, M, y);
  y += 56;
  c.fillStyle = INK; c.font = `700 84px ${FONT}`;
  for (const l of wrap(c, q(".verdict").textContent, W - 2 * M)) { c.fillText(l, M, y); y += 104; }
  y += 14;
  c.font = `400 38px ${FONT}`;
  for (const l of wrap(c, q(".verdict-text").textContent, W - 2 * M)) { c.fillText(l, M, y); y += 58; }
  y += 30;

  // 특이 사항
  c.font = `500 34px ${FONT}`;
  const line = wrap(c, q(".mine-line").textContent, W - 2 * M - 60);
  const boxH = 40 + 46 + line.length * 52 + 20;
  c.fillStyle = RED; c.fillRect(M, y, 8, boxH);
  c.fillStyle = SUB; c.font = `500 30px ${FONT}`; c.fillText(q(".mine-label").textContent, M + 40, y + 24);
  c.fillStyle = INK; c.font = `500 36px ${FONT}`;
  line.forEach((l, i) => c.fillText(l, M + 40, y + 76 + i * 52));
  y += boxH + 52;

  // 장면 표
  const cols = [M, M + 140, M + 360, W - M];
  c.fillStyle = INK; c.fillRect(M, y, W - 2 * M, 2); y += 22;
  for (const tr of paper.querySelectorAll(".rows tbody tr")) {
    const tds = tr.children, did = tds[2].textContent, ref = tds[3].textContent.replace("드묾", "").trim(), rare = !!tds[3].querySelector(".low");
    c.font = `500 30px ${FONT}`; c.fillStyle = SUB; c.fillText(tds[0].textContent, cols[0], y + 4);
    c.font = `700 32px ${FONT}`; c.fillStyle = INK; c.fillText(tds[1].textContent, cols[1], y + 2);
    c.font = `400 32px ${FONT}`;
    const lines = wrap(c, did, cols[3] - cols[2] - 150);
    lines.forEach((l, i) => c.fillText(l, cols[2], y + 2 + i * 44));
    if (ref) {
      c.textAlign = "right";
      c.font = `500 30px ${FONT}`; c.fillStyle = rare ? RED : SUB;
      c.fillText(rare ? ref + " 드묾" : ref, cols[3], y + 4);
      c.textAlign = "left";
    }
    y += Math.max(1, lines.length) * 44 + 26;
    c.fillStyle = RULE; c.fillRect(M, y - 14, W - 2 * M, 2);
  }
  y += 40;

  // 다섯 축
  for (const li of paper.querySelectorAll(".axes li")) {
    const name = li.querySelector("span").textContent, v = +li.querySelector("em").textContent;
    c.fillStyle = INK; c.font = `500 32px ${FONT}`; c.fillText(name, M, y);
    const x0 = M + 150, x1 = W - M - 90;
    c.fillStyle = RULE; c.fillRect(x0, y + 18, x1 - x0, 3);
    c.fillStyle = INK; c.fillRect(x0, y + 12, (x1 - x0) * v / 100, 15);
    c.textAlign = "right"; c.fillText(String(v), W - M, y); c.textAlign = "left";
    y += 62;
  }

  // 바닥
  c.fillStyle = SUB; c.font = `500 30px ${FONT}`;
  c.fillText(document.title, M, H - 120);
  c.textAlign = "right"; c.fillText(location.host + location.pathname.replace(/index\.html$/, "").replace(/\/$/, ""), W - M, H - 120); c.textAlign = "left";
  return cv;
}

// 휴대폰이면 공유창으로, 아니면 파일로 받는다
export async function saveCard(paper) {
  const cv = await drawCard(paper);
  const blob = await new Promise(r => cv.toBlob(r, "image/png"));
  const file = new File([blob], "son-result.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share({ files: [file] }); return "shared"; } catch { /* 닫으면 그대로 둔다 */ return "cancel"; }
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "son-result.png" });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "saved";
}
