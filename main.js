import { SceneRouter } from "./router.js";
import { SceneView } from "./scene-view.js";
import { SceneCatalog } from "./scenes.js";

const view = new SceneView(document.querySelector("#scene"));

try {
  const response = await fetch(new URL("./scenes.json", import.meta.url));
  if (!response.ok) throw new Error(`场景加载失败（${response.status}）`);

  const catalog = new SceneCatalog(await response.json());
  const router = new SceneRouter(window, catalog, (scene, moveFocus) => {
    view.render(scene, catalog.rooms, moveFocus);
  });
  router.start();
} catch (error) {
  console.error(error);
  view.showError();
}
