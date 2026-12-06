import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildScene, releaseScene } from "./scene-loader.js";
import { walkthrough } from "./walkthrough.js";
import { bindInteractions } from "./interactions.js";

export async function mountPlayer(host, room, signal) {
  host.innerHTML = `<div class="room-controls">
    <button type="button" data-mode="preview" aria-pressed="true">三维预览</button>
    <button type="button" data-mode="walk" aria-pressed="false">进入漫游</button>
  </div><canvas tabindex="0" aria-label="房间三维视图"></canvas>
  <div class="walk-pad" aria-label="移动" hidden>
    <button data-key="KeyW">前进</button><button data-key="KeyS">后退</button>
    <button data-key="KeyA">左移</button><button data-key="KeyD">右移</button>
  </div><p class="room-help"></p><p role="status"></p>`;
  const canvas = host.querySelector("canvas");
  const help = host.querySelector(".room-help");
  const status = host.querySelector("[role=status]");
  const pad = host.querySelector(".walk-pad");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, .02, 200);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enablePan = false;
  orbit.minDistance = .6;
  orbit.maxPolarAngle = Math.PI / 2 - .02;
  const walk = walkthrough(canvas, pad, camera, room.scene, signal);
  const observer = new ResizeObserver(() => {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height || signal.aborted) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  });
  signal.addEventListener("abort", () => {
    observer.disconnect();
    renderer.setAnimationLoop(null);
    orbit.dispose();
    releaseScene(world);
    renderer.dispose();
    renderer.forceContextLoss();
  }, { once: true });
  observer.observe(canvas);
  let walking = false;
  function setMode(mode) {
    walking = mode === "walk";
    orbit.enabled = !walking;
    walk.enable(walking);
    if (!walking) {
      camera.position.fromArray(room.scene.preview.position);
      orbit.target.fromArray(room.scene.preview.target);
      orbit.update();
    }
    pad.hidden = !walking;
    help.textContent = walking ? "拖动查看四周，用方向键、WASD 或移动按钮行走。" : "拖动旋转房间，滚轮或双指缩放。";
    for (const button of host.querySelectorAll("[data-mode]")) {
      button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    }
  }
  setMode("preview");
  for (const button of host.querySelectorAll("[data-mode]")) {
    button.addEventListener("click", () => setMode(button.dataset.mode), { signal });
  }
  await buildScene(world, room, signal);
  if (signal.aborted) return;
  const interact = bindInteractions(canvas, world, camera, room, status, signal);
  let previous = performance.now();
  renderer.setAnimationLoop(time => {
    walk.update(Math.max(0, Math.min((time - previous) / 1000, .1)));
    previous = time;
    interact(walking);
    renderer.render(world, camera);
  });
}
