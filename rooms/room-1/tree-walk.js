import { keepInside } from "./tree-enclosure.js";
import { MathUtils, Vector3 } from "three";
import { buildTree } from "./world-tree.js";

export function treeWalk(stage, world, camera, scene, status, signal) {
  const layout = scene.worldTree;
  const { anchors, platforms, routes, snakeAt, frameAt, assemble } = buildTree(world,scene);
  const overlay = document.createElement("div");
  overlay.className = "tree-markers";
  stage.append(overlay);
  const canvas = stage.querySelector("canvas");
  const eye = 1.65;
  let walking = false, level = 0, flight = null;
  let snakeStep = 0, snakeProgress = 0;
  const snakeSegments = layout.snakePath.length - 1;
  function travel(to) {
    if (!walking || flight || to<0 || to>=platforms.length || Math.abs(to-level)!==1) return;
    if (level===0 && camera.position.distanceTo(platforms[0].clone().setY(eye))>4) {
      status.textContent = "请先走近地面的树根停点。";
      return;
    }
    const end = platforms[to].clone(); end.y += eye;
    const offset=camera.position.clone().sub(platforms[level]);
    offset.y -= eye;
    flight = {offset, end, elapsed:0, to};
    status.textContent = "前往" + layout.stops[to].name;
  }
  const labels = anchors.map(anchor => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tree-marker " + anchor.kind;
    button.textContent = anchor.kind === "snake" ? "蛇 · 推进" : anchor.name;
    button.addEventListener("click", () => {
      canvas.focus({preventScroll:true});
      if (anchor.kind==="stop") {
        travel(anchor.index);
      } else if (anchor.kind==="snake") {
        if (snakeProgress !== snakeStep / snakeSegments) return;
        snakeStep = snakeStep===snakeSegments ? 0 : snakeStep+1;
        if (!snakeStep) snakeProgress=0;
        status.textContent = "蛇的路线 " + snakeStep + " / " + snakeSegments;
      } else {
        status.textContent = anchor.name + " · 展示位占位";
      }
    }, {signal});
    overlay.append(button);
    return button;
  });
  canvas.addEventListener("keydown", event => {
    if (!walking || event.repeat || !["KeyE","KeyQ"].includes(event.code)) return;
    event.preventDefault();
    travel(level + (event.code==="KeyE" ? 1 : -1));
  }, {signal});
  signal.addEventListener("abort",()=>overlay.remove(),{once:true});
  const screen = new Vector3();
  return {
    duration: 16.4,
    assemble(seconds) {
      if(seconds===0) { snakeStep=0; snakeProgress=0; }
      assemble(seconds);
    },
    mode(value) {
      walking=value; level=0; flight=null;
      status.textContent = value ? "当前位置：树根" : "";
    },
    constrain(position) {
      if (!walking || flight) return;
      if (level) {
        const center = platforms[level];
        const dx = position.x-center.x, dz = position.z-center.z;
        const distance = Math.hypot(dx,dz);
        if (distance>1.13) {
          position.x = center.x + 1.13*dx/distance;
          position.z = center.z + 1.13*dz/distance;
        }
      } else {
        keepInside(position);
        const distance=Math.hypot(position.x,position.z);
        if (distance<1.38) {
          const angle=Math.atan2(position.x,position.z);
          position.x=1.38*Math.sin(angle); position.z=1.38*Math.cos(angle);
        }
      }
    },
    update(dt) {
      if (flight) {
        flight.elapsed += dt;
        const t = Math.min(1, flight.elapsed / 1.05);
        const progress=MathUtils.smoothstep(t,0,1);
        const route=routes[Math.min(level,flight.to)];
        route.getPoint(flight.to>level ? progress : 1-progress,camera.position);
        camera.position.y+=eye;
        camera.position.addScaledVector(flight.offset,1-progress);
        if (t===1) {
          level=flight.to; flight=null;
          status.textContent = "当前位置：" + layout.stops[level].name;
        }
      }
      snakeProgress=Math.min(snakeStep/snakeSegments,snakeProgress+dt*.22);
      snakeAt(snakeProgress);
      frameAt(camera.position);
      camera.updateMatrixWorld();
      const width = stage.clientWidth, height = stage.clientHeight;
      anchors.forEach((anchor,i) => {
        const button=labels[i];
        screen.copy(anchor.position).project(camera);
        const adjacent = anchor.kind!=="stop" || (walking && !flight && Math.abs(anchor.index-level)===1);
        const nearby = anchor.kind!=="stand" || !walking || Math.abs(camera.position.y-anchor.position.y)<3;
        button.hidden = !walking || !adjacent || !nearby || screen.z< -1 || screen.z>1 ||
          Math.abs(screen.x)>.95 || Math.abs(screen.y)>.94;
        if (!button.hidden) {
          button.style.left = (screen.x+1)*width/2 + "px";
          button.style.top = (1-screen.y)*height/2 + "px";
          if (anchor.kind==="stop") button.textContent=(anchor.index>level?"↑ ":"↓ ")+anchor.name;
        }
      });
    }
  };
}
