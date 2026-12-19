// 얼굴 점 찾기. 모델과 실행 파일은 처음 한 번 받고, 사진은 이 기기 안에서만 읽는다.

const LIB = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0";
const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

// 점이 프레임마다 떨려 보정이 흔들리지 않게 앞 프레임과 섞는다(1이면 새 값만).
const FOLLOW = 0.55;

export class FaceTracker {
  static async create() {
    const { FilesetResolver, FaceLandmarker } = await import(`${LIB}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${LIB}/wasm`);
    const make = (delegate) => FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate },
      runningMode: "VIDEO",
      numFaces: 1,
    });
    let marker;
    try {
      marker = await make("GPU");
    } catch {
      marker = await make("CPU");
    }
    return new FaceTracker(marker);
  }

  constructor(marker) {
    this.marker = marker;
    this.points = null;
    this.lastTime = -1;
  }

  // 비디오 한 프레임에서 점을 찾아 부드럽게 섞은 값을 돌려준다. 얼굴이 없으면 null.
  read(video) {
    const now = performance.now();
    if (now <= this.lastTime) return this.points;
    this.lastTime = now;
    const found = this.marker.detectForVideo(video, now).faceLandmarks[0];
    if (!found) {
      this.points = null;
      return null;
    }
    if (!this.points) {
      this.points = found.map((p) => ({ x: p.x, y: p.y }));
    } else {
      for (let i = 0; i < found.length; i++) {
        this.points[i].x += (found[i].x - this.points[i].x) * FOLLOW;
        this.points[i].y += (found[i].y - this.points[i].y) * FOLLOW;
      }
    }
    return this.points;
  }
}
