// 웹캠 열기. 노트북에 깔린 가짜 카메라(LG Glance의 Mirametrix, OBS, YYCam)가 목록 맨 앞에 있으면
// 브라우저 기본값이 그쪽을 골라 10초 뒤 실패하므로 진짜 카메라를 먼저 연다.

const VIRTUAL_CAMERA = /virtual|\bobs\b|yycam|manycam|snap camera|xsplit/i;
const isVirtual = (label) => VIRTUAL_CAMERA.test(label);

function request(deviceId) {
  return {
    video: {
      ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" }),
      width: { ideal: 1280 },
      height: { ideal: 960 },
    },
    audio: false,
  };
}

export function stopStream(stream) {
  stream?.getTracks().forEach((t) => t.stop());
}

export async function cameraPermission() {
  try {
    return await navigator.permissions.query({ name: "camera" });
  } catch {
    return null;
  }
}

async function realCamerasFirst() {
  const cams = (await navigator.mediaDevices.enumerateDevices())
    .filter((d) => d.kind === "videoinput" && d.deviceId);
  return [...cams.filter((d) => !isVirtual(d.label)), ...cams.filter((d) => isVirtual(d.label))];
}

async function openListed() {
  let lastError = new DOMException("카메라 없음", "NotFoundError");
  for (const cam of await realCamerasFirst()) {
    try {
      return await navigator.mediaDevices.getUserMedia(request(cam.deviceId));
    } catch (err) {
      if (err.name === "NotAllowedError") throw err;
      lastError = err;
    }
  }
  throw lastError;
}

export async function openCamera(permission) {
  if (permission?.state === "granted") return openListed();

  // 허용 전에는 기기 이름을 볼 수 없어서 기본 카메라로 허용 창부터 띄운다.
  // 기본이 가짜 카메라면 브라우저가 10초쯤 뒤 실패로 끝내 주므로 그때 진짜 카메라를 찾는다.
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia(request());
  } catch (err) {
    if (err.name === "NotAllowedError") throw err;
    return openListed();
  }
  if (!isVirtual(stream.getVideoTracks()[0].label)) return stream;
  stopStream(stream);
  return openListed();
}
