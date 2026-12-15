// 책장과 펼친 책.
// Shelf: 책마다 놓일 자리(px로 정해 3D로 옮김), 종이가 꽂힐 쪽, 표지 씌우기, 이름표 단추, 책 펼치기와 넘기기
import * as THREE from "three";
import { books } from "./papers.js";

const $ = id => document.getElementById(id);
const PAPER = { w: 1.5, h: .036, d: 1.06 };   // pile.js의 종이와 같은 크기
const DIST = 14;                              // 책장 앞 카메라 거리
const BOARD = 4;                              // 표지 두께(px)
const PLANK = 7;                              // 선반 두께(px)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
const fromHash = () => books.find(b => b.id === location.hash.slice(1)) || null;

export class Shelf {
  reading = null;   // 지금 펼친 책
  planks = [];

  constructor(scene, center, wake) {
    this.center = center; this.wake = wake;
    this.eye = center.clone().add(new THREE.Vector3(0, 0, DIST));
    this.box = new THREE.BoxGeometry(1, 1, 1);
    this.plankMat = new THREE.MeshStandardMaterial({ color: 0xd3cebf, roughness: .9 });
    this.group = new THREE.Group(); scene.add(this.group);
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ opacity: .1 }));
    this.wall.position.copy(center); this.wall.receiveShadow = true; this.group.add(this.wall);
    for (const b of books) { this.bind(b); this.addButton(b); }
    this.byId = Object.fromEntries(books.map(b => [b.id, b]));
  }

  // 표지: 왼쪽 판, 오른쪽 판, 책등
  bind(b) {
    const css = getComputedStyle(b.el);
    b.cover = css.getPropertyValue("--cover").trim(); b.onCover = css.getPropertyValue("--on-cover").trim();
    const cloth = new THREE.MeshStandardMaterial({ color: new THREE.Color(b.cover).multiplyScalar(.6), roughness: .85 });
    b.spineFace = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });   // 책등은 펼친 면과 같은 색으로 보이게 빛을 받지 않는다
    b.left = new THREE.Mesh(this.box, cloth); b.right = new THREE.Mesh(this.box, cloth);
    b.spine = new THREE.Mesh(this.box, [cloth, cloth, cloth, cloth, b.spineFace, cloth]);
    b.case = new THREE.Group();
    for (const m of [b.left, b.right, b.spine]) { m.castShadow = m.receiveShadow = true; b.case.add(m); }
    this.group.add(b.case);
    b.out = 0; b.hover = false;   // out: 앞으로 나온 만큼
  }
  addButton(b) {
    const el = b.button = document.createElement("button");
    el.type = "button";
    el.innerHTML = `<span class="tag"><b>${b.name.join("<br>")}</b><span>${b.n}장</span></span>`;
    el.setAttribute("aria-label", `${b.name.join(" ")}, 종이 ${b.n}장, 펼치기`);
    el.onclick = () => this.open(b);
    el.onpointerenter = el.onfocus = () => { b.hover = true; this.wake(); };
    el.onpointerleave = el.onblur = () => { b.hover = false; this.wake(); };
    $("shelf").append(el);
  }

  // 책 자리. 종이 한 장의 두께(unit)는 모든 책이 같고, 정해진 줄 수에 다 들어갈 때까지 줄인다
  layout(W, H, narrow, low, tan) {
    const side = narrow ? 18 : clamp(W * .045, 24, 72), top = narrow ? (low ? 128 : 140) : low ? 70 : 128, bottom = low ? 8 : narrow ? 56 : 34;
    const tag = low ? 42 : narrow ? 62 : 80, gap = narrow || low ? 10 : 22, least = narrow ? 76 : 92, wide = W - side * 2, most = narrow ? 5 : 2;
    const thick = (b, unit) => b.n * unit + BOARD * 2;
    const split = unit => {
      const rows = [];
      let used = Infinity;
      for (const b of books) {
        const w = Math.max(least, thick(b, unit));
        if (used + w > wide || (!narrow && rows.at(-1)[0].row !== b.row)) { rows.push([]); used = 0; }
        rows.at(-1).push(b); used += w + gap;
      }
      return rows;
    };
    let unit = 2.4;
    while (unit > .2 && (split(unit).length > most || books.some(b => thick(b, unit) > wide))) unit *= .97;
    const rows = split(unit), rowH = Math.min((H - top - bottom) / rows.length, 330 + tag), bookH = rowH - tag - (narrow || low ? 10 : 20);

    const px = this.px = 2 * DIST * tan / H;   // 1px이 3D에서 얼마인지 (책등이 놓인 면에서)
    const X = x => this.center.x + (x - W / 2) * px, Y = y => this.center.y + (H / 2 - y) * px;
    const cloth = BOARD * px, h = bookH * px;
    this.scale = h / PAPER.w; this.sheet = unit * px; this.depth = PAPER.d * this.scale; this.bookH = bookH;
    for (const p of this.planks) this.group.remove(p);
    this.plankW = (wide + side) * px;
    const plankD = this.depth + .4;
    this.wall.position.z = this.center.z - plankD;
    this.planks = rows.map((row, r) => {
      const floor = Y(top + rowH * (r + 1) - tag), slots = row.map(b => Math.max(least, thick(b, unit)));
      const spare = wide - slots.reduce((a, b) => a + b, 0), space = row.length > 1 ? Math.min(spare / (row.length - 1), narrow ? 40 : 96) : 0;
      let x = side;
      row.forEach((b, i) => {
        const t = thick(b, unit), w = t * px, d = this.depth + cloth;
        Object.assign(b, { slot: slots[i], thick: t, x: X(x + (slots[i] - t) / 2), mid: X(x + slots[i] / 2), floor });
        b.left.scale.set(cloth, h, d); b.left.position.set(cloth / 2, h / 2, -d / 2);
        b.right.scale.set(cloth, h, d); b.right.position.set(w - cloth / 2, h / 2, -d / 2);
        b.spine.scale.set(w, h, cloth); b.spine.position.set(w / 2, h / 2, -cloth / 2 + .004);
        b.button.style.width = slots[i] + "px"; b.button.style.height = bookH + tag + "px";
        x += slots[i] + space;
      });
      const plank = new THREE.Mesh(this.box, this.plankMat);
      plank.scale.set(this.plankW, PLANK * px, plankD);
      plank.position.set(this.center.x, floor - PLANK / 2 * px, this.center.z - plankD / 2 + .12);
      plank.castShadow = plank.receiveShadow = true;
      this.group.add(plank);
      return plank;
    });
    $("shelf").style.setProperty("--tag", tag + "px");
    this.drawSpines();
  }

  // 책등. 양옆을 살짝 어둡게 해 둥글게 보이게 하고, 제목은 가로와 세로 중 더 크게 들어가는 쪽으로 쓴다. 얇은 책은 아래 이름표만 둔다
  async drawSpines() {
    await document.fonts.load("600 40px Hahmlet", books.flatMap(b => b.name).join("")).catch(() => {});
    for (const b of books) {
      const w = b.thick, h = this.bookH, c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = Math.round(w * 2); c.height = Math.round(h * 2);
      g.scale(2, 2);
      g.fillStyle = b.cover; g.fillRect(0, 0, w, h);
      const round = g.createLinearGradient(0, 0, w, 0), soft = Math.min(.3, 14 / w);
      round.addColorStop(0, "rgba(0,0,0,.3)"); round.addColorStop(soft, "rgba(0,0,0,0)");
      round.addColorStop(1 - soft, "rgba(0,0,0,0)"); round.addColorStop(1, "rgba(0,0,0,.38)");
      g.fillStyle = round; g.fillRect(0, 0, w, h);

      const word = [...b.name.join("").replaceAll(" ", "")], pad = Math.min(20, w * .13);
      const across = Math.min(44, (w - pad * 2) / Math.max(...b.name.map(t => t.length)), h / 4.5);
      const down = Math.min(26, w - 14, (h - 28) / word.length / 1.12);
      g.fillStyle = b.onCover; g.textBaseline = "middle";
      if (across >= 9 && (across >= down || w > h * .45)) {
        g.font = `600 ${across}px Hahmlet`;
        b.name.forEach((t, i) => g.fillText(t, pad, pad + across * (.55 + i * 1.2)));
      } else if (down >= 11) {
        g.font = `600 ${down}px Hahmlet`; g.textAlign = "center";
        word.forEach((t, i) => g.fillText(t, w / 2, 16 + down * (.56 + i * 1.12)));
      }
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
      b.spineFace.map?.dispose(); b.spineFace.map = map; b.spineFace.needsUpdate = true;
    }
    this.wake();
  }

  // 종이 p가 책에 꽂혔을 때의 자리(to)와 크기(size)
  page(p, to, size) {
    const b = this.byId[p.book];
    to.set(b.x + BOARD * this.px + (p.page + .5) * this.sheet, b.floor + this.scale * PAPER.w * .49, this.center.z - BOARD * this.px * 1.5 - this.depth / 2 + b.out);
    size.set(this.scale * .97, this.sheet * .97 / PAPER.h, this.scale * .97);
  }

  // 표지는 종이가 다 모이면 위에서 책 앞으로 내려온 뒤 안으로 밀려 들어가 씌워진다
  update(gather, ease) {
    let moving = false;
    this.group.visible = gather > 0;
    for (const p of this.planks) p.scale.x = Math.max(.001, smooth(gather * 3)) * this.plankW;
    books.forEach((b, i) => {
      const to = b === this.reading ? 1.6 : b.hover && gather === 1 ? .55 : 0;
      b.out += (to - b.out) * ease(11);
      if (Math.abs(to - b.out) < .004) b.out = to; else moving = true;
      const c = (gather - .8 - i / books.length * .08) / .12, down = smooth(c / .6), slide = smooth((c - .5) / .5);
      b.case.visible = c > 0;
      b.case.position.set(b.x, b.floor + (1 - down) * 9, this.center.z + (1 - slide) * (this.depth + .5) + b.out);
    });
    return moving;
  }

  // 이름표 단추를 책 위에 맞춘다
  labels(on, cam, W, H) {
    $("shelf").classList.toggle("on", on);
    if (!on) return;
    for (const b of books) {
      const v = new THREE.Vector3(b.mid, b.floor, this.center.z).project(cam);
      b.button.style.transform = `translate(${((v.x + 1) / 2 * W - b.slot / 2).toFixed(1)}px, ${((1 - v.y) / 2 * H - this.bookH).toFixed(1)}px)`;
    }
  }

  // ── 책 펼치기 ── 주소 뒤의 #ai 같은 이름과 늘 맞춘다. 휴대폰 뒤로 가기도 책을 덮는다
  start(toShelf) {
    const sync = () => this.show(fromHash());
    addEventListener("popstate", sync);
    $("turn").addEventListener("click", e => {
      const step = e.target.closest("button")?.dataset.turn;
      if (step) this.flip(+step); else if (e.target.closest("[data-close]")) this.close();
    });
    $("books").addEventListener("click", e => { if (e.target === $("books")) this.close(); });
    addEventListener("keydown", e => {
      if (!this.reading || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") this.close();
      if (e.key === "ArrowLeft") this.flip(-1);
      if (e.key === "ArrowRight") this.flip(1);
    });
    if (fromHash()) { toShelf(); sync(); }
  }
  open(b) { history.pushState({ book: true }, "", "#" + b.id); this.show(b); }
  flip(step) {
    const b = books[(books.indexOf(this.reading) + step + books.length) % books.length];
    history.replaceState(history.state, "", "#" + b.id);
    this.show(b);
  }
  close() {
    if (history.state?.book) return history.back();
    history.replaceState(null, "", location.pathname + location.search);
    this.show(null);
  }
  show(b) {
    const was = this.reading;
    if (b === was) return;
    was?.el.classList.remove("open");
    was?.el.querySelector(".lid").remove();
    this.reading = b;
    document.documentElement.classList.toggle("reading", !!b);
    $("books").classList.toggle("on", !!b);
    $("turn").hidden = !b;
    $("scene").inert = !!b;
    if (b) {
      const lid = document.createElement("div"), title = b.el.querySelector("h2");
      lid.className = "lid";
      b.el.append(lid);
      b.el.classList.add("open");
      b.el.scrollTop = 0;
      title.tabIndex = -1; title.focus({ preventScroll: true });
    } else was.button.focus({ preventScroll: true });
    this.wake();
  }
}
