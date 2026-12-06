export class Scene {
  constructor({ id, title, description, artworks, roomFile }) {
    this.id = id;
    this.title = title;
    this.description = description;
    this.artworks = artworks;
    this.roomFile = roomFile;
  }

  get href() {
    return `#${this.id}`;
  }

  get isHall() {
    return this.id === "hall";
  }
}

export class SceneCatalog {
  #scenes;

  constructor(scenes) {
    this.#scenes = new Map(scenes.map(data => [data.id, new Scene(data)]));
  }

  get rooms() {
    return [...this.#scenes.values()].filter(scene => !scene.isHall);
  }

  resolve(hash) {
    return this.#scenes.get(hash.slice(1)) ?? this.#scenes.get("hall");
  }
}
