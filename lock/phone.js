// 휴대폰을 패스키로 등록한다. 등록 코드에는 패스키 번호, 패스키로 잠근 개인 열쇠, 공개 열쇠, 등록 번호가 들어 있다.
// 등록 번호는 노트북이 만들어 등록 링크의 # 뒤에 넣어 준 일회용 값이다. 노트북은 이 번호가 맞는 코드만 받는다.
const $ = id => document.getElementById(id);
const show = id => { for (const s of document.querySelectorAll("section")) s.hidden = s.id !== id; $("msg").textContent = ""; };
const fail = e => $("msg").textContent = e.name === "NotAllowedError" ? "확인이 끝나지 않았어요. 다시 눌러 주세요." : "등록하지 못했어요. 오류 이름은 " + (e.message || e.name) + "예요.";
const invite = /^#[\w-]{22}$/.test(location.hash) ? location.hash.slice(1) : null;
let made = null, code = "";   // 방금 만든 패스키 번호, 등록 코드(다른 페이지가 바꿔치지 못하게 메모리에만)

async function makeCode(id, prf) {
  const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await prfKey(prf, "encrypt"), await crypto.subtle.exportKey("pkcs8", pair.privateKey)));
  const pub = await crypto.subtle.exportKey("raw", pair.publicKey);
  code = ["CL1", id, b64u(new Uint8Array([...iv, ...sealed])), b64u(pub), invite].join(".");
  localStorage["lock-pk"] = id;
  await forgetKey();   // 전에 비밀번호로 저장한 기한 없는 열쇠는 지운다
  $("code").textContent = code;
  show("send");
}

$("make").onclick = async () => {
  try {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { id: location.hostname, name: "창업실" },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "창업실 잠금", displayName: "창업실 잠금" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "required", userVerification: "required" },
      extensions: { prf: { eval: { first: PRF_SALT } } },
    } });
    made = b64u(cred.rawId);
    const prf = cred.getClientExtensionResults().prf;
    if (prf?.results?.first) return await makeCode(made, prf.results.first);
    show("again");   // 등록할 때 값을 바로 안 주는 브라우저는 한 번 더 확인해야 나온다
  } catch (e) { fail(e); }
};
$("more").onclick = async () => {
  try {
    const { prf } = await askPasskey([made]);
    if (!prf) throw new Error("PRF 없음");
    await makeCode(made, prf);
  } catch (e) { fail(e); }
};
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText(code); $("copy").textContent = "복사했어요"; }
  catch { $("msg").textContent = "위 코드를 길게 눌러 복사해 주세요."; }
};
$("redo").onclick = () => show("join");
$("enter").onclick = async () => {
  $("enter").disabled = true; $("msg").textContent = "";
  try {
    const raw = await rawFromPasskey(await getDevices());
    const l = await (await fetch("/lock/list.json", { cache: "no-cache" })).json();
    if (!await works(await aesKey(raw), l)) throw new Error("old-key");
    await remember(raw, PHONE_OPEN_MS);
    location.href = "/";
  } catch (e) {
    $("msg").textContent = e.name === "NotAllowedError" ? "확인이 끝나지 않았어요. 다시 눌러 주세요." : e.message === "old-key" ? "잠금 비밀번호가 바뀌었어요. 이 휴대폰을 다시 등록해 주세요." : "이 휴대폰으로는 열지 못했어요.";
    $("enter").disabled = false;
  }
};

(async () => {
  if (!canPasskey()) { $("msg").textContent = "여기서는 Face ID를 쓸 수 없어요. 사파리에서 이 주소를 열어 주세요."; return; }
  const mine = localStorage["lock-pk"], devices = await getDevices();
  if (mine && devices.length && (mine === "1" || devices.some(d => d.id === mine))) show("ready");
  else show(invite ? "join" : mine ? "wait" : "invite");
})();
