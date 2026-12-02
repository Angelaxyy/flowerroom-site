export class SceneRouter {
  constructor(browser, catalog, showScene) {
    this.browser = browser;
    this.catalog = catalog;
    this.showScene = showScene;
  }

  start() {
    this.render(false);
    this.browser.addEventListener("hashchange", () => this.render(true));
  }

  render(moveFocus) {
    const { hash } = this.browser.location;
    const scene = this.catalog.resolve(hash);
    if (hash && hash !== scene.href) {
      this.browser.history.replaceState(null, "", scene.href);
    }
    this.showScene(scene, moveFocus);
  }
}
