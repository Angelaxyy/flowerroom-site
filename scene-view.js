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
    if (scene.artworks.length) {
      content.append(this.gallery(scene.artworks));
    } else if (!scene.isHall) {
      content.append(element("p", "empty-room", "图画待补充"));
    }

    this.root.replaceChildren(content);
    document.title = `${scene.title} · FlowerRoom`;
    if (moveFocus) {
      title.focus({ preventScroll: true });
      window.scrollTo(0, 0);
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
