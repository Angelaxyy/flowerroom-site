import { MathUtils, Vector3 } from "three";

export function walkthrough(canvas, pad, camera, scene, signal) {
  const keys = new Set();
  let active = false;
  let pointer = null;
  let lastX, lastY;
  const speeds = { KeyW: [0,-1], ArrowUp: [0,-1], KeyS: [0,1], ArrowDown: [0,1],
    KeyA: [-1,0], ArrowLeft: [-1,0], KeyD: [1,0], ArrowRight: [1,0] };
  canvas.addEventListener("keydown", event => {
    if (active && speeds[event.code]) { event.preventDefault(); keys.add(event.code); }
  }, { signal });
  window.addEventListener("keyup", event => keys.delete(event.code), { signal });
  window.addEventListener("blur", () => keys.clear(), { signal });
  canvas.addEventListener("blur", () => keys.clear(), { signal });
  canvas.addEventListener("pointerdown", event => {
    if (!active || pointer !== null) return;
    canvas.focus();
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    lastX = event.clientX;
    lastY = event.clientY;
  }, { signal });
  canvas.addEventListener("pointermove", event => {
    if (pointer !== event.pointerId) return;
    camera.rotation.y -= (event.clientX - lastX) * .005;
    camera.rotation.x = MathUtils.clamp(camera.rotation.x - (event.clientY - lastY) * .005, -1.4, 1.4);
    lastX = event.clientX;
    lastY = event.clientY;
  }, { signal });
  canvas.addEventListener("lostpointercapture", () => { pointer = null; }, { signal });
  const direction = new Vector3();
  function move(x, z, distance) {
    direction.set(x,0,z).normalize().applyAxisAngle(up, camera.rotation.y);
    camera.position.addScaledVector(direction, distance);
    camera.position.x = MathUtils.clamp(camera.position.x, -scene.width/2, scene.width/2);
    camera.position.z = MathUtils.clamp(camera.position.z, -scene.depth/2, scene.depth/2);
  }
  const up = new Vector3(0,1,0);
  pad.addEventListener("click", event => {
    const step = speeds[event.target.dataset.key];
    if (active && step) move(...step, .45);
  }, { signal });
  return {
    enable(value) {
      active = value;
      keys.clear();
      pointer = null;
      if (value) {
        camera.position.fromArray(scene.walkStart);
        camera.rotation.set(0,0,0,"YXZ");
        canvas.focus();
      }
    },
    update(seconds) {
      if (!active || !keys.size) return;
      let x = 0, z = 0;
      for (const code of keys) { x += speeds[code][0]; z += speeds[code][1]; }
      move(x,z,seconds * 2.4);
    }
  };
}
