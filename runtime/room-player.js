import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildScene, releaseScene } from "./scene-loader.js";
import { walkthrough } from "./walkthrough.js";
import { bindInteractions } from "./interactions.js";

export async function mountPlayer(host, room, signal) {
  host.innerHTML = `<div class="room-controls">
    <button type="button" data-mode="preview" aria-pressed="true">三维预览</button>
    <button type="button" data-mode="walk" aria-pressed="false">进入漫游</button>
  </div><div class="room-stage"><canvas tabindex="0" aria-label="房间三维视图"></canvas><span class="look-reticle" aria-hidden="true"></span></div>
  <div class="walk-pad" aria-label="移动" hidden>
    <button data-key="KeyW">前进</button><button data-key="KeyS">后退</button>
    <button data-key="KeyA">左移</button><button data-key="KeyD">右移</button>
  </div><p class="room-help"></p><p role="status"></p>`;
  const canvas = host.querySelector("canvas");
  const help = host.querySelector(".room-help");
  const status = host.querySelector("[role=status]");
  const pad = host.querySelector(".walk-pad");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  if (room.scene.chairStudio) {
    host.classList.add("chair-studio");
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
  }
  renderer.localClippingEnabled = Boolean(room.scene.lakeGarden);
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, .02, 200);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enablePan = false;
  orbit.minDistance = .6;
  orbit.maxPolarAngle = room.scene.worldTree ? Math.PI * .58 : Math.PI / 2 - .02;
  const walk = walkthrough(canvas, pad, camera, room.scene, signal);
  let assembly;
  let walking = false;
  const wideWalk = Boolean(room.scene.worldTree || room.scene.lakeGarden || room.scene.chairStudio);
  function updateProjection() {
    const framedPreview = room.scene.lakeGarden || room.scene.chairStudio;
    const previewScale = framedPreview ? Math.max(1, 1.65 / camera.aspect) : 1;
    camera.fov = walking && wideWalk ? 78 :
      THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(Math.PI * 48 / 360) * previewScale));
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(() => {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height || signal.aborted) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    updateProjection();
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
  let tree, garden, studio;
  function setMode(mode) {
    assembly?.finish();
    walking = mode === "walk";
    updateProjection();
    orbit.enabled = !walking;
    walk.enable(walking);
    tree?.mode(walking);
    garden?.mode(walking);
    studio?.mode(walking);
    if (garden) status.textContent = "";
    if (!walking) {
      camera.position.fromArray(room.scene.preview.position);
      orbit.target.fromArray(room.scene.preview.target);
      orbit.update();
    }
    pad.hidden = !walking;
    help.textContent = walking ? "移动鼠标环视，WASD 或方向键行走。Esc 释放鼠标，点击画面继续。触屏可拖动环视。" : "拖动旋转房间，滚轮或双指缩放。";
    if (room.scene.lakeGarden) help.textContent += " 点击桌上的册子翻页，走近鱼和草看看。";
    if (room.scene.chairStudio) help.textContent += " 点击树右侧的椅子让她出发，试着回应嘴唇，再找找桌上的眼镜。";
    if (walking && room.scene.worldTree) help.textContent += " 对准标记点击互动，E 上行，Q 下行。";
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
  if (room.scene.worldTree) {
    const { treeWalk } = await import("../rooms/room-1/tree-walk.js");
    if (signal.aborted) return;
    tree = treeWalk(host.querySelector(".room-stage"), world, camera, room.scene, status, signal);
    tree.mode(walking);
    const { roomAssembly } = await import("./room-assembly.js");
    if (signal.aborted) return;
    assembly = roomAssembly(host, tree, setMode, signal, tree.duration);
    if (!walking) assembly.start();
  }
  if (room.scene.lakeGarden) {
    const [{ lakeGarden }, { roomAssembly }] = await Promise.all([
      import("../rooms/room-2/lake-garden.js"), import("./room-assembly.js")
    ]);
    if (signal.aborted) return;
    host.querySelector(".room-stage").append(status);
    status.classList.add("garden-feedback");
    garden = lakeGarden(world, camera, canvas, status, room.scene, signal);
    garden.mode(walking);
    assembly = roomAssembly(host, garden, setMode, signal, garden.duration, "入场演出");
    if (!walking) assembly.start();
  }
  if (room.scene.chairStudio) {
    const [{ chairStudio }, { roomAssembly }] = await Promise.all([
      import("../rooms/room-3/chair-studio.js"), import("./room-assembly.js")
    ]);
    if (signal.aborted) return;
    host.querySelector(".room-stage").append(status);
    status.classList.add("garden-feedback");
    studio = chairStudio(world, camera, canvas, status, signal, () => renderer.render(world, camera));
    studio.mode(walking);
    assembly = roomAssembly(host, studio, setMode, signal, studio.duration);
    if (!walking) assembly.start();
  }
  const interact = bindInteractions(canvas, world, camera, room, status, signal);
  let previous = performance.now();
  renderer.setAnimationLoop(time => {
    const seconds = Math.max(0, Math.min((time - previous) / 1000, .1));
    walk.update(seconds);
    tree?.constrain(camera.position);
    assembly?.update(time);
    tree?.update(seconds);
    garden?.update(seconds, walking, orbit.target);
    studio?.update(seconds, walking);
    previous = time;
    interact(walking);
    renderer.render(world, camera);
  });
}






