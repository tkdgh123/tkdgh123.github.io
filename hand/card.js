// 인스타 스토리 크기(1080×1920) 결과 이미지. 글과 정지 화면은 화면의 결과지에서 그대로 읽어 온다.
const W = 1080, H = 1920, M = 72;
const BG = "#101312", INK = "#e9ece8", SUB = "#8d948c", RED = "#ff3b30", RED_TEXT = "#ff6a5f";
const FONT = '"IBM Plex Sans KR", "Malgun Gothic", sans-serif';
const STILL_W = 420, STILL_MIN = 300, ROW_GAP = 26, FOOT = 140;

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

// 제목처럼 큰 글은 줄 수는 그대로 두고 줄 길이를 고르게 나눈다("남 주는 / 사람"처럼 한 낱말만 남지 않게)
function balance(ctx, text, maxW) {
  const n = wrap(ctx, text, maxW).length;
  let w = maxW;
  while (n > 1 && w > maxW / 2 && wrap(ctx, text, w - 8).length === n) w -= 8;
  return wrap(ctx, text, w);
}

// 정지 화면 한 칸: 흑백 그림, 주사선, 빨간 네모, 왼쪽 위 시각
function drawStill(c, li, x, y, w) {
  const h = Math.round(w * 9 / 16);
  const shot = li.querySelector(".shot:not([hidden])");
  c.drawImage(shot.querySelector("img"), x, y, w, h);
  c.fillStyle = "rgba(0, 0, 0, .2)";
  for (let yy = y; yy < y + h; yy += 5) c.fillRect(x, yy, w, 2);
  const b = shot.querySelector(".box").style, pc = v => parseFloat(v) / 100;
  c.strokeStyle = RED; c.lineWidth = 4;
  c.strokeRect(x + w * pc(b.left), y + h * pc(b.top), w * pc(b.width), h * pc(b.height));
  const ts = li.querySelector(".ts").textContent.trim();
  c.font = `500 22px ${FONT}`;
  c.fillStyle = "rgba(0, 0, 0, .6)"; c.fillRect(x, y, c.measureText(ts).width + 20, 36);
  c.fillStyle = "#fff"; c.fillText(ts, x + 10, y + 6);
  return h;
}

export async function drawCard(paper) {
  await document.fonts.ready;
  const tapes = [...paper.querySelectorAll(".tape")];
  await Promise.all(tapes.map(li => li.querySelector(".shot:not([hidden]) img").decode().catch(() => {})));
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const c = cv.getContext("2d");
  const q = s => paper.querySelector(s);
  const friend = paper.classList.contains("friend");
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  c.textBaseline = "top";
  let y = 90;

  // 머리: 판독 결과와 날짜, 오른쪽 위 녹화 표시
  c.fillStyle = SUB; c.font = `500 32px ${FONT}`;
  c.fillText(friend ? "친구 판독 결과" : `판독 결과  ${q(".date").textContent}`, M, y);
  c.fillStyle = RED; c.beginPath(); c.arc(W - M - 86, y + 19, 10, 0, Math.PI * 2); c.fill();
  c.fillStyle = INK; c.font = `700 30px ${FONT}`; c.textAlign = "right"; c.fillText("REC", W - M, y + 3); c.textAlign = "left";
  y += 64;

  // 판정
  c.fillStyle = INK; c.font = `700 92px ${FONT}`;
  for (const l of balance(c, q(".verdict").textContent, W - 2 * M)) { c.fillText(l, M, y); y += 108; }
  y += 10;
  c.font = `400 38px ${FONT}`;
  for (const l of wrap(c, q(".verdict-text").textContent, W - 2 * M)) { c.fillText(l, M, y); y += 58; }
  y += 40;

  // 장면 다섯: 왼쪽 정지 화면, 오른쪽 시각과 한 일. 자리가 모자라면 정지 화면을 줄인다
  const stillW = Math.max(STILL_MIN, Math.min(STILL_W, Math.floor(((H - FOOT - y) / tapes.length - ROW_GAP) * 16 / 9)));
  const tx = M + stillW + 30, tw = W - M - tx;
  for (const li of tapes) {
    const h = drawStill(c, li, M, y, stillW);
    let ty = y + 2;
    const time = li.querySelector(".note > b").textContent;
    c.font = `700 32px ${FONT}`;
    if (li.classList.contains("best")) {
      c.fillStyle = RED; c.fillRect(tx, ty - 2, c.measureText(time).width + 20, 44);
      c.fillStyle = "#fff"; c.fillText(time, tx + 10, ty + 2);
    } else { c.fillStyle = RED_TEXT; c.fillText(time, tx, ty + 2); }
    ty += 54;
    c.fillStyle = INK; c.font = `500 34px ${FONT}`;
    for (const l of wrap(c, li.querySelector(".did").textContent, tw)) { c.fillText(l, tx, ty); ty += 46; }
    const em = li.querySelector(".ref em").textContent;
    if (em && !li.classList.contains("noref")) {
      ty += 4;
      const ref = `${friend ? "친구랑" : "나랑"} 같은 사람 ${em}`;
      c.fillStyle = SUB; c.font = `500 28px ${FONT}`; c.fillText(ref, tx, ty);
      if (li.classList.contains("is-rare")) { c.fillStyle = RED_TEXT; c.font = `700 28px ${FONT}`; c.fillText("드문 편", tx + c.measureText(ref + "  ").width, ty); }
    }
    y += h + ROW_GAP;
  }

  // 바닥
  c.fillStyle = SUB; c.font = `500 30px ${FONT}`;
  c.fillText(document.title, M, H - 96);
  c.textAlign = "right"; c.fillText(location.host + location.pathname.replace(/index\.html$/, "").replace(/\/$/, ""), W - M, H - 96); c.textAlign = "left";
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
