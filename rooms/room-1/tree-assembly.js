const duration = 15.1;

export function treeAssembly(host, tree, setMode, signal) {
  const button = document.createElement("button");
  button.type = "button";
  host.querySelector(".room-controls").prepend(button);
  let began = null;
  function finish() {
    tree.assemble(duration);
    began = null;
    button.textContent = "重播房间生长";
  }
  function start() {
    setMode("preview");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    began = performance.now();
    tree.assemble(0);
    button.textContent = "跳过生长";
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
    else tree.assemble(elapsed);
  }};
}
