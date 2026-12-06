import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export function releaseScene(root) {
  const materials = new Set(), geometries = new Set(), textures = new Set(), skeletons = new Set();
  root.traverse(node => {
    if (node.geometry) geometries.add(node.geometry);
    if (node.skeleton) skeletons.add(node.skeleton);
    if (node.material) {
      for (const material of [].concat(node.material)) {
        materials.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      }
    }
  });
  for (const texture of textures) {
    texture.dispose();
    texture.source?.data?.close?.();
  }
  for (const resource of [...skeletons, ...geometries, ...materials]) resource.dispose();
}

export async function buildScene(world, { scene, assets }, signal) {
  const { width, depth, height } = scene;
  world.background = new THREE.Color(0x28252c);
  const whiteboxLighting = scene.lakeGarden || scene.worldTree;
  world.add(new THREE.HemisphereLight(whiteboxLighting ? 0xffffff : 0xfffaf3, whiteboxLighting ? 0x707070 : 0x888090, whiteboxLighting ? 1.15 : 2));
  const light = new THREE.DirectionalLight(whiteboxLighting ? 0xffffff : 0xfff0de, whiteboxLighting ? 1.45 : 2);
  light.position.set(3, 6, 4);
  world.add(light);
  function panel(w, h, d, x, y, z, color) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({ color }));
    mesh.position.set(x,y,z);
    world.add(mesh);
    return mesh;
  }
  const floor = scene.lakeGarden ? null : panel(width, .1, depth, 0, -.05, 0, scene.worldTree ? 0xffffff : 0xbab1ab);
  if (!scene.worldTree && !scene.lakeGarden && !scene.chairStudio) {
    panel(width, height, .1, 0, height/2, -depth/2 - .05, 0xcac4c3);
    panel(.1, height, depth, -width/2 - .05, height/2, 0, 0xb7afb7);
  }
  if (floor && scene.floorTexture) {
    const texture = await new THREE.TextureLoader().loadAsync(assets[scene.floorTexture].src);
    if (signal.aborted) { texture.dispose(); return; }
    texture.colorSpace = THREE.SRGBColorSpace;
    floor.material.map = texture;
    floor.material.needsUpdate = true;
  }
  const loader = new GLTFLoader();
  for (const object of scene.objects) {
    if (signal.aborted) return;
    const { scene: model } = await loader.loadAsync(assets[object.model].src);
    if (signal.aborted) { releaseScene(model); return; }
    model.userData.roomObject = object.id;
    model.position.fromArray(object.position);
    world.add(model);
  }
}




