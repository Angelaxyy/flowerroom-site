import { Raycaster, Vector2, Vector3 } from "three";

export function bindInteractions(canvas, world, camera, room, status, signal) {
  const targets = new Map(world.children.filter(node => node.userData.roomObject)
    .map(node => [node.userData.roomObject, node]));
  const near = room.interactions.filter(rule => rule.trigger === "near");
  const inside = new Set();
  const ray = new Raycaster(), coords = new Vector2(), position = new Vector3();
  let audio, start;
  function play(rule) {
    if (rule.action === "message") { status.textContent = rule.text; return; }
    audio?.pause();
    const clip = new Audio(room.assets[rule.asset].src);
    audio = clip;
    clip.play().catch(() => {
      if (!signal.aborted && audio === clip) status.textContent = "声音暂时无法播放。";
    });
  }
  canvas.addEventListener("pointerdown", event => { start = [event.clientX,event.clientY]; }, { signal });
  canvas.addEventListener("pointerup", event => {
    const pressed = start;
    start = null;
    if (!pressed || event.button !== 0) return;
    const locked = document.pointerLockElement === canvas;
    if (!locked && Math.hypot(event.clientX-pressed[0], event.clientY-pressed[1]) > 5) return;
    const box = canvas.getBoundingClientRect();
    if (locked) {
      coords.set(0,0);
      const marker = document.elementFromPoint(box.left + box.width/2, box.top + box.height/2)?.closest(".tree-marker");
      if (marker && canvas.parentElement.contains(marker)) {
        marker.click();
        return;
      }
    } else coords.set((event.clientX-box.left)/box.width*2-1, 1-(event.clientY-box.top)/box.height*2);
    ray.setFromCamera(coords,camera);
    let node = ray.intersectObjects(world.children,true)[0]?.object;
    while (node && !node.userData.roomObject) node = node.parent;
    if (node) room.interactions.filter(rule => rule.trigger === "click" && rule.target === node.userData.roomObject).forEach(play);
  }, { signal });
  signal.addEventListener("abort", () => audio?.pause(), { once: true });
  return walking => {
    for (const rule of near) {
      const target = targets.get(rule.target);
      if (walking && camera.position.distanceTo(target.getWorldPosition(position)) <= rule.distance) {
        if (!inside.has(rule)) play(rule);
        inside.add(rule);
      } else inside.delete(rule);
    }
  };
}
