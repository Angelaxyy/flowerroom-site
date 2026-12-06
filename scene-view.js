function element(tag, className = "", text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export class SceneView {
  constructor(root) {
    this.root = root;
  }

  render(scene, rooms, moveFocus) {
    this.player?.abort();
    const content = element("section", "scene");
    const title = element("h1", "scene-title", scene.title);
    title.tabIndex = -1;

    if (!scene.isHall) {
      const back = element("a", "hall-link", "返回大厅");
      back.href = "#hall";
      content.append(back);
    }

    content.append(title);
    if (scene.description) {
      content.append(element("p", "scene-description", scene.description));
    }
    if (scene.isHall) {
      content.append(this.roomNavigation(rooms));
    }
    if (scene.roomFile) {
      const host = element("div", "room-player", "正在加载三维空间…");
      content.append(host);
      this.player = new AbortController();
      this.openPlayer(host, scene.roomFile, this.player);
    }
    if (scene.artworks.length) {
      content.append(this.gallery(scene.artworks));
    } else if (!scene.isHall && !scene.roomFile) {
      content.append(element("p", "empty-room", "图画待补充"));
    }

    this.root.replaceChildren(content);
    document.title = `${scene.title} · FlowerRoom`;
    if (moveFocus) {
      title.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  async openPlayer(host, file, controller) {
    const { signal } = controller;
    try {
      const [module, response] = await Promise.all([
        import("./runtime/room-player.js"),
        fetch(new URL(file, import.meta.url), { signal }),
      ]);
      if (!response.ok) throw new Error("无法读取房间配置");
      const room = await response.json();
      if (!signal.aborted) await module.mountPlayer(host, room, signal);
    } catch (error) {
      if (signal.aborted) return;
      controller.abort();
      console.error(error);
      host.replaceChildren(element("p", "", "三维视图暂时无法打开。"));
    }
  }

  roomNavigation(rooms) {
    const nav = element("nav");
    nav.setAttribute("aria-label", "四个房间");
    const list = element("ul", "room-list");
    for (const room of rooms) {
      const item = element("li");
      const link = element("a", "room-link");
      link.href = room.href;
      const door = element("span", "door");
      door.setAttribute("aria-hidden", "true");
      link.append(door, element("span", "room-name", room.title));
      item.append(link);
      list.append(item);
    }
    nav.append(list);
    return nav;
  }

  gallery(artworks) {
    const gallery = element("div", "gallery");
    for (const artwork of artworks) {
      const figure = element("figure", "artwork");
      const image = element("img");
      image.src = artwork.src;
      image.alt = artwork.alt;
      image.loading = "lazy";
      const caption = element("figcaption");
      caption.append(element("h2", "", artwork.title));
      if (artwork.description) caption.append(element("p", "", artwork.description));
      figure.append(image, caption);
      gallery.append(figure);
    }
    return gallery;
  }

  showError() {
    const message = element("p", "error", "暂时无法加载房间，请刷新页面。");
    message.setAttribute("role", "alert");
    this.root.replaceChildren(message);
  }
}
