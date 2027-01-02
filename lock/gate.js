const wait = ms => new Promise(r => setTimeout(r, ms));

// 세 단계는 따로 확인하지 않는다: 셋을 합친 값으로만 열쇠가 만들어진다
async function derive(parts, l) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(parts.join("\n")), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", salt: b64(l.salt), iterations: l.iter, hash: "SHA-256" }, base, 256);
}

// 열쇠가 저장된 뒤 진짜 페이지를 연다. 못 열면 까닭("no-key", "error")을 돌려준다
async function open(key) {
  const sw = await worker().catch(() => null);
  if (sw) {
    const answer = await askWorker(sw);
    if (answer !== "ok") return answer;
    const last = "lockReload " + location.pathname;
    if (Date.now() - (sessionStorage[last] || 0) > 15000) { sessionStorage[last] = Date.now(); location.reload(); return "ok"; }
  }
  // 서비스 워커가 없을 때: 암호화된 목록에서 이 주소의 암호문 이름을 찾아 직접 푼다
  let p = decodeURIComponent(location.pathname.slice(1));
  if (p === "" || p.endsWith("/")) p += "index.html";
  const man = JSON.parse(new TextDecoder().decode(await dec(key, new Uint8Array(await (await fetch("/lock/files.enc", { cache: "no-cache" })).arrayBuffer()))));
  const b = new Uint8Array(await (await fetch(`/lock/f/${man[p]}.enc`)).arrayBuffer());
  const html = new TextDecoder().decode(await dec(key, b));
  document.open(); document.write(html); document.close();
  return "ok";
}
const OFFLINE = "연결이 안 돼서 못 열었어요. 잠시 뒤 새로고침해 주세요.";

const $ = id => document.getElementById(id);
const bars = [...document.querySelectorAll(".step i")];
function show(n, note) {
  ["s1", "s2", "s3", "s4"].forEach((s, i) => $(s).hidden = i !== n);
  bars.forEach((b, i) => b.classList.toggle("on", i < Math.min(n, 3)));
  $("ok").textContent = note || "";
  $("msg").textContent = "";
  $(["pw", "an", null, "cd"][n])?.focus();
}

function pattern(onDone) {
  const box = $("dots"), seq = [];
  for (let i = 1; i <= 9; i++) box.insertAdjacentHTML("beforeend", `<button type="button" data-d="${i}" aria-label="점 ${i}"></button>`);
  const add = el => {
    const d = el?.closest?.("[data-d]")?.dataset.d;
    if (!d || seq.includes(d)) return;
    seq.push(d); el.closest("[data-d]").classList.add("on");
    $("go").disabled = seq.length < 4;
  };
  box.addEventListener("click", e => add(e.target));   // 끌기는 지나가는 점까지 눌려 기기마다 순서가 달라져서 누르기만
  $("clr").onclick = () => { seq.length = 0; box.querySelectorAll(".on").forEach(b => b.classList.remove("on")); $("go").disabled = true; };
  $("s3").onsubmit = e => { e.preventDefault(); onDone(seq.join("")); };
}

// 틀리면 끝없이 다음 확인을 요구하는 화면으로 보낸다
function decoy() {
  show(3, "확인됐어요");
  let left;
  const tick = () => { const s = Math.max(0, left--); $("tm").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const restart = () => { left = 179; tick(); };
  restart(); setInterval(tick, 1000);
  $("s4").onsubmit = async e => {
    e.preventDefault();
    $("cg").disabled = true; $("msg").textContent = "";
    await wait(900 + Math.random() * 900);
    $("msg").textContent = left > 0 ? "숫자가 맞지 않아요. 새 숫자를 보냈어요." : "시간이 지났어요. 새 숫자를 보냈어요.";
    $("cd").value = ""; $("cg").disabled = false; $("cd").focus(); restart();
  };
}

// 휴대폰: 패스키로 연다. 등록했던 휴대폰이면 누르지 않아도 바로 묻고, 사파리가 막으면 단추를 누르게 둔다
function phoneFirst(devices, l) {
  const bar = document.querySelector(".step"), inKakao = /KAKAOTALK/i.test(navigator.userAgent);
  $("s0").hidden = false; $("s1").hidden = true; bar.hidden = true;
  if (inKakao) $("face").textContent = "사파리에서 열기";
  let asking = null;
  const ask = async auto => {
    asking?.abort();
    const me = asking = new AbortController();
    $("msg").textContent = "";
    try {
      const raw = await rawFromPasskey(devices, me.signal);
      const key = await aesKey(raw);
      if (!await works(key, l)) throw new Error("old-key");
      localStorage["lock-pk"] = "1";
      await remember(raw, PHONE_OPEN_MS);
      if (await open(key) !== "ok") throw new Error("worker");
    } catch (e) {
      if (auto || me !== asking) return;
      $("msg").textContent = e.name === "NotAllowedError" ? "확인이 끝나지 않았어요. 다시 눌러 주세요."
        : e.message === "old-key" ? "잠금 비밀번호가 바뀌었어요. 이 휴대폰을 다시 등록해 주세요." : "이 휴대폰으로는 열지 못했어요. 비밀번호로 열어 주세요.";
    }
  };
  $("face").onclick = () => inKakao ? location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href) : ask(false);
  $("usePw").onclick = () => { asking?.abort(); $("s0").hidden = true; bar.hidden = false; show(0); };
  if (localStorage["lock-pk"] && !inKakao) ask(true);
}

(async () => {
  const l = await (await fetch("/lock/list.json", { cache: "no-cache" })).json();
  const [saved, exp] = await Promise.all([readStore("key"), readStore("exp")]).catch(() => []);
  const late = exp < Date.now();
  if (saved && late) await forgetKey();
  const answer = saved && !late && await works(saved, l) ? await open(saved).catch(() => "error") : "no-key";
  if (answer === "ok") return;
  const devices = onPhone() && (canPasskey() || /KAKAOTALK/i.test(navigator.userAgent)) ? await getDevices() : [];
  document.body.classList.add("ask");
  $("q").textContent = l.q || "";
  const parts = [];
  if (devices.length) phoneFirst(devices, l); else show(0);
  if (answer === "error") $("msg").textContent = OFFLINE;
  $("s1").onsubmit = async e => { e.preventDefault(); await wait(500); parts[0] = $("pw").value; show(1, "확인됐어요"); };
  $("s2").onsubmit = async e => { e.preventDefault(); await wait(500); parts[1] = $("an").value.normalize("NFC").toLowerCase().replace(/\s+/g, ""); show(2, "확인됐어요"); };
  pattern(async seq => {
    parts[2] = seq;
    $("go").disabled = true; $("ok").textContent = "확인 중…";
    const raw = await derive(parts, l), key = await aesKey(raw);
    if (!await works(key, l)) return decoy();
    await remember(raw, onPhone() ? PHONE_OPEN_MS : 0);
    const answer = await open(key).catch(() => "error");
    if (answer !== "ok") $("msg").textContent = answer === "error" ? OFFLINE : "이 브라우저에서는 열지 못했어요. 다른 브라우저로 열어 주세요.";
  });
})();

console.log("%c멈추세요", "font:700 40px sans-serif;color:#a3261d");
console.log("%c누가 여기에 무언가를 붙여 넣으라고 했다면 속임수예요. 붙여 넣으면 이 기기에 저장된 열쇠로 잠긴 페이지가 남에게 넘어갈 수 있어요.", "font:16px sans-serif");
