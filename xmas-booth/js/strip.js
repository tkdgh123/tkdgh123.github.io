// 고른 사진 네 장, 프레임, 메모로 세로 띠 한 장을 그린다.

import { STRIP_W, STRIP_H, PHOTO_W, PHOTO_H, STRIP_SIDE, STRIP_TOP, PHOTO_GAP, SHOTS_KEPT } from "./sizes.js";

const MEMO_FONT = '"Gowun Batang", serif';
const FOOT_TOP = STRIP_TOP + SHOTS_KEPT * PHOTO_H + (SHOTS_KEPT - 1) * PHOTO_GAP;

export async function loadStripFonts() {
  await Promise.all([
    document.fonts.load(`700 80px ${MEMO_FONT}`),
    document.fonts.load(`400 48px ${MEMO_FONT}`),
  ]);
}

// photos: 이미 보정한 사진 캔버스 네 장, stickers: 이름마다 그림
export function drawStrip(canvas, { photos, frame, memo, dateText, stickers, showStickers }) {
  canvas.width = STRIP_W;
  canvas.height = STRIP_H;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = frame.bg;
  ctx.fillRect(0, 0, STRIP_W, STRIP_H);

  photos.forEach((photo, i) => {
    const y = STRIP_TOP + i * (PHOTO_H + PHOTO_GAP);
    if (photo) {
      ctx.drawImage(photo, STRIP_SIDE, y, PHOTO_W, PHOTO_H);
    } else {
      ctx.fillStyle = frame.empty;
      ctx.fillRect(STRIP_SIDE, y, PHOTO_W, PHOTO_H);
    }
  });

  if (showStickers) {
    for (const s of frame.stickers) {
      const img = stickers[s.name];
      if (!img) continue;
      const h = (s.w * img.naturalHeight) / img.naturalWidth;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate((s.rot * Math.PI) / 180);
      ctx.drawImage(img, -s.w / 2, -h / 2, s.w, h);
      ctx.restore();
    }
  }

  ctx.fillStyle = frame.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const mid = STRIP_W / 2;
  const footH = STRIP_H - FOOT_TOP;
  ctx.font = `700 76px ${MEMO_FONT}`;
  ctx.fillText(frame.title, mid, FOOT_TOP + footH * 0.34);
  ctx.font = `400 46px ${MEMO_FONT}`;
  const second = [memo.trim(), dateText].filter(Boolean).join("   ");
  ctx.fillText(second, mid, FOOT_TOP + footH * 0.66);
}
