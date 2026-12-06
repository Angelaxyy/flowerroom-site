

export function roomAssembly(host, scene, setMode, signal, duration, name) {
  const button = document.createElement("button");
  button.type = "button";
  host.querySelector(".room-controls").prepend(button);
  let began = null;
  function finish() {
    scene.assemble(duration);
    began = null;
    button.textContent = name ? "重播" + name : "重播房间生长";
  }
  function start() {
    setMode("preview");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    began = performance.now();
    scene.assemble(0);
    button.textContent = name ? "跳过" + name : "跳过生长";
  }
  button.addEventListener("click", () => {
    if (began === null) start();
    else finish();
  }, {signal});
  signal.addEventListener("abort", () => button.remove(), {once:true});
  finish();
  return {start,finish,update(time) {
    if (began === null) return;
    const elapsed = Math.max(0,(time-began)/1000);
    if (elapsed >= duration) finish();
    else scene.assemble(elapsed);
  }};
}


