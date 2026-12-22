// 엎드리고 일어설 때 눈, 큐, 브리지 손을 지금 자리에서 새 자리까지 이어서 옮김
import * as THREE from "three";

const HEAD_BACK = 0.25, CUE_BACK = 0.2;            // 돌린 고개를 되돌리는 시간, 당기다 만 큐를 되돌리는 시간(초)
const BEND_BASE = 0.46, BEND_PER_M = 0.22, BEND_MAX = 0.85;   // 엎드리고 일어서는 시간: 눈이 멀리 갈수록 길게
// 서서 큐를 든 자리(눈 기준 오른쪽, 아래, 앞 m). 화면 아래 바깥이라 큐가 갑자기 생기거나 사라지는 게 안 보임
const CARRY = { right: 0.32, down: 0.8, ahead: 0.35, tilt: 0.12 };

export function makeGlide(camera) {
  const from = { pos: new THREE.Vector3(), pitch: 0, yaw: 0, cue: new THREE.Vector3(), cueQ: new THREE.Quaternion() };
  const cueTo = new THREE.Vector3(), cueQTo = new THREE.Quaternion(), handGap = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  let left = 0, dur = 1, handShown = false;

  // 큐는 팁에서 뒷손 쪽으로 뻗은 막대라 눈이 보는 쪽의 반대를 향함
  function carry(eye, yaw, pos, q) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    pos.set(eye.x + fx * CARRY.ahead - fz * CARRY.right, eye.y - CARRY.down, eye.z + fz * CARRY.ahead + fx * CARRY.right);
    q.setFromUnitVectors(Z, new THREE.Vector3(-fx, CARRY.tilt, -fz).normalize());
  }
  function begin(sec, cue, hand) {
    dur = left = sec;
    from.pos.copy(camera.position); from.pitch = camera.rotation.x; from.yaw = camera.rotation.y;
    if (cue.visible) { from.cue.copy(cue.position); from.cueQ.copy(cue.quaternion); } else carry(from.pos, from.yaw, from.cue, from.cueQ);
    handShown = cue.visible && hand.visible; handGap.copy(hand.position).sub(cue.position);
  }
  return {
    bend(eyeTo, cue, hand) { begin(Math.min(BEND_MAX, BEND_BASE + BEND_PER_M * camera.position.distanceTo(eyeTo)), cue, hand); },
    headBack(cue, hand) { begin(HEAD_BACK, cue, hand); },
    cueBack(cue, hand) { begin(CUE_BACK, cue, hand); },
    stop() { left = 0; },
    // 이번 장의 눈과 큐가 새 자리에 놓인 뒤 부름. standing이면 큐는 서서 든 자리로 감
    update(dt, cue, hand, standing) {
      if (left > 0) left -= dt;
      if (left <= 0) { if (standing) cue.visible = hand.visible = false; return; }
      const u = THREE.MathUtils.smoothstep(1 - left / dur, 0, 1), yaw = camera.rotation.y;
      if (standing) carry(camera.position, yaw, cueTo, cueQTo); else { cueTo.copy(cue.position); cueQTo.copy(cue.quaternion); }
      const turn = Math.atan2(Math.sin(yaw - from.yaw), Math.cos(yaw - from.yaw));
      camera.position.lerpVectors(from.pos, camera.position, u);
      camera.rotation.set(THREE.MathUtils.lerp(from.pitch, camera.rotation.x, u), from.yaw + turn * u, 0);
      cue.position.lerpVectors(from.cue, cueTo, u); cue.quaternion.slerpQuaternions(from.cueQ, cueQTo, u);
      if (standing) { hand.visible = handShown && cue.visible; if (hand.visible) hand.position.copy(cue.position).add(handGap); }
      else hand.position.add(cue.position).sub(cueTo);
    },
  };
}
